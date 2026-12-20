import assert from "node:assert/strict";
import { login, headers, origin } from "./api-test-client.mjs";
assert.equal(process.env.DF_DISPOSABLE, "testcontainers");
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const admin = await login("admin"),
  learner = await login("alumno-8");
const instructorId = (
  await admin.json("users", "POST", {
    email: "turnos@example.invalid",
    displayName: "Instructor de calendario",
    role: "INSTRUCTOR",
    password: crypto.randomUUID(),
  })
).id;
const [en] = await learner.json("me/enrollments");
const date = (n) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" }).format(
    new Date(Date.now() + n * 86400000),
  );
const at = (n, h) => date(n) + "T" + h + ":00-05:00";
const shift = (day, start, end, repeatWeeks = 1) => ({
  instructorId,
  startsAt: at(day, start),
  endsAt: at(day, end),
  repeatWeeks,
});
const q = new URLSearchParams({
  enrollmentId: en.id,
  kind: "PRACTICE",
  instructorId,
  from: at(12, "08:00"),
  to: at(12, "12:00"),
  transmission: "AUTOMATIC",
});
const slots = () => learner.json("availability?" + q);
const expectHours = async (hours) =>
  assert.deepEqual(
    (await slots()).map((s) => Date.parse(s.startsAt)),
    hours.map((h) => Date.parse(at(12, h + ":00"))),
  );
const post = (path, data) => admin.json(path, "POST", data);
const reject = async (
  path,
  data,
  status,
  pattern,
  method = "POST",
  actor = admin,
) => {
  const response = await actor.call(path, method, data);
  assert.equal(response.status, status, path);
  const body = await response.text();
  assert.doesNotMatch(
    body,
    /studentId|@example.invalid|docente|alumno-|vehículo de prueba/i,
  );
  if (pattern) assert.match(JSON.parse(body).detail, pattern);
};
const series = shift(12, "08:00", "10:00", 52);
await expectHours([]);
for (const repeatWeeks of [0, 53])
  await reject("windows", { ...series, repeatWeeks }, 422);
await reject("windows", shift(12, "10:00", "10:00"), 422);
const blocker = await post("windows", shift(26, "09:00", "10:00"));
await reject("windows", series, 409, /Jornada del .*09:00/);
await expectHours([]);
await admin.json("windows/" + blocker.id, "DELETE");
const response = await admin.call("windows", "POST", series);
assert.equal(response.status, 200);
const ids = (await response.json()).ids;
assert.equal(new Set(ids).size, 52);
const audit = (await admin.json("audit?size=100")).filter(
  (r) => r.requestId === response.headers.get("X-Request-Id"),
);
assert.deepEqual(new Set(audit.map((r) => r.objectId)), new Set(ids));
assert.ok(
  audit.every(
    (r) =>
      r.action === "CREATED" &&
      r.actorId === admin.user.id &&
      r.objectType === "windows" &&
      Number.isFinite(Date.parse(r.occurredAt)),
  ),
);
const windows = [];
for (let page = 0; ; page++) {
  const rows = await admin.json("windows?size=100&page=" + page);
  windows.push(...rows.filter((w) => w.instructorId === instructorId));
  if (rows.length < 100) break;
}
assert.equal(windows.length, 52);
for (const [i, w] of windows.entries()) {
  assert.equal(w.id, ids[i]);
  assert.equal(Date.parse(w.startsAt), Date.parse(at(12 + 7 * i, "08:00")));
  assert.equal(Date.parse(w.endsAt), Date.parse(at(12 + 7 * i, "10:00")));
}
const adjacent = await post("windows", shift(12, "10:00", "12:00"));
await reject(
  "windows/" + adjacent.id,
  shift(12, "09:59", "12:00"),
  409,
  /Jornada/,
  "PATCH",
);
const full = ["08", "09", "10", "11"];
await expectHours(full);
const partial = { ...shift(12, "09:30", "10:30"), reason: "Reunión" };
const block = await post("blocks", partial);
await expectHours(["08", "11"]);
await reject("blocks", partial, 409, /Bloqueo del .*09:30.*10:30/);
await admin.json("blocks/" + block.id, "DELETE");
await expectHours(full);
const [slot] = await slots();
const vehicleId = slot.vehicleId;
const car = {
  vehicleId,
  reason: "Taller",
  startsAt: partial.startsAt,
  endsAt: partial.endsAt,
};
const carBlock = await post("blocks", car);
await expectHours(["08", "11"]);
q.set("transmission", "MANUAL");
const others = await slots();
assert.ok(others.every((o) => o.vehicleId !== vehicleId));
assert.equal(new Set(others.map((o) => o.startsAt)).size, 4);
await admin.json("blocks/" + carBlock.id, "DELETE");
q.set("transmission", "AUTOMATIC");
const disable = (enabled) =>
  admin.json("vehicles/" + vehicleId, "PATCH", { enabled });
await disable(false);
await expectHours([]);
await disable(true);
const booking = await learner.json(
  "bookings",
  "POST",
  {
    enrollmentId: en.id,
    kind: "PRACTICE",
    startsAt: slot.startsAt,
    vehicleId,
    instructorId,
  },
  headers(),
);
const conflict = { ...shift(12, "08:30", "09:30"), reason: "Taller" };
await reject("blocks", conflict, 409, /Práctica del .*08:00.*09:00/);
await reject(
  "blocks",
  { ...car, startsAt: conflict.startsAt },
  409,
  /Práctica/,
);
await reject("blocks", conflict, 403, null, "POST", learner);
await reject(
  "windows/" + ids[0],
  shift(12, "08:01", "10:00"),
  409,
  null,
  "PATCH",
);
assert.equal((await learner.json("bookings/" + booking.id)).status, "BOOKED");
const courseId = (await admin.json("courses")).items.find(
  (c) => c.code === "B1",
).id;
const theory = {
  courseId,
  instructorId,
  capacity: 50,
  startsAt: at(12, "09:00"),
};
await reject("theory-sessions", { ...theory, vehicleId }, 422);
const group = await post("theory-sessions", theory);
await reject("blocks", conflict, 409, /Práctica .*Teoría/);
await reject("users/" + instructorId, { enabled: false }, 409, null, "PATCH");
await learner.json(
  "bookings/" + booking.id + "/cancel",
  "POST",
  { reason: "Cierre" },
  headers(booking.version),
);
await reject("users/" + instructorId, { enabled: false }, 409, null, "PATCH");
await admin.json("theory-sessions/" + group.id, "DELETE");
await expectHours(full);
await admin.json("users/" + instructorId, "PATCH", { enabled: false });
await expectHours([]);
q.set("to", at(19, "08:01"));
await reject("availability?" + q, undefined, 422, null, "GET", learner);
console.log(
  "Calendar 52/52 windows and audit records. Atomic series, adjacent shifts, partial blocks 4/2/4, multiple conflicts and resource eligibility passed.",
);
