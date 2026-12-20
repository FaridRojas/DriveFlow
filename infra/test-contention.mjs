import assert from "node:assert/strict";
import { login, headers } from "./api-test-client.mjs";
const clients = [];
for (let i = 1; i <= 20; i++) {
  const c = await login("alumno-" + i);
  const [e] = await c.json("me/enrollments");
  clients.push({ ...c, enrollment: e.id });
}
const now = Date.now(),
  from = new Date(now + 86400000).toISOString(),
  to = new Date(now + 7 * 86400000).toISOString();
for (let run = 1; run <= 10; run++) {
  for (const kind of ["PRACTICE", "THEORY"]) {
    const q = new URLSearchParams({
      enrollmentId: clients[0].enrollment,
      kind,
      from,
      to,
    });
    if (kind === "PRACTICE") q.set("transmission", "AUTOMATIC");
    const offers = await clients[0].json("availability?" + q),
      slot = offers[kind === "THEORY" ? 0 : run];
    assert.ok(slot);
    let release;
    const barrier = new Promise((r) => (release = r));
    const tasks = clients.map(async (c) => {
      const body = {
        kind,
        enrollmentId: c.enrollment,
        ...(kind === "THEORY"
          ? { eventId: slot.eventId }
          : {
              startsAt: slot.startsAt,
              instructorId: slot.instructorId,
              vehicleId: slot.vehicleId,
            }),
      };
      await barrier;
      return c.call("bookings", "POST", body, headers());
    });
    release();
    const responses = await Promise.all(tasks);
    assert.equal(responses.filter((r) => r.status === 409).length, 19);
    assert.equal(responses.filter((r) => r.status === 201).length, 1);
    const winner = responses.findIndex((r) => r.status === 201),
      r = await responses[winner].json();
    await clients[winner].json(
      "bookings/" + r.id + "/cancel",
      "POST",
      { reason: "Reinicio del ensayo" },
      headers(r.version),
    );
  }
  console.log(
    "Lote",
    run,
    "de 10: práctica y teoría, 1 alta + 19 conflictos por modalidad.",
  );
}
