// Historical Windows cluster only. Insert two finished time slots, then use the real HTTP closure flow.
import { execFileSync } from "node:child_process";
import { login, headers, origin } from "./api-test-client.mjs";
import assert from "node:assert/strict";
assert.equal(origin, "https://localhost:18443");
const admin = await login("admin"),
  teacher = await login("docente-3"),
  student = await login("alumno-12");
const token = crypto.randomUUID().slice(0, 7);
const course = await admin.json("courses", "POST", {
  code: "F-" + token,
  name: "ZZ Cierre " + token,
  practiceHours: 1,
  theoryHours: 1,
  feeCop: 100,
});
const en = await admin.json("enrollments", "POST", {
  studentId: student.user.id,
  courseId: course.id,
});
for (const id of [teacher.user.id, en.id]) assert.match(id, /^[a-f0-9-]{36}$/);
const sql = `
begin;
with stamp as (select coalesce(min(starts_at),timestamptz '2021-01-01 08:00-05')-interval '1 day' d from calendar_event),
lessons as (
 insert into calendar_event(kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,capacity,created_by)
 select k,e.course_id,'${teacher.user.id}',case when i=1 then (select id from vehicle where plate='DEMO02') end,d+i*interval '1 hour',d+(i+1)*interval '1 hour',2-i,'${teacher.user.id}'
 from enrollment e cross join stamp cross join (values (0,'THEORY'),(1,'PRACTICE')) s(i,k)
 where e.id='${en.id}' returning *
)
insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
 select l.id,e.id,e.student_id,e.course_id,l.starts_at,l.ends_at,l.capacity,1,l.created_by
 from lessons l join enrollment e using(course_id) returning event_id;
commit;`;
const ids = execFileSync(
  "psql.exe",
  [
    "-XAtq",
    "-h",
    "127.0.0.1",
    "-p",
    "55439",
    "-U",
    "driveflow",
    "-d",
    "driveflow",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    sql,
  ],
  {
    encoding: "utf8",
    env: { ...process.env, PGPASSWORD: process.env.DF_PASSWORD },
  },
)
  .trim()
  .split(/\s+/);
assert.equal(ids.length, 2);
for (const [i, id] of ids.entries()) {
  const path = "events/" + id;
  const event = await teacher.json(path);
  const [b] = await teacher.json(path + "/roster");
  const mark = { bookingId: b.id, present: true };
  if (event.kind === "PRACTICE")
    Object.assign(mark, {
      comments: "Aprobación sintética",
      scores: { PARKING: 4, SIGNALS: 4, SLOPES: 4, CONTROL: 4, OBSERVATION: 4 },
    });
  await teacher.json(
    path + "/close",
    "POST",
    { marks: [mark] },
    headers(event.version),
  );
  const status = (await admin.json("enrollments/" + en.id)).status;
  assert.equal(status, i === 0 ? "ACTIVE" : "COMPLETED");
  console.log(event.kind, status);
}
const hours = await student.json("enrollments/" + en.id + "/progress");
assert.equal(hours.length, 2);
assert.ok(
  hours.every(
    (h) =>
      Number(h.completed) === 1 &&
      Number(h.reserved) === 0 &&
      Number(h.available) === 0,
  ),
);
for (const client of [student, admin, teacher]) await client.auth("logout");
