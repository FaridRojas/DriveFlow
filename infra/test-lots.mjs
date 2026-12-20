// Extended RNF02. Use only on a disposable historical demo with the standard seed.
import { login, headers } from "./api-test-client.mjs";
import assert from "node:assert/strict";
const admin = await login("admin");
const teacher = await login("docente-1");
const course = (await admin.json("courses?size=100")).items.find(
  (c) => c.code === "B1",
);
const students = [];
for (let i = 1; i <= 20; i++) {
  const c = await login("alumno-" + i);
  const [e] = await c.json("me/enrollments");
  students.push({ c, id: e.id });
}
const learner = await admin.json("users", "POST", {
  displayName: "Prueba cupo",
  email: crypto.randomUUID() + "@example.invalid",
  password: crypto.randomUUID(),
  role: "STUDENT",
});
const extra = await admin.json("enrollments", "POST", {
  studentId: learner.id,
  courseId: course.id,
});
async function race(payload) {
  const replies = await Promise.all(
    students.map(({ c, id }) =>
      c.call("bookings", "POST", { ...payload, enrollmentId: id }, headers()),
    ),
  );
  assert.equal(replies.filter((r) => r.status === 409).length, 19);
  assert.equal(replies.filter((r) => r.status === 201).length, 1);
  return replies.find((r) => r.ok).json();
}
const cancel = (b) =>
  admin.json(
    "bookings/" + b.id + "/cancel",
    "POST",
    { reason: "Final de lote" },
    headers(b.version),
  );
for (let n = 0; n < 10; n++) {
  const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Bogota",
  }).format(new Date(Date.now() + (11 + n) * 86400000));
  const start = day + "T10:00:00-05:00";
  const event = await admin.json("theory-sessions", "POST", {
    courseId: course.id,
    instructorId: teacher.user.id,
    startsAt: start,
    capacity: 2,
  });
  const theory = { kind: "THEORY", eventId: event.id };
  const initial = await admin.json(
    "bookings",
    "POST",
    { ...theory, enrollmentId: extra.id },
    headers(),
  );
  const seat = await race(theory);
  const roster = await teacher.json("events/" + event.id + "/roster");
  assert.equal(roster.length, 2);
  await cancel(seat);
  await cancel(initial);
  await admin.json("theory-sessions/" + event.id, "DELETE");
  const q = new URLSearchParams({
    kind: "PRACTICE",
    from: day + "T11:00:00-05:00",
    to: day + "T14:00:00-05:00",
    enrollmentId: students[0].id,
    transmission: "AUTOMATIC",
  });
  const [{ startsAt, instructorId, vehicleId }] = await students[0].c.json(
    "availability?" + q,
  );
  const practice = await race({
    kind: "PRACTICE",
    startsAt,
    instructorId,
    vehicleId,
  });
  await cancel(practice);
  console.log(day, event.id, "theory 1/19, practice 1/19");
}
await admin.json("enrollments/" + extra.id, "PATCH", { status: "WITHDRAWN" });
await admin.json("users/" + learner.id, "PATCH", { enabled: false });
for (const { c } of students) await c.auth("logout");
await teacher.auth("logout");
await admin.auth("logout");
