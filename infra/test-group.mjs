import assert from "node:assert/strict";
import { login, headers } from "./api-test-client.mjs";
const admin = await login("admin");
const student = await login("alumno-1");
const instructor = await login("docente-1");
const other = await login("docente-2");
const path = "events/10000000-0000-4000-8000-000000001000";
const event = await instructor.json(path);
const roster = await instructor.json(path + "/roster");
assert.equal(roster.length, 10);
for (const client of [other, student]) {
  for (const sub of ["", "/roster"])
    assert.equal((await client.call(path + sub)).status, 404);
}
const params = new URLSearchParams({
  from: "2020-01-08T00:00:00-05:00",
  to: "2020-01-09T00:00:00-05:00",
});
const report = "reports/summary?" + params;
assert.equal((await student.call(report)).status, 403);
assert.equal((await admin.json(report)).taught, 0);
const marks = roster.map((r, i) => ({ bookingId: r.id, present: i > 0 }));
const close = (client, rows, h = headers(event.version)) =>
  client.call(path + "/close", "POST", { marks: rows }, h);
assert.equal((await close(other, marks)).status, 404);
assert.equal(
  (await close(instructor, [...marks.slice(1), marks[1]])).status,
  422,
);
assert.equal(
  (
    await close(instructor, [
      { ...marks[0], comments: "No se admite" },
      ...marks.slice(1),
    ])
  ).status,
  422,
);
assert.ok(
  (await instructor.json(path + "/roster")).every((r) => r.status === "BOOKED"),
);
const once = headers(event.version);
assert.equal((await close(instructor, marks, once)).status, 200);
assert.equal((await close(instructor, marks, once)).status, 200);
assert.equal((await close(instructor, marks)).status, 412);
const result = await admin.json(report);
assert.equal(result.taught, 1);
assert.equal(Number(result.occupancy), 0.5);
assert.equal(Number(result.absence), 0.1);
const updated = await instructor.json(path + "/roster");
assert.equal(updated.filter((r) => r.status === "ATTENDED").length, 9);
assert.equal(updated.filter((r) => r.status === "ABSENT").length, 1);
assert.equal(
  (
    await admin.json(
      "audit?" +
        new URLSearchParams({
          from: new Date(Date.now() - 86400000).toISOString(),
          to: new Date(Date.now() + 86400000).toISOString(),
        }),
    )
  ).filter((r) => r.objectId === event.id && r.action === "CLOSED").length,
  1,
);
console.log(
  "Teoría con 10 alumnos. Cierre único, 1 clase, 50 % de ocupación, 10 % de ausentismo.",
);
