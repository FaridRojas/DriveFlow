import assert from "node:assert/strict";
import { login } from "./api-test-client.mjs";
const [a, s, t] = await Promise.all(
  ["admin", "alumno-5", "docente-2"].map(login),
);
for (const type of ["users", "vehicles", "courses", "enrollments", "audit"]) {
  for (const actor of [s, t])
    assert.equal((await actor.call(type)).status, 403);
}
for (const path of ["windows", "blocks", "theory-sessions"])
  assert.equal((await s.call(path)).status, 403);
const account = {
  displayName: "Cuenta de control",
  email: crypto.randomUUID() + "@example.invalid",
  role: "STUDENT",
  password: crypto.randomUUID(),
};
const id = (await a.json("users", "POST", account)).id;
const credentials = { email: account.email, password: account.password };
const csrf = await login("alumno-21");
assert.equal((await csrf.auth("login", credentials)).status, 200);
await a.json("users/" + id, "PATCH", { enabled: false });
assert.equal((await csrf.auth("refresh")).status, 401);
assert.equal((await csrf.auth("login", credentials)).status, 401);
const [e] = await s.json("me/enrollments");
const date = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Bogota",
}).format(new Date(Date.now() + 22 * 86400000));
const at = (time) => date + "T" + time + ":00-05:00";
const q = new URLSearchParams({
  from: at("08:00"),
  to: at("12:00"),
  kind: "PRACTICE",
  enrollmentId: e.id,
  instructorId: t.user.id,
  transmission: "AUTOMATIC",
});
const slots = () => s.json("availability?" + q);
const before = await slots();
assert.equal(before.length, 4);
const b = await t.json("blocks", "POST", {
  instructorId: t.user.id,
  startsAt: at("09:30"),
  endsAt: at("10:30"),
  reason: "Validación parcial",
});
try {
  const during = await slots();
  assert.deepEqual(
    during.map((v) => Date.parse(v.startsAt)),
    [Date.parse(at("08:00")), Date.parse(at("11:00"))],
  );
} finally {
  await t.json("blocks/" + b.id, "DELETE");
}
assert.equal((await slots()).length, 4);
for (const actor of [s, t, a, csrf]) await actor.auth("logout");
console.log(
  "13 denegaciones por rol, baja y revocación, bloqueo parcial 4/2/4 OK",
);
