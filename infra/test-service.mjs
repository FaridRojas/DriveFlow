import assert from "node:assert/strict";
import { login, headers } from "./api-test-client.mjs";
const [a, b, teacher, admin] = await Promise.all(
  ["alumno-1", "alumno-5", "docente-1", "admin"].map(login),
);
assert.equal((await a.call("users")).status, 403);
const [en] = await a.json("me/enrollments"),
  [other] = await b.json("me/enrollments");
assert.equal((await b.call("enrollments/" + en.id + "/progress")).status, 404);
const from = new Date(Date.now() + 86400000),
  to = new Date(+from + 6 * 86400000);
const slots = (c, id, kind) =>
  c.json(
    "availability?" +
      new URLSearchParams({
        from: from.toISOString(),
        to: to.toISOString(),
        enrollmentId: id,
        kind,
      }),
  );
const [theory] = await slots(a, en.id, "THEORY");
assert.ok(theory);
const result = await Promise.all(
  [
    [a, en],
    [b, other],
  ].map(([client, mat]) =>
    client.call(
      "bookings",
      "POST",
      { enrollmentId: mat.id, kind: "THEORY", eventId: theory.eventId },
      headers(),
    ),
  ),
);
assert.deepEqual(result.map((r) => r.status).sort(), [201, 409]);
let winner = result[0].status === 201 ? a : b;
const booking = await result.find((r) => r.status === 201).json();
await winner.json(
  "bookings/" + booking.id + "/cancel",
  "POST",
  { reason: "Fin de ensayo" },
  headers(booking.version),
);
console.log("Última plaza teórica y liberación verificadas.");
const options = await slots(a, en.id, "PRACTICE");
const choice = (o) => ({
  enrollmentId: en.id,
  kind: "PRACTICE",
  startsAt: o.startsAt,
  instructorId: o.instructorId,
  vehicleId: o.vehicleId,
});
const reserved = await a.json(
  "bookings",
  "POST",
  choice(options[0]),
  headers(),
);
const preview = await a.json(
  "availability?" +
    new URLSearchParams({
      enrollmentId: en.id,
      kind: "PRACTICE",
      from: from.toISOString(),
      to: to.toISOString(),
      replacingBookingId: reserved.id,
      instructorId: options[0].instructorId,
      transmission: options[0].transmission,
    }),
);
assert.ok(preview.some((row) => row.startsAt === reserved.startsAt));
assert.equal((await a.json("bookings/" + reserved.id)).status, "BOOKED");
assert.equal(
  (
    await a.call(
      "bookings/" + reserved.id + "/cancel",
      "POST",
      { reason: "Versión anterior" },
      headers(10),
    )
  ).status,
  412,
);
assert.equal(
  (
    await a.call(
      "bookings/" + reserved.id + "/cancel",
      "POST",
      { reason: "" },
      headers(reserved.version),
    )
  ).status,
  422,
);
assert.equal(
  (
    await a.call(
      "bookings",
      "POST",
      { kind: "PRACTICE", enrollmentId: en.id },
      headers(),
    )
  ).status,
  422,
);
const competitor = await b.json(
  "bookings",
  "POST",
  {
    ...choice(options.find((r) => r.startsAt !== options[0].startsAt)),
    enrollmentId: other.id,
  },
  headers(),
);
const occupied = options.find(
  (r) =>
    r.startsAt === competitor.startsAt &&
    r.instructorId === competitor.instructorId &&
    r.model === competitor.model,
);
assert.ok(occupied);
const move = (dest) =>
  a.call(
    "bookings/" + reserved.id + "/move",
    "POST",
    { reason: "Cambio de práctica", destination: choice(dest) },
    headers(reserved.version),
  );
assert.equal((await move(occupied)).status, 409);
assert.equal((await a.json("bookings/" + reserved.id)).status, "BOOKED");
const open = (await slots(a, en.id, "PRACTICE"))[0];
const moved = await move(open);
assert.equal(moved.status, 201);
for (const [c, r] of [
  [b, competitor],
  [a, await moved.json()],
])
  await c.json(
    "bookings/" + r.id + "/cancel",
    "POST",
    { reason: "Fin de ensayo" },
    headers(r.version),
  );
console.log(
  "Reprogramación fallida conserva original, reprogramación válida y bajas verificadas.",
);
const past = (await teacher.json("agenda")).find(
  (r) =>
    r.status === "BOOKED" &&
    r.kind === "PRACTICE" &&
    new Date(r.endsAt) < new Date() &&
    r.studentId === a.user.id,
);
if (past) {
  const progress = () =>
    a
      .json("enrollments/" + en.id + "/progress")
      .then((h) => h.find((x) => x.kind === "PRACTICE"));
  const before = await progress();
  assert.equal(
    (
      await teacher.call(
        "events/" + past.eventId + "/close",
        "POST",
        { marks: [] },
        headers(past.eventVersion),
      )
    ).status,
    422,
  );
  const marks = [
    {
      bookingId: past.id,
      present: true,
      comments: "Buen control. Practicar estacionamiento.",
      scores: { PARKING: 3, SIGNALS: 4, CONTROL: 4, SLOPES: 4, OBSERVATION: 5 },
    },
  ];
  await teacher.json(
    "events/" + past.eventId + "/close",
    "POST",
    { marks },
    headers(past.eventVersion),
  );
  assert.equal((await progress()).completed, Number(before.completed) + 1);
  assert.equal(
    (await a.json("bookings/" + past.id + "/evaluation")).scores.length,
    5,
  );
  assert.equal(
    (await b.call("bookings/" + past.id + "/evaluation")).status,
    404,
  );
  await a.json("bookings/" + past.id + "/review", "POST", {
    stars: 4,
    comment: "Sesión de demostración",
  });
  console.log(
    "Cierre, cinco notas, progreso, reseña y privacidad verificados.",
  );
}
const [notice] = await a.json("notifications");
await a.json("notifications/" + notice.id, "PATCH");
assert.ok(
  (await a.json("notifications")).find((n) => n.id === notice.id).readAt,
);
assert.ok((await admin.json("audit")).length);
const summary = await admin.json(
  "reports/summary?" +
    new URLSearchParams({
      from: new Date(Date.now() - 86400000).toISOString(),
      to: to.toISOString(),
    }),
);
assert.ok("absence" in summary);
await a.auth("logout");
assert.equal((await a.call("me")).status, 401);
console.log("Buzón persistente, informes, auditoría y revocación verificados.");
