import assert from "node:assert/strict";
import { login } from "./api-test-client.mjs";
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
