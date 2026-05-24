# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

LTI — Talent Tracking System. Full-stack scaffold: React (CRA + TypeScript) frontend and Express + Prisma + TypeScript backend, with PostgreSQL in Docker. The code is currently a near-empty skeleton (single `GET /` route, single `User` Prisma model, default CRA App) — most work will be greenfield on top of this scaffold.

## Common commands

Backend (`backend/`):
- `npm run dev` — start API with hot reload via `ts-node-dev` (port **3010**, hardcoded in `src/index.ts`)
- `npm run build` — `tsc` → `dist/`
- `npm start` — run compiled `dist/index.js`
- `npm test` — Jest; tests live in `backend/src/tests/` or anywhere matching `*.test.ts` / `*.spec.ts`. Run one file: `npx jest path/to/file.test.ts`. Run by name: `npx jest -t "pattern"`.
- `npm run prisma:generate` — regenerate Prisma client after editing `prisma/schema.prisma`
- After schema changes against the running DB, use `npx prisma migrate dev --name <name>` (not aliased)

Frontend (`frontend/`):
- `npm start` — CRA dev server on port 3000
- `npm run build` — production build
- `npm test` — Jest via custom `jest.config.js` (not `react-scripts test`); only scans `src/tests/`. Run one: `npx jest src/tests/foo.test.tsx`.

Database (root):
- `docker-compose up -d` — start Postgres
- `docker-compose down` — stop
- `docker-compose down -v` — stop and wipe volume (destructive)

## Architecture

Two independent npm projects, **no workspace/monorepo tooling** — install and run scripts in each directory separately. There is no shared types package; if the frontend needs to call the backend, types must be duplicated or a sharing strategy introduced.

**Backend** (`backend/src/index.ts`):
- Express app + Prisma client are both exported from `index.ts` (`app`, default-export `prisma`). Tests should import these rather than spinning up new instances.
- `dotenv.config()` runs at import time — `DATABASE_URL` must be set before the module loads.
- Single global error handler is registered; new routes should let errors fall through to it via `next(err)` rather than handling 500s inline.
- `swagger-jsdoc` and `swagger-ui-express` are installed but **not yet wired up**.

**Prisma** (`backend/prisma/schema.prisma`):
- Postgres datasource reads `DATABASE_URL` from `backend/.env`.
- Only model is `User { id, email @unique, name? }` — a placeholder; the talent-tracking domain models still need to be designed.

**Frontend** (`frontend/src/`):
- Stock CRA + TypeScript with the default App component. No router, no state management, no API client yet.

## Configuration gotchas

- **DB credentials are split across two files and must stay in sync.** `docker-compose.yml` (`LTIdbUser` / `D1ymf8wyQEGthFR1E9xhCq` / `LTIdb`) and `backend/.env` (`DB_USER` / `DB_PASSWORD` / `DB_NAME`) define the same Postgres instance. Change one → change the other or Prisma won't connect. The README's example credentials (`postgres`/`password`/`mydatabase`) are **stale** — ignore them.
- `.env` is committed in this repo (see `backend/.env`); `.gitignore` excludes `.env.example` rather than `.env`. Treat the committed credentials as dev-only.
- Backend port `3010` is hardcoded, not read from env.
- Frontend Jest config overrides CRA's default and only runs files under `src/tests/` — tests colocated next to components won't be picked up.
- Backend `tsconfig.json` targets `es5` with `strict: true`.
- Lint/format: backend uses ESLint + Prettier (`singleQuote`, `trailingComma: all`); there is **no `lint` npm script** — invoke `npx eslint .` / `npx prettier --check .` directly.
