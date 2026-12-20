import assert from "node:assert/strict";
import { login, headers } from "./api-test-client.mjs";
const [admin, student, teacher] = await Promise.all(
  ["admin", "alumno-1", "docente-1"].map(login),
);
const suffix = crypto.randomUUID().slice(0, 7);
const car = {
  plate: " Z" + suffix + " ",
  model: "Ensayo",
  odometerKm: 200,
  transmission: "MANUAL",
};
const vehicle = await admin.json("vehicles", "POST", car);
assert.equal(vehicle.plate, car.plate.trim().toUpperCase());
assert.equal((await admin.call("vehicles", "POST", car)).status, 409);
assert.equal(
  (await admin.call("vehicles/" + vehicle.id, "PATCH", { odometerKm: 1 }))
    .status,
  422,
);
await admin.json("vehicles/" + vehicle.id, "PATCH", { enabled: false });
const learner = await admin.json("users", "POST", {
  email: " DEMO-" + suffix + "@EXAMPLE.INVALID ",
  displayName: "Estudiante de ensayo",
  role: "STUDENT",
  password: crypto.randomUUID(),
});
assert.equal(learner.email, learner.email.trim().toLowerCase());
assert.equal(
  (await admin.call("users/" + admin.user.id, "PATCH", { enabled: false }))
    .status,
  409,
);
const course = await admin.json("courses", "POST", {
  code: "T-" + suffix,
  name: "Pruebas",
  practiceHours: 1,
  theoryHours: 0,
  feeCop: 100,
});
const data = { studentId: learner.id, courseId: course.id };
const en = await admin.json("enrollments", "POST", data);
assert.equal(en.feeCop, 100);
assert.equal((await admin.call("enrollments", "POST", data)).status, 409);
await admin.json("courses/" + course.id, "PATCH", { feeCop: 250 });
assert.equal((await admin.json("enrollments/" + en.id)).feeCop, 100);
assert.equal(
  (await admin.call("courses/" + course.id, "PATCH", { practiceHours: 2 }))
    .status,
  409,
);

// A one-hour course must support replacement without any free hours.
const period = new URLSearchParams({
  enrollmentId: en.id,
  kind: "PRACTICE",
  transmission: "MANUAL",
  from: new Date(Date.now() + 86400000 * 9).toISOString(),
  to: new Date(Date.now() + 86400000 * 11).toISOString(),
});
const available = () => admin.json("availability?" + period);
const hours = async () =>
  (await admin.json("enrollments/" + en.id + "/progress")).find(
    (h) => h.kind === "PRACTICE",
  );
const choose = ({ startsAt, instructorId, vehicleId }) => ({
  enrollmentId: en.id,
  kind: "PRACTICE",
  startsAt,
  instructorId,
  vehicleId,
});
const [slot] = await available();
const first = await admin.json("bookings", "POST", choose(slot), headers());
assert.equal(Number((await hours()).available), 0);
assert.equal(
  (await admin.call("enrollments/" + en.id, "PATCH", { status: "WITHDRAWN" }))
    .status,
  409,
);
period.set("replacingBookingId", first.id);
const next = (await available()).find((r) => r.startsAt !== slot.startsAt);
const moveUrl = "bookings/" + first.id + "/move";
const bad = {
  reason: "Reversión",
  destination: { ...choose(next), kind: "THEORY" },
};
assert.equal(
  (await admin.call(moveUrl, "POST", bad, headers(first.version))).status,
  422,
);
assert.equal((await admin.json("bookings/" + first.id)).status, "BOOKED");
assert.equal(Number((await hours()).reserved), 1);
const second = await admin.json(
  moveUrl,
  "POST",
  { reason: "Nueva fecha", destination: choose(next) },
  headers(first.version),
);
assert.equal((await admin.json("bookings/" + first.id)).status, "CANCELLED");
assert.equal(Number((await hours()).available), 0);
await admin.json(
  "bookings/" + second.id + "/cancel",
  "POST",
  { reason: "Fin de prueba" },
  headers(second.version),
);
assert.equal(Number((await hours()).available), 1);
console.log(
  "Movimiento con saldo cero, reversión, retiro rechazado y liberación única verificados.",
);
await admin.json("enrollments/" + en.id, "PATCH", { status: "WITHDRAWN" });
const date = new Date(Date.now() + 32 * 86400000).toISOString().slice(0, 10);
const window = {
  instructorId: teacher.user.id,
  startsAt: date + "T09:00:00-05:00",
  endsAt: date + "T17:00:00-05:00",
};
const w = await teacher.json("windows", "POST", window);
assert.equal((await teacher.call("windows", "POST", window)).status, 409);
assert.equal((await student.call("windows", "POST", window)).status, 403);
const block = await teacher.json("blocks", "POST", {
  ...window,
  reason: "Prueba de indisponibilidad",
});
assert.equal((await teacher.call("windows/" + w.id, "DELETE")).status, 409);
await teacher.json("blocks/" + block.id, "DELETE");
await teacher.json("windows/" + w.id, "DELETE");
console.log(
  "Catálogos, duplicados, precio pactado, objetivos, último administrador, jornadas y bloqueos verificados.",
);

