# E2E

Playwright tests against backend (DATABASE_URL_E2E) + frontend CRA dev server.

## Run

1. `cp .env.test.example .env.test` and fill it in.
2. From repo root: `npm run db:setup` (one time, creates + migrates LTIdb_e2e).
3. `cd e2e && npm test`.

The webServer config in playwright.config.ts auto-starts both servers (backend on 3010 against the e2e DB, frontend on 3000).
