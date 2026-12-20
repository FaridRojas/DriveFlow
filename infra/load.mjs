import { login, headers } from "./api-test-client.mjs";
import assert from "node:assert/strict";
const clients = [];
for (let i = 1; i <= 20; i++) {
  const c = await login("alumno-" + i);
  const e = (await c.json("me/enrollments")).find((e) => e.status === "ACTIVE");
  assert.ok(e);
  clients.push({ ...c, id: e.id });
}
const warmup = 60000,
  duration = 300000,
  start = performance.now(),
  read = [],
  write = [];
let conflicts = 0,
  errors = 0;
async function measure(client, index) {
  const from = new Date(Date.now() + 3 * 86400000).toISOString(),
    to = new Date(new Date(from).getTime() + 7 * 86400000).toISOString();
  const path =
    "availability?" +
    new URLSearchParams({
      from,
      to,
      kind: "PRACTICE",
      enrollmentId: client.id,
      transmission: "AUTOMATIC",
    });
  for (let round = 0; performance.now() - start < warmup + duration; round++) {
    try {
      let t = performance.now();
      const choices = await client.json(path);
      if (t - start >= warmup) read.push(performance.now() - t);
      if (round % 10 === 0 && choices.length) {
        const slot = choices[(index * 23 + round * 7) % choices.length];
        t = performance.now();
        const r = await client.call(
          "bookings",
          "POST",
          {
            kind: "PRACTICE",
            startsAt: slot.startsAt,
            enrollmentId: client.id,
            instructorId: slot.instructorId,
            vehicleId: slot.vehicleId,
          },
          headers(),
        );
        if (r.status === 409) {
          conflicts++;
        } else {
          assert.equal(r.status, 201);
          const b = await r.json();
          if (t - start >= warmup) write.push(performance.now() - t);
          await client.json(
            "bookings/" + b.id + "/cancel",
            "POST",
            { reason: "Ensayo carga" },
            headers(b.version),
          );
        }
      }
    } catch (e) {
      errors++;
      if (errors < 4) console.error(e.message);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
}
await Promise.all(clients.map(measure));
const summary = (s) => {
  s.sort((a, b) => a - b);
  return {
    requests: s.length,
    p50: s[Math.floor(s.length * 0.5)],
    p95: s[Math.floor(s.length * 0.95)],
    p99: s[Math.floor(s.length * 0.99)],
  };
};
console.log(
  JSON.stringify({
    clients: 20,
    warmupSeconds: 60,
    measurementSeconds: 300,
    reads: summary(read),
    writes: summary(write),
    conflicts,
    errors,
  }),
);
if (errors || !read.length || !write.length) process.exitCode = 1;
