import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const origin = process.env.DF_ORIGIN ?? "https://localhost:18443";
const base = origin + "/api/v1/";
const password = process.env.DF_DEMO_PASSWORD;
assert.ok(password, "Falta DF_DEMO_PASSWORD");
async function login(n) {
  const csrf = await fetch(base + "auth/csrf");
  const cookie = csrf.headers
    .getSetCookie()
    .map((v) => v.split(";")[0])
    .join("; ");
  const r = await fetch(base + "auth/login", {
    method: "POST",
    headers: {
      Cookie: cookie,
      "X-XSRF-TOKEN": (await csrf.json()).token,
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({
      email: "alumno-" + n + "@example.invalid",
      password,
    }),
  });
  assert.equal(r.status, 200, "login " + n);
  const auth = (await r.json()).accessToken;
  const call = (path, method = "GET", body, headers = {}) =>
    fetch(base + path, {
      method,
      headers: {
        Authorization: "Bearer " + auth,
        "Content-Type": "application/json",
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const list = await (await call("me/enrollments")).json();
  const enroll = (list.items ?? list)[0].id;
  return { call, enroll };
}
const clients = await Promise.all([login(2), login(3)]);
const from = new Date(Date.now() + 3 * 86400000),
  to = new Date(+from + 2 * 86400000);
const available = await clients[0].call(
  "availability?" +
    new URLSearchParams({
      from: from.toISOString(),
      to: to.toISOString(),
      enrollmentId: clients[0].enroll,
      kind: "PRACTICE",
      transmission: "AUTOMATIC",
    }),
);
assert.equal(available.status, 200);
const data = await available.json();
const [slot] = data.items ?? data;
assert.ok(slot, "Debe haber al menos una franja");
let release;
const barrier = new Promise((resolve) => (release = resolve));
const tasks = clients.map(async ({ call, enroll }) => {
  const key = { "Idempotency-Key": randomUUID() };
  const body = {
    kind: "PRACTICE",
    enrollmentId: enroll,
    startsAt: slot.startsAt,
    instructorId: slot.instructorId,
    vehicleId: slot.vehicleId,
  };
  await barrier;
  const send = () => call("bookings", "POST", body, key);
  const r = await send();
  return { status: r.status, data: await r.json(), send, call };
});
release();
const results = await Promise.all(tasks);
console.log(
  "Carrera HTTP",
  results.map((r) => r.status),
);
assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
const winner = results.find((r) => r.status === 201);
const repeat = await winner.send();
assert.equal(repeat.status, 201);
assert.equal((await repeat.json()).id, winner.data.id);
assert.equal(
  (
    await clients[results[0] === winner ? 1 : 0].call(
      "bookings/" + winner.data.id,
    )
  ).status,
  404,
);
console.log("Idempotencia y aislamiento OK. Reserva:", winner.data.id);
