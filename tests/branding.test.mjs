import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8")

test("customer surfaces and browser titles use CoveMind AI", () => {
  const surfaces = [
    "app/layout.tsx", "app/page.tsx", "app/landing/page.tsx",
    "app/auth/login/page.tsx", "app/auth/signup/page.tsx",
    "app/dashboard/layout.tsx", "app/dashboard/patients/page.tsx",
    "app/family-dashboard/page.tsx", "app/main/page.tsx", "app/billing/layout.tsx",
    "app/api/chat/route.ts", "lib/email.ts", "README-PATIENT-API.md",
  ]
  for (const path of surfaces) {
    assert.match(read(path), /CoveMind AI/, path)
    assert.doesNotMatch(read(path), /\bCalmPath(?: ?AI)?\b/, path)
  }
  assert.match(read("app/layout.tsx"), /title: "CoveMind AI - Voice-First Therapeutic Assistant"/)
  assert.match(read("app/page.tsx"), /<div>CoveMind AI<\/div>/)
  assert.doesNotMatch(read("app/page.tsx"), /CoveMind(?: AI)?, LLC/)
})

test("rebrand keeps existing integration destinations and schema names", () => {
  const cancel = read("app/billing/cancel/page.tsx")
  const success = read("app/billing/success/page.tsx")
  assert.match(cancel, /href="mailto:support@calmpathai\.com"/)
  assert.match(cancel, /href="tel:\+1-800-CALMPATH"/)
  assert.match(success, /href="mailto:support@calmpathai\.com"/)
  assert.match(cancel, /Email support/)
  assert.match(cancel, /Call support/)
  assert.match(success, /Email support/)
  assert.match(read("lib/db.ts"), /postgresql:\/\/localhost:5432\/calmpath/)
  assert.match(read("scripts/setup-db.js"), /postgresql:\/\/localhost:5432\/calmpath/)
  assert.match(read("README-PATIENT-API.md"), /CREATE DATABASE calmpath;/)
  assert.match(read("test-token-auth.js"), /https:\/\/calmpath-ai-backend\.onrender\.com/)
})

test("old name is limited to known legacy support targets and database identifiers in app source", () => {
  const scan = dir => readdirSync(new URL(`../${dir}`, import.meta.url), {withFileTypes:true}).flatMap(entry =>
    entry.isDirectory() ? scan(join(dir, entry.name)) : /\.[tj]sx?$/.test(entry.name) ? [join(dir,entry.name)] : [])
  for (const path of ["app", "lib", "components", "hooks"].flatMap(scan)) {
    const source = read(path)
      .replaceAll("mailto:support@calmpathai.com", "")
      .replaceAll("tel:+1-800-CALMPATH", "")
      .replaceAll("postgresql://localhost:5432/calmpath", "")
    assert.doesNotMatch(source, /calm[ _-]*path/i, path)
  }
})
