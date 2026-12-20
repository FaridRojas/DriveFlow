import assert from "node:assert/strict";
import { once } from "node:events";
import { login, origin } from "./api-test-client.mjs";
const [student, admin] = await Promise.all(["alumno-6", "admin"].map(login));
const { ticket } = await student.json("ws-ticket", "POST", {});
const connect = async () => {
  const ws = new WebSocket(origin.replace(/^http/, "ws") + "/ws");
  await once(ws, "open", { signal: AbortSignal.timeout(5000) });
  return ws;
};
const listen = (ws, evt, ms = 5000) =>
  once(ws, evt, { signal: AbortSignal.timeout(ms) });
const ws = await connect(),
  ready = listen(ws, "message");
ws.send(ticket);
assert.equal((await ready)[0].data, "ready");
const invalid = await connect(),
  rejected = listen(invalid, "close");
invalid.send(ticket);
assert.equal((await rejected)[0].code, 1008);
const event = listen(ws, "message"),
  start = performance.now();
await admin.json("courses", "POST", {
  code: "LIVE-" + crypto.randomUUID().slice(0, 8),
  name: "Ensayo canal",
  practiceHours: 1,
  theoryHours: 0,
  feeCop: 0,
});
assert.equal((await event)[0].data, "agenda.changed");
const elapsed = performance.now() - start;
assert.ok(elapsed < 3000);
const closed = listen(ws, "close", 6000);
await student.auth("logout");
await closed;
console.log(
  "Ticket único, invalidación tras commit en " +
    Math.round(elapsed) +
    " ms y cierre por revocación.",
);
