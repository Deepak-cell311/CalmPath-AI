# CoveMind AI — frontend rebrand and signed-session compatibility

## What changed

The application's display name changes from CalmPath AI to **CoveMind AI**. This candidate combines presentation rebranding with a focused compatibility repair for the signed backend sessions; no claim is made about clinical validation, corporate registration, or trademark availability. The originally reviewed rebrand (PR #1, head `c7ec7d6f43eed0b1725d1fd3a4a80fe626b256ea`) is reapplied cleanly on `83725020e9b3e57c5914a45e58ce14fe287cd698`, the current security-patched main with merged README. Its old Vercel check failed before the separate Next.js security update; do not redeploy that stale build. Main already contains Next.js 15.5.31 and the owner renamed the frontend repo to `Deepak-cell311/CoveMind`.

| Area | Change |
| --- | --- |
| Public landing pages (`app/page.tsx`, `app/landing/page.tsx`) | Header, explanation, voice assistant reference, footer and internal component name |
| Authentication (`app/auth/login/page.tsx`, `app/auth/signup/page.tsx`) | Sign-up and login brand headings, invitation link text |
| Facility and family dashboards (`app/dashboard/layout.tsx`, `app/dashboard/patients/page.tsx`, `app/family-dashboard/page.tsx`) | Dashboard headings and patient invitation wording |
| Conversation screen (`app/main/page.tsx`) | Header and assistant message label |
| Browser metadata (`app/layout.tsx`, `app/billing/layout.tsx`, `app/billing/cancel/page.tsx`, `app/billing/success/page.tsx`) | Root title and billing title/description |
| Chat API (`app/api/chat/route.ts`) | Assistant persona name only; no model, system behavior or endpoint change |
| Email templates (`lib/email.ts`) | Welcome/invitation subject, HTML and plain-text brand wording; no delivery was attempted |
| API documentation (`README-PATIENT-API.md`) | Brand name in prose; original database setup commands retained |
| Main README | Preserve comprehensive setup/security guide; update new frontend slug and verified merged backend PR status |
| Protected-page guard (`hooks/use-auth-redirect.ts`, `lib/auth.ts`) | Treat token as opaque; remove retired base64 JSON decoding and touched token-prefix logs; verify on backend before unlocking page |
| Scoped session helper (`lib/scoped-session.ts`) | Signed Bearer GET/DELETE, no cookie fallback or identity query, validate resource IDs, check status before parsing, 401 removes stale token/user and re-login; late 401 cannot invalidate a fresh login |
| Facility overview (`app/dashboard/page.tsx`) | Server-scoped patient-only list and recorded patient status count; no unsafe global analytics or facility-members requests; failed refresh hides records and marks counts unavailable |
| Patient management (`app/dashboard/patients/page.tsx`, `hooks/usePatients.ts`) | Same signed scoped list, no incorrect client user-ID filter, duplicate legacy query disabled; list/error cards report actual available status |
| Family dashboard (`app/family-dashboard/page.tsx`) | Sign reminder/medication list and delete calls; 204 success without JSON, deny/failure cannot report success, clear expired session and redirect |
| Regression tests | Static branding, loopback route smoke, signed session real HTTP mock tests, Chromium UI mock checks |

The existing shield and interface imagery remain unchanged. There is no app manifest or configured branded favicon in the baseline. The placeholder-logo asset contains generic artwork, not the retired app name, and remains available for facility-logo fallback. Existing demo screenshot files are historical; they are not live branding assets.

The former public “LLC” suffix is removed rather than inventing a registered legal entity. Billing contact links retain their existing targets and now use neutral labels (“Email support”, “Call support”). A new email domain or support number would need separately verified contact ownership.

## Compatibility and intentional exclusions

The owner independently renamed the frontend GitHub repository to `CoveMind`; the backend remains `CalmPath-AI-Backend`. This patch does not rename or change deployments, routes, existing API URLs, database names/schema, environment keys, payment integrations, support destinations or dependency versions. Legacy operational identifiers still contain the old name, deliberately, for compatibility. No patient data migration is needed. The backend remains the authorization boundary; this client does not sign tokens, validate signatures or promise that other pre-existing endpoints are secured.


### Signed-session rollout and scope

The already merged backend security PR #1 (`76af63e`) issues signed opaque `v1.<payload>.<signature>` tokens and enforces account-scoped `GET /api/patients` (current active staff facility or personal user). The old client tried to decode the complete token as JSON and rejected valid signed tokens. The new hook passes the unmodified bearer to `/api/auth/user-token`; it does not inspect identity claims or log token material. A missing/401 token clears only that session's stored auth data and redirects to sign-in. The backend still needs verified deployment with appropriate signing secrets; no unsigned-token fallback is permitted.

