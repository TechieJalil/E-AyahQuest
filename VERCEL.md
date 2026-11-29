# Vercel deployment notes for AyahQuest (multi-service repo)

Routing model: the frontend is served at `/`, the Express API at `/api/*`, and the
mockup sandbox at `/mockups/*` — matching the local Replit setup, so no application
code changes were required.

## Environment variables to set in the Vercel project

- **api-server service**: `DATABASE_URL` — required by `lib/db` if/when DB-backed
  routes are activated. The current API only exposes `/api/health`, so this is
  optional until you add real endpoints.
- No other env vars are needed. `BASE_PATH` is injected via each service's
  `buildCommand` (Vite reads it at build time; bindings are not available during
  builds).

## Cross-service calls

- `ayahquest` does **not** call `api-server`; it talks directly to the public
  quran.com API from the browser (`artifacts/ayahquest/src/lib/quranApi.js`).
  If you later wire the app to your own backend, call it same-origin at `/api/...`
  (the rewrite above already routes it), or add a binding on `ayahquest`… note
  bindings only work inside serverless functions, so for a static SPA use the
  `/api` rewrite instead.
- No service currently binds to another, so no `bindings` blocks are present.

## Deploy steps

1. Push this repo to GitHub and import it at vercel.com/new (Vercel detects pnpm via
   `pnpm-lock.yaml`; the root `vercel.json` defines the three services).
2. All three production builds were verified locally:
   - ayahquest → `dist/public` (BASE_PATH=/)
   - mockup-sandbox → `dist` (BASE_PATH=/mockups/) — note its output dir differs
     from ayahquest because its vite.config.ts writes to `dist/`, not `dist/public/`.
   - api-server → esbuild bundle, entrypoint `dist/index.mjs` (reads `process.env.PORT`,
     which Vercel injects for Express services).
3. The Replit-only plugin `@replit/vite-plugin-runtime-error-modal` imported by both
   Vite configs installs fine from npm and did not break the production builds, so no
   code changes were needed.
4. Optional: set `DATABASE_URL` on the `api-server` service once DB routes exist.

Routing summary: `/` → ayahquest (SPA catch-all), `/api/*` → api-server,
`/mockups/*` → mockup-sandbox.
