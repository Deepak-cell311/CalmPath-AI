# CoveMind AI — frontend rebrand

## What changed

The application's display name changes from CalmPath AI to **CoveMind AI**. This is a presentation-only release candidate; no claim is made about clinical validation, corporate registration, or trademark availability.

| Area | Change |
| --- | --- |
| Public landing pages | Header, explanation, voice assistant reference, footer and internal component name |
| Authentication | Sign-up and login brand headings, invitation link text |
| Facility and family dashboards | Dashboard headings and patient invitation wording |
| Conversation screens | Header and assistant message label |
| Browser metadata | Root title and billing title/description |
| Chat API | Assistant persona name only; no model, system behavior or endpoint change |
| Email templates | Welcome/invitation subject, HTML and plain-text brand wording; no delivery was attempted |
| API documentation | Brand name in prose; original database setup commands retained |

The existing shield and interface imagery remain unchanged. There is no app manifest or configured branded favicon in the baseline. The placeholder-logo asset contains generic artwork, not the retired app name, and remains available for facility-logo fallback. Existing demo screenshot files are historical; they are not live branding assets.

The former public “LLC” suffix is removed rather than inventing a registered legal entity. Billing contact links retain their existing targets and now use neutral labels (“Email support”, “Call support”). A new email domain or support number would need separately verified contact ownership.

## Compatibility and intentional exclusions

GitHub repository slug, deployments, routes, existing API URLs, database names/schema, environment keys, auth configuration, payment integrations, support destinations, and dependency versions are unchanged. Legacy operational identifiers still contain the old name, deliberately, for compatibility. No patient data migration is needed. This change is separate from backend security remediation and does not fix any pre-existing frontend security issues.

## Verify locally

Use Node 24.24.0 and pnpm 11.25.0 (tested), or the project's compatible pnpm version. Install from the committed lockfile. In this review the first frozen install reported blocked sharp install scripts; the subsequent frozen install with scripts disabled completed without changing dependency files.

```sh
pnpm install --frozen-lockfile --ignore-scripts
node --test tests/branding.test.mjs
pnpm build
pnpm start
```

Use a local, disposable environment for build and smoke testing. The build requires environment placeholders for OpenAI and other configured integrations; use inert values and local endpoints, not production credentials, and do not exercise live patient, payment or messaging endpoints. Existing Next configuration skips type checking and lint during build.

### Observed test evidence

- Node branding tests: 3/3 passed, checking display strings, expected legacy URL/schema preservation and a source-wide old-name sweep restricted to known operational identifiers.
- Production build: passed, compiled and generated 21/21 static pages, with the existing type/lint skip configuration. No dependency or lockfile change.
- Actual production HTTP server: nine routes returned HTTP 200 with CoveMind AI browser titles: root, landing, login, signup, billing cancel/success, dashboard, family dashboard, and main conversation.
- No live authentication, payment, clinical model, patient data or email delivery tests were performed. No hosted deployment was performed.

## Deployment and rollback

After approval and merge, deploy the frontend using its existing build settings and existing environment configuration. Verify the new name in rendered screens, access-controlled pages with disposable test accounts, emails in a sandbox, and billing test mode before general use. Keep existing URLs and contact routes. In case of a presentation regression, revert the isolated rebrand commit and rebuild; there are no database or dependency changes to roll back.
