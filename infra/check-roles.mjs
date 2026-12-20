// Read authorization and session isolation on a freshly seeded local demo.
import { login, origin } from "./api-test-client.mjs";
import assert from "node:assert/strict";
assert.ok(
  ["https://127.0.0.1:18446", "https://localhost:18443"].includes(origin),
);
const accounts = ["admin", "alumno-7", "alumno-1", "docente-2", "docente-1"];
const actors = [];
let checked = 0;
async function check(path, codes) {
  for (const [i, actor] of actors.entries()) {
    const response = await actor.call(path);
    assert.equal(
      response.status,
      codes[i],
      accounts[i] + " " + path + " HTTP " + response.status,
    );
    const body = await response.text();
    assert.doesNotMatch(
      body,
      /passwordHash|refreshDigest|accessToken|password_hash|refresh_digest/i,
    );
    if (codes[i] !== 200)
      assert.doesNotMatch(
        body,
        /studentId|displayName|comments|@example.invalid/,
      );
    checked++;
  }
}
try {
  for (const name of accounts) actors.push(await login(name));
  const [admin, owner] = actors;
  const [lesson] = (await owner.json("agenda")).filter(
    (b) => b.kind === "PRACTICE" && b.teacher === "docente 2",
  );
  assert.ok(
    lesson,
    "La prueba requiere la práctica de demostración del alumno 7",
  );
  const all = [200, 200, 200, 200, 200],
    adminOnly = [200, 403, 403, 403, 403];
  for (const path of [
    "me",
    "agenda",
    "notifications",
    "availability/instructors",
  ])
    await check(path, all);
  for (const type of ["users", "vehicles", "courses", "enrollments"]) {
    const id = (await admin.json(type)).items[0].id;
    await check(type, adminOnly);
    await check(type + "/" + id, adminOnly);
  }
  for (const path of ["windows", "blocks", "theory-sessions"])
    await check(path, [200, 403, 403, 200, 200]);
  const query = new URLSearchParams({
    from: new Date(Date.now() - 3 * 86400000).toISOString(),
    to: new Date(Date.now() + 86400000).toISOString(),
  });
  await check("reports/summary?" + query, adminOnly);
  await check("audit?" + query, adminOnly);
  await check(
    "enrollments/" + lesson.enrollmentId + "/progress",
    [200, 200, 404, 404, 404],
  );
  await check("bookings/" + lesson.id, [200, 200, 404, 200, 404]);
  const event = "events/" + lesson.eventId;
  await check(event, [200, 404, 404, 200, 404]);
  await check(event + "/roster", [200, 404, 404, 200, 404]);
  for (const actor of actors) {
    assert.equal((await actor.auth("logout")).status, 204);
    assert.equal((await actor.call("me")).status, 401);
  }
  console.log(
    checked,
    "GET verificados. Cinco accesos revocados devuelven 401.",
  );
} finally {
  for (const actor of actors) await actor.auth("logout");
}
