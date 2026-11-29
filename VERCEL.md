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