const otherTeacher = await login("docente-3");
const windows = await otherTeacher.json("windows");
const target = windows.find(
  (w) => Date.parse(w.startsAt) > Date.now() + 3 * 86400000,
);
const active = (await admin.json("courses")).items.find((r) => r.code === "B1");
const session = {
  instructorId: otherTeacher.user.id,
  courseId: active.id,
  startsAt: target.startsAt,
  capacity: 10,
};
const path = "theory-sessions";
assert.equal((await teacher.call(path, "POST", session)).status, 403);
for (const capacity of [1, 51]) {
  assert.equal(
    (await admin.call(path, "POST", { ...session, capacity })).status,
    422,
  );
}
assert.equal(
  (
    await admin.call(path, "POST", {
      ...session,
      startsAt: new Date(Date.parse(target.startsAt) + 60000).toISOString(),
    })
  ).status,
  422,
);
const published = await admin.json(path, "POST", session);
assert.ok((await admin.json(path)).some((r) => r.id === published.id));
const change = {
  startsAt: new Date(Date.parse(target.startsAt) + 3600000).toISOString(),
  endsAt: target.endsAt,
};
assert.equal(
  (await otherTeacher.call("windows/" + target.id, "PATCH", change)).status,
  409,
);
assert.equal(
  (await teacher.call("windows/" + target.id, "PATCH", change)).status,
  403,
);
await admin.json(path + "/" + published.id, "DELETE");
await otherTeacher.json("windows/" + target.id, "PATCH", change);
await otherTeacher.json("windows/" + target.id, "PATCH", {
  startsAt: target.startsAt,
  endsAt: target.endsAt,
});
const blockData = {
  vehicleId: vehicle.id,
  startsAt: target.startsAt,
  endsAt: target.endsAt,
  reason: "Ensayo",
};
const carBlock = await admin.json("blocks", "POST", blockData);
assert.ok((await admin.json("blocks")).some((r) => r.id === carBlock.id));
await admin.json("blocks/" + carBlock.id, "DELETE");
assert.equal(
  (await admin.call("blocks", "POST", { ...blockData, reason: "" })).status,
  422,
);
const timeQuery = new URLSearchParams({
  from: new Date(Date.now() - 86400000).toISOString(),
  to: new Date(Date.now() + 10 * 86400000).toISOString(),
});
const records = await admin.json("audit?" + timeQuery);
assert.ok(records.length);
timeQuery.set("instructorId", teacher.user.id);
timeQuery.set("vehicleId", vehicle.id);
timeQuery.set("status", "BOOKED");
assert.equal((await admin.json("agenda?" + timeQuery)).length, 0);
assert.equal((await admin.call("users?page=-1")).status, 422);
assert.equal((await admin.call("notifications?size=x")).status, 422);
assert.equal(
  (await admin.call("users/" + learner.id, "PATCH", { role: "ADMIN" })).status,
  422,
);
await admin.json("users/" + learner.id, "PATCH", {
  displayName: "Ensayo de actualización",
  enabled: false,
});
assert.equal((await admin.json("users/" + learner.id)).enabled, false);
const refresh = await student.auth("refresh");
assert.equal(refresh.status, 200);
assert.equal((await student.auth("logout")).status, 204);
assert.equal((await student.auth("refresh")).status, 401);
assert.equal(
  (
    await student.auth("login", {
      email: "demo@example.invalid",
      password: "invalid",
    })
  ).status,
  401,
);
console.log(
  "Autorización de jornadas, teoría, límites, filtros y rotación de sesión verificados.",
);