The facility overview now uses the signed patient list. The old mixed `/api/facility/members?facilityId=...` endpoint was unguarded and included separately invited family accounts; the reworked overview explicitly shows only authorized patient records and explains that family-member accounts are not listed pending secured endpoint rollout. The count of patients whose stored status is `ok` or `good` is **not** an active-session count or live clinical monitoring metric. It is derived from this scoped list, not the old globally scoped analytics endpoint. The separately reviewed backend follow-on hardens facility-members and analytics before they may be re-integrated. Client sending a bearer to old unauthenticated resource routes does not itself secure those routes.

The family reminder and medication list calls now sign requests to the backend-returned patient ID, and deletes sign the resource ID; only successful HTTP status changes the displayed list. Denied records remain unchanged, while 401 removes session state and redirects. These requests never send claimant user or facility identifiers. The Patient Management page also uses the same signed scoped list; it no longer incorrectly filters facility patients by the staff member’s own user ID, and the existing mutation hook no longer triggers duplicate list queries there. The card values derive from returned patient statuses; an unavailable list is explicitly marked unavailable rather than empty. Existing patient invitation/update/delete mutations are unchanged and require separate integrated testing. Remaining direct SQL, proxy/debug, billing, memory-photo token query and other clinical/session risks are not resolved by this focused patch. No live customer data.

## Verify locally

Use Node 24.24.0 and pnpm 11.25.0 (tested), or the project's compatible pnpm version. Install from the committed lockfile. The fresh frozen install on the patched base completed with lifecycle scripts disabled and did not change dependency files.

```sh
pnpm install --frozen-lockfile --ignore-scripts
node --test tests/branding.test.mjs tests/scoped-session.test.mjs
pnpm build
pnpm start
# In a second terminal, with the built app on loopback:
node --test tests/rebrand-http-smoke.mjs
```

For optional Chromium UI checks: run `python -m pip install playwright` in a disposable local virtual environment and install Chromium with `python -m playwright install chromium`. Build with `NEXT_PUBLIC_API_URL=http://127.0.0.1:3127`, start production Next on loopback port 3126 (`pnpm start --hostname 127.0.0.1 --port 3126`), then run `python tests/scoped-session-browser.py` in a second terminal. Set `QA_CHROMIUM_PATH` if using a separately installed Chromium executable. The test intercepts fictional backend HTTP at port 3127 and blocks external network; it does not start or contact a real backend. The Node signed-session cases use actual ephemeral loopback mock HTTP servers.

Use a local, disposable environment for build and smoke testing. The build requires environment placeholders for OpenAI and other configured integrations; use inert values and local endpoints, not production credentials, and do not exercise live patient, payment or messaging endpoints. Existing Next configuration skips type checking and lint during build.

### Observed test evidence (28 December 2026 IST)

Fresh frozen pnpm install: pass (8.6 s), scripts disabled. Manifest, npm lock and pnpm lock are byte-for-byte identical to current main and each resolves/pins Next.js 15.5.31.

| File | SHA-256 on candidate and base |
| --- | --- |
| `package.json` | `b72daf7952dac61a0a23c9ffe7f704d4e5a805bd363046b85d2eb77d41a6ebeb` |
| `package-lock.json` | `2f8655e44b145ad22b40b94f86d2cae768ab9e59ec58b17099153e73225038a7` |
| `pnpm-lock.yaml` | `daba5db5c05d8ebc3036066dd66581bdb27a004fa15677e49b5702462baa4ebc` |

Installed Next package reports 15.5.31. Final expanded production build compiled (7.6 s reported by Next) and generated all 21/21 static pages; build exit status 0. Existing Next configuration skips type/lint validation. Actual built server listened on loopback; the combined Node test invocation ran all 25 cases in 232.2 ms. A Node warning reported the TypeScript module is reparsed as ESM; no manifest changes were made. The HTTP title cases validate an actual 200 response, not complete workflows. Separate mock-backed session and browser cases exercise the focused protected workflows.

