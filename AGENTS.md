# Fakturo

Read `PROJECT_MAP.md` for orientation and inspect the relevant source before
changing behavior. The application is Next.js 15, React 19, TypeScript, Clerk 7,
Supabase, Stripe and an Electron Windows client in `desktop/`.

## ECC workflows

ECC is installed as the native Codex plugin `ecc@ecc`, version 2.2.3. Its reviewed
source is pinned to commit `c05b2d6614f62f6db0047669aa4eefb223d478f9` of
<https://github.com/affaan-m/ECC>. Installation details are in `docs/ecc.md`.

Apply the matching ECC workflow when it helps with the requested change:

- `security-review`: authentication, API routes, payments, secrets, file inputs
  and the Electron login bridge.
- `verification-loop`: relevant build, type, lint, test and change review checks
  before delivering a feature or fix.
- `frontend-patterns` and `frontend-design-direction`: React/Next.js components
  and visual changes, preserving Fakturo's established design.
- `e2e-testing`: critical browser flows. Electron HTML and the WPF installer
  require different automation tools; do not treat a browser mock as native QA.
- `coding-standards`: TypeScript/JavaScript implementation conventions.

Use project scripts below instead of copying generic ECC commands. Select checks
appropriate to the change; do not add unrelated coverage requirements, install
new test frameworks, or rerun successful suites without a reason. User requests
and the host's instructions take precedence over upstream workflow templates.

## Working in this project

- Use PowerShell on Windows and literal file paths for file operations.
- Server authentication comes from `@clerk/nextjs/server`; client components use
  `@clerk/nextjs`. Resolve server authentication before accessing account data.
- Scope Supabase queries and mutations to the verified current user. A
  service-role client does not provide authorization by itself.
- Keep credentials in their existing environment configuration. Never print or
  copy private keys, passwords, session tickets or production env files into
  source, logs, browser code, installers or published artifacts.
- The Windows app entry is `desktop/app.cjs`. It opens the existing dashboard
  inside an isolated view and keeps Node access away from remote web content.
- Preserve the app ID, `fakturo` protocol, session partition and internal Windows
  executable name when changing the public FAKTURO Desktop branding.

## Verification commands

- Web lint: `npm run lint`
- Types: `npx --no-install tsc --noEmit`
- Desktop and authentication bridge: `npm run test:desktop`
- Existing product behavior: `npm run test:product`
- Security, billing, UI recovery and database transactions: `npm run test:regression`
- Production web build: `npm run build` with the required environment available
- Signed Windows release: `npm run desktop:build` (requires a real signing identity)
- Explicit local unsigned preview: `npm run desktop:build:unsigned`

## Releases

Read `docs/windows-app.md` for Windows packaging, download hosting, authentication
and signing. An unsigned preview is not a signed public release. A checksum does
not replace Authenticode, and ECC does not provide a trusted signing certificate.
The web and installer hosting are separate Vercel projects; verify the target
project before deploying. Tooling-only changes do not require a website deploy.
