import assert from "node:assert/strict";
export const origin = process.env.DF_ORIGIN ?? "https://localhost:18443",
  base = origin + "/api/v1/";
export async function login(name) {
  let cookies = new Map();
  function keep(r) {
    for (const v of r.headers.getSetCookie()) {
      const str = v.split(";")[0],
        pos = str.indexOf("=");
      cookies.set(str.slice(0, pos), str.slice(pos + 1));
    }
  }
  const jar = () => Array.from(cookies, ([k, v]) => k + "=" + v).join("; ");
  async function auth(path, body = {}) {
    const csrf = await fetch(base + "auth/csrf", {
      headers: { cookie: jar() },
    });
    keep(csrf);
    const r = await fetch(base + "auth/" + path, {
      method: "POST",
      headers: {
        cookie: jar(),
        Origin: origin,
        "X-XSRF-TOKEN": (await csrf.json()).token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    keep(r);
    return r;
  }
  const r = await auth("login", {
    email: name + "@example.invalid",
    password: process.env.DF_DEMO_PASSWORD,
  });
  assert.equal(r.status, 200, "login " + name);
  const user = await r.json();
  const call = (path, method = "GET", body, headers = {}) =>
    fetch(base + path, {
      method,
      headers: {
        Authorization: "Bearer " + user.accessToken,
        "Content-Type": "application/json",
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  async function json(path, method, body, headers) {
    const r = await call(path, method, body, headers);
    assert.ok(r.ok, path + " HTTP " + r.status);
    const data = await r.json();
    return data.items &&
      !["users", "enrollments", "vehicles", "courses"].includes(
        path.split("?")[0],
      )
      ? data.items
      : data;
  }
  return { user, call, json, auth };
}
export const headers = (version) => ({
  "Idempotency-Key": crypto.randomUUID(),
  ...(version === undefined ? {} : { "If-Match": '"' + version + '"' }),
});
