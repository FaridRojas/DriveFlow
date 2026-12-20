import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { base, login, headers, origin } from "./api-test-client.mjs";
assert.equal(process.env.DF_DISPOSABLE, "testcontainers");
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const spec = JSON.parse(
  readFileSync(new URL("../openapi.yaml", import.meta.url)),
);
const names = ["admin", "alumno-7", "alumno-1", "docente-2", "docente-1"];
const actors = [];
for (const name of names) actors.push(await login(name));
const [admin, owner, , teacher] = actors;
const covered = new Map(),
  expected = new Map();
const all = [200, 200, 200, 200, 200],
  restricted = [200, 403, 403, 403, 403],
  personal = [200, 200, 404, 404, 404],
  lesson = [200, 200, 404, 200, 404];
const template = (path) =>
  "/" + path.split("?")[0].replace(/[a-f0-9-]{36}/g, "{id}");
async function check(i, method, path, status, body, h, change) {
  const op = method + " " + template(path);
  const r =
    i === 5
      ? await fetch(base + path, {
          method,
          headers: { ...h, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
      : await actors[i].call(path, method, body, h);
  const text = await r.text();
  assert.equal(
    r.status,
    status,
    (names[i] ?? "anonymous") + " " + op + " HTTP " + r.status,
  );
  assert.doesNotMatch(
    text,
    /passwordHash|refreshDigest|accessToken|password_hash|refresh_digest/i,
  );
  if (!r.ok)
    assert.doesNotMatch(
      text,
      /studentId|displayName|comments|@example.invalid/,
    );
  const tests = covered.get(op) ?? new Set();
  tests.add(i);
  covered.set(op, tests);
  const data = r.ok ? JSON.parse(text) : null;
  const key = r.headers.get("X-Request-Id");
  if (i !== 5) {
    assert.ok(key && !expected.has(key));
    expected.set(
      key,
      r.ok && change
        ? [actors[i].user.id, change[0], change[1], change[2] ?? data.id]
        : null,
    );
  }
  return data?.items ?? data;
}
async function matrix(path, codes, method = "GET", body, version, change) {
  const data = [];
  for (const i of [5, 0, 1, 2, 3, 4].sort(
    (a, b) => (codes[b] ?? 401) - (codes[a] ?? 401),
  )) {
    if (codes[i] === null) continue;
    data[i] = await check(
      i,
      method,
      path,
      codes[i] ?? 401,
      body,
      headers(version),
      change,
    );
  }
  return data;
}
for (const path of [
  "me",
  "agenda?size=100",
  "me/enrollments",
  "notifications",
  "availability/instructors",
  "ws-ticket",
]) {
  const rows = await matrix(path, all, path === "ws-ticket" ? "POST" : "GET");
  for (const [i, client] of actors.entries()) {
    if (path === "me") assert.equal(rows[i].id, client.user.id);
    if (path.startsWith("agenda") && i)
      assert.ok(
        rows[i].every(
          (r) => r[i < 3 ? "studentId" : "instructorId"] === client.user.id,
        ),
      );
    if (path === "me/enrollments" && (i === 0 || i >= 3))
      assert.deepEqual(rows[i], []);
    if (path === "notifications" && i !== 1)
      assert.ok(rows[i].every((n) => !rows[1].some((o) => n.id === o.id)));
  }
}
const day = (n) => new Date(Date.now() + 86400000 * n).toISOString();
await matrix(
  "reports/summary?" + new URLSearchParams({ from: day(-3), to: day(1) }),
  restricted,
);
await matrix("audit", restricted);
const created = {};
async function catalog(type, body, patch) {
  await matrix(type, restricted);
  const [record] = await matrix(type, restricted, "POST", body, undefined, [
    "CREATED",
    type,
  ]);
  created[type] = record.id;
  const path = type + "/" + record.id;
  await matrix(path, restricted);
  if (patch)
    await matrix(path, restricted, "PATCH", patch, undefined, [
      "UPDATED",
      type,
    ]);
}
await catalog(
  "users",
  {
    displayName: "Prueba",
    email: "disabled@example.invalid",
    role: "STUDENT",
    password: crypto.randomUUID(),
  },
  { displayName: "Prueba de baja" },
);
await catalog(
  "vehicles",
  { plate: "TST456", model: "Prueba", odometerKm: 90, transmission: "MANUAL" },
  { odometerKm: 99 },
);
await catalog(
  "courses",
  { code: "TMP", name: "Curso", practiceHours: 5, theoryHours: 0, feeCop: 200 },
  { feeCop: 300 },
);
await catalog("enrollments", {
  studentId: created.users,
  courseId: created.courses,
});
const past = (await owner.json("agenda")).find(
  (b) =>
    b.instructorId === teacher.user.id &&
    b.status === "BOOKED" &&
    b.kind === "PRACTICE" &&
    Date.parse(b.endsAt) < Date.now(),
);
assert.ok(past);
const eid = past.enrollmentId;
for (const user of [owner, teacher]) {
  const url = "users/" + user.user.id;
  await check(0, "PATCH", url, 409, { enabled: false });
  await check(0, "PATCH", url, 422, { enabled: "false" });
  assert.equal((await admin.json(url)).enabled, true);
  assert.equal((await user.json("me")).id, user.user.id);
}
await matrix("enrollments/" + eid + "/progress", personal);
const query = (enrollmentId) =>
  "availability?" +
  new URLSearchParams({
    enrollmentId,
    instructorId: teacher.user.id,
    kind: "PRACTICE",
    from: day(14),
    to: day(16),
  });
const [slots] = await matrix(query(eid), personal);
const pick = (s) => ({
  enrollmentId: eid,
  kind: "PRACTICE",
  startsAt: s.startsAt,
  vehicleId: s.vehicleId,
  instructorId: s.instructorId,
});
const first = pick(slots[0]),
  next = pick(slots.find((r) => r.startsAt !== first.startsAt));
const disabled = "users/" + created.users;
await check(0, "PATCH", disabled, 200, { enabled: false }, undefined, [
  "UPDATED",
  "users",
]);
assert.deepEqual(await admin.json(query(created.enrollments)), []);
await check(
  0,
  "POST",
  "bookings",
  409,
  { ...first, enrollmentId: created.enrollments },
  headers(),
);
await matrix(
  "enrollments/" + created.enrollments,
  restricted,
  "PATCH",
  { status: "WITHDRAWN" },
  undefined,
  ["UPDATED", "enrollments"],
);
for (const i of [1, 0]) {
  const codes = [null, null, 404, 404, 404];
  codes[i] = 201;
  const original = (
    await matrix("bookings", codes, "POST", first, undefined, [
      "BOOKED",
      "booking",
    ])
  )[i];
  const reason = "Prueba de titularidad";
  codes[3] = 403;
  const moved = (
    await matrix(
      "bookings/" + original.id + "/move",
      codes,
      "POST",
      { reason, destination: next },
      original.version,
      ["MOVED", "booking"],
    )
  )[i];
  codes[i] = 200;
  await matrix(
    "bookings/" + moved.id + "/cancel",
    codes,
    "POST",
    { reason },
    moved.version,
    ["CANCELLED", "booking"],
  );
}
const booking = "bookings/" + past.id,
  event = "events/" + past.eventId;
await matrix(booking, lesson);
for (const url of [event, event + "/roster"])
  await matrix(url, [200, 404, 404, 200, 404]);
const marks = [
  {
    bookingId: past.id,
    present: true,
    comments: "Valida los espejos.",
    scores: { PARKING: 3, SIGNALS: 4, CONTROL: 4, SLOPES: 4, OBSERVATION: 5 },
  },
];
await matrix(
  event + "/close",
  [403, 403, 403, 200, 404],
  "POST",
  { marks },
  past.eventVersion,
  ["CLOSED", "event", past.eventId],
);
await matrix(booking + "/evaluation", lesson);
await matrix(
  booking + "/review",
  [403, 200, 404, 403, 404],
  "POST",
  { stars: 4, comment: "Revisión" },
  undefined,
  ["REVIEW", "booking", past.id],
);
await matrix(booking + "/review", lesson);
const notice = (await owner.json("notifications")).find((n) => !n.readAt);
const inbox = "notifications/" + notice.id;
await matrix(inbox, [404, 200, 404, 404, 404], "PATCH", {}, undefined, [
  "READ",
  "notification",
]);
await check(1, "PATCH", inbox, 200, {});
const date = day(35).slice(0, 10),
  at = (h) => date + "T" + h + ":00:00-05:00";
const shift = {
    instructorId: teacher.user.id,
    startsAt: at(10),
    endsAt: at(15),
  },
  reason = "Ensayo";
const courseId = (await admin.json("courses")).items.find(
  (c) => c.code === "B1",
).id;
for (const i of [3, 0]) {
  const codes = [null, 403, 403, null, 403];
  codes[i] = 200;
  async function insert(type, data, allow = codes) {
    const rows = await matrix(type, allow, "POST", data, undefined, [
      "CREATED",
      type,
    ]);
    const id = rows[allow.indexOf(200)].id;
    const lists = await matrix(type, [200, 403, 403, 200, 200]);
    for (const who of [0, 3, 4]) {
      for (let page = 1; lists[who].length === 50 * page; page++)
        lists[who].push(...(await actors[who].json(type + "?page=" + page)));
      assert.equal(
        lists[who].some((x) => x.id === id),
        who === 0 || (who === 3 && !!data.instructorId),
      );
    }
    return type + "/" + id;
  }
  const remove = (url, allow = codes) =>
    matrix(url, allow, "DELETE", undefined, undefined, [
      "REMOVED",
      url.split("/")[0],
      url.split("/")[1],
    ]);
  const w = await insert("windows", shift);
  await matrix(w, codes, "PATCH", { ...shift, endsAt: at(16) }, undefined, [
    "UPDATED",
    "windows",
  ]);
  await remove(await insert("blocks", { ...shift, reason }));
  if (i === 0) {
    await remove(
      await insert(
        "blocks",
        {
          vehicleId: created.vehicles,
          startsAt: at(11),
          endsAt: at(12),
          reason,
        },
        restricted,
      ),
      restricted,
    );
    await remove(
      await insert(
        "theory-sessions",
        {
          instructorId: teacher.user.id,
          courseId,
          startsAt: at(12),
          capacity: 2,
        },
        restricted,
      ),
      restricted,
    );
  }
  await remove(w);
}
const paths = Object.entries(spec.paths).flatMap(([url, methods]) =>
  Object.keys(methods).map((m) => m.toUpperCase() + " " + url),
);
for (const op of paths.filter((op) => !op.includes("/auth/")))
  assert.equal(covered.get(op)?.size, 6, op);
const logs = [];
for (let page = 0; ; page++) {
  const rows = await admin.json("audit?size=100&page=" + page);
  logs.push(...rows);
  if (rows.length < 100) break;
}
let count = 0;
for (const [key, wanted] of expected) {
  const actual = logs
    .filter((r) => r.requestId === key)
    .map((r) => [r.actorId, r.action, r.objectType, r.objectId]);
  assert.deepEqual(actual, wanted ? [wanted] : []);
  if (wanted) count++;
}
for (const client of actors) {
  assert.equal((await client.auth("refresh")).status, 200);
  assert.equal((await client.auth("logout")).status, 204);
  assert.equal((await client.call("me")).status, 401);
}
console.log(
  "Permissions",
  paths.length,
  "operations",
  covered.size,
  "protected x 6 identities.",
  expected.size,
  "authenticated requests,",
  count,
  "commands reconciled.",
);
