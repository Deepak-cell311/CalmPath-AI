import test from "node:test"
import assert from "node:assert/strict"
import { createServer } from "node:http"
import { createHmac } from "node:crypto"
import { verifySignedSession, loadScopedDashboard, listScopedResources, deleteScopedResource } from "../lib/scoped-session.ts"

const payload = Buffer.from(JSON.stringify({ sub: "fictional-test-user", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")
const token = "v1." + payload + "." + createHmac("sha256", "fictional-test-secret-only").update("calmpath-v1." + payload).digest("base64url")

async function withServer(respond, run) {
  const seen = []
  const server = createServer((req, res) => {
    seen.push({ method: req.method, url: req.url, authorization: req.headers.authorization, cookie: req.headers.cookie })
    const [status, body] = req.headers.authorization !== `Bearer ${token}` ? [401, { error: "test rejected token" }] : respond(req)
    res.statusCode = status
    if (status === 204) return res.end()
    res.setHeader("content-type", "application/json")
    res.end(JSON.stringify(body))
  })
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const data = new Map([["authToken", token], ["user", "fictional-test-cache"], ["other", "retained"]])
  let relogins = 0
  const options = {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    storage: { getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k) },
    onSessionExpired: () => relogins++,
  }
  try {
    await run({ options, seen, data, relogins: () => relogins })
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
}

test("opaque signed session reaches backend; no legacy token decoding", async () => {
  await withServer(() => [200, { id: "fictional", accountType: "Facility Staff" }], async ({ options, seen }) => {
    assert.equal((await verifySignedSession(options)).id, "fictional")
    assert.deepEqual(seen, [{ method: "GET", url: "/api/auth/user-token", authorization: `Bearer ${token}`, cookie: undefined }])
  })
})

test("dashboard uses only signed server-scoped patient list, counts OK/good patients with no query IDs", async () => {
  await withServer(() => [200, [{ id: 1, status: "ok" }, { id: 2, status: "good" }, { id: 3, status: "offline" }]], async ({ options, seen }) => {
    const data = await loadScopedDashboard(options)
    assert.equal(data.totalPatients, 3)
    assert.equal(data.positiveStatusPatients, 2)
    assert.deepEqual(seen, [{ method: "GET", url: "/api/patients", authorization: `Bearer ${token}`, cookie: undefined }])
  })
})

test("401 clears stale session only and triggers re-login without consuming error body", async () => {
  await withServer(() => [401, { error: "not an array" }], async ({ options, data, relogins }) => {
    await assert.rejects(loadScopedDashboard(options), { status: 401 })
    assert.equal(data.has("authToken"), false)
    assert.equal(data.has("user"), false)
    assert.equal(data.get("other"), "retained")
    assert.equal(relogins(), 1)
  })
})

test("403 and malformed successful list fail safely, do not log out valid account", async () => {
  for (const [status, body, expected] of [[403, { error: "forbidden" }, 403], [200, { error: "not list" }, 502]]) {
    await withServer(() => [status, body], async ({ options, data, relogins }) => {
      await assert.rejects(loadScopedDashboard(options), { status: expected })
      assert.equal(data.get("authToken"), token)
      assert.equal(relogins(), 0)
    })
  }
})

test("reminder and medication deletes include signed bearer and accept 204/JSON success", async () => {
  await withServer(req => req.url.startsWith("/api/reminders") ? [204] : [200, { message: "deleted" }], async ({ options, seen }) => {
    await deleteScopedResource(options, "reminders", 17)
    await deleteScopedResource(options, "medications", 19)
    assert.deepEqual(seen.map(x => [x.method, x.url, x.authorization]), [
      ["DELETE", "/api/reminders/17", `Bearer ${token}`],
      ["DELETE", "/api/medications/19", `Bearer ${token}`],
    ])
  })
})

test("denied delete does not report success or trigger session expiry", async () => {
  await withServer(() => [404, { error: "missing" }], async ({ options, data, relogins }) => {
    await assert.rejects(deleteScopedResource(options, "reminders", 42), { status: 404 })
    assert.equal(data.get("authToken"), token)
    assert.equal(relogins(), 0)
  })
})

test("delete rejects invalid IDs before any network request", async () => {
  await withServer(() => [204], async ({ options, seen }) => {
    for (const id of [0, -1, 1.2, 2147483648, "1?userId=foreign"]) {
      await assert.rejects(deleteScopedResource(options, "reminders", id), { status: 400 })
    }
    assert.equal(seen.length, 0)
  })
})

test("missing token causes re-login without anonymous requests", async () => {
  await withServer(() => [204], async ({ options, seen, data, relogins }) => {
    data.delete("authToken")
    await assert.rejects(verifySignedSession(options), { status: 401 })
    assert.equal(seen.length, 0)
    assert.equal(relogins(), 1)
  })
})

test("old 401 does not erase a newly logged-in session", async () => {
  let dataRef
  await withServer(() => { dataRef.set("authToken", "new-token"); return [401, {}] }, async ({ options, data, relogins }) => {
    dataRef = data
    await assert.rejects(deleteScopedResource(options, "medications", 9), { status: 401 })
    assert.equal(data.get("authToken"), "new-token")
    assert.equal(relogins(), 0)
  })
})

test("family reminder and medication lists send signed bearer for server-verified patient id", async () => {
  await withServer(() => [200, [{ id: 4 }]], async ({ options, seen }) => {
    assert.deepEqual(await listScopedResources(options, "reminders", 8), [{ id: 4 }])
    assert.deepEqual(await listScopedResources(options, "medications", 8), [{ id: 4 }])
    assert.deepEqual(seen.map(x => [x.method, x.url, x.authorization]), [
      ["GET", "/api/patients/8/reminders", `Bearer ${token}`],
      ["GET", "/api/patients/8/medications", `Bearer ${token}`],
    ])
  })
})
