import test from "node:test"
import assert from "node:assert/strict"

// Run only against the locally started production build with fake data.
const base = new URL(process.env.SMOKE_BASE || "http://127.0.0.1:3000")
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Use a loopback server for this smoke test")

const routes = [
  "/", "/landing", "/auth/login", "/auth/signup", "/billing/cancel", "/billing/success",
  "/dashboard", "/dashboard/patients", "/dashboard/settings", "/family-dashboard", "/main", "/demo"
]

for (const route of routes) {
  test(`GET ${route}: HTTP 200 and CoveMind AI page title`, async () => {
    const response = await fetch(new URL(route, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    })
    assert.equal(response.status, 200)
    const body = await response.text()
    const title = body.match(/<title>(.*?)<\/title>/s)?.[1]
    assert.ok(title, "Missing HTML title")
    assert.match(title, /CoveMind AI/)
    assert.doesNotMatch(title, /CalmPath/i)
  })
}