| Case | Expected | Actual | Time (ms) |
| --- | --- | --- | ---: |
| customer surfaces and browser titles use CoveMind AI | Assert named behavior | PASS | 3.00 |
| rebrand keeps existing integration destinations and schema names | Assert named behavior | PASS | 0.34 |
| old name is limited to known legacy support targets and database identifiers in app source | Assert named behavior | PASS | 5.24 |
| GET `/` | HTTP 200 + CoveMind title | PASS | 30.64 |
| GET `/landing` | HTTP 200 + CoveMind title | PASS | 18.12 |
| GET `/auth/login` | HTTP 200 + CoveMind title | PASS | 11.48 |
| GET `/auth/signup` | HTTP 200 + CoveMind title | PASS | 8.35 |
| GET `/billing/cancel` | HTTP 200 + CoveMind title | PASS | 8.85 |
| GET `/billing/success` | HTTP 200 + CoveMind title | PASS | 7.42 |
| GET `/dashboard` | HTTP 200 + CoveMind title | PASS | 13.22 |
| GET `/dashboard/patients` | HTTP 200 + CoveMind title | PASS | 18.74 |
| GET `/dashboard/settings` | HTTP 200 + CoveMind title | PASS | 10.05 |
| GET `/family-dashboard` | HTTP 200 + CoveMind title | PASS | 8.89 |
| GET `/main` | HTTP 200 + CoveMind title | PASS | 7.76 |
| GET `/demo` | HTTP 200 + CoveMind title | PASS | 6.33 |
| opaque signed session reaches backend; no legacy token decoding | Assert named behavior | PASS | 21.98 |
| dashboard uses only signed server-scoped patient list, counts OK/good patients with no query IDs | Assert named behavior | PASS | 5.71 |
| 401 clears stale session only and triggers re-login without consuming error body | Assert named behavior | PASS | 3.12 |
| 403 and malformed successful list fail safely, do not log out valid account | Assert named behavior | PASS | 6.19 |
| reminder and medication deletes include signed bearer and accept 204/JSON success | Assert named behavior | PASS | 4.01 |
| denied delete does not report success or trigger session expiry | Assert named behavior | PASS | 2.48 |
| delete rejects invalid IDs before any network request | Assert named behavior | PASS | 0.77 |
| missing token causes re-login without anonymous requests | Assert named behavior | PASS | 0.67 |
| old 401 does not erase a newly logged-in session | Assert named behavior | PASS | 2.42 |
| family reminder and medication lists send signed bearer for server-verified patient id | Assert named behavior | PASS | 4.49 |


**Actual Chromium browser (mocked backend, final production app):**

| Case | Expected | Actual |
| --- | --- | --- |
| Facility dashboard signed load | Patient records and correct scoped recorded status count; no unsafe mixed-member/analytics calls | PASS |
| Facility refresh 403 | Hide records, show error, retain valid auth token | PASS |
| Facility refresh 401 | Clear token and redirect to login | PASS |
| Patient management signed read | Patient rows from the server-scoped list appear without client identity query or inappropriate staff-owner filtering | PASS |
| Patient management denied read | Unavailable list shown, not misleading empty records | PASS |
| Family signed reminder list and delete | Actual UI button sends signed DELETE and removes only successful record | PASS |
| Family delete 401 | Signed request, clear token, redirect to login | PASS |

The initial browser attempt had a test selector ambiguity with Next's hidden route announcer; narrowing the locator resolved it, with all seven checks passing on final rerun. Only synthetic browser/mock data were used; backend signature authority/database/hosted integration and real accounts, payments, clinical model, patient records, email delivery remain unverified. No hosted deployment or audit refresh was attempted. The older security review records remaining dependency advisories. A new Vercel check is required for the exact candidate.

## Deployment and rollback

After explicit approval, publish the candidate against the verified patched main, not the stale PR head. Require a fresh successful Vercel preview/build check for the actual candidate before the owner merges. Verify the deployed backend already runs signed-token PR #1 and use only fictional test accounts. Deploy the compatible client first; then deploy the separately reviewed hardened backend after its DB/auth tests and owner approval. During this transition the old unguarded server endpoints remain unsafe; do not claim customer readiness. After both deployments, perform disposable staff/patient/family role and cross-account checks, then consider restoring the secured invited-family listing in a separate client release. Retain the existing build settings and environment configuration. Verify the new name in rendered screens, access-controlled pages with disposable test accounts, emails in a sandbox, and billing test mode before general use. Keep existing URLs and contact routes. If a presentation regression occurs, prefer a forward correction; reverting the combined candidate would also restore broken signed-token handling, so do not roll it back blindly after the backend security rollout. If necessary disable affected demo workflows until a compatible patched client is restored. Never roll back to the old Next.js 15.2.4 build. No database or dependency changes are part of this candidate.
