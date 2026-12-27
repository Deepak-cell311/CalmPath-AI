# CoveMind AI

**Voice-first companion and caregiver coordination prototype**

CoveMind AI (formerly CalmPath AI) brings conversations, reminders, family memory photos and caregiver workflows together in a responsive web application for a demonstration of supportive technology for older adults.

> **Project status:** portfolio / development prototype, not an approved medical device, therapy, emergency-monitoring service or production-ready clinical system. Use only fictional users, photos and records. Do not enter real patient, clinical, health, payment or employer information. Care decisions and emergency care must remain with qualified people.

This rebrand and signed-session compatibility candidate reapplies the previously reviewed [frontend PR #1](https://github.com/Deepak-cell311/CoveMind/pull/1) to the current security-patched main, with the CoveMind AI display name and preserved operational URLs. The owner has renamed the frontend GitHub repository to `CoveMind`; the backend repository name and service endpoints have not changed. See [rebrand verification](docs/rebrand-covemind.md) for the exact base and local test evidence. Hosted verification of this candidate remains pending.

## 1. Problem and proposed solution

Older adults who experience confusion or social isolation may benefit from easy-to-use, reassuring conversational interfaces. Families and care-facility teams also need simple ways to manage reminders, invitations, familiar photos and care-related communication.

This prototype explores three connected user journeys:

- **Patient:** a large, simple conversational interface with speech input, spoken responses and familiar photo context.
- **Family member:** a dashboard for subscription workflows, invitations and memory photos.
- **Facility staff:** a dashboard for patient records, invitation usage, facility settings and billing workflows.

The application is intended to demonstrate software architecture and integration, not clinical efficacy. AI-generated material can be inaccurate, inappropriate or unavailable; it is never a substitute for medical advice.

## 2. Current feature scope

| Area | What is implemented in source | Verification / limits |
| --- | --- | --- |
| Public site | Responsive landing, feature explanations and navigation to sign-up/login | Public pages rendered in local production smoke |
| Authentication UI | Patient, family member and facility staff sign-in/signup forms; invite login; auth context and account routing | Requires separately running backend; end-to-end live auth not verified in recent release |
| Patient conversation | Text and browser speech recognition, browser speech synthesis, conversational state and photo retrieval | External AI and backend needed; browser permissions and API access vary |
| Voice transcription API | Multipart audio to OpenAI Whisper; input presence and file-size checks | Requires authorized OpenAI API; not tested with live audio in recent release |
| AI chat API | Server-side OpenAI GPT-4 chat completion; context and relevant photo references | External model, not a self-trained local model; no verified clinical performance |
| Family dashboard | Memory-photo listing/upload/delete controls, invitation workflow, subscription and billing UX | Backend integration; use dummy data only |
| Facility dashboard | Patient list, invitations, records, settings/branding, invite purchases and usage | Backend authorization and access review remains open |
| Payments | Stripe Checkout, billing portal, subscription state polling and payment result pages | Real integration code exists, not a simulated ledger and not live payment-verified; test mode only |
| Email | Welcome and invitation template helpers | Delivery status not verified; no external email sent during testing |
| Local PostgreSQL helper | Older patient-record SQL schema and per-ID route helper | Legacy path, not a complete backend database; schema setup requires review |
| Demo route | Standalone demonstration page | Does not prove production functionality |

## 3. Architecture and data flow

The project consists of two Git repositories:

- **Frontend (this repository):** [Deepak-cell311/CoveMind](https://github.com/Deepak-cell311/CoveMind)
- **Backend:** [Deepak-cell311/CalmPath-AI-Backend](https://github.com/Deepak-cell311/CalmPath-AI-Backend)

```mermaid
flowchart LR
    B["Browser: patient / family / staff"]
    F["Next.js frontend (Vercel)"]
    A["Next.js route handlers"]
    E["Express API (separate backend)"]
    P[("PostgreSQL")]
    O["OpenAI chat / speech API"]
    S["Stripe Checkout / billing"]
    M["Email provider"]
    B --> F
    B -->|REST + bearer token| E
    F --> A
    A -->|Proxy requests| E
    A -->|Server-only API key| O
    A -->|Legacy patient helper| P
    E --> P
    E --> S
    B --> S
    S -->|Backend webhook| E
    A -. Optional email helper .-> M
```

### Component responsibilities

- **Browser:** React components render UI, store the current auth token, submit requests and use browser speech capabilities where available.
- **Frontend server:** Next.js renders routes and implements API handlers for chat, transcription, photo and patient integrations. AI keys must remain server-only.
- **Backend server:** owns persistent records, authentication, invitation and billing logic. Authorization must be enforced on the server for every protected resource.
- **PostgreSQL:** persistent data store; frontend legacy SQL helper also exists and is not a replacement for the backend's full schema.
- **External services:** OpenAI handles model inference/transcription, Stripe handles hosted payment flows, and email helper integration may use an email provider.

### Important trust boundaries

Client-side role checks and localStorage do not establish security. The backend must verify identity and permissions, isolate facilities/patients and validate incoming data. Publicly prefixed Next.js environment variables are shipped to browsers and must not contain secret values. Keep API keys, DB credentials and billing secret keys on servers. Review access controls, proxy boundaries, token storage/logging, debug endpoints, data retention and transport security before any real deployment.

The owner merged [backend security PR #1](https://github.com/Deepak-cell311/CalmPath-AI-Backend/pull/1) at commit `76af63e` (signed tokens, tenant-scoped patient access and debug hardening). This is verified in GitHub source, not in a deployed backend; full frontend/backend integration, configuration, token migration and remaining authorization risks still require testing.

## 4. Technology stack

| Layer | Actual stack/version |
| --- | --- |
| Frontend framework | Next.js **15.5.31** (patched maintenance LTS) |
| UI | React and React DOM 19.1.0 resolved; TypeScript 5.8.3 resolved |
| Styling | Tailwind CSS 3.4.17, Radix UI components, Lucide icons |
| Form validation | React Hook Form 7.59.0, Zod 3.25.73 resolved |
| Charts | Recharts 2.15.0 |
| Frontend SQL helper | pg 8.16.3, PostgreSQL |
| AI service client | OpenAI SDK 5.8.2; models configured in source: `gpt-4` and `whisper-1` |
| Payment integration | Stripe SDK 18.3.0, Stripe.js 7.6.1 |
| Backend (separate repo) | Node.js, TypeScript, Express 4.x, Drizzle ORM 0.44.x, pg/PostgreSQL, bcryptjs, Stripe |
| Package management | pnpm 10.11.0 declared; pnpm 11.25.0 and Node 24.24.0 tested locally; npm lock also maintained |
| Hosting | Vercel frontend; separate backend service |

Versions are the current committed manifest or lock resolutions, not promises about external service models or future package releases. See [package.json](package.json), [pnpm-lock.yaml](pnpm-lock.yaml) and [package-lock.json](package-lock.json) for exact dependency records.

## 5. Repository navigation

```text
app/
  page.tsx                Public homepage
  landing/                Alternate landing page
  auth/                   Login and signup
  main/                   Patient conversational experience
  dashboard/              Facility, patients and settings
  family-dashboard/       Family-facing dashboard
  billing/                Checkout success/cancel
  demo/                   Demo page
  api/                    Next.js server route handlers
components/               Reusable UI and invitation components
hooks/                    Auth, patient data and invite-limit hooks
lib/                      API client, auth, SQL and email helpers
database/schema.sql       Legacy patient-table setup
scripts/setup-db.js       Legacy setup script
public/                   Existing local images and screenshots
docs/                     Engineering review evidence
README-PATIENT-API.md     Older patient-management integration guide
```

## 6. Local setup — Windows PowerShell or Linux/WSL

### Prerequisites

- Git, supported Node.js (tested 24.24.0), and pnpm. The repo declares pnpm 10.11.0; the reviewed candidate was tested with pnpm 11.25.0. Use a consistent team-approved version.
- Frontend port 3000 and backend port as configured by the backend (frontend references default local port 5000).
- For integrated features: a disposable PostgreSQL database, separately configured backend and authorized sandbox AI/payment/email credentials. A landing-page check can be done without live services if build-required variables use non-working test configuration.
- Keep production credentials outside the repository and never use real patient data.

### Windows PowerShell

```powershell
git clone https://github.com/Deepak-cell311/CoveMind.git
Set-Location CoveMind
node --version
pnpm --version
pnpm install --frozen-lockfile --ignore-scripts
New-Item -Path .env.local -ItemType File -ErrorAction SilentlyContinue
# Edit .env.local with your own authorized local/test configuration.
pnpm dev
```

Open `http://localhost:3000`. Stop with Ctrl+C.

### Linux / WSL

```bash
git clone https://github.com/Deepak-cell311/CoveMind.git
cd CoveMind
node --version
pnpm --version
pnpm install --frozen-lockfile --ignore-scripts
touch .env.local
# Edit .env.local with your own authorized local/test configuration.
pnpm dev
```

The reviewed frozen installation used scripts disabled to avoid approving unreviewed install scripts. If a package requires lifecycle scripts in your intended setup, review the dependency and follow your package manager's approval process; do not blindly enable all scripts. Do not mix lockfile creation by different package managers during ordinary development.

### Backend setup in a second terminal

```bash
git clone https://github.com/Deepak-cell311/CalmPath-AI-Backend.git
cd CalmPath-AI-Backend
pnpm install --frozen-lockfile --ignore-scripts
# Configure the backend environment and disposable DB per its documentation.
pnpm dev
```

These commands mirror package scripts; actual DB and backend setup must follow the [backend repository](https://github.com/Deepak-cell311/CalmPath-AI-Backend). Confirm required migrations, local port, CORS origin and test credentials before integrated use. Start frontend only after the configured backend is reachable for authenticated features. The frontend's `DATABASE_URL` does not configure the backend database automatically.

### Environment-variable checklist (names only)

Create `.env.local` for Next.js and use the backend's own server configuration separately. Never commit secret values.

| Frontend variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public base URL for the backend API; configure to local backend during development |
| `NEXT_PUBLIC_APP_URL` | App base URL used by links/templates |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Public Stripe test-mode publishable key |
| `NEXT_PUBLIC_STRIPE_PRICE_ID` | Public identifier for default test-mode subscription price |
| `OPENAI_API_KEY` | Server-only key for chat/transcription |
| `DATABASE_URL` | Server-only connection string for legacy frontend SQL helper, if intentionally exercised |
| `SENDGRID_API_KEY` | Server-only email-provider key for optional template helper |
| `NODE_ENV` | Runtime setting supplied by tooling; do not override unnecessarily |

The backend requires its own DB, auth/session, payment, and other environment configuration. Use its current documentation and secret manager, not browser-visible variables. This project uses external OpenAI calls, so full AI demonstration requires an authorized account and may incur usage fees. Do not make API calls during a static/local test unless explicitly intended.

### Database warning

The [older patient API notes](README-PATIENT-API.md) describe the legacy SQL setup. The frontend `pnpm setup-db` command invokes `scripts/setup-db.js`, which executes the SQL file and inserts sample rows. The historical SQL includes a schema inconsistency (an index referencing a missing field) and trigger creation that is not safely repeatable. Do not run this script against an existing or shared database; review/fix the schema in a separate change and use an empty disposable local database if testing it. The main backend's Drizzle schema and migrations are separate.

## 7. API and user routes

### Frontend pages

| Route | Interface |
| --- | --- |
| `/`, `/landing` | Public product information |
| `/auth/login`, `/auth/signup` | Account and invitation journeys |
| `/main` | Voice/text patient companion |
| `/dashboard` | Facility overview |
| `/dashboard/patients` | Patient list/invitations |
| `/dashboard/settings` | Facility settings, branding and invite billing |
| `/family-dashboard` | Family memories, invitations and subscriptions |
| `/billing/success`, `/billing/cancel` | Checkout result pages |
| `/demo` | Demonstration page |

### Next.js route handlers

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/chat` | Chat response using external model and optional photo context |
| POST | `/api/transcribe` | Audio transcription |
| GET | `/api/photos` | Retrieve relevant memory-photo references |
| POST, DELETE | `/api/photos` | Photo integration operations |
| GET, POST | `/api/patients` | Patient list/create proxy integration |
| GET, PUT, DELETE | `/api/patients/[id]` | Older direct SQL helper path; PUT currently applies status updates only |
| GET | `/api/image-proxy`, `/api/debug-env` | Legacy utility routes; exclude from unrestricted deployment pending hardening |

The frontend also calls backend auth, patient, facility, family, invitation and billing REST endpoints, using the configured backend base URL. See backend documentation for authoritative route contracts and authentication. These frontend and backend path groups are not equivalent security boundaries; a UI route is not proof that its corresponding API is protected.

## 8. End-to-end demo checklist (fictional data only)

1. Run the frontend locally and open the landing page. Show the product motivation and account-type selection.
2. With a reviewed, disposable backend/database, create synthetic facility/family/patient test accounts through the signup or invitation flow. Never use real email addresses if the service can send messages.
3. Show dashboard navigation, create a synthetic patient invitation and check authorized record access only. Use the corresponding backend test plan to verify cross-facility denial and stale-session behavior before claiming access isolation.
4. Open the family dashboard and use a fictional image you own. Show the memory interface and invite usage. Do not use photographs of real patients.
5. Open the patient conversation UI, type a harmless greeting. If authorized sandbox AI access exists, test a short benign response. Microphone/speech synthesis depend on browser permissions, supported voices and network; use consented synthetic audio only.
6. If Stripe test-mode configuration is available and backend security gates pass, demonstrate test checkout and subscription status using Stripe's official test tools. Never use a real payment card. The checkout and webhook-confirmed state are not equivalent until the server verifies payment.
7. Sign out, confirm the role UI resets and verify API access denial using synthetic accounts. Record expected/actual test results and stop the services.

If the backend or external services are unavailable, demonstrate the public pages and UI only and explain which tests are pending. Do not mock a successful transaction or claim patient workflow completion without evidence.

## 9. Tests and verified release evidence

### Reproducible build

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

Use local or authorized test configuration. A production build needs server-side configuration placeholders for integrations even when no live API call is intended. The current build configuration deliberately skips type-checking and lint validation, so a successful build is not a clean lint/type-check result. There is no established full frontend automated regression suite on current main. The declared lint script is legacy; address the tooling separately.

### Verified on the Next.js security candidate

- Frozen pnpm install passed; fresh npm lock installation with existing peer compatibility settings passed.
- Next.js upgraded from 15.2.4 to 15.5.31; production build compiled and generated 21/21 static pages.
- Actual local production HTTP server returned HTTP 200 for nine public/auth/billing/dashboard/conversation routes.
- Local smoke used inert configuration and loopback; no live authentication, database, patient, payment, AI or email integration test was performed.
- [Next.js security review](docs/nextjs-security-upgrade.md) lists package changes, advisory IDs, test output and residual findings.
- [Security PR #2](https://github.com/Deepak-cell311/CoveMind/pull/2) was merged into main commit [13045db](https://github.com/Deepak-cell311/CoveMind/commit/13045db4959b4a6a59e28831ed84cc363e2ec859). GitHub's Vercel combined status for that exact commit was successful. This verifies the build/deployment check, not full production functionality; a public live URL has not been independently verified for this documentation.
- The re-applied rebrand and signed-session compatibility repair retain the exact current dependency manifest and both lockfiles. [Candidate verification](docs/rebrand-covemind.md) records 25 Node cases and seven browser checks, signed-token guard, scoped facility overview and patient management list, signed family reminder/medication requests; backend integration uses fictional mocks only. The candidate is not yet deployed. Other legacy routes remain pending review.

The production pnpm audit showed 90 → 41 findings, 39 direct Next.js findings → 0 and 5 critical → 0 at the time of the reviewed patch. Independent npm lock audit still reported seven high and one moderate affected package nodes, including inherited PostCSS. Advisory feeds can change. This is not a declaration of a secure application. Follow [official Next.js security guidance](https://nextjs.org/blog/december-2026-security-release) and recheck current security advisories before deployment.

## 10. Deployment and DevOps

### Frontend on Vercel

1. Link the existing GitHub frontend repository to Vercel.
2. Choose Next.js and the existing root directory. Respect the pinned package manager and lock; do not install a floating Next.js release.
3. Configure the environment variable names in the Vercel project settings, with server-only secrets assigned to the appropriate environment. Use preview/test integrations before production.
4. Build with `pnpm build` (or the platform's detected equivalent). Review the build log for the expected Next.js version and successful compilation.
5. For a security upgrade, deploy from latest approved main commit, not a retry of the old vulnerable revision. Verify commit SHA, deployment status and the rendered build with synthetic test accounts before claiming production functionality.
6. Keep backend API base URL and CORS settings aligned with the actual deployed frontend. Do not change the existing URLs simply because display branding changes.

Feature branches/PRs are review boundaries. A preview deployment can fail independently of the current production deployment. A new deployment's status should be checked against the exact commit, not inferred from a previous successful build. Backend deployment remains separately managed; see its repository.

### Rollback and maintenance

- Retain the last reviewed patched build and exact Git revision. If a presentation change regresses, revert only that approved change, rebuild and rerun smoke.
- Do not roll back to known vulnerable Next.js 15.2.4. Prefer a forward fix, or disable unsafe service exposure while resolving regression.
- Rotate relevant credentials and review exposure if a vulnerable online build existed, following the applicable [Vercel security bulletin](https://vercel.com/kb/bulletin/react2shell).
- Keep tests and audit evidence tied to commit SHA and use synthetic data. Never log or copy API keys, tokens, patient text, payment details or personal records into issue trackers.
- Free or existing hosting and external service limits should be assessed separately; no availability or zero-cost guarantee is claimed.

## 11. Known limitations and work remaining

- Backend security PR #1 and frontend authorization/proxy hardening must be integrated and reviewed. Browser-side role state, token handling and diagnostic paths need a security review.
- Local SQL helper/schema inconsistencies and separate backend schema need reconciliation. Add migrations that are tested for safe repeatability on disposable data.
- Pending: authenticated role-based end-to-end tests, data isolation, upload/media access control, payment test-mode webhook and server verification, email sandbox, browser/device voice support, accessibility and operational monitoring.
- Pending: type/lint cleanup, dependable frontend automated tests, documented staging environment, dependency remediation and further observability.
- AI is an external model service, not a locally trained or clinically validated model. Error handling, privacy, consent, conversational safety and escalation require product review.
- No regulated healthcare, privacy compliance, production SLAs or clinical outcome claim is established; independent validation is required before real-world use.

## 12. Explain this project in simple words

The frontend is what a person sees and interacts with. The backend is the exercise of checking who that person is, handling requests and storing information. PostgreSQL is where persistent records live. OpenAI is a separate service that can turn a voice recording into text and generate conversational responses. Stripe is a separate payment service; it should verify payment on the server.

Next.js combines website rendering with server routes, while React updates the interface. Git tracks source changes, a pull request lets someone inspect those changes, and Vercel builds a published revision. A successful website build means it compiled and can be served; it does **not** prove every clinical, data, security or billing workflow is ready.

## 13. Existing project assets and documentation

- [Patient API integration notes](README-PATIENT-API.md) — historical guide; read alongside the limitations above.
- [Next.js dependency/security upgrade](docs/nextjs-security-upgrade.md) — actual review evidence.
- [Backend repository](https://github.com/Deepak-cell311/CalmPath-AI-Backend) — backend contract and implementation.
- [Frontend rebrand PR](https://github.com/Deepak-cell311/CoveMind/pull/1) — original candidate; see the [re-applied rebrand evidence](docs/rebrand-covemind.md).
- [Backend security PR](https://github.com/Deepak-cell311/CalmPath-AI-Backend/pull/1) — merged in GitHub; backend deployment and integrated workflow remain unverified.

Historical screenshots (they may show earlier labels/layouts; not production evidence):

| Patient interface | Facility dashboard |
| --- | --- |
| ![Historical patient UI](public/patient-ui.png) | ![Historical facility dashboard](public/facility-dashboard.png) |

These files are retained from the existing repository. No trademark, registered corporate status, third-party endorsement or clinical validation is claimed.

---

**Documentation snapshot:** 27 December 2026 UTC. This is a source- and evidence-based README for the existing prototype, not a release sign-off. Verify linked PR and deployment status before each presentation.
