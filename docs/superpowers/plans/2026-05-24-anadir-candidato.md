# Añadir Candidato — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the "Add Candidate" feature end-to-end: PostgreSQL schema, Express+Prisma REST API with multipart upload, React+CRA+Tailwind UI with form/list/delete/CV download, bilingual ES/EN, and Playwright e2e — all with TDD and ≥90% Jest coverage.

**Architecture:** Three independent npm projects (backend, frontend, e2e) plus a root `package.json` with orchestration scripts. Backend uses layered architecture (routes → controllers → services → repositories) with a Prisma transaction for create+CV atomicity. Frontend uses React Hook Form + Zod (mirrored from backend) + CRACO+Tailwind. E2E uses Playwright against the CRA dev server with a separate Postgres test DB.

**Tech Stack:** TypeScript, Express, Prisma 5, PostgreSQL, Multer, file-type@^16, Zod, helmet, CORS, React 18, CRA+CRACO, Tailwind CSS, React Router v6, React Hook Form, react-i18next, MSW (test), Playwright, Jest.

**Spec:** `docs/superpowers/specs/2026-05-24-anadir-candidato-design.md`

---

## Conventions

- All paths are relative to the repo root: `/home/shojen/dev/ia4devs-curso/AI4Devs-lab-ides-2604`.
- Commands use `cd <pkg> && ...` so they're self-contained. Don't keep cwd state between tasks.
- Each task ends with a commit. Use Conventional Commits prefixes (`feat`, `fix`, `chore`, `test`, `docs`).
- Branch: create `feat/add-candidate` from `main` before Task 1.
- Before starting: `docker-compose up -d` so Postgres is reachable on `localhost:5432`.

---

## Phase 1 — Database (2 tasks)

### Task 1: Update Prisma schema with Candidate models

**Files:**
- Modify: `backend/prisma/schema.prisma`

- [ ] **Step 1: Replace `backend/prisma/schema.prisma`** with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  name  String?
}

model Candidate {
  id                String   @id @default(uuid()) @db.Uuid
  firstName         String   @db.VarChar(100)
  lastName          String   @db.VarChar(100)
  email             String   @unique @db.VarChar(255)
  phone             String?  @db.VarChar(30)
  birthDate         DateTime? @db.Date
  linkedinUrl       String?  @db.VarChar(500)
  notes             String?  @db.VarChar(5000)

  addressStreet     String?  @db.VarChar(200)
  addressCity       String?  @db.VarChar(100)
  addressPostalCode String?  @db.VarChar(20)
  addressCountry    String?  @db.VarChar(100)

  createdAt         DateTime @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime @updatedAt      @db.Timestamptz(6)

  educations        Education[]
  workExperiences   WorkExperience[]
  cv                CandidateCv?

  @@index([createdAt(sort: Desc)])
  @@map("candidates")
}

model Education {
  id           String    @id @default(uuid()) @db.Uuid
  candidateId  String    @db.Uuid
  candidate    Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  institution  String    @db.VarChar(200)
  degree       String    @db.VarChar(200)
  startDate    DateTime  @db.Date
  endDate      DateTime? @db.Date
  createdAt    DateTime  @default(now()) @db.Timestamptz(6)

  @@index([candidateId])
  @@map("educations")
}

model WorkExperience {
  id           String    @id @default(uuid()) @db.Uuid
  candidateId  String    @db.Uuid
  candidate    Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  company      String    @db.VarChar(200)
  position     String    @db.VarChar(200)
  description  String?   @db.VarChar(2000)
  startDate    DateTime  @db.Date
  endDate      DateTime? @db.Date
  createdAt    DateTime  @default(now()) @db.Timestamptz(6)

  @@index([candidateId])
  @@map("work_experiences")
}

model CandidateCv {
  id           String    @id @default(uuid()) @db.Uuid
  candidateId  String    @unique @db.Uuid
  candidate    Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  originalName String    @db.VarChar(255)
  storagePath  String    @db.VarChar(500)
  mimeType     String    @db.VarChar(100)
  sizeBytes    Int
  uploadedAt   DateTime  @default(now()) @db.Timestamptz(6)

  @@map("candidate_cvs")
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/prisma/schema.prisma
git commit -m "feat(db): add Candidate, Education, WorkExperience, CandidateCv models"
```

### Task 2: Create initial migration

**Files:**
- Create: `backend/prisma/migrations/<timestamp>_init/migration.sql` (generated)
- Create: `backend/prisma/migrations/migration_lock.toml` (generated)

- [ ] **Step 1: Generate migration**

```bash
cd backend && npx prisma migrate dev --name init
```

Expected: Prisma detects schema drift if `LTIdb` had a `User` table from a previous `db push`; it will prompt to reset. Confirm reset (dev DB only). Output ends with "Your database is now in sync with your schema.".

- [ ] **Step 2: Verify migration file exists**

```bash
ls backend/prisma/migrations/*_init/migration.sql
```

Expected: file exists with `CREATE TABLE "candidates"`, `"educations"`, `"work_experiences"`, `"candidate_cvs"`, foreign keys with `ON DELETE CASCADE`, and indexes.

- [ ] **Step 3: Verify Prisma client regenerated**

```bash
ls backend/node_modules/.prisma/client/index.d.ts
```

Expected: exists. Open it and search for `Candidate`, `Education`, `WorkExperience`, `CandidateCv` types — all four must appear.

- [ ] **Step 4: Commit**

```bash
git add backend/prisma/migrations/
git commit -m "feat(db): generate init migration with candidate tables"
```

---

## Phase 2 — Backend (TDD per unit)

### Task 3: Install new backend dependencies

**Files:**
- Modify: `backend/package.json`, `backend/package-lock.json`

- [ ] **Step 1: Install runtime deps**

```bash
cd backend && npm install zod multer file-type@^16 uuid helmet cors
```

Pin `file-type@^16` — v17+ is ESM-only and the repo targets CommonJS (`tsconfig.json` has `module: "commonjs"`).

- [ ] **Step 2: Install dev deps**

```bash
cd backend && npm install -D @types/multer @types/uuid @types/cors pg @types/pg
```

`pg` is for the test-DB truncate helper.

- [ ] **Step 3: Commit**

```bash
git add backend/package.json backend/package-lock.json
git commit -m "chore(backend): add zod, multer, file-type, uuid, helmet, cors deps"
```

### Task 4: Env loader

**Files:**
- Create: `backend/src/config/env.ts`
- Create: `backend/src/tests/unit/env.test.ts`
- Modify: `backend/.env`
- Create: `backend/.env.example`

- [ ] **Step 1: Append to `backend/.env`** (keep existing lines):

```
PORT=3010
NODE_ENV=development
LOG_LEVEL=info
CV_UPLOAD_DIR=./uploads/cv
CV_MAX_BYTES=5242880
DATABASE_URL_TEST="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_test"
DATABASE_URL_E2E="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_e2e"
```

- [ ] **Step 2: Create `backend/.env.example`**:

```
DB_USER=<your-db-user>
DB_PASSWORD=<your-db-password>
DB_NAME=<your-db-name>
DB_PORT=5432
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}"
DATABASE_URL_TEST="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_test"
DATABASE_URL_E2E="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_e2e"
PORT=3010
NODE_ENV=development
LOG_LEVEL=info
CV_UPLOAD_DIR=./uploads/cv
CV_MAX_BYTES=5242880
```

- [ ] **Step 3: Write failing test** — `backend/src/tests/unit/env.test.ts`:

```ts
describe('env loader', () => {
  const ORIGINAL = process.env;
  beforeEach(() => { jest.resetModules(); process.env = { ...ORIGINAL }; });
  afterAll(() => { process.env = ORIGINAL; });

  it('parses defaults when only DATABASE_URL provided', async () => {
    process.env = { DATABASE_URL: 'postgresql://u:p@h:5432/d' } as any;
    const { env } = await import('../../config/env');
    expect(env.PORT).toBe(3010);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.CV_UPLOAD_DIR).toBe('./uploads/cv');
    expect(env.CV_MAX_BYTES).toBe(5_242_880);
  });

  it('coerces PORT and CV_MAX_BYTES to numbers', async () => {
    process.env = { DATABASE_URL: 'postgresql://u:p@h:5432/d', PORT: '8080', CV_MAX_BYTES: '1024' } as any;
    const { env } = await import('../../config/env');
    expect(env.PORT).toBe(8080);
    expect(env.CV_MAX_BYTES).toBe(1024);
  });

  it('throws when DATABASE_URL missing', async () => {
    process.env = {} as any;
    await expect(import('../../config/env')).rejects.toThrow();
  });

  it('throws when NODE_ENV invalid', async () => {
    process.env = { DATABASE_URL: 'postgresql://u:p@h:5432/d', NODE_ENV: 'bogus' } as any;
    await expect(import('../../config/env')).rejects.toThrow();
  });
});
```

- [ ] **Step 4: Run test (fails)**

```bash
cd backend && npx jest src/tests/unit/env.test.ts
```

Expected: FAIL — "Cannot find module '../../config/env'".

- [ ] **Step 5: Implement** — `backend/src/config/env.ts`:

```ts
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  DATABASE_URL:      z.string().url(),
  DATABASE_URL_TEST: z.string().url().optional(),
  DATABASE_URL_E2E:  z.string().url().optional(),
  PORT:              z.coerce.number().int().min(1).max(65535).default(3010),
  NODE_ENV:          z.enum(['development', 'test', 'production', 'e2e']).default('development'),
  LOG_LEVEL:         z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  CV_UPLOAD_DIR:     z.string().default('./uploads/cv'),
  CV_MAX_BYTES:      z.coerce.number().int().positive().default(5_242_880),
});

export const env = envSchema.parse(process.env);
```

- [ ] **Step 6: Run test (passes)**

```bash
cd backend && npx jest src/tests/unit/env.test.ts
```

Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
git add backend/.env backend/.env.example backend/src/config/ backend/src/tests/unit/env.test.ts
git commit -m "feat(backend): zod-validated env loader"
```

### Task 5: Errors lib

**Files:**
- Create: `backend/src/lib/errors.ts`
- Create: `backend/src/tests/unit/errors.test.ts`

- [ ] **Step 1: Write failing test** — `backend/src/tests/unit/errors.test.ts`:

```ts
import {
  AppError, ValidationError, NotFoundError, ConflictError,
  PayloadTooLargeError, UnsupportedMediaError,
} from '../../lib/errors';

describe('errors', () => {
  it('AppError carries code, statusCode, details', () => {
    const e = new AppError('FOO', 'msg', 418, { x: 1 });
    expect(e.code).toBe('FOO');
    expect(e.statusCode).toBe(418);
    expect(e.message).toBe('msg');
    expect(e.details).toEqual({ x: 1 });
    expect(e).toBeInstanceOf(Error);
  });

  it('ValidationError defaults to 400 VALIDATION_ERROR', () => {
    const e = new ValidationError('bad', [{ path: 'email' }]);
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.statusCode).toBe(400);
    expect(e.details).toEqual([{ path: 'email' }]);
  });

  it('NotFoundError defaults to 404 NOT_FOUND with custom code optional', () => {
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new NotFoundError().code).toBe('NOT_FOUND');
    expect(new NotFoundError('CV_FILE_MISSING', 'no').code).toBe('CV_FILE_MISSING');
  });

  it('ConflictError carries 409 with custom code', () => {
    const e = new ConflictError('EMAIL_TAKEN', 'taken');
    expect(e.statusCode).toBe(409);
    expect(e.code).toBe('EMAIL_TAKEN');
  });

  it('PayloadTooLargeError is 413', () => {
    expect(new PayloadTooLargeError().statusCode).toBe(413);
  });

  it('UnsupportedMediaError is 415', () => {
    expect(new UnsupportedMediaError().statusCode).toBe(415);
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
cd backend && npx jest src/tests/unit/errors.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement** — `backend/src/lib/errors.ts`:

```ts
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number,
    public details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: unknown) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

export class NotFoundError extends AppError {
  constructor(code: string = 'NOT_FOUND', message = 'Resource not found') {
    super(code, message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(code, message, 409);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = 'Payload too large') {
    super('PAYLOAD_TOO_LARGE', message, 413);
  }
}

export class UnsupportedMediaError extends AppError {
  constructor(message = 'Unsupported media type') {
    super('UNSUPPORTED_MEDIA_TYPE', message, 415);
  }
}
```

- [ ] **Step 4: Run test (passes)**

```bash
cd backend && npx jest src/tests/unit/errors.test.ts
```

Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add backend/src/lib/errors.ts backend/src/tests/unit/errors.test.ts
git commit -m "feat(backend): typed error hierarchy"
```

### Task 6: Logger

**Files:**
- Create: `backend/src/lib/logger.ts`
- Create: `backend/src/tests/unit/logger.test.ts`

- [ ] **Step 1: Write failing test**:

```ts
describe('logger', () => {
  const ORIGINAL = process.env;
  beforeEach(() => { jest.resetModules(); process.env = { ...ORIGINAL, DATABASE_URL: 'postgresql://u:p@h:5432/d' }; });
  afterAll(() => { process.env = ORIGINAL; });

  it('respects LOG_LEVEL=warn (info suppressed)', async () => {
    process.env.LOG_LEVEL = 'warn';
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { logger } = await import('../../lib/logger');
    logger.info('hi');
    logger.warn('warn');
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith('warn');
    infoSpy.mockRestore(); warnSpy.mockRestore();
  });

  it('LOG_LEVEL=debug enables all', async () => {
    process.env.LOG_LEVEL = 'debug';
    const spies = ['error','warn','info','debug'].map(m => jest.spyOn(console, m as any).mockImplementation(() => {}));
    const { logger } = await import('../../lib/logger');
    logger.error('e'); logger.warn('w'); logger.info('i'); logger.debug('d');
    spies.forEach(s => expect(s).toHaveBeenCalled());
    spies.forEach(s => s.mockRestore());
  });
});
```

- [ ] **Step 2: Run (fails)**

```bash
cd backend && npx jest src/tests/unit/logger.test.ts
```

- [ ] **Step 3: Implement** — `backend/src/lib/logger.ts`:

```ts
import { env } from '../config/env';

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 } as const;
type Level = keyof typeof LEVELS;

function shouldLog(level: Level): boolean {
  return LEVELS[level] <= LEVELS[env.LOG_LEVEL];
}

export const logger = {
  error: (...args: unknown[]) => shouldLog('error') && console.error(...args),
  warn:  (...args: unknown[]) => shouldLog('warn')  && console.warn(...args),
  info:  (...args: unknown[]) => shouldLog('info')  && console.info(...args),
  debug: (...args: unknown[]) => shouldLog('debug') && console.debug(...args),
};
```

- [ ] **Step 4: Run (passes)** — expect 2 tests pass.
- [ ] **Step 5: Commit**

```bash
git add backend/src/lib/logger.ts backend/src/tests/unit/logger.test.ts
git commit -m "feat(backend): LOG_LEVEL-aware logger wrapper"
```

### Task 7: File storage

**Files:**
- Create: `backend/src/lib/file-storage.ts`
- Create: `backend/src/tests/unit/file-storage.test.ts`
- Create: `backend/uploads/cv/.gitkeep`
- Modify: `backend/.gitignore`

- [ ] **Step 1: Create upload dir + gitkeep**

```bash
mkdir -p backend/uploads/cv && touch backend/uploads/cv/.gitkeep
```

- [ ] **Step 2: Update `backend/.gitignore`** — append:

```
uploads/cv/*
!uploads/cv/.gitkeep
```

- [ ] **Step 3: Write failing test** — `backend/src/tests/unit/file-storage.test.ts`:

```ts
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { FileStorage } from '../../lib/file-storage';

describe('FileStorage', () => {
  let tmpDir: string;
  let storage: FileStorage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cv-test-'));
    storage = new FileStorage(tmpDir);
  });
  afterEach(async () => { await fs.rm(tmpDir, { recursive: true, force: true }); });

  it('save() writes buffer with UUID name + sanitized extension', async () => {
    const meta = await storage.save({
      buffer: Buffer.from('hello'),
      originalName: 'Mi CV (final).PDF',
      mimeType: 'application/pdf',
    });
    expect(meta.storagePath).toMatch(/[0-9a-f-]{36}\.pdf$/);
    expect(meta.mimeType).toBe('application/pdf');
    expect(meta.sizeBytes).toBe(5);
    expect(meta.originalName).toBe('Mi CV (final).PDF');
    const written = await fs.readFile(meta.storagePath);
    expect(written.toString()).toBe('hello');
  });

  it('save() rejects extension other than .pdf or .docx', async () => {
    await expect(storage.save({
      buffer: Buffer.from('x'), originalName: 'evil.exe', mimeType: 'application/octet-stream',
    })).rejects.toThrow();
  });

  it('delete() removes the file', async () => {
    const meta = await storage.save({
      buffer: Buffer.from('a'), originalName: 'cv.pdf', mimeType: 'application/pdf',
    });
    await storage.delete(meta.storagePath);
    await expect(fs.access(meta.storagePath)).rejects.toThrow();
  });

  it('delete() is idempotent when file already missing', async () => {
    await expect(storage.delete(path.join(tmpDir, 'missing.pdf'))).resolves.toBeUndefined();
  });

  it('createReadStream() throws if path escapes baseDir', () => {
    const escapingPath = path.join(tmpDir, '..', '..', 'etc', 'passwd');
    expect(() => storage.createReadStream(escapingPath)).toThrow(/outside upload dir/);
  });

  it('createReadStream() throws if file missing', () => {
    expect(() => storage.createReadStream(path.join(tmpDir, 'missing.pdf'))).toThrow(/ENOENT|missing/i);
  });
});
```

- [ ] **Step 4: Run (fails)** — `cd backend && npx jest src/tests/unit/file-storage.test.ts`.

- [ ] **Step 5: Implement** — `backend/src/lib/file-storage.ts`:

```ts
import * as fs from 'fs';
import * as fsp from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { logger } from './logger';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);

export interface SavedCvMetadata {
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SaveInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export class FileStorage {
  constructor(private readonly baseDir: string) {}

  async save(input: SaveInput): Promise<SavedCvMetadata> {
    const ext = path.extname(input.originalName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error(`Unsupported extension: ${ext}`);
    }
    await fsp.mkdir(this.baseDir, { recursive: true });
    const storagePath = path.join(this.baseDir, `${uuidv4()}${ext}`);
    await fsp.writeFile(storagePath, input.buffer);
    return {
      storagePath,
      originalName: input.originalName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(filePath: string): Promise<void> {
    try {
      await fsp.unlink(filePath);
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        logger.warn(`FileStorage.delete: file already missing: ${filePath}`);
        return;
      }
      throw err;
    }
  }

  createReadStream(filePath: string): fs.ReadStream {
    const resolved = path.resolve(filePath);
    const base = path.resolve(this.baseDir);
    if (!resolved.startsWith(base + path.sep) && resolved !== base) {
      throw new Error(`Path outside upload dir: ${filePath}`);
    }
    if (!fs.existsSync(resolved)) {
      throw new Error(`ENOENT: file missing: ${filePath}`);
    }
    return fs.createReadStream(resolved);
  }
}
```

- [ ] **Step 6: Run (passes)** — expect 6 tests pass.

- [ ] **Step 7: Commit**

```bash
git add backend/src/lib/file-storage.ts backend/src/tests/unit/file-storage.test.ts backend/uploads/cv/.gitkeep backend/.gitignore
git commit -m "feat(backend): filesystem CV storage with UUID + path traversal guard"
```

### Task 8: Zod schemas

**Files:**
- Create: `backend/src/schemas/candidate.schema.ts`
- Create: `backend/src/tests/unit/candidate.schema.test.ts`

- [ ] **Step 1: Write failing test** — `backend/src/tests/unit/candidate.schema.test.ts`:

```ts
import {
  candidateCreateSchema, educationSchema, workExperienceSchema, listQuerySchema, uuidParamSchema,
} from '../../schemas/candidate.schema';

const baseCandidate = {
  firstName: 'Ana', lastName: 'García', email: 'ana@example.com',
};

describe('candidateCreateSchema', () => {
  it('accepts minimal required input', () => {
    const r = candidateCreateSchema.safeParse(baseCandidate);
    expect(r.success).toBe(true);
  });

  it('rejects missing firstName', () => {
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, firstName: '' });
    expect(r.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, email: 'not-an-email' });
    expect(r.success).toBe(false);
  });

  it('accepts valid optional fields', () => {
    const r = candidateCreateSchema.safeParse({
      ...baseCandidate,
      phone: '+34 600 123 456',
      birthDate: '1990-01-15',
      linkedinUrl: 'https://linkedin.com/in/ana',
      notes: 'Top candidate',
      address: { street: 'Calle X 1', city: 'Madrid', postalCode: '28001', country: 'ES' },
      educations: [{ institution: 'UPM', degree: 'MSc CS', startDate: '2018-09-01', endDate: '2020-06-30' }],
      workExperiences: [{ company: 'Acme', position: 'Dev', startDate: '2020-07-01' }],
    });
    expect(r.success).toBe(true);
  });

  it('rejects linkedinUrl that is not a URL', () => {
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, linkedinUrl: 'not-a-url' });
    expect(r.success).toBe(false);
  });

  it('rejects phone with weird chars', () => {
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, phone: 'abc<script>' });
    expect(r.success).toBe(false);
  });

  it('rejects more than 50 educations', () => {
    const edu = { institution: 'X', degree: 'Y', startDate: '2020-01-01' };
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, educations: Array(51).fill(edu) });
    expect(r.success).toBe(false);
  });

  it('rejects more than 50 workExperiences', () => {
    const we = { company: 'X', position: 'Y', startDate: '2020-01-01' };
    const r = candidateCreateSchema.safeParse({ ...baseCandidate, workExperiences: Array(51).fill(we) });
    expect(r.success).toBe(false);
  });
});

describe('educationSchema', () => {
  it('rejects endDate before startDate', () => {
    const r = educationSchema.safeParse({
      institution: 'X', degree: 'Y', startDate: '2020-06-01', endDate: '2019-06-01',
    });
    expect(r.success).toBe(false);
  });

  it('accepts endDate null (en curso)', () => {
    const r = educationSchema.safeParse({
      institution: 'X', degree: 'Y', startDate: '2020-01-01', endDate: null,
    });
    expect(r.success).toBe(true);
  });
});

describe('workExperienceSchema', () => {
  it('accepts description up to 2000 chars', () => {
    const r = workExperienceSchema.safeParse({
      company: 'X', position: 'Y', startDate: '2020-01-01', description: 'a'.repeat(2000),
    });
    expect(r.success).toBe(true);
  });

  it('rejects description over 2000 chars', () => {
    const r = workExperienceSchema.safeParse({
      company: 'X', position: 'Y', startDate: '2020-01-01', description: 'a'.repeat(2001),
    });
    expect(r.success).toBe(false);
  });
});

describe('listQuerySchema', () => {
  it('uses defaults when empty', () => {
    const r = listQuerySchema.parse({});
    expect(r.page).toBe(1);
    expect(r.pageSize).toBe(10);
  });

  it('coerces strings', () => {
    const r = listQuerySchema.parse({ page: '3', pageSize: '25' });
    expect(r.page).toBe(3);
    expect(r.pageSize).toBe(25);
  });

  it('rejects pageSize > 50', () => {
    expect(listQuerySchema.safeParse({ pageSize: '51' }).success).toBe(false);
  });

  it('rejects page < 1', () => {
    expect(listQuerySchema.safeParse({ page: '0' }).success).toBe(false);
  });
});

describe('uuidParamSchema', () => {
  it('accepts a valid uuid', () => {
    const r = uuidParamSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' });
    expect(r.success).toBe(true);
  });

  it('rejects non-uuid', () => {
    expect(uuidParamSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run (fails)** — `cd backend && npx jest src/tests/unit/candidate.schema.test.ts`.

- [ ] **Step 3: Implement** — `backend/src/schemas/candidate.schema.ts`:

```ts
import { z } from 'zod';

export const addressSchema = z.object({
  street:     z.string().max(200).nullish(),
  city:       z.string().max(100).nullish(),
  postalCode: z.string().max(20).nullish(),
  country:    z.string().max(100).nullish(),
}).nullish();

export const educationSchema = z.object({
  institution: z.string().min(1).max(200),
  degree:      z.string().min(1).max(200),
  startDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  endDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
}).refine(
  (d) => !d.endDate || d.endDate >= d.startDate,
  { message: 'END_BEFORE_START', path: ['endDate'] },
);

export const workExperienceSchema = z.object({
  company:     z.string().min(1).max(200),
  position:    z.string().min(1).max(200),
  description: z.string().max(2000).nullish(),
  startDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  endDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
}).refine(
  (d) => !d.endDate || d.endDate >= d.startDate,
  { message: 'END_BEFORE_START', path: ['endDate'] },
);

export const candidateCreateSchema = z.object({
  firstName:   z.string().min(1).max(100),
  lastName:    z.string().min(1).max(100),
  email:       z.string().email().max(255),
  phone:       z.string().regex(/^[+()\d\s-]{7,30}$/).nullish(),
  birthDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  linkedinUrl: z.string().url().max(500).nullish(),
  notes:       z.string().max(5000).nullish(),
  address:     addressSchema,
  educations:      z.array(educationSchema).max(50).default([]),
  workExperiences: z.array(workExperienceSchema).max(50).default([]),
});

export const listQuerySchema = z.object({
  page:     z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export type CandidateCreateInput   = z.infer<typeof candidateCreateSchema>;
export type EducationInput         = z.infer<typeof educationSchema>;
export type WorkExperienceInput    = z.infer<typeof workExperienceSchema>;
export type ListQueryInput         = z.infer<typeof listQuerySchema>;
```

- [ ] **Step 4: Run (passes)** — expect all tests pass.

- [ ] **Step 5: Commit**

```bash
git add backend/src/schemas/ backend/src/tests/unit/candidate.schema.test.ts
git commit -m "feat(backend): zod schemas for candidate create/list/params"
```

### Task 9: Async handler

**Files:**
- Create: `backend/src/lib/async-handler.ts`
- Create: `backend/src/tests/unit/async-handler.test.ts`

- [ ] **Step 1: Write failing test**:

```ts
import { asyncHandler } from '../../lib/async-handler';

describe('asyncHandler', () => {
  it('passes value-returning handler through', async () => {
    const next = jest.fn();
    const fn = asyncHandler(async (_req: any, res: any) => { res.body = 'ok'; });
    const res: any = {};
    await fn({} as any, res, next);
    expect(res.body).toBe('ok');
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards async errors to next()', async () => {
    const next = jest.fn();
    const err = new Error('boom');
    const fn = asyncHandler(async () => { throw err; });
    await fn({} as any, {} as any, next);
    expect(next).toHaveBeenCalledWith(err);
  });
});
```

- [ ] **Step 2: Run (fails)**.

- [ ] **Step 3: Implement** — `backend/src/lib/async-handler.ts`:

```ts
import { Request, Response, NextFunction, RequestHandler } from 'express';

export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
```

- [ ] **Step 4: Run (passes)** — 2 tests.

- [ ] **Step 5: Commit**

```bash
git add backend/src/lib/async-handler.ts backend/src/tests/unit/async-handler.test.ts
git commit -m "feat(backend): asyncHandler wrapper"
```

### Task 10: Error-handler middleware

**Files:**
- Create: `backend/src/middlewares/error-handler.ts`
- Create: `backend/src/tests/unit/error-handler.test.ts`

- [ ] **Step 1: Write failing test** — `backend/src/tests/unit/error-handler.test.ts`:

```ts
import { errorHandler } from '../../middlewares/error-handler';
import { ValidationError, NotFoundError, ConflictError, PayloadTooLargeError } from '../../lib/errors';
import { ZodError, z } from 'zod';
import { Prisma } from '@prisma/client';

function mockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  it('maps AppError to its statusCode + code', () => {
    const res = mockRes();
    errorHandler(new ValidationError('bad', [{ path: 'x' }]), {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR', message: 'bad', details: [{ path: 'x' }] } });
  });

  it('maps NotFoundError', () => {
    const res = mockRes();
    errorHandler(new NotFoundError(), {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('maps ConflictError', () => {
    const res = mockRes();
    errorHandler(new ConflictError('EMAIL_TAKEN', 'taken'), {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'EMAIL_TAKEN', message: 'taken' } });
  });

  it('maps ZodError to 400 VALIDATION_ERROR', () => {
    const res = mockRes();
    let zErr!: ZodError;
    try { z.object({ a: z.string() }).parse({}); } catch (e) { zErr = e as ZodError; }
    errorHandler(zErr, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('VALIDATION_ERROR');
  });

  it('maps Prisma P2002 to 409 EMAIL_TAKEN', () => {
    const res = mockRes();
    const err = new Prisma.PrismaClientKnownRequestError('unique violation', { code: 'P2002', clientVersion: 'x', meta: { target: ['email'] } } as any);
    errorHandler(err, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('EMAIL_TAKEN');
  });

  it('maps MulterError LIMIT_FILE_SIZE to 413', () => {
    const res = mockRes();
    const err: any = new Error('File too large');
    err.name = 'MulterError';
    err.code = 'LIMIT_FILE_SIZE';
    errorHandler(err, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(413);
  });

  it('falls back to 500 INTERNAL for unknown errors', () => {
    const res = mockRes();
    errorHandler(new Error('boom'), {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('INTERNAL');
  });
});
```

- [ ] **Step 2: Run (fails)**.

- [ ] **Step 3: Implement** — `backend/src/middlewares/error-handler.ts`:

```ts
import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError, ValidationError, ConflictError, PayloadTooLargeError } from '../lib/errors';
import { logger } from '../lib/logger';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    const body: any = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) body.error.details = err.details;
    res.status(err.statusCode).json(body);
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: err.issues },
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    const target = (err.meta?.target as string[] | undefined) ?? [];
    if (target.includes('email')) {
      res.status(409).json({ error: { code: 'EMAIL_TAKEN', message: 'Email already exists' } });
      return;
    }
    res.status(409).json({ error: { code: 'CONFLICT', message: 'Unique constraint violation' } });
    return;
  }
  if (err && (err as any).name === 'MulterError' && (err as any).code === 'LIMIT_FILE_SIZE') {
    const e = new PayloadTooLargeError('CV exceeds maximum allowed size');
    res.status(e.statusCode).json({ error: { code: e.code, message: e.message } });
    return;
  }
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
};
```

- [ ] **Step 4: Run (passes)** — expect 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add backend/src/middlewares/error-handler.ts backend/src/tests/unit/error-handler.test.ts
git commit -m "feat(backend): central error handler with ZodError/Prisma/Multer mapping"
```

### Task 11: Prisma singleton

**Files:**
- Create: `backend/src/lib/prisma.ts`

- [ ] **Step 1: Implement** — `backend/src/lib/prisma.ts`:

```ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/lib/prisma.ts
git commit -m "feat(backend): prisma singleton"
```

### Task 12: Upload middleware

**Files:**
- Create: `backend/src/middlewares/upload.middleware.ts`
- Create: `backend/src/tests/unit/upload.middleware.test.ts`
- Create test fixtures: `backend/src/tests/fixtures/sample.pdf`, `backend/src/tests/fixtures/sample.docx`, `backend/src/tests/fixtures/disguised.pdf`

- [ ] **Step 1: Generate fixtures**

```bash
mkdir -p backend/src/tests/fixtures
printf '%%PDF-1.4\n%%EOF\n' > backend/src/tests/fixtures/sample.pdf
python3 -c "import zipfile; z=zipfile.ZipFile('backend/src/tests/fixtures/sample.docx','w'); z.writestr('[Content_Types].xml','<?xml version=\"1.0\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"/>'); z.writestr('word/document.xml','<?xml version=\"1.0\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body/></w:document>'); z.close()"
printf 'MZ\x00\x00not-a-pdf' > backend/src/tests/fixtures/disguised.pdf
```

Note: `sample.docx` is a minimal but valid ZIP-based DOCX magic-byte structure. `sample.pdf` starts with `%PDF-`. `disguised.pdf` starts with `MZ` (EXE magic).

- [ ] **Step 2: Write failing test** — `backend/src/tests/unit/upload.middleware.test.ts`:

```ts
import express from 'express';
import request from 'supertest';
import path from 'path';
import { cvUploadMiddleware } from '../../middlewares/upload.middleware';
import { errorHandler } from '../../middlewares/error-handler';

function buildApp() {
  const app = express();
  app.post('/upload', cvUploadMiddleware, (req, res) => {
    res.json({ ok: true, mime: (req as any).cvMimeType, size: req.file?.size });
  });
  app.use(errorHandler);
  return app;
}

describe('cvUploadMiddleware', () => {
  const fix = (n: string) => path.join(__dirname, '..', 'fixtures', n);

  it('accepts a valid PDF', async () => {
    const res = await request(buildApp()).post('/upload').attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(200);
    expect(res.body.mime).toBe('application/pdf');
  });

  it('accepts a valid DOCX', async () => {
    const res = await request(buildApp()).post('/upload').attach('cv', fix('sample.docx'));
    expect(res.status).toBe(200);
    expect(res.body.mime).toMatch(/docx|zip|officedocument/);
  });

  it('rejects EXE renamed to .pdf with 415', async () => {
    const res = await request(buildApp()).post('/upload').attach('cv', fix('disguised.pdf'));
    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('rejects request without cv field with 400 CV_MISSING', async () => {
    const res = await request(buildApp()).post('/upload');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CV_MISSING');
  });
});
```

- [ ] **Step 3: Run (fails)**.

- [ ] **Step 4: Implement** — `backend/src/middlewares/upload.middleware.ts`:

```ts
import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import FileType from 'file-type';
import { env } from '../config/env';
import { ValidationError, UnsupportedMediaError } from '../lib/errors';

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  // file-type returns generic 'application/zip' for some DOCX — accept only when ext matches
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.CV_MAX_BYTES },
}).single('cv');

export function cvUploadMiddleware(req: Request, res: Response, next: NextFunction): void {
  upload(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next(new ValidationError('CV file is required', undefined).constructor === Error ? new (require('../lib/errors').AppError)('CV_MISSING', 'CV file is required', 400) : new (require('../lib/errors').AppError)('CV_MISSING', 'CV file is required', 400));
    try {
      const type = await FileType.fromBuffer(req.file.buffer);
      const ext = req.file.originalname.toLowerCase();
      const isPdf  = type?.mime === 'application/pdf' && ext.endsWith('.pdf');
      const isDocx = (type?.mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                      || type?.mime === 'application/zip') && ext.endsWith('.docx');
      if (!isPdf && !isDocx) {
        return next(new UnsupportedMediaError('Only PDF and DOCX are allowed'));
      }
      (req as any).cvMimeType = isPdf ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      next();
    } catch (e) { next(e); }
  });
}
```

Note: keep the `CV_MISSING` semantics clean — clean implementation:

```ts
import { AppError } from '../lib/errors';
// inside the callback, when !req.file:
return next(new AppError('CV_MISSING', 'CV file is required', 400));
```

(Use the clean form; the ternary above is shown to make the intent obvious but rewrite to direct `new AppError(...)`.)

- [ ] **Step 5: Run (passes)** — expect 4 tests pass.

- [ ] **Step 6: Commit**

```bash
git add backend/src/middlewares/upload.middleware.ts backend/src/tests/unit/upload.middleware.test.ts backend/src/tests/fixtures/
git commit -m "feat(backend): multer + file-type magic byte upload middleware"
```

### Task 13: Set up test DB + integration test infrastructure

**Files:**
- Create: `backend/scripts/create-test-dbs.sh`
- Create: `backend/src/tests/integration/setup.ts`
- Create: `backend/src/tests/integration/jest.integration.config.js`
- Modify: `backend/package.json` (scripts)

- [ ] **Step 1: Create DB setup script** — `backend/scripts/create-test-dbs.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
source <(grep -E '^(DB_|DATABASE_URL)' .env | sed 's/^/export /')

for DB in "${DB_NAME}_test" "${DB_NAME}_e2e"; do
  PGPASSWORD="$DB_PASSWORD" psql -h localhost -p "$DB_PORT" -U "$DB_USER" -tc \
    "SELECT 1 FROM pg_database WHERE datname='$DB'" | grep -q 1 || \
  PGPASSWORD="$DB_PASSWORD" psql -h localhost -p "$DB_PORT" -U "$DB_USER" -c "CREATE DATABASE \"$DB\";"
done

DATABASE_URL="$DATABASE_URL_TEST" npx prisma migrate deploy
DATABASE_URL="$DATABASE_URL_E2E"  npx prisma migrate deploy
```

```bash
chmod +x backend/scripts/create-test-dbs.sh
```

- [ ] **Step 2: Create integration setup** — `backend/src/tests/integration/setup.ts`:

```ts
import { Client } from 'pg';

export async function truncateAll(): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('TRUNCATE candidate_cvs, work_experiences, educations, candidates RESTART IDENTITY CASCADE');
  } finally { await client.end(); }
}
```

- [ ] **Step 3: Create integration jest config** — `backend/src/tests/integration/jest.integration.config.js`:

```js
const dotenv = require('dotenv');
dotenv.config();
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

module.exports = {
  rootDir: '../../..',
  roots: ['<rootDir>/src/tests/integration'],
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  testRegex: '(/integration/.*\\.test\\.ts)$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
};
```

- [ ] **Step 4: Update `backend/package.json` scripts** — add:

```json
"db:create:tests": "./scripts/create-test-dbs.sh",
"test:unit":        "jest --config jest.config.js",
"test:integration": "jest --config src/tests/integration/jest.integration.config.js --runInBand",
"test":             "npm run test:unit && npm run test:integration"
```

- [ ] **Step 5: Run setup script (manual one-time)**

```bash
cd backend && npm run db:create:tests
```

Expected: `LTIdb_test` and `LTIdb_e2e` created; migrations applied. Verify with `psql -l`.

- [ ] **Step 6: Commit**

```bash
git add backend/scripts/ backend/src/tests/integration/setup.ts backend/src/tests/integration/jest.integration.config.js backend/package.json
git commit -m "chore(backend): test DB setup script + integration jest config"
```

### Task 14: Candidates repository (integration test)

**Files:**
- Create: `backend/src/repositories/candidates.repository.ts`
- Create: `backend/src/tests/integration/candidates.repository.test.ts`

- [ ] **Step 1: Write failing test** — `backend/src/tests/integration/candidates.repository.test.ts`:

```ts
import { CandidatesRepository } from '../../repositories/candidates.repository';
import prisma from '../../lib/prisma';
import { truncateAll } from './setup';

const repo = new CandidatesRepository(prisma);

const validCandidate = {
  firstName: 'Ana', lastName: 'García', email: 'ana@example.com',
  phone: null, birthDate: null, linkedinUrl: null, notes: null,
  addressStreet: null, addressCity: null, addressPostalCode: null, addressCountry: null,
};
const validCv = { originalName: 'cv.pdf', storagePath: '/tmp/x.pdf', mimeType: 'application/pdf', sizeBytes: 100 };

describe('CandidatesRepository', () => {
  beforeEach(async () => { await truncateAll(); });
  afterAll(async () => { await prisma.$disconnect(); });

  it('createWithRelations persists candidate + CV + relations', async () => {
    const c = await repo.createWithRelations(validCandidate, [
      { institution: 'UPM', degree: 'MSc', startDate: new Date('2018-09-01'), endDate: null },
    ], [
      { company: 'Acme', position: 'Dev', description: null, startDate: new Date('2020-07-01'), endDate: null },
    ], validCv);

    expect(c.id).toMatch(/[0-9a-f-]{36}/);
    expect(c.educations).toHaveLength(1);
    expect(c.workExperiences).toHaveLength(1);
    expect(c.cv?.originalName).toBe('cv.pdf');
  });

  it('createWithRelations throws Prisma P2002 on duplicate email', async () => {
    await repo.createWithRelations(validCandidate, [], [], validCv);
    await expect(
      repo.createWithRelations(validCandidate, [], [], { ...validCv, storagePath: '/tmp/y.pdf' }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('findManyPaginated returns ordered by createdAt DESC with skip/take', async () => {
    for (let i = 0; i < 5; i++) {
      await repo.createWithRelations({ ...validCandidate, email: `a${i}@x.com` }, [], [],
        { ...validCv, storagePath: `/tmp/${i}.pdf` });
    }
    const items = await repo.findManyPaginated(0, 3);
    expect(items).toHaveLength(3);
    const all = await repo.findManyPaginated(0, 10);
    expect(all[0].createdAt.getTime()).toBeGreaterThanOrEqual(all[4].createdAt.getTime());
  });

  it('count returns total', async () => {
    for (let i = 0; i < 3; i++) {
      await repo.createWithRelations({ ...validCandidate, email: `b${i}@x.com` }, [], [],
        { ...validCv, storagePath: `/tmp/b${i}.pdf` });
    }
    expect(await repo.count()).toBe(3);
  });

  it('findByIdWithCv returns null when not found', async () => {
    expect(await repo.findByIdWithCv('00000000-0000-0000-0000-000000000000')).toBeNull();
  });

  it('findByIdWithCv returns candidate with cv', async () => {
    const created = await repo.createWithRelations(validCandidate, [], [], validCv);
    const found = await repo.findByIdWithCv(created.id);
    expect(found?.cv?.storagePath).toBe('/tmp/x.pdf');
  });

  it('deleteById removes candidate and cascades children', async () => {
    const c = await repo.createWithRelations(validCandidate, [
      { institution: 'X', degree: 'Y', startDate: new Date('2020-01-01'), endDate: null },
    ], [], validCv);
    await repo.deleteById(c.id);
    expect(await repo.findByIdWithCv(c.id)).toBeNull();
    const eduCount = await prisma.education.count({ where: { candidateId: c.id } });
    expect(eduCount).toBe(0);
  });

  it('findCvByCandidateId returns CV row', async () => {
    const c = await repo.createWithRelations(validCandidate, [], [], validCv);
    const cv = await repo.findCvByCandidateId(c.id);
    expect(cv?.storagePath).toBe('/tmp/x.pdf');
  });
});
```

- [ ] **Step 2: Run (fails)** — `cd backend && npm run test:integration`.

- [ ] **Step 3: Implement** — `backend/src/repositories/candidates.repository.ts`:

```ts
import { PrismaClient, Candidate, Education, WorkExperience, CandidateCv } from '@prisma/client';

export interface CandidateData {
  firstName: string; lastName: string; email: string;
  phone: string | null; birthDate: Date | null; linkedinUrl: string | null; notes: string | null;
  addressStreet: string | null; addressCity: string | null;
  addressPostalCode: string | null; addressCountry: string | null;
}
export interface EducationData {
  institution: string; degree: string; startDate: Date; endDate: Date | null;
}
export interface WorkExperienceData {
  company: string; position: string; description: string | null;
  startDate: Date; endDate: Date | null;
}
export interface CvData {
  originalName: string; storagePath: string; mimeType: string; sizeBytes: number;
}

export type CandidateWithRelations = Candidate & {
  educations: Education[]; workExperiences: WorkExperience[]; cv: CandidateCv | null;
};

export class CandidatesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  createWithRelations(
    candidate: CandidateData,
    educations: EducationData[],
    workExperiences: WorkExperienceData[],
    cv: CvData,
  ): Promise<CandidateWithRelations> {
    return this.prisma.candidate.create({
      data: {
        ...candidate,
        educations: { create: educations },
        workExperiences: { create: workExperiences },
        cv: { create: cv },
      },
      include: { educations: true, workExperiences: true, cv: true },
    });
  }

  findManyPaginated(skip: number, take: number): Promise<(Candidate & { cv: CandidateCv | null })[]> {
    return this.prisma.candidate.findMany({
      skip, take,
      orderBy: { createdAt: 'desc' },
      include: { cv: true },
    });
  }

  count(): Promise<number> { return this.prisma.candidate.count(); }

  findByIdWithCv(id: string): Promise<CandidateWithRelations | null> {
    return this.prisma.candidate.findUnique({
      where: { id },
      include: { educations: true, workExperiences: true, cv: true },
    });
  }

  findCvByCandidateId(candidateId: string): Promise<CandidateCv | null> {
    return this.prisma.candidateCv.findUnique({ where: { candidateId } });
  }

  async deleteById(id: string): Promise<void> {
    await this.prisma.candidate.delete({ where: { id } });
  }
}
```

- [ ] **Step 4: Run (passes)** — expect all integration tests pass.

- [ ] **Step 5: Commit**

```bash
git add backend/src/repositories/ backend/src/tests/integration/candidates.repository.test.ts
git commit -m "feat(backend): candidates repository with cascade delete + pagination"
```

### Task 15: Candidates service

**Files:**
- Create: `backend/src/services/candidates.service.ts`
- Create: `backend/src/tests/unit/candidates.service.test.ts`

- [ ] **Step 1: Write failing test** — `backend/src/tests/unit/candidates.service.test.ts`:

```ts
import { CandidatesService } from '../../services/candidates.service';
import { NotFoundError, ConflictError } from '../../lib/errors';

const mockRepo: any = {
  createWithRelations: jest.fn(), findManyPaginated: jest.fn(), count: jest.fn(),
  findByIdWithCv: jest.fn(), findCvByCandidateId: jest.fn(), deleteById: jest.fn(),
};
const mockStorage: any = { save: jest.fn(), delete: jest.fn(), createReadStream: jest.fn() };

const svc = new CandidatesService(mockRepo, mockStorage);

const baseInput = {
  firstName: 'Ana', lastName: 'García', email: 'ana@x.com',
  phone: null, birthDate: null, linkedinUrl: null, notes: null,
  address: null, educations: [], workExperiences: [],
};
const cvFile = { buffer: Buffer.from('pdf'), originalname: 'cv.pdf', mimetype: 'application/pdf', size: 3 } as any;

describe('CandidatesService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('createCandidate saves CV then persists; returns view', async () => {
    mockStorage.save.mockResolvedValue({ storagePath: '/x.pdf', originalName: 'cv.pdf', mimeType: 'application/pdf', sizeBytes: 3 });
    mockRepo.createWithRelations.mockResolvedValue({
      id: 'u1', ...baseInput, addressStreet: null, addressCity: null, addressPostalCode: null, addressCountry: null,
      educations: [], workExperiences: [],
      cv: { id: 'cv1', candidateId: 'u1', originalName: 'cv.pdf', storagePath: '/x.pdf', mimeType: 'application/pdf', sizeBytes: 3, uploadedAt: new Date() },
      createdAt: new Date(), updatedAt: new Date(),
    });
    const result = await svc.createCandidate(baseInput, cvFile, 'application/pdf');
    expect(mockStorage.save).toHaveBeenCalled();
    expect(mockRepo.createWithRelations).toHaveBeenCalled();
    expect(result.id).toBe('u1');
    expect(result.cv?.downloadUrl).toBe('/api/v1/candidates/u1/cv');
  });

  it('createCandidate rolls back CV file when repo throws', async () => {
    mockStorage.save.mockResolvedValue({ storagePath: '/x.pdf', originalName: 'cv.pdf', mimeType: 'application/pdf', sizeBytes: 3 });
    mockRepo.createWithRelations.mockRejectedValue({ code: 'P2002' });
    await expect(svc.createCandidate(baseInput, cvFile, 'application/pdf')).rejects.toBeDefined();
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
  });

  it('listCandidates returns paginated response', async () => {
    mockRepo.count.mockResolvedValue(23);
    mockRepo.findManyPaginated.mockResolvedValue([
      { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', phone: null, createdAt: new Date(), cv: null },
    ]);
    const r = await svc.listCandidates({ page: 2, pageSize: 10 });
    expect(mockRepo.findManyPaginated).toHaveBeenCalledWith(10, 10);
    expect(r.total).toBe(23);
    expect(r.page).toBe(2);
    expect(r.totalPages).toBe(3);
    expect(r.items[0].id).toBe('1');
  });

  it('deleteCandidate throws NotFoundError when missing', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue(null);
    await expect(svc.deleteCandidate('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deleteCandidate deletes CV file then row', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue({ id: 'u1', cv: { storagePath: '/x.pdf' } });
    await svc.deleteCandidate('u1');
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
    expect(mockRepo.deleteById).toHaveBeenCalledWith('u1');
  });

  it('getCv throws NotFoundError when CV row missing', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue(null);
    await expect(svc.getCv('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('getCv returns stream + metadata when present', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue({ storagePath: '/x.pdf', mimeType: 'application/pdf', originalName: 'cv.pdf', sizeBytes: 10 });
    mockStorage.createReadStream.mockReturnValue('stream-obj');
    const r = await svc.getCv('u1');
    expect(r.stream).toBe('stream-obj');
    expect(r.metadata.mimeType).toBe('application/pdf');
  });
});
```

- [ ] **Step 2: Run (fails)**.

- [ ] **Step 3: Implement** — `backend/src/services/candidates.service.ts`:

```ts
import { CandidatesRepository, CandidateWithRelations } from '../repositories/candidates.repository';
import { FileStorage } from '../lib/file-storage';
import { NotFoundError, ConflictError } from '../lib/errors';
import type { CandidateCreateInput, ListQueryInput } from '../schemas/candidate.schema';
import { logger } from '../lib/logger';

export interface CandidateView {
  id: string; firstName: string; lastName: string; email: string;
  phone: string | null; birthDate: string | null; linkedinUrl: string | null; notes: string | null;
  address: { street: string|null; city: string|null; postalCode: string|null; country: string|null } | null;
  educations: Array<{ id: string; institution: string; degree: string; startDate: string; endDate: string | null }>;
  workExperiences: Array<{ id: string; company: string; position: string; description: string | null; startDate: string; endDate: string | null }>;
  cv: { id: string; originalName: string; mimeType: string; sizeBytes: number; uploadedAt: string; downloadUrl: string } | null;
  createdAt: string; updatedAt: string;
}

const isoDate = (d: Date | null) => d ? d.toISOString().slice(0, 10) : null;

function toView(c: CandidateWithRelations): CandidateView {
  return {
    id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email,
    phone: c.phone, birthDate: isoDate(c.birthDate), linkedinUrl: c.linkedinUrl, notes: c.notes,
    address: (c.addressStreet || c.addressCity || c.addressPostalCode || c.addressCountry)
      ? { street: c.addressStreet, city: c.addressCity, postalCode: c.addressPostalCode, country: c.addressCountry }
      : null,
    educations: c.educations.map(e => ({
      id: e.id, institution: e.institution, degree: e.degree,
      startDate: isoDate(e.startDate)!, endDate: isoDate(e.endDate),
    })),
    workExperiences: c.workExperiences.map(w => ({
      id: w.id, company: w.company, position: w.position, description: w.description,
      startDate: isoDate(w.startDate)!, endDate: isoDate(w.endDate),
    })),
    cv: c.cv ? {
      id: c.cv.id, originalName: c.cv.originalName, mimeType: c.cv.mimeType, sizeBytes: c.cv.sizeBytes,
      uploadedAt: c.cv.uploadedAt.toISOString(),
      downloadUrl: `/api/v1/candidates/${c.id}/cv`,
    } : null,
    createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString(),
  };
}

export class CandidatesService {
  constructor(private readonly repo: CandidatesRepository, private readonly storage: FileStorage) {}

  async createCandidate(input: CandidateCreateInput, cvFile: Express.Multer.File, validatedMime: string): Promise<CandidateView> {
    const saved = await this.storage.save({
      buffer: cvFile.buffer, originalName: cvFile.originalname, mimeType: validatedMime,
    });
    try {
      const candidate = await this.repo.createWithRelations(
        {
          firstName: input.firstName, lastName: input.lastName, email: input.email,
          phone: input.phone ?? null, birthDate: input.birthDate ? new Date(input.birthDate) : null,
          linkedinUrl: input.linkedinUrl ?? null, notes: input.notes ?? null,
          addressStreet: input.address?.street ?? null, addressCity: input.address?.city ?? null,
          addressPostalCode: input.address?.postalCode ?? null, addressCountry: input.address?.country ?? null,
        },
        input.educations.map(e => ({
          institution: e.institution, degree: e.degree,
          startDate: new Date(e.startDate), endDate: e.endDate ? new Date(e.endDate) : null,
        })),
        input.workExperiences.map(w => ({
          company: w.company, position: w.position, description: w.description ?? null,
          startDate: new Date(w.startDate), endDate: w.endDate ? new Date(w.endDate) : null,
        })),
        saved,
      );
      return toView(candidate);
    } catch (err: any) {
      await this.storage.delete(saved.storagePath).catch(e => logger.warn('rollback file failed:', e));
      if (err?.code === 'P2002') throw new ConflictError('EMAIL_TAKEN', 'Email already exists');
      throw err;
    }
  }

  async listCandidates(query: ListQueryInput) {
    const { page, pageSize } = query;
    const [total, rows] = await Promise.all([
      this.repo.count(),
      this.repo.findManyPaginated((page - 1) * pageSize, pageSize),
    ]);
    return {
      items: rows.map(r => ({
        id: r.id, firstName: r.firstName, lastName: r.lastName, email: r.email,
        phone: r.phone, createdAt: r.createdAt.toISOString(),
        cv: r.cv ? { originalName: r.cv.originalName, downloadUrl: `/api/v1/candidates/${r.id}/cv` } : null,
      })),
      total, page, pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async deleteCandidate(id: string): Promise<void> {
    const c = await this.repo.findByIdWithCv(id);
    if (!c) throw new NotFoundError();
    if (c.cv) await this.storage.delete(c.cv.storagePath);
    await this.repo.deleteById(id);
  }

  async getCv(id: string) {
    const cv = await this.repo.findCvByCandidateId(id);
    if (!cv) throw new NotFoundError('CV_NOT_FOUND', 'CV not found for candidate');
    try {
      const stream = this.storage.createReadStream(cv.storagePath);
      return { stream, metadata: cv };
    } catch (e: any) {
      throw new NotFoundError('CV_FILE_MISSING', 'CV file missing on disk');
    }
  }
}
```

- [ ] **Step 4: Run (passes)** — expect 7 service tests pass.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/ backend/src/tests/unit/candidates.service.test.ts
git commit -m "feat(backend): candidates service with file rollback + paginated list"
```

### Task 16: Candidates controller

**Files:**
- Create: `backend/src/controllers/candidates.controller.ts`
- Create: `backend/src/tests/unit/candidates.controller.test.ts`

- [ ] **Step 1: Write failing test**:

```ts
import { CandidatesController } from '../../controllers/candidates.controller';
import { ValidationError } from '../../lib/errors';

const mockSvc: any = {
  createCandidate: jest.fn(), listCandidates: jest.fn(),
  deleteCandidate: jest.fn(), getCv: jest.fn(),
};
const ctrl = new CandidatesController(mockSvc);

function mockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  res.set    = jest.fn().mockReturnValue(res);
  return res;
}

describe('CandidatesController', () => {
  beforeEach(() => jest.clearAllMocks());

  it('create: parses candidate JSON, calls service, returns 201', async () => {
    const view = { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com' };
    mockSvc.createCandidate.mockResolvedValue(view);
    const req: any = { body: { candidate: JSON.stringify({ firstName:'A', lastName:'B', email:'a@b.com' }) }, file: { buffer: Buffer.from('x'), originalname:'cv.pdf' }, cvMimeType: 'application/pdf' };
    const res = mockRes();
    await ctrl.create(req, res, jest.fn() as any);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ candidate: view });
  });

  it('create: throws ValidationError when candidate JSON malformed', async () => {
    const next = jest.fn();
    const req: any = { body: { candidate: 'not-json' }, file: { buffer: Buffer.from('x') }, cvMimeType: 'application/pdf' };
    await ctrl.create(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
  });

  it('list: parses query, returns 200 with body', async () => {
    const body = { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };
    mockSvc.listCandidates.mockResolvedValue(body);
    const res = mockRes();
    await ctrl.list({ query: { page: '1', pageSize: '10' } } as any, res, jest.fn() as any);
    expect(res.json).toHaveBeenCalledWith(body);
  });

  it('delete: validates uuid, calls service, returns 204', async () => {
    const res = mockRes();
    await ctrl.remove({ params: { id: '550e8400-e29b-41d4-a716-446655440000' } } as any, res, jest.fn() as any);
    expect(mockSvc.deleteCandidate).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
    expect(res.status).toHaveBeenCalledWith(204);
  });

  it('downloadCv: sets headers and streams', async () => {
    const fakeStream: any = { pipe: jest.fn() };
    mockSvc.getCv.mockResolvedValue({ stream: fakeStream, metadata: { mimeType: 'application/pdf', originalName: 'cv.pdf', sizeBytes: 5 } });
    const res = mockRes();
    await ctrl.downloadCv({ params: { id: '550e8400-e29b-41d4-a716-446655440000' } } as any, res, jest.fn() as any);
    expect(res.set).toHaveBeenCalledWith(expect.objectContaining({ 'Content-Type': 'application/pdf', 'Content-Length': '5' }));
    expect(fakeStream.pipe).toHaveBeenCalledWith(res);
  });
});
```

- [ ] **Step 2: Run (fails)**.

- [ ] **Step 3: Implement** — `backend/src/controllers/candidates.controller.ts`:

```ts
import { Request, Response, NextFunction } from 'express';
import { CandidatesService } from '../services/candidates.service';
import { candidateCreateSchema, listQuerySchema, uuidParamSchema } from '../schemas/candidate.schema';
import { ValidationError } from '../lib/errors';

export class CandidatesController {
  constructor(private readonly svc: CandidatesService) {}

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const raw = (req.body as any)?.candidate;
      let parsed: unknown;
      try { parsed = JSON.parse(raw); }
      catch { return next(new ValidationError('Field "candidate" must be valid JSON')); }
      const input = candidateCreateSchema.parse(parsed);
      if (!req.file) return next(new ValidationError('CV file is required'));
      const view = await this.svc.createCandidate(input, req.file, (req as any).cvMimeType);
      res.status(201).json({ candidate: view });
    } catch (e) { next(e); }
  };

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = listQuerySchema.parse(req.query);
      const result = await this.svc.listCandidates(query);
      res.json(result);
    } catch (e) { next(e); }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      await this.svc.deleteCandidate(id);
      res.status(204).send();
    } catch (e) { next(e); }
  };

  downloadCv = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const { stream, metadata } = await this.svc.getCv(id);
      res.set({
        'Content-Type':        metadata.mimeType,
        'Content-Length':      String(metadata.sizeBytes),
        'Content-Disposition': `attachment; filename="${metadata.originalName.replace(/"/g,'')}"; filename*=UTF-8''${encodeURIComponent(metadata.originalName)}`,
      });
      stream.pipe(res);
    } catch (e) { next(e); }
  };
}
```

- [ ] **Step 4: Run (passes)** — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add backend/src/controllers/ backend/src/tests/unit/candidates.controller.test.ts
git commit -m "feat(backend): candidates controller (4 handlers)"
```

### Task 17: Routes + app + index refactor

**Files:**
- Create: `backend/src/routes/candidates.routes.ts`
- Create: `backend/src/app.ts`
- Create: `backend/src/tests/integration/candidates.routes.test.ts`
- Modify: `backend/src/index.ts`

- [ ] **Step 1: Create routes module** — `backend/src/routes/candidates.routes.ts`:

```ts
import { Router } from 'express';
import { CandidatesController } from '../controllers/candidates.controller';
import { CandidatesService } from '../services/candidates.service';
import { CandidatesRepository } from '../repositories/candidates.repository';
import { FileStorage } from '../lib/file-storage';
import { cvUploadMiddleware } from '../middlewares/upload.middleware';
import { env } from '../config/env';
import prisma from '../lib/prisma';

const repo    = new CandidatesRepository(prisma);
const storage = new FileStorage(env.CV_UPLOAD_DIR);
const svc     = new CandidatesService(repo, storage);
const ctrl    = new CandidatesController(svc);

export const candidatesRouter = Router();

candidatesRouter.post(  '/',         cvUploadMiddleware, ctrl.create);
candidatesRouter.get(   '/',         ctrl.list);
candidatesRouter.delete('/:id',      ctrl.remove);
candidatesRouter.get(   '/:id/cv',   ctrl.downloadCv);
```

- [ ] **Step 2: Create app builder** — `backend/src/app.ts`:

```ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { candidatesRouter } from './routes/candidates.routes';
import { errorHandler } from './middlewares/error-handler';

export function buildApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: ['http://localhost:3000'] }));
  app.use(express.json({ limit: '100kb' }));
  app.get('/', (_req, res) => res.send('Hola LTI!'));
  app.use('/api/v1/candidates', candidatesRouter);
  app.use(errorHandler);
  return app;
}

export const app = buildApp();
```

- [ ] **Step 3: Refactor `backend/src/index.ts`**:

```ts
import { app } from './app';
import prisma from './lib/prisma';
import { env } from './config/env';
import { logger } from './lib/logger';

export { app };
export default prisma;

app.listen(env.PORT, () => {
  logger.info(`Server is running at http://localhost:${env.PORT}`);
});
```

- [ ] **Step 4: Write integration test** — `backend/src/tests/integration/candidates.routes.test.ts`:

```ts
import request from 'supertest';
import path from 'path';
import { buildApp } from '../../app';
import prisma from '../../lib/prisma';
import { truncateAll } from './setup';

const app = buildApp();

const fix = (n: string) => path.join(__dirname, '..', 'fixtures', n);
const validJson = JSON.stringify({
  firstName: 'Ana', lastName: 'García', email: 'ana@example.com',
  educations: [{ institution: 'UPM', degree: 'MSc', startDate: '2018-09-01', endDate: '2020-06-30' }],
  workExperiences: [{ company: 'Acme', position: 'Dev', startDate: '2020-07-01' }],
});

describe('POST /api/v1/candidates', () => {
  beforeEach(async () => { await truncateAll(); });
  afterAll(async () => { await prisma.$disconnect(); });

  it('creates a candidate with valid PDF (201)', async () => {
    const res = await request(app).post('/api/v1/candidates')
      .field('candidate', validJson)
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(201);
    expect(res.body.candidate.firstName).toBe('Ana');
    expect(res.body.candidate.cv.downloadUrl).toMatch(/\/api\/v1\/candidates\/[0-9a-f-]+\/cv/);
  });

  it('returns 409 EMAIL_TAKEN on duplicate', async () => {
    await request(app).post('/api/v1/candidates').field('candidate', validJson).attach('cv', fix('sample.pdf'));
    const res = await request(app).post('/api/v1/candidates').field('candidate', validJson).attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('returns 400 VALIDATION_ERROR on bad JSON', async () => {
    const res = await request(app).post('/api/v1/candidates')
      .field('candidate', JSON.stringify({ firstName: '', lastName: 'G', email: 'bad' }))
      .attach('cv', fix('sample.pdf'));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 415 for disguised EXE', async () => {
    const res = await request(app).post('/api/v1/candidates').field('candidate', validJson).attach('cv', fix('disguised.pdf'));
    expect(res.status).toBe(415);
  });

  it('returns 400 CV_MISSING when no file attached', async () => {
    const res = await request(app).post('/api/v1/candidates').field('candidate', validJson);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CV_MISSING');
  });
});

describe('GET /api/v1/candidates', () => {
  beforeEach(async () => { await truncateAll(); });

  it('paginates results', async () => {
    for (let i = 0; i < 12; i++) {
      const json = JSON.stringify({ firstName: 'A', lastName: 'B', email: `u${i}@x.com`, educations: [], workExperiences: [] });
      await request(app).post('/api/v1/candidates').field('candidate', json).attach('cv', fix('sample.pdf'));
    }
    const r1 = await request(app).get('/api/v1/candidates?page=1&pageSize=10');
    expect(r1.body.items).toHaveLength(10);
    expect(r1.body.total).toBe(12);
    expect(r1.body.totalPages).toBe(2);
    const r2 = await request(app).get('/api/v1/candidates?page=2&pageSize=10');
    expect(r2.body.items).toHaveLength(2);
  });
});

describe('DELETE /api/v1/candidates/:id', () => {
  beforeEach(async () => { await truncateAll(); });

  it('returns 404 when missing', async () => {
    const res = await request(app).delete('/api/v1/candidates/00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });

  it('returns 204 and removes candidate', async () => {
    const c = await request(app).post('/api/v1/candidates').field('candidate', validJson).attach('cv', fix('sample.pdf'));
    const res = await request(app).delete(`/api/v1/candidates/${c.body.candidate.id}`);
    expect(res.status).toBe(204);
    const list = await request(app).get('/api/v1/candidates');
    expect(list.body.total).toBe(0);
  });
});

describe('GET /api/v1/candidates/:id/cv', () => {
  beforeEach(async () => { await truncateAll(); });

  it('returns 404 when candidate missing', async () => {
    const res = await request(app).get('/api/v1/candidates/00000000-0000-0000-0000-000000000000/cv');
    expect(res.status).toBe(404);
  });

  it('streams the PDF', async () => {
    const c = await request(app).post('/api/v1/candidates').field('candidate', validJson).attach('cv', fix('sample.pdf'));
    const res = await request(app).get(`/api/v1/candidates/${c.body.candidate.id}/cv`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(/attachment/);
  });
});
```

Note: integration tests need fixtures under `backend/src/tests/fixtures/` (already generated in Task 12).

- [ ] **Step 5: Run (passes)** — `cd backend && npm run test:integration`.

- [ ] **Step 6: Commit**

```bash
git add backend/src/routes/ backend/src/app.ts backend/src/index.ts backend/src/tests/integration/candidates.routes.test.ts
git commit -m "feat(backend): wire routes + buildApp + refactor index to use env.PORT"
```

### Task 18: Jest coverage threshold (backend)

**Files:**
- Modify: `backend/jest.config.js`
- Modify: `backend/package.json`

- [ ] **Step 1: Replace `backend/jest.config.js`**:

```js
module.exports = {
  roots: ['<rootDir>/src'],
  testPathIgnorePatterns: ['/node_modules/', '/src/tests/integration/'],
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  testRegex: '(/tests/unit/.*|(\\.|/)(test|spec))\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts',
    '!src/lib/prisma.ts',
    '!src/**/*.d.ts',
    '!src/tests/**',
  ],
  coverageThreshold: {
    global: { lines: 90, branches: 90, functions: 90, statements: 90 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
};
```

- [ ] **Step 2: Add `test:coverage` script** to `backend/package.json`:

```json
"test:coverage": "jest --coverage --config jest.config.js"
```

- [ ] **Step 3: Run** — `cd backend && npm run test:coverage`.

Expected: all unit tests pass, coverage report shows ≥ 90 % for every metric. If anything is below threshold, identify the file and add tests until ≥ 90 % before committing.

- [ ] **Step 4: Commit**

```bash
git add backend/jest.config.js backend/package.json
git commit -m "test(backend): enforce 90% coverage threshold"
```

---

## Phase 3 — Frontend (TDD per unit)

### Task 19: Install frontend deps + CRACO + Tailwind

**Files:**
- Modify: `frontend/package.json`
- Create: `frontend/craco.config.js`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/src/styles/tailwind.css`
- Modify: `frontend/src/index.tsx`

- [ ] **Step 1: Install deps**

```bash
cd frontend && npm install react-router-dom react-hook-form @hookform/resolvers zod react-i18next i18next clsx
cd frontend && npm install -D @craco/craco tailwindcss postcss autoprefixer msw whatwg-fetch
```

`whatwg-fetch` shim is needed because jsdom doesn't ship `fetch` in CRA's Jest setup.

- [ ] **Step 2: Update `frontend/package.json` scripts**:

```json
"start": "craco start",
"build": "craco build",
"test":  "jest --config jest.config.js",
"proxy": "http://localhost:3010"
```

(`proxy` is a top-level field, not under `scripts`.)

- [ ] **Step 3: Create `frontend/craco.config.js`**:

```js
module.exports = {
  style: { postcss: { plugins: [require('tailwindcss'), require('autoprefixer')] } },
};
```

- [ ] **Step 4: Create `frontend/tailwind.config.js`**:

```js
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

- [ ] **Step 5: Create `frontend/postcss.config.js`**:

```js
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

- [ ] **Step 6: Create `frontend/src/styles/tailwind.css`**:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 7: Update `frontend/src/index.tsx`** to import tailwind and i18n init (we'll add i18n in Task 20; leave its import as a TODO comment for now):

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/tailwind.css';
import './i18n';
import App from './App';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<React.StrictMode><App /></React.StrictMode>);
reportWebVitals();
```

- [ ] **Step 8: Verify dev server boots**

```bash
cd frontend && npm start
```

(Will fail until `./i18n` and `App` are updated — that's fine, we'll fix in subsequent tasks. Kill the server with Ctrl-C.)

- [ ] **Step 9: Commit**

```bash
git add frontend/package.json frontend/package-lock.json frontend/craco.config.js frontend/tailwind.config.js frontend/postcss.config.js frontend/src/styles/ frontend/src/index.tsx
git commit -m "chore(frontend): install Tailwind via CRACO + form/router/i18n deps"
```

### Task 20: i18n setup

**Files:**
- Create: `frontend/src/i18n/index.ts`
- Create: `frontend/src/i18n/locales/es.json`
- Create: `frontend/src/i18n/locales/en.json`
- Create: `frontend/src/tests/i18n/i18n.test.ts`

- [ ] **Step 1: Create `frontend/src/i18n/locales/es.json`**:

```json
{
  "common": {
    "add": "Añadir", "cancel": "Cancelar", "confirm": "Confirmar",
    "delete": "Borrar", "save": "Guardar", "remove": "Quitar",
    "loading": "Cargando…", "language": "Idioma"
  },
  "validation": {
    "required": "Campo obligatorio",
    "emailInvalid": "Email no válido",
    "emailTaken": "Este email ya está registrado",
    "urlInvalid": "URL no válida",
    "phoneInvalid": "Teléfono no válido",
    "endBeforeStart": "La fecha de fin debe ser posterior a la de inicio"
  },
  "errors": {
    "generic": "Ha ocurrido un error inesperado",
    "network": "Error de conexión",
    "cvTooLarge": "El CV no puede superar 5 MB",
    "cvType": "El CV debe ser PDF o DOCX"
  },
  "candidates": {
    "title": "Candidatos",
    "addTitle": "Añadir candidato",
    "addButton": "Añadir candidato",
    "created": "Candidato \"{{name}}\" añadido correctamente",
    "deleted": "Candidato eliminado",
    "deleteTitle": "Borrar candidato",
    "deleteWarning": "¿Seguro que quieres borrar este candidato? Esta acción no se puede deshacer.",
    "fields": {
      "firstName": "Nombre", "lastName": "Apellido", "email": "Email",
      "phone": "Teléfono", "birthDate": "Fecha de nacimiento", "linkedinUrl": "LinkedIn",
      "notes": "Notas internas",
      "address": "Dirección", "street": "Calle", "city": "Ciudad",
      "postalCode": "Código postal", "country": "País",
      "education": "Educación", "institution": "Institución", "degree": "Título",
      "workExperience": "Experiencia laboral", "company": "Empresa", "position": "Puesto",
      "description": "Descripción", "startDate": "Fecha de inicio", "endDate": "Fecha de fin",
      "cv": "CV (PDF o DOCX, máx 5 MB)"
    },
    "table": { "createdAt": "Creado", "actions": "Acciones", "downloadCv": "Descargar CV", "empty": "No hay candidatos aún" },
    "addEducation": "Añadir educación", "addExperience": "Añadir experiencia"
  },
  "pagination": { "page": "Página", "of": "de", "previous": "Anterior", "next": "Siguiente" }
}
```

- [ ] **Step 2: Create `frontend/src/i18n/locales/en.json`** (mirror of `es.json`):

```json
{
  "common": {
    "add": "Add", "cancel": "Cancel", "confirm": "Confirm",
    "delete": "Delete", "save": "Save", "remove": "Remove",
    "loading": "Loading…", "language": "Language"
  },
  "validation": {
    "required": "Required field",
    "emailInvalid": "Invalid email",
    "emailTaken": "This email is already registered",
    "urlInvalid": "Invalid URL",
    "phoneInvalid": "Invalid phone",
    "endBeforeStart": "End date must be after start date"
  },
  "errors": {
    "generic": "An unexpected error occurred",
    "network": "Connection error",
    "cvTooLarge": "CV cannot exceed 5 MB",
    "cvType": "CV must be PDF or DOCX"
  },
  "candidates": {
    "title": "Candidates",
    "addTitle": "Add candidate",
    "addButton": "Add candidate",
    "created": "Candidate \"{{name}}\" added successfully",
    "deleted": "Candidate deleted",
    "deleteTitle": "Delete candidate",
    "deleteWarning": "Are you sure you want to delete this candidate? This action cannot be undone.",
    "fields": {
      "firstName": "First name", "lastName": "Last name", "email": "Email",
      "phone": "Phone", "birthDate": "Date of birth", "linkedinUrl": "LinkedIn",
      "notes": "Internal notes",
      "address": "Address", "street": "Street", "city": "City",
      "postalCode": "Postal code", "country": "Country",
      "education": "Education", "institution": "Institution", "degree": "Degree",
      "workExperience": "Work experience", "company": "Company", "position": "Position",
      "description": "Description", "startDate": "Start date", "endDate": "End date",
      "cv": "CV (PDF or DOCX, max 5 MB)"
    },
    "table": { "createdAt": "Created", "actions": "Actions", "downloadCv": "Download CV", "empty": "No candidates yet" },
    "addEducation": "Add education", "addExperience": "Add experience"
  },
  "pagination": { "page": "Page", "of": "of", "previous": "Previous", "next": "Next" }
}
```

- [ ] **Step 3: Create `frontend/src/i18n/index.ts`**:

```ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import es from './locales/es.json';
import en from './locales/en.json';

i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en } },
  lng: 'es',
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
});

export default i18n;
```

- [ ] **Step 4: Write failing test** — `frontend/src/tests/i18n/i18n.test.ts`:

```ts
import es from '../../i18n/locales/es.json';
import en from '../../i18n/locales/en.json';

function keys(obj: any, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null
      ? keys(v, `${prefix}${k}.`)
      : [`${prefix}${k}`]
  );
}

describe('i18n locales', () => {
  it('es and en have the same set of keys', () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
});
```

- [ ] **Step 5: Run (passes)** — `cd frontend && npx jest src/tests/i18n/i18n.test.ts`.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/i18n/ frontend/src/tests/i18n/
git commit -m "feat(frontend): bilingual i18next setup (ES/EN)"
```

### Task 21: API client + ApiError

**Files:**
- Create: `frontend/src/api/client.ts`
- Create: `frontend/src/api/candidates.ts`
- Create: `frontend/src/tests/api/client.test.ts`
- Create: `frontend/src/tests/api/candidates.test.ts`
- Create: `frontend/src/tests/msw/handlers.ts`
- Create: `frontend/src/tests/msw/server.ts`
- Modify: `frontend/src/setupTests.ts`

- [ ] **Step 1: Set up MSW server** — `frontend/src/tests/msw/server.ts`:

```ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';
export const server = setupServer(...handlers);
```

- [ ] **Step 2: Create empty handlers list** — `frontend/src/tests/msw/handlers.ts`:

```ts
import { rest } from 'msw';
export const handlers: any[] = [];
```

- [ ] **Step 3: Update `frontend/src/setupTests.ts`**:

```ts
import '@testing-library/jest-dom';
import 'whatwg-fetch';
import { server } from './tests/msw/server';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

- [ ] **Step 4: Update `frontend/jest.config.js`** — add setup file:

```js
module.exports = {
  roots: ['<rootDir>/src/tests/'],
  setupFilesAfterEach: ['<rootDir>/src/setupTests.ts'],
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  moduleNameMapper: { '\\.(css|less)$': 'identity-obj-proxy' },
  testEnvironment: 'jsdom',
};
```

Install `identity-obj-proxy`:

```bash
cd frontend && npm install -D identity-obj-proxy
```

- [ ] **Step 5: Write failing test** — `frontend/src/tests/api/client.test.ts`:

```ts
import { rest } from 'msw';
import { apiFetch, ApiError } from '../../api/client';
import { server } from '../msw/server';

describe('apiFetch', () => {
  it('returns parsed JSON on 200', async () => {
    server.use(rest.get('/x', (_, res, ctx) => res(ctx.status(200), ctx.json({ a: 1 }))));
    expect(await apiFetch('/x')).toEqual({ a: 1 });
  });

  it('returns undefined on 204', async () => {
    server.use(rest.delete('/x', (_, res, ctx) => res(ctx.status(204))));
    expect(await apiFetch('/x', { method: 'DELETE' })).toBeUndefined();
  });

  it('throws ApiError on 400 with error body', async () => {
    server.use(rest.get('/x', (_, res, ctx) =>
      res(ctx.status(400), ctx.json({ error: { code: 'VALIDATION_ERROR', message: 'bad', details: [{ path: 'email' }] } }))));
    await expect(apiFetch('/x')).rejects.toMatchObject({
      status: 400, code: 'VALIDATION_ERROR', details: [{ path: 'email' }],
    });
  });

  it('throws ApiError UNKNOWN when body is not JSON', async () => {
    server.use(rest.get('/x', (_, res, ctx) => res(ctx.status(500), ctx.text('boom'))));
    await expect(apiFetch('/x')).rejects.toMatchObject({ status: 500, code: 'UNKNOWN' });
  });
});
```

- [ ] **Step 6: Implement** — `frontend/src/api/client.ts`:

```ts
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (res.status === 204) return undefined as T;
  let body: any = null;
  try { body = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok) {
    const err = body?.error ?? { code: 'UNKNOWN', message: 'Unexpected error' };
    throw new ApiError(res.status, err.code, err.message, err.details);
  }
  return body as T;
}
```

- [ ] **Step 7: Run (passes)** — 4 tests.

- [ ] **Step 8: Write failing test for `candidates.ts`** — `frontend/src/tests/api/candidates.test.ts`:

```ts
import { rest } from 'msw';
import { createCandidate, listCandidates, deleteCandidate, cvDownloadUrl } from '../../api/candidates';
import { server } from '../msw/server';

describe('candidates API', () => {
  it('createCandidate sends multipart with candidate + cv', async () => {
    let receivedFields: string[] = [];
    server.use(rest.post('/api/v1/candidates', async (req, res, ctx) => {
      const text = await req.text();
      receivedFields = text.match(/name="(\w+)"/g)!;
      return res(ctx.status(201), ctx.json({ candidate: { id: '1', firstName: 'A' } }));
    }));
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    const out = await createCandidate({ firstName: 'A', lastName: 'B', email: 'a@b.com' } as any, file);
    expect(out.candidate.id).toBe('1');
    expect(receivedFields).toContain('name="candidate"');
    expect(receivedFields).toContain('name="cv"');
  });

  it('listCandidates builds query string', async () => {
    let receivedUrl = '';
    server.use(rest.get('/api/v1/candidates', (req, res, ctx) => {
      receivedUrl = req.url.toString();
      return res(ctx.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }));
    }));
    await listCandidates({ page: 2, pageSize: 25 });
    expect(receivedUrl).toContain('page=2');
    expect(receivedUrl).toContain('pageSize=25');
  });

  it('deleteCandidate hits DELETE endpoint', async () => {
    server.use(rest.delete('/api/v1/candidates/abc', (_, res, ctx) => res(ctx.status(204))));
    await expect(deleteCandidate('abc')).resolves.toBeUndefined();
  });

  it('cvDownloadUrl builds correct URL', () => {
    expect(cvDownloadUrl('xyz')).toBe('/api/v1/candidates/xyz/cv');
  });
});
```

- [ ] **Step 9: Implement** — `frontend/src/api/candidates.ts`:

```ts
import { apiFetch } from './client';

const BASE = '/api/v1/candidates';

export interface CandidateView {
  id: string; firstName: string; lastName: string; email: string;
  phone: string | null; birthDate: string | null; linkedinUrl: string | null; notes: string | null;
  address: { street: string|null; city: string|null; postalCode: string|null; country: string|null } | null;
  educations: Array<{ id: string; institution: string; degree: string; startDate: string; endDate: string | null }>;
  workExperiences: Array<{ id: string; company: string; position: string; description: string | null; startDate: string; endDate: string | null }>;
  cv: { id: string; originalName: string; mimeType: string; sizeBytes: number; uploadedAt: string; downloadUrl: string } | null;
  createdAt: string; updatedAt: string;
}
export interface CandidateListItem {
  id: string; firstName: string; lastName: string; email: string; phone: string | null;
  createdAt: string; cv: { originalName: string; downloadUrl: string } | null;
}
export interface CandidateListResponse {
  items: CandidateListItem[]; total: number; page: number; pageSize: number; totalPages: number;
}

export function createCandidate(data: unknown, cv: File) {
  const fd = new FormData();
  fd.append('candidate', JSON.stringify(data));
  fd.append('cv', cv);
  return apiFetch<{ candidate: CandidateView }>(BASE, { method: 'POST', body: fd });
}

export function listCandidates(params: { page: number; pageSize: number }) {
  const qs = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  return apiFetch<CandidateListResponse>(`${BASE}?${qs}`);
}

export function deleteCandidate(id: string) {
  return apiFetch<void>(`${BASE}/${id}`, { method: 'DELETE' });
}

export const cvDownloadUrl = (id: string) => `${BASE}/${id}/cv`;
```

- [ ] **Step 10: Run (passes)** — 4 tests.

- [ ] **Step 11: Commit**

```bash
git add frontend/src/api/ frontend/src/tests/api/ frontend/src/tests/msw/ frontend/src/setupTests.ts frontend/jest.config.js frontend/package.json frontend/package-lock.json
git commit -m "feat(frontend): API client + candidates module + MSW test infrastructure"
```

### Task 22: Schema mirror + lib helpers

**Files:**
- Create: `frontend/src/schemas/candidate.schema.ts`
- Create: `frontend/src/lib/errors.ts`
- Create: `frontend/src/lib/format.ts`
- Create: `frontend/src/tests/schemas/candidate.schema.test.ts`
- Create: `frontend/src/tests/lib/errors.test.ts`
- Create: `frontend/src/tests/lib/format.test.ts`

- [ ] **Step 1: Create `frontend/src/schemas/candidate.schema.ts`** — copy from `backend/src/schemas/candidate.schema.ts` (Task 8 Step 3) verbatim, prepended with this header comment:

```ts
/**
 * Mirror of backend/src/schemas/candidate.schema.ts.
 * Any change here MUST be replicated there — there is no shared package.
 * See docs/backend-standards.md for rationale.
 */
import { z } from 'zod';

// ... (rest identical to backend/src/schemas/candidate.schema.ts from Task 8 Step 3)
```

- [ ] **Step 2: Add schema test** — `frontend/src/tests/schemas/candidate.schema.test.ts`. Use the SAME tests as `backend/src/tests/unit/candidate.schema.test.ts` (Task 8 Step 1) but import from `../../schemas/candidate.schema`.

- [ ] **Step 3: Run schema test** — `cd frontend && npx jest src/tests/schemas/`.

- [ ] **Step 4: Implement `frontend/src/lib/errors.ts`**:

```ts
import type { UseFormSetError, FieldValues } from 'react-hook-form';
import type { ApiError } from '../api/client';

interface ZodIssue { path: (string | number)[]; message: string; }

export function mapApiErrorToFormFields<T extends FieldValues>(
  details: unknown,
  setError: UseFormSetError<T>,
): void {
  if (!Array.isArray(details)) return;
  for (const issue of details as ZodIssue[]) {
    const path = issue.path.join('.') as any;
    setError(path, { type: 'server', message: issue.message });
  }
}

export function isApiErrorOfCode(err: unknown, code: string): boolean {
  return !!err && typeof err === 'object' && 'code' in (err as any) && (err as any).code === code;
}
```

- [ ] **Step 5: Test for `lib/errors.ts`**:

```ts
import { mapApiErrorToFormFields, isApiErrorOfCode } from '../../lib/errors';

describe('mapApiErrorToFormFields', () => {
  it('calls setError for each issue', () => {
    const setError = jest.fn();
    mapApiErrorToFormFields([
      { path: ['email'], message: 'Invalid' },
      { path: ['address', 'city'], message: 'Too long' },
    ], setError as any);
    expect(setError).toHaveBeenCalledWith('email', expect.objectContaining({ message: 'Invalid' }));
    expect(setError).toHaveBeenCalledWith('address.city', expect.objectContaining({ message: 'Too long' }));
  });

  it('does nothing when details is not an array', () => {
    const setError = jest.fn();
    mapApiErrorToFormFields(undefined as any, setError as any);
    mapApiErrorToFormFields({ foo: 'bar' } as any, setError as any);
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('isApiErrorOfCode', () => {
  it('matches code', () => {
    expect(isApiErrorOfCode({ code: 'X' }, 'X')).toBe(true);
    expect(isApiErrorOfCode({ code: 'Y' }, 'X')).toBe(false);
    expect(isApiErrorOfCode(null, 'X')).toBe(false);
  });
});
```

- [ ] **Step 6: Implement `frontend/src/lib/format.ts`**:

```ts
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(iso: string | null, locale = 'es-ES'): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(locale);
}
```

- [ ] **Step 7: Test for `lib/format.ts`**:

```ts
import { formatBytes, formatDate } from '../../lib/format';

describe('formatBytes', () => {
  it('formats B / KB / MB', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(2_500_000)).toMatch(/MB$/);
  });
});
describe('formatDate', () => {
  it('returns empty string for null', () => { expect(formatDate(null)).toBe(''); });
  it('formats ISO date', () => { expect(formatDate('2024-01-15T00:00:00Z', 'en-US')).toContain('2024'); });
});
```

- [ ] **Step 8: Run all** — `cd frontend && npx jest src/tests/lib/ src/tests/schemas/`. Expect all pass.

- [ ] **Step 9: Commit**

```bash
git add frontend/src/schemas/ frontend/src/lib/ frontend/src/tests/schemas/ frontend/src/tests/lib/
git commit -m "feat(frontend): zod schema mirror + errors/format helpers"
```

### Task 23: UI primitives — Button, Input, Textarea, FormField, FileInput

**Files:**
- Create: `frontend/src/components/ui/Button.tsx` + test
- Create: `frontend/src/components/ui/Input.tsx` + test
- Create: `frontend/src/components/ui/Textarea.tsx` + test
- Create: `frontend/src/components/ui/FormField.tsx` + test
- Create: `frontend/src/components/ui/FileInput.tsx` + test

For each primitive, follow the same pattern: write failing test, implement, run, commit. Below is the full code per component.

- [ ] **Step 1: `Button.tsx`**:

```tsx
import { ButtonHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ variant = 'primary', loading, disabled, className, children, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center px-4 py-2 rounded font-medium transition',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
        variant === 'primary'   && 'bg-blue-600 text-white hover:bg-blue-700 focus-visible:outline-blue-600',
        variant === 'secondary' && 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus-visible:outline-gray-400',
        variant === 'danger'    && 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
        (disabled || loading) && 'opacity-50 cursor-not-allowed',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
```

Test `frontend/src/tests/components/ui/Button.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../../../components/ui/Button';

describe('Button', () => {
  it('renders children and triggers onClick', async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('disables when loading=true', async () => {
    const onClick = jest.fn();
    render(<Button loading onClick={onClick}>X</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('applies danger variant', () => {
    render(<Button variant="danger">X</Button>);
    expect(screen.getByRole('button').className).toMatch(/bg-red/);
  });
});
```

- [ ] **Step 2: `Input.tsx`**:

```tsx
import { InputHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: boolean }>(
  ({ error, className, ...rest }, ref) => (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded border px-3 py-2',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
        error
          ? 'border-red-500 focus-visible:outline-red-500'
          : 'border-gray-300 focus-visible:outline-blue-500',
        className,
      )}
      {...rest}
    />
  ),
);
Input.displayName = 'Input';
```

Test:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from '../../../components/ui/Input';

describe('Input', () => {
  it('forwards ref and lets user type', async () => {
    render(<Input aria-label="x" />);
    const el = screen.getByLabelText('x');
    await userEvent.type(el, 'hello');
    expect(el).toHaveValue('hello');
  });

  it('applies error border', () => {
    render(<Input aria-label="x" error />);
    expect(screen.getByLabelText('x').className).toMatch(/border-red/);
  });
});
```

- [ ] **Step 3: `Textarea.tsx`**:

```tsx
import { TextareaHTMLAttributes, forwardRef } from 'react';
import clsx from 'clsx';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }>(
  ({ error, className, ...rest }, ref) => (
    <textarea
      ref={ref}
      className={clsx(
        'w-full rounded border px-3 py-2',
        error ? 'border-red-500' : 'border-gray-300',
        className,
      )}
      {...rest}
    />
  ),
);
Textarea.displayName = 'Textarea';
```

Test similar to Input (render + check class on error).

- [ ] **Step 4: `FormField.tsx`** — wraps a label + child + error message with proper a11y attrs:

```tsx
import { ReactNode, cloneElement, isValidElement, useId } from 'react';

interface Props {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, error, required, hint, children }: Props) {
  const id = useId();
  const errId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(' ') || undefined;

  const child = isValidElement(children)
    ? cloneElement(children as any, { id, 'aria-describedby': describedBy, 'aria-invalid': !!error })
    : children;

  return (
    <div className="mb-3">
      <label htmlFor={id} className="block text-sm font-medium mb-1">
        {label}{required && <span aria-hidden="true" className="text-red-600 ml-1">*</span>}
      </label>
      {child}
      {hint  && <p id={hintId}  className="text-xs text-gray-500 mt-1">{hint}</p>}
      {error && <p id={errId}   className="text-xs text-red-600 mt-1" role="alert">{error}</p>}
    </div>
  );
}
```

Test:

```tsx
import { render, screen } from '@testing-library/react';
import { FormField } from '../../../components/ui/FormField';
import { Input } from '../../../components/ui/Input';

describe('FormField', () => {
  it('links label to input via htmlFor/id', () => {
    render(<FormField label="Email"><Input /></FormField>);
    const input = screen.getByLabelText('Email');
    const id = input.getAttribute('id');
    expect(document.querySelector(`label[for="${id}"]`)).toBeTruthy();
  });

  it('shows error and sets aria-invalid', () => {
    render(<FormField label="Email" error="bad"><Input /></FormField>);
    expect(screen.getByText('bad')).toHaveAttribute('role', 'alert');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('marks required with visible asterisk', () => {
    render(<FormField label="Email" required><Input /></FormField>);
    expect(screen.getByText('*')).toBeInTheDocument();
  });
});
```

- [ ] **Step 5: `FileInput.tsx`** — file picker that calls onChange with the File:

```tsx
import { ChangeEvent, forwardRef } from 'react';
import clsx from 'clsx';

interface Props {
  id?: string;
  accept?: string;
  onFileSelected: (file: File | null) => void;
  error?: boolean;
}

export const FileInput = forwardRef<HTMLInputElement, Props>(
  ({ id, accept, onFileSelected, error }, ref) => (
    <input
      ref={ref}
      id={id}
      type="file"
      accept={accept}
      onChange={(e: ChangeEvent<HTMLInputElement>) => onFileSelected(e.target.files?.[0] ?? null)}
      className={clsx('block w-full text-sm', error ? 'text-red-600' : 'text-gray-900')}
    />
  ),
);
FileInput.displayName = 'FileInput';
```

Test:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FileInput } from '../../../components/ui/FileInput';

describe('FileInput', () => {
  it('invokes onFileSelected with selected file', async () => {
    const onFileSelected = jest.fn();
    render(<FileInput id="cv" accept=".pdf" onFileSelected={onFileSelected} />);
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    await userEvent.upload(screen.getByLabelText('', { selector: '#cv' }) as HTMLInputElement, file);
    expect(onFileSelected).toHaveBeenCalledWith(file);
  });
});
```

- [ ] **Step 6: Run all primitive tests**

```bash
cd frontend && npx jest src/tests/components/ui
```

Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/ui/ frontend/src/tests/components/ui/
git commit -m "feat(frontend): Button, Input, Textarea, FormField, FileInput primitives"
```

### Task 24: Toast + ToastProvider

**Files:**
- Create: `frontend/src/components/ui/ToastProvider.tsx` (also exports `useToast`)
- Create: `frontend/src/components/ui/Toast.tsx`
- Create: `frontend/src/tests/components/ui/Toast.test.tsx`

- [ ] **Step 1: Implement `ToastProvider.tsx`**:

```tsx
import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import clsx from 'clsx';

type ToastKind = 'success' | 'error';
interface ToastEntry { id: number; kind: ToastKind; message: string; }
interface ToastApi { success(msg: string): void; error(msg: string): void; }

const ToastCtx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastEntry[]>([]);
  const dismiss = (id: number) => setItems(prev => prev.filter(t => t.id !== id));

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = Date.now() + Math.random();
    setItems(prev => [...prev, { id, kind, message }]);
    setTimeout(() => dismiss(id), 4000);
  }, []);

  const api: ToastApi = {
    success: (m) => push('success', m),
    error:   (m) => push('error',   m),
  };

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div aria-live="polite" className="fixed top-4 right-4 space-y-2 z-50">
        {items.map(t => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={clsx(
              'px-4 py-3 rounded shadow text-white',
              t.kind === 'success' ? 'bg-green-600' : 'bg-red-600',
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
```

- [ ] **Step 2: Test** — `frontend/src/tests/components/ui/Toast.test.tsx`:

```tsx
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider, useToast } from '../../../components/ui/ToastProvider';

function Tester() {
  const t = useToast();
  return (
    <div>
      <button onClick={() => t.success('done')}>ok</button>
      <button onClick={() => t.error('boom')}>err</button>
    </div>
  );
}

describe('Toast', () => {
  it('shows success toast with role=status', async () => {
    render(<ToastProvider><Tester /></ToastProvider>);
    await userEvent.click(screen.getByText('ok'));
    expect(screen.getByRole('status')).toHaveTextContent('done');
  });

  it('shows error toast with role=alert', async () => {
    render(<ToastProvider><Tester /></ToastProvider>);
    await userEvent.click(screen.getByText('err'));
    expect(screen.getByRole('alert')).toHaveTextContent('boom');
  });

  it('useToast outside provider throws', () => {
    const orig = console.error;
    console.error = () => {};
    expect(() => render(<Tester />)).toThrow();
    console.error = orig;
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/ui/Toast.test.tsx
git add frontend/src/components/ui/ToastProvider.tsx frontend/src/components/ui/Toast.tsx frontend/src/tests/components/ui/Toast.test.tsx
git commit -m "feat(frontend): Toast provider with auto-dismiss + a11y roles"
```

### Task 25: ConfirmDialog

**Files:**
- Create: `frontend/src/components/ui/ConfirmDialog.tsx` (with `useConfirm` hook)
- Create: `frontend/src/tests/components/ui/ConfirmDialog.test.tsx`

- [ ] **Step 1: Implement** — `frontend/src/components/ui/ConfirmDialog.tsx`:

```tsx
import { createContext, ReactNode, useCallback, useContext, useRef, useState, useEffect } from 'react';
import { Button } from './Button';

interface ConfirmOptions {
  title: string; message: string;
  confirmLabel?: string; cancelLabel?: string;
  variant?: 'default' | 'danger';
}
type Resolver = (ok: boolean) => void;

interface ConfirmApi { (opts: ConfirmOptions): Promise<boolean>; }
const ConfirmCtx = createContext<ConfirmApi | null>(null);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ opts: ConfirmOptions; resolve: Resolver } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const confirm = useCallback<ConfirmApi>((opts) => new Promise<boolean>((resolve) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    setState({ opts, resolve });
  }), []);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { state.resolve(false); setState(null); }
    };
    document.addEventListener('keydown', onKey);
    setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      lastFocus.current?.focus();
    };
  }, [state]);

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => { state.resolve(false); setState(null); }}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="bg-white rounded shadow-lg p-6 max-w-sm w-full"
            onClick={e => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-lg font-semibold mb-2">{state.opts.title}</h2>
            <p id="confirm-message" className="text-sm text-gray-700 mb-4">{state.opts.message}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => { state.resolve(false); setState(null); }}>
                {state.opts.cancelLabel ?? 'Cancel'}
              </Button>
              <Button
                variant={state.opts.variant === 'danger' ? 'danger' : 'primary'}
                onClick={() => { state.resolve(true); setState(null); }}
                data-autofocus
              >
                {state.opts.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  const c = useContext(ConfirmCtx);
  if (!c) throw new Error('useConfirm must be used within ConfirmDialogProvider');
  return c;
}
```

- [ ] **Step 2: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialogProvider, useConfirm } from '../../../components/ui/ConfirmDialog';

function Tester({ onResult }: { onResult: (b: boolean) => void }) {
  const confirm = useConfirm();
  return <button onClick={async () => onResult(await confirm({ title: 'T', message: 'M', confirmLabel: 'OK', cancelLabel: 'No' }))}>open</button>;
}

describe('ConfirmDialog', () => {
  it('resolves true on confirm', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByText('OK'));
    expect(onResult).toHaveBeenCalledWith(true);
  });

  it('resolves false on cancel', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    await userEvent.click(screen.getByText('No'));
    expect(onResult).toHaveBeenCalledWith(false);
  });

  it('resolves false on Escape', async () => {
    const onResult = jest.fn();
    render(<ConfirmDialogProvider><Tester onResult={onResult} /></ConfirmDialogProvider>);
    await userEvent.click(screen.getByText('open'));
    await userEvent.keyboard('{Escape}');
    expect(onResult).toHaveBeenCalledWith(false);
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/ui/ConfirmDialog.test.tsx
git add frontend/src/components/ui/ConfirmDialog.tsx frontend/src/tests/components/ui/ConfirmDialog.test.tsx
git commit -m "feat(frontend): ConfirmDialog with focus restore and Escape support"
```

### Task 26: Pagination

**Files:**
- Create: `frontend/src/components/ui/Pagination.tsx`
- Create: `frontend/src/tests/components/ui/Pagination.test.tsx`

- [ ] **Step 1: Implement**:

```tsx
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

interface Props { page: number; totalPages: number; onPageChange: (p: number) => void; }

function pages(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push('…');
  out.push(total);
  return out;
}

export function Pagination({ page, totalPages, onPageChange }: Props) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={t('pagination.page')} className="flex items-center gap-1">
      <button
        onClick={() => onPageChange(page - 1)} disabled={page <= 1}
        className="px-2 py-1 rounded disabled:opacity-50"
        aria-label={t('pagination.previous')}
      >←</button>
      {pages(page, totalPages).map((p, i) =>
        p === '…'
          ? <span key={`e${i}`} className="px-2">…</span>
          : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={clsx('px-3 py-1 rounded', p === page ? 'bg-blue-600 text-white' : 'hover:bg-gray-100')}
            >{p}</button>
          )
      )}
      <button
        onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
        className="px-2 py-1 rounded disabled:opacity-50"
        aria-label={t('pagination.next')}
      >→</button>
    </nav>
  );
}
```

- [ ] **Step 2: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../../../components/ui/Pagination';
import '../../../i18n';

describe('Pagination', () => {
  it('renders nothing when totalPages <= 1', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('marks current page with aria-current', () => {
    render(<Pagination page={2} totalPages={3} onPageChange={() => {}} />);
    expect(screen.getByText('2').closest('button')).toHaveAttribute('aria-current', 'page');
  });

  it('truncates with ellipses when many pages', () => {
    render(<Pagination page={5} totalPages={10} onPageChange={() => {}} />);
    expect(screen.getAllByText('…').length).toBeGreaterThan(0);
  });

  it('calls onPageChange on click', async () => {
    const onPageChange = jest.fn();
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByText('2'));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('previous button disabled on page 1', () => {
    render(<Pagination page={1} totalPages={3} onPageChange={() => {}} />);
    expect(screen.getByLabelText(/previous|anterior/i)).toBeDisabled();
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/ui/Pagination.test.tsx
git add frontend/src/components/ui/Pagination.tsx frontend/src/tests/components/ui/Pagination.test.tsx
git commit -m "feat(frontend): Pagination with ellipses + aria-current"
```

### Task 27: LanguageSwitcher

**Files:**
- Create: `frontend/src/components/ui/LanguageSwitcher.tsx`
- Create: `frontend/src/tests/components/ui/LanguageSwitcher.test.tsx`

- [ ] **Step 1: Implement**:

```tsx
import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const langs: ('es' | 'en')[] = ['es', 'en'];
  return (
    <div role="group" aria-label={t('common.language')} className="flex gap-1">
      {langs.map(l => (
        <button
          key={l}
          onClick={() => i18n.changeLanguage(l)}
          aria-pressed={i18n.language === l}
          className={i18n.language === l ? 'font-bold underline' : 'opacity-70'}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageSwitcher } from '../../../components/ui/LanguageSwitcher';
import i18n from '../../../i18n';

describe('LanguageSwitcher', () => {
  beforeEach(async () => { await i18n.changeLanguage('es'); });

  it('marks current language with aria-pressed', () => {
    render(<LanguageSwitcher />);
    expect(screen.getByText('ES')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('EN')).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches language on click', async () => {
    render(<LanguageSwitcher />);
    await userEvent.click(screen.getByText('EN'));
    expect(i18n.language).toBe('en');
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/ui/LanguageSwitcher.test.tsx
git add frontend/src/components/ui/LanguageSwitcher.tsx frontend/src/tests/components/ui/LanguageSwitcher.test.tsx
git commit -m "feat(frontend): LanguageSwitcher ES/EN toggle"
```

### Task 28: EducationListField + WorkExperienceListField

**Files:**
- Create: `frontend/src/components/candidates/EducationListField.tsx`
- Create: `frontend/src/components/candidates/WorkExperienceListField.tsx`
- Create tests for both

- [ ] **Step 1: Implement `EducationListField.tsx`**:

```tsx
import { useFieldArray, Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { CandidateCreateInput } from '../../schemas/candidate.schema';

interface Props {
  control: Control<CandidateCreateInput>;
  register: UseFormRegister<CandidateCreateInput>;
  errors: FieldErrors<CandidateCreateInput>;
}

export function EducationListField({ control, register, errors }: Props) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control, name: 'educations' });

  return (
    <fieldset className="border rounded p-3 mb-4">
      <legend className="text-base font-semibold px-2">{t('candidates.fields.education')}</legend>
      {fields.map((f, i) => (
        <div key={f.id} className="border-t pt-3 first:border-t-0 first:pt-0 mb-3" data-testid={`edu-row-${i}`}>
          <FormField label={t('candidates.fields.institution')} error={errors.educations?.[i]?.institution?.message} required>
            <Input {...register(`educations.${i}.institution` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.degree')} error={errors.educations?.[i]?.degree?.message} required>
            <Input {...register(`educations.${i}.degree` as const)} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label={t('candidates.fields.startDate')} error={errors.educations?.[i]?.startDate?.message} required>
              <Input type="date" {...register(`educations.${i}.startDate` as const)} />
            </FormField>
            <FormField label={t('candidates.fields.endDate')} error={errors.educations?.[i]?.endDate?.message}>
              <Input type="date" {...register(`educations.${i}.endDate` as const)} />
            </FormField>
          </div>
          <Button type="button" variant="secondary" onClick={() => remove(i)}>{t('common.remove')}</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => append({ institution: '', degree: '', startDate: '', endDate: null } as any)}>
        {t('candidates.addEducation')}
      </Button>
    </fieldset>
  );
}
```

- [ ] **Step 2: Implement `WorkExperienceListField.tsx`** — same structure with company/position/description/startDate/endDate:

```tsx
import { useFieldArray, Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Button } from '../ui/Button';
import type { CandidateCreateInput } from '../../schemas/candidate.schema';

interface Props {
  control: Control<CandidateCreateInput>;
  register: UseFormRegister<CandidateCreateInput>;
  errors: FieldErrors<CandidateCreateInput>;
}

export function WorkExperienceListField({ control, register, errors }: Props) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control, name: 'workExperiences' });

  return (
    <fieldset className="border rounded p-3 mb-4">
      <legend className="text-base font-semibold px-2">{t('candidates.fields.workExperience')}</legend>
      {fields.map((f, i) => (
        <div key={f.id} className="border-t pt-3 first:border-t-0 first:pt-0 mb-3" data-testid={`work-row-${i}`}>
          <FormField label={t('candidates.fields.company')} error={errors.workExperiences?.[i]?.company?.message} required>
            <Input {...register(`workExperiences.${i}.company` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.position')} error={errors.workExperiences?.[i]?.position?.message} required>
            <Input {...register(`workExperiences.${i}.position` as const)} />
          </FormField>
          <FormField label={t('candidates.fields.description')} error={errors.workExperiences?.[i]?.description?.message}>
            <Textarea rows={3} {...register(`workExperiences.${i}.description` as const)} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label={t('candidates.fields.startDate')} error={errors.workExperiences?.[i]?.startDate?.message} required>
              <Input type="date" {...register(`workExperiences.${i}.startDate` as const)} />
            </FormField>
            <FormField label={t('candidates.fields.endDate')} error={errors.workExperiences?.[i]?.endDate?.message}>
              <Input type="date" {...register(`workExperiences.${i}.endDate` as const)} />
            </FormField>
          </div>
          <Button type="button" variant="secondary" onClick={() => remove(i)}>{t('common.remove')}</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => append({ company: '', position: '', startDate: '', endDate: null, description: null } as any)}>
        {t('candidates.addExperience')}
      </Button>
    </fieldset>
  );
}
```

- [ ] **Step 3: Test** — `frontend/src/tests/components/candidates/EducationListField.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { EducationListField } from '../../../components/candidates/EducationListField';
import '../../../i18n';

function Host() {
  const f = useForm({ defaultValues: { educations: [] as any[] } });
  return <form><EducationListField control={f.control as any} register={f.register as any} errors={f.formState.errors as any} /></form>;
}

describe('EducationListField', () => {
  it('starts empty', () => {
    render(<Host />);
    expect(screen.queryByTestId('edu-row-0')).not.toBeInTheDocument();
  });

  it('append adds a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir educación|add education/i }));
    expect(screen.getByTestId('edu-row-0')).toBeInTheDocument();
  });

  it('remove drops a row', async () => {
    render(<Host />);
    await userEvent.click(screen.getByRole('button', { name: /añadir educación|add education/i }));
    await userEvent.click(screen.getByRole('button', { name: /quitar|remove/i }));
    expect(screen.queryByTestId('edu-row-0')).not.toBeInTheDocument();
  });
});
```

Repeat structure for `WorkExperienceListField.test.tsx` — same 3 tests with `work-row-0`.

- [ ] **Step 4: Run + commit**

```bash
cd frontend && npx jest src/tests/components/candidates/EducationListField.test.tsx src/tests/components/candidates/WorkExperienceListField.test.tsx
git add frontend/src/components/candidates/EducationListField.tsx frontend/src/components/candidates/WorkExperienceListField.tsx frontend/src/tests/components/candidates/
git commit -m "feat(frontend): dynamic education + work experience fields"
```

### Task 29: CvUploadField

**Files:**
- Create: `frontend/src/components/candidates/CvUploadField.tsx`
- Create: `frontend/src/tests/components/candidates/CvUploadField.test.tsx`

- [ ] **Step 1: Implement**:

```tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField } from '../ui/FormField';
import { FileInput } from '../ui/FileInput';
import { formatBytes } from '../../lib/format';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['.pdf', '.docx'];

interface Props {
  value: File | null;
  onChange: (file: File | null) => void;
  externalError?: string;
}

export function CvUploadField({ value, onChange, externalError }: Props) {
  const { t } = useTranslation();
  const [clientError, setClientError] = useState<string | undefined>();

  const handle = (file: File | null) => {
    setClientError(undefined);
    if (!file) { onChange(null); return; }
    const name = file.name.toLowerCase();
    if (!ALLOWED.some(ext => name.endsWith(ext))) {
      setClientError(t('errors.cvType'));
      onChange(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setClientError(t('errors.cvTooLarge'));
      onChange(null);
      return;
    }
    onChange(file);
  };

  const error = clientError ?? externalError;
  return (
    <FormField label={t('candidates.fields.cv')} required error={error}>
      <div>
        <FileInput accept=".pdf,.docx" onFileSelected={handle} error={!!error} />
        {value && <p className="text-xs text-gray-600 mt-1">{value.name} — {formatBytes(value.size)}</p>}
      </div>
    </FormField>
  );
}
```

- [ ] **Step 2: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CvUploadField } from '../../../components/candidates/CvUploadField';
import '../../../i18n';

function Host() {
  const [v, setV] = useState<File | null>(null);
  return <CvUploadField value={v} onChange={setV} />;
}

describe('CvUploadField', () => {
  it('accepts valid PDF', async () => {
    render(<Host />);
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    const input = screen.getByLabelText(/cv/i) as HTMLInputElement;
    await userEvent.upload(input, file);
    expect(screen.getByText(/cv\.pdf/)).toBeInTheDocument();
  });

  it('rejects EXE by extension', async () => {
    render(<Host />);
    const file = new File(['x'], 'evil.exe', { type: 'application/octet-stream' });
    await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, file);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('rejects file > 5MB', async () => {
    render(<Host />);
    const big = new File([new Uint8Array(6 * 1024 * 1024)], 'big.pdf', { type: 'application/pdf' });
    await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, big);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/candidates/CvUploadField.test.tsx
git add frontend/src/components/candidates/CvUploadField.tsx frontend/src/tests/components/candidates/CvUploadField.test.tsx
git commit -m "feat(frontend): CvUploadField with client-side size/type validation"
```

### Task 30: CandidateForm

**Files:**
- Create: `frontend/src/components/candidates/CandidateForm.tsx`
- Create: `frontend/src/tests/components/candidates/CandidateForm.test.tsx`

- [ ] **Step 1: Implement** `frontend/src/components/candidates/CandidateForm.tsx`:

```tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { candidateCreateSchema, type CandidateCreateInput } from '../../schemas/candidate.schema';
import { createCandidate } from '../../api/candidates';
import { ApiError } from '../../api/client';
import { mapApiErrorToFormFields } from '../../lib/errors';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Button } from '../ui/Button';
import { EducationListField } from './EducationListField';
import { WorkExperienceListField } from './WorkExperienceListField';
import { CvUploadField } from './CvUploadField';
import { useToast } from '../ui/ToastProvider';

export function CandidateForm() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const [cv, setCv] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | undefined>();

  const form = useForm<CandidateCreateInput>({
    resolver: zodResolver(candidateCreateSchema),
    mode: 'onBlur',
    defaultValues: {
      firstName: '', lastName: '', email: '',
      phone: null, birthDate: null, linkedinUrl: null, notes: null,
      address: null, educations: [], workExperiences: [],
    } as any,
  });
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError, control } = form;

  async function onSubmit(data: CandidateCreateInput) {
    setCvError(undefined);
    if (!cv) { setCvError(t('errors.cvType')); return; }
    try {
      const r = await createCandidate(data, cv);
      toast.success(t('candidates.created', { name: `${r.candidate.firstName} ${r.candidate.lastName}` }));
      nav('/candidates');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'VALIDATION_ERROR') mapApiErrorToFormFields(err.details, setError as any);
        else if (err.code === 'EMAIL_TAKEN')          setError('email', { message: t('validation.emailTaken') });
        else if (err.code === 'PAYLOAD_TOO_LARGE')    setCvError(t('errors.cvTooLarge'));
        else if (err.code === 'UNSUPPORTED_MEDIA_TYPE') setCvError(t('errors.cvType'));
        else                                          toast.error(t('errors.generic'));
      } else toast.error(t('errors.network'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl">
      <div className="grid grid-cols-2 gap-3">
        <FormField label={t('candidates.fields.firstName')} required error={errors.firstName?.message}><Input {...register('firstName')} /></FormField>
        <FormField label={t('candidates.fields.lastName')}  required error={errors.lastName?.message}><Input  {...register('lastName')} /></FormField>
      </div>
      <FormField label={t('candidates.fields.email')} required error={errors.email?.message}><Input type="email" {...register('email')} /></FormField>
      <FormField label={t('candidates.fields.phone')} error={errors.phone?.message}><Input {...register('phone')} /></FormField>
      <FormField label={t('candidates.fields.birthDate')} error={errors.birthDate?.message}><Input type="date" {...register('birthDate')} /></FormField>
      <FormField label={t('candidates.fields.linkedinUrl')} error={errors.linkedinUrl?.message}><Input type="url" {...register('linkedinUrl')} /></FormField>

      <fieldset className="border rounded p-3 mb-4">
        <legend className="text-base font-semibold px-2">{t('candidates.fields.address')}</legend>
        <FormField label={t('candidates.fields.street')} error={errors.address?.street?.message}><Input {...register('address.street')} /></FormField>
        <div className="grid grid-cols-3 gap-2">
          <FormField label={t('candidates.fields.city')}       error={errors.address?.city?.message}><Input        {...register('address.city')} /></FormField>
          <FormField label={t('candidates.fields.postalCode')} error={errors.address?.postalCode?.message}><Input  {...register('address.postalCode')} /></FormField>
          <FormField label={t('candidates.fields.country')}    error={errors.address?.country?.message}><Input     {...register('address.country')} /></FormField>
        </div>
      </fieldset>

      <EducationListField      control={control} register={register} errors={errors} />
      <WorkExperienceListField control={control} register={register} errors={errors} />

      <FormField label={t('candidates.fields.notes')} error={errors.notes?.message}><Textarea rows={3} {...register('notes')} /></FormField>

      <CvUploadField value={cv} onChange={setCv} externalError={cvError} />

      <div className="flex gap-2 mt-4">
        <Button type="submit" loading={isSubmitting}>{t('common.save')}</Button>
        <Button type="button" variant="secondary" onClick={() => nav('/candidates')}>{t('common.cancel')}</Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Test** — `frontend/src/tests/components/candidates/CandidateForm.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { rest } from 'msw';
import { CandidateForm } from '../../../components/candidates/CandidateForm';
import { ToastProvider } from '../../../components/ui/ToastProvider';
import { server } from '../../msw/server';
import '../../../i18n';

function setup() {
  return render(
    <MemoryRouter initialEntries={['/candidates/new']}>
      <ToastProvider>
        <Routes>
          <Route path="/candidates/new" element={<CandidateForm />} />
          <Route path="/candidates" element={<div>LIST_PAGE</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
}

async function fillRequired() {
  await userEvent.type(screen.getByLabelText(/nombre$|^first name$/i), 'Ana');
  await userEvent.type(screen.getByLabelText(/apellido|^last name$/i), 'García');
  await userEvent.type(screen.getByLabelText(/email/i), 'ana@example.com');
  const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
  await userEvent.upload(screen.getByLabelText(/cv/i) as HTMLInputElement, file);
}

describe('CandidateForm', () => {
  it('submits valid form and redirects', async () => {
    server.use(rest.post('/api/v1/candidates', (_, res, ctx) =>
      res(ctx.status(201), ctx.json({ candidate: { id: '1', firstName: 'Ana', lastName: 'García' } }))));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText('LIST_PAGE')).toBeInTheDocument();
  });

  it('shows validation error for empty firstName', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findAllByText(/required|obligatorio/i)).not.toHaveLength(0);
  });

  it('maps EMAIL_TAKEN to inline error', async () => {
    server.use(rest.post('/api/v1/candidates', (_, res, ctx) =>
      res(ctx.status(409), ctx.json({ error: { code: 'EMAIL_TAKEN', message: 'taken' } }))));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText(/ya está registrado|already registered/i)).toBeInTheDocument();
  });

  it('maps PAYLOAD_TOO_LARGE to CV error', async () => {
    server.use(rest.post('/api/v1/candidates', (_, res, ctx) =>
      res(ctx.status(413), ctx.json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'big' } }))));
    setup();
    await fillRequired();
    await userEvent.click(screen.getByRole('button', { name: /guardar|save/i }));
    expect(await screen.findByText(/superar 5 MB|cannot exceed 5 MB/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/candidates/CandidateForm.test.tsx
git add frontend/src/components/candidates/CandidateForm.tsx frontend/src/tests/components/candidates/CandidateForm.test.tsx
git commit -m "feat(frontend): CandidateForm with RHF + zod + API error mapping"
```

### Task 31: CandidatesTable

**Files:**
- Create: `frontend/src/components/candidates/CandidatesTable.tsx`
- Create: `frontend/src/tests/components/candidates/CandidatesTable.test.tsx`

- [ ] **Step 1: Implement**:

```tsx
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { formatDate } from '../../lib/format';
import type { CandidateListItem } from '../../api/candidates';

interface Props {
  items: CandidateListItem[];
  onDelete: (id: string) => void;
}

export function CandidatesTable({ items, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  if (items.length === 0) {
    return <p className="text-gray-500">{t('candidates.table.empty')}</p>;
  }
  const locale = i18n.language === 'es' ? 'es-ES' : 'en-US';
  return (
    <table className="min-w-full text-sm">
      <thead>
        <tr className="text-left border-b">
          <th className="py-2">{t('candidates.fields.firstName')}</th>
          <th className="py-2">{t('candidates.fields.lastName')}</th>
          <th className="py-2">{t('candidates.fields.email')}</th>
          <th className="py-2">{t('candidates.fields.phone')}</th>
          <th className="py-2">{t('candidates.table.createdAt')}</th>
          <th className="py-2">{t('candidates.table.actions')}</th>
        </tr>
      </thead>
      <tbody>
        {items.map(c => (
          <tr key={c.id} className="border-b">
            <td className="py-2">{c.firstName}</td>
            <td className="py-2">{c.lastName}</td>
            <td className="py-2">{c.email}</td>
            <td className="py-2">{c.phone ?? '—'}</td>
            <td className="py-2">{formatDate(c.createdAt, locale)}</td>
            <td className="py-2 flex gap-2">
              {c.cv && (
                <a
                  href={c.cv.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline"
                >
                  {t('candidates.table.downloadCv')}
                </a>
              )}
              <Button variant="danger" onClick={() => onDelete(c.id)}>{t('common.delete')}</Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 2: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CandidatesTable } from '../../../components/candidates/CandidatesTable';
import '../../../i18n';

const items = [
  { id: '1', firstName: 'Ana', lastName: 'García', email: 'a@x.com', phone: '+34 600', createdAt: '2024-01-15T00:00:00Z', cv: { originalName: 'cv.pdf', downloadUrl: '/api/v1/candidates/1/cv' } },
];

describe('CandidatesTable', () => {
  it('renders empty state', () => {
    render(<CandidatesTable items={[]} onDelete={() => {}} />);
    expect(screen.getByText(/no hay candidatos|no candidates/i)).toBeInTheDocument();
  });

  it('renders row + download link', () => {
    render(<CandidatesTable items={items as any} onDelete={() => {}} />);
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /descargar cv|download cv/i })).toHaveAttribute('href', '/api/v1/candidates/1/cv');
  });

  it('invokes onDelete with id', async () => {
    const onDelete = jest.fn();
    render(<CandidatesTable items={items as any} onDelete={onDelete} />);
    await userEvent.click(screen.getByRole('button', { name: /borrar|delete/i }));
    expect(onDelete).toHaveBeenCalledWith('1');
  });
});
```

- [ ] **Step 3: Run + commit**

```bash
cd frontend && npx jest src/tests/components/candidates/CandidatesTable.test.tsx
git add frontend/src/components/candidates/CandidatesTable.tsx frontend/src/tests/components/candidates/CandidatesTable.test.tsx
git commit -m "feat(frontend): CandidatesTable with CV download link + delete trigger"
```

### Task 32: DashboardLayout

**Files:**
- Create: `frontend/src/components/layout/DashboardLayout.tsx`
- Create: `frontend/src/tests/components/layout/DashboardLayout.test.tsx`

- [ ] **Step 1: Implement**:

```tsx
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export function DashboardLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navLink = (to: string, label: string) => (
    <Link to={to} className={clsx(
      'px-3 py-1 rounded',
      pathname === to ? 'bg-blue-600 text-white' : 'hover:bg-gray-100',
    )}>{label}</Link>
  );
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold">LTI ATS</h1>
          <nav className="flex items-center gap-3">
            {navLink('/dashboard',     t('common.add') /* placeholder; replace with i18n key */ === '' ? '' : 'Dashboard')}
            {navLink('/candidates',    t('candidates.title'))}
            {navLink('/candidates/new', t('candidates.addTitle'))}
            <LanguageSwitcher />
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto p-4">
        <Outlet />
      </main>
    </div>
  );
}
```

> Note: replace the `'Dashboard'` literal with a proper i18n key by adding `"dashboard": "Dashboard"` under `common` in both locales — do it as part of this task.

- [ ] **Step 2: Update both `es.json` and `en.json`** — add `"dashboard": "Dashboard"` (or Spanish equivalent if preferred) under `common`.

- [ ] **Step 3: Refactor `navLink` call** to use `t('common.dashboard')` instead of the placeholder expression.

- [ ] **Step 4: Test**:

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import '../../../i18n';

describe('DashboardLayout', () => {
  it('renders header + nav links + outlet', () => {
    render(
      <MemoryRouter initialEntries={['/candidates']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/candidates" element={<div>CANDS</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('LTI ATS')).toBeInTheDocument();
    expect(screen.getByText('CANDS')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /candidatos|candidates/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 5: Run + commit**

```bash
cd frontend && npx jest src/tests/components/layout/DashboardLayout.test.tsx
git add frontend/src/components/layout/DashboardLayout.tsx frontend/src/i18n/locales/ frontend/src/tests/components/layout/DashboardLayout.test.tsx
git commit -m "feat(frontend): DashboardLayout with nav + LanguageSwitcher"
```

### Task 33: Pages — DashboardPage, NewCandidatePage, CandidatesPage, NotFoundPage

**Files:**
- Create: `frontend/src/pages/DashboardPage.tsx` + test
- Create: `frontend/src/pages/NewCandidatePage.tsx` + test
- Create: `frontend/src/pages/CandidatesPage.tsx` + test
- Create: `frontend/src/pages/NotFoundPage.tsx`

- [ ] **Step 1: `DashboardPage.tsx`**:

```tsx
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';

export function DashboardPage() {
  const { t } = useTranslation();
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">LTI ATS</h2>
      <p className="mb-4 text-gray-600">{t('candidates.title')}</p>
      <Link to="/candidates/new">
        <Button>{t('candidates.addButton')}</Button>
      </Link>
    </div>
  );
}
```

Test:

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from '../../pages/DashboardPage';
import '../../i18n';

it('renders add candidate link', () => {
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  expect(screen.getByRole('link', { name: /añadir candidato|add candidate/i })).toHaveAttribute('href', '/candidates/new');
});
```

- [ ] **Step 2: `NewCandidatePage.tsx`**:

```tsx
import { useTranslation } from 'react-i18next';
import { CandidateForm } from '../components/candidates/CandidateForm';

export function NewCandidatePage() {
  const { t } = useTranslation();
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">{t('candidates.addTitle')}</h2>
      <CandidateForm />
    </div>
  );
}
```

Test (renders title):

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NewCandidatePage } from '../../pages/NewCandidatePage';
import { ToastProvider } from '../../components/ui/ToastProvider';
import '../../i18n';

it('renders the form heading', () => {
  render(<MemoryRouter><ToastProvider><NewCandidatePage /></ToastProvider></MemoryRouter>);
  expect(screen.getByRole('heading', { name: /añadir candidato|add candidate/i })).toBeInTheDocument();
});
```

- [ ] **Step 3: `CandidatesPage.tsx`**:

```tsx
import { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { listCandidates, deleteCandidate, type CandidateListResponse } from '../api/candidates';
import { ApiError } from '../api/client';
import { CandidatesTable } from '../components/candidates/CandidatesTable';
import { Pagination } from '../components/ui/Pagination';
import { useToast } from '../components/ui/ToastProvider';
import { useConfirm } from '../components/ui/ConfirmDialog';

export function CandidatesPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CandidateListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try { setData(await listCandidates({ page: p, pageSize: 10 })); }
    catch { toast.error(t('errors.generic')); }
    finally { setLoading(false); }
  }, [toast, t]);

  useEffect(() => { load(page); }, [page, load]);

  async function handleDelete(id: string) {
    const ok = await confirm({
      title: t('candidates.deleteTitle'),
      message: t('candidates.deleteWarning'),
      confirmLabel: t('common.delete'),
      cancelLabel: t('common.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCandidate(id);
      toast.success(t('candidates.deleted'));
      load(page);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        toast.error(t('errors.generic'));
      } else {
        toast.error(t('errors.network'));
      }
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">{t('candidates.title')}</h2>
      {loading && <p>{t('common.loading')}</p>}
      {data && (
        <>
          <CandidatesTable items={data.items} onDelete={handleDelete} />
          <div className="mt-3">
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
```

Test (`frontend/src/tests/pages/CandidatesPage.test.tsx`):

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { rest } from 'msw';
import { server } from '../msw/server';
import { CandidatesPage } from '../../pages/CandidatesPage';
import { ToastProvider } from '../../components/ui/ToastProvider';
import { ConfirmDialogProvider } from '../../components/ui/ConfirmDialog';
import '../../i18n';

function wrap() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmDialogProvider>
          <CandidatesPage />
        </ConfirmDialogProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('CandidatesPage', () => {
  it('renders empty state when no items', async () => {
    server.use(rest.get('/api/v1/candidates', (_, res, ctx) =>
      res(ctx.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }))));
    wrap();
    expect(await screen.findByText(/no hay candidatos|no candidates/i)).toBeInTheDocument();
  });

  it('renders rows and supports delete via confirm', async () => {
    server.use(
      rest.get('/api/v1/candidates', (_, res, ctx) =>
        res(ctx.json({ items: [{ id: '1', firstName: 'A', lastName: 'B', email: 'x@y.com', phone: null, createdAt: '2024-01-15T00:00:00Z', cv: null }], total: 1, page: 1, pageSize: 10, totalPages: 1 }))),
      rest.delete('/api/v1/candidates/1', (_, res, ctx) => res(ctx.status(204))),
    );
    wrap();
    expect(await screen.findByText('A')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /borrar|delete/i }));
    await userEvent.click(await screen.findByRole('button', { name: /confirmar|^delete$/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/eliminado|deleted/i);
  });
});
```

- [ ] **Step 4: `NotFoundPage.tsx`**:

```tsx
export function NotFoundPage() {
  return <div className="p-4 text-center"><h2 className="text-2xl font-bold">404</h2></div>;
}
```

- [ ] **Step 5: Run + commit**

```bash
cd frontend && npx jest src/tests/pages/
git add frontend/src/pages/ frontend/src/tests/pages/
git commit -m "feat(frontend): Dashboard, NewCandidate, Candidates, NotFound pages"
```

### Task 34: App.tsx + routing wire-up

**Files:**
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/tests/App.test.tsx`

- [ ] **Step 1: Replace `frontend/src/App.tsx`**:

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ui/ToastProvider';
import { ConfirmDialogProvider } from './components/ui/ConfirmDialog';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { NewCandidatePage } from './pages/NewCandidatePage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ConfirmDialogProvider>
          <Routes>
            <Route element={<DashboardLayout />}>
              <Route index                  element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"      element={<DashboardPage />} />
              <Route path="/candidates"     element={<CandidatesPage />} />
              <Route path="/candidates/new" element={<NewCandidatePage />} />
              <Route path="*"               element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ConfirmDialogProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
```

- [ ] **Step 2: Smoke test** (`App.test.tsx` excluded from coverage but useful sanity check — small):

```tsx
import { render, screen } from '@testing-library/react';
import App from '../App';
import { rest } from 'msw';
import { server } from './msw/server';

it('redirects index to /dashboard', async () => {
  server.use(rest.get('/api/v1/candidates', (_, res, ctx) =>
    res(ctx.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 }))));
  window.history.replaceState({}, '', '/');
  render(<App />);
  expect(await screen.findByRole('link', { name: /añadir candidato|add candidate/i })).toBeInTheDocument();
});
```

- [ ] **Step 3: Run dev server to verify**

```bash
cd frontend && npm start
```

Expected: opens `http://localhost:3000`, redirects to `/dashboard`, header + nav visible, click "Añadir candidato" → form renders, switch language → labels change. Stop with Ctrl-C.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/App.tsx frontend/src/tests/App.test.tsx
git commit -m "feat(frontend): wire App with BrowserRouter + providers"
```

### Task 35: Jest coverage threshold (frontend)

**Files:**
- Modify: `frontend/jest.config.js`
- Modify: `frontend/package.json`

- [ ] **Step 1: Replace `frontend/jest.config.js`**:

```js
module.exports = {
  roots: ['<rootDir>/src/tests/'],
  setupFilesAfterEach: ['<rootDir>/src/setupTests.ts'],
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  testRegex: '(/tests/.*|(\\.|/)(test|spec))\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  moduleNameMapper: { '\\.(css|less)$': 'identity-obj-proxy' },
  testEnvironment: 'jsdom',
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/index.tsx',
    '!src/App.tsx',
    '!src/react-app-env.d.ts',
    '!src/reportWebVitals.ts',
    '!src/setupTests.ts',
    '!src/i18n/locales/**',
    '!src/tests/**',
    '!src/pages/NotFoundPage.tsx',
  ],
  coverageThreshold: {
    global: { lines: 90, branches: 90, functions: 90, statements: 90 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
};
```

- [ ] **Step 2: Add script in `frontend/package.json`**:

```json
"test:coverage": "jest --coverage --config jest.config.js"
```

- [ ] **Step 3: Run** — `cd frontend && npm run test:coverage`.

Expected: all tests pass, every metric ≥ 90 %. If anything is below, identify gap and add targeted tests.

- [ ] **Step 4: Commit**

```bash
git add frontend/jest.config.js frontend/package.json
git commit -m "test(frontend): enforce 90% coverage threshold"
```

---

## Phase 4 — End-to-end (Playwright)

### Task 36: Bootstrap `/e2e` package

**Files:**
- Create: `e2e/package.json`, `e2e/tsconfig.json`, `e2e/playwright.config.ts`, `e2e/.env.test.example`, `e2e/.gitignore`, `e2e/README.md`

- [ ] **Step 1: Create `e2e/package.json`**:

```json
{
  "name": "e2e",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "test": "playwright test",
    "report": "playwright show-report"
  },
  "devDependencies": {
    "@playwright/test": "^1.45.0",
    "dotenv": "^16.4.5",
    "pg": "^8.11.0",
    "ts-node": "^10.9.2",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2: Install**

```bash
cd e2e && npm install && npx playwright install --with-deps chromium
```

- [ ] **Step 3: Create `e2e/tsconfig.json`**:

```json
{
  "compilerOptions": {
    "target": "es2020",
    "module": "commonjs",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "moduleResolution": "node"
  },
  "include": ["**/*.ts"]
}
```

- [ ] **Step 4: Create `e2e/.env.test.example`**:

```
DATABASE_URL_E2E=postgresql://<user>:<password>@localhost:5432/<db>_e2e
```

- [ ] **Step 5: Create `e2e/.env.test`** (gitignored — copy of `.env.test.example` filled in for local dev). Add `e2e/.gitignore`:

```
.env.test
node_modules/
test-results/
playwright-report/
```

- [ ] **Step 6: Create `e2e/playwright.config.ts`**:

```ts
import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.test' });

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  webServer: [
    {
      command: 'npm run dev',
      cwd: '../backend',
      port: 3010,
      reuseExistingServer: !process.env.CI,
      env: { DATABASE_URL: process.env.DATABASE_URL_E2E! },
      timeout: 60_000,
    },
    {
      command: 'npm start',
      cwd: '../frontend',
      port: 3000,
      reuseExistingServer: !process.env.CI,
      env: { BROWSER: 'none' },
      timeout: 120_000,
    },
  ],
});
```

- [ ] **Step 7: Create `e2e/README.md`**:

```markdown
# E2E

Playwright tests against backend (DATABASE_URL_E2E) + frontend CRA dev server.

## Run

1. `cp .env.test.example .env.test` and fill it in.
2. From repo root: `npm run db:setup` (one time).
3. `cd e2e && npm test`.

The webServer config in playwright.config.ts auto-starts both servers.
```

- [ ] **Step 8: Commit**

```bash
git add e2e/
git commit -m "chore(e2e): bootstrap Playwright package + config"
```

### Task 37: E2E helpers (db reset + i18n texts)

**Files:**
- Create: `e2e/helpers/db.ts`
- Create: `e2e/helpers/i18n.ts`

- [ ] **Step 1: `helpers/db.ts`**:

```ts
import { Client } from 'pg';

export async function resetDb(): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL_E2E });
  await client.connect();
  try {
    await client.query('TRUNCATE candidate_cvs, work_experiences, educations, candidates RESTART IDENTITY CASCADE');
  } finally { await client.end(); }
}
```

- [ ] **Step 2: `helpers/i18n.ts`** — texts that appear in tests (use the ES defaults; English is verified by a single switch test):

```ts
export const ES = {
  addCandidate:   'Añadir candidato',
  firstName:      'Nombre',
  lastName:       'Apellido',
  email:          'Email',
  cv:             'CV (PDF o DOCX, máx 5 MB)',
  save:           'Guardar',
  delete:         'Borrar',
  confirm:        'Confirmar',
  cancel:         'Cancelar',
  deleted:        'Candidato eliminado',
  emptyList:      'No hay candidatos aún',
  cvTypeError:    'El CV debe ser PDF o DOCX',
  cvSizeError:    'El CV no puede superar 5 MB',
  emailTaken:     'Este email ya está registrado',
};
```

- [ ] **Step 3: Commit**

```bash
git add e2e/helpers/
git commit -m "chore(e2e): db reset helper + ES text dictionary"
```

### Task 38: Test fixtures (sample / too-large / disguised)

**Files:**
- Create: `e2e/fixtures/sample-cv.pdf`
- Create: `e2e/fixtures/sample-cv.docx`
- Create: `e2e/fixtures/too-large.pdf`
- Create: `e2e/fixtures/disguised.pdf`

- [ ] **Step 1: Generate fixtures**

```bash
mkdir -p e2e/fixtures
# valid PDF (small)
printf '%%PDF-1.4\n%%EOF\n' > e2e/fixtures/sample-cv.pdf
# valid DOCX (minimal zip)
python3 -c "import zipfile; z=zipfile.ZipFile('e2e/fixtures/sample-cv.docx','w'); z.writestr('[Content_Types].xml','<?xml version=\"1.0\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"/>'); z.writestr('word/document.xml','<?xml version=\"1.0\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body/></w:document>'); z.close()"
# too large: 6 MB PDF — generate a PDF header + 6MB of trailer bytes
{ printf '%%PDF-1.4\n'; head -c $((6 * 1024 * 1024)) /dev/urandom; printf '\n%%EOF\n'; } > e2e/fixtures/too-large.pdf
# disguised: EXE magic bytes renamed as pdf
printf 'MZ\x00\x00not-a-pdf' > e2e/fixtures/disguised.pdf
```

- [ ] **Step 2: Verify sizes**

```bash
ls -la e2e/fixtures/
# expect too-large.pdf ~6MB; others tiny
```

- [ ] **Step 3: Commit**

```bash
git add e2e/fixtures/
git commit -m "chore(e2e): add PDF/DOCX fixtures including too-large and disguised"
```

### Task 39: Happy path test

**Files:**
- Create: `e2e/tests/candidates.spec.ts`

- [ ] **Step 1: Write the spec**:

```ts
import { test, expect } from '@playwright/test';
import { resetDb } from '../helpers/db';
import { ES } from '../helpers/i18n';
import * as path from 'path';

const FIX = (n: string) => path.join(__dirname, '..', 'fixtures', n);

test.beforeEach(async () => { await resetDb(); });

test('happy path: add candidate, see in list, delete', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('link', { name: ES.addCandidate }).click();
  await expect(page).toHaveURL(/\/candidates\/new$/);

  await page.getByLabel(ES.firstName).fill('Ana');
  await page.getByLabel(ES.lastName).fill('García');
  await page.getByLabel(ES.email).fill('ana.garcia@example.com');

  // add 1 education entry
  await page.getByRole('button', { name: /añadir educación/i }).click();
  await page.getByLabel('Institución').fill('UPM');
  await page.getByLabel('Título').fill('MSc CS');
  // both date inputs: use first/last to disambiguate
  const startDates = page.getByLabel(/fecha de inicio/i);
  await startDates.first().fill('2018-09-01');
  const endDates = page.getByLabel(/fecha de fin/i);
  await endDates.first().fill('2020-06-30');

  // upload CV
  await page.getByLabel(ES.cv).setInputFiles(FIX('sample-cv.pdf'));

  await page.getByRole('button', { name: ES.save }).click();

  // redirect + success toast
  await expect(page).toHaveURL(/\/candidates$/);
  await expect(page.getByRole('status')).toContainText(/ana garcía/i);

  // visible in table
  await expect(page.getByRole('cell', { name: 'ana.garcia@example.com' })).toBeVisible();

  // delete
  await page.getByRole('button', { name: ES.delete }).click();
  await page.getByRole('dialog').getByRole('button', { name: ES.confirm }).click();
  await expect(page.getByRole('status')).toContainText(ES.deleted);
  await expect(page.getByRole('cell', { name: 'ana.garcia@example.com' })).toHaveCount(0);
});
```

- [ ] **Step 2: Run**

```bash
cd e2e && npm test -- --grep "happy path"
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add e2e/tests/candidates.spec.ts
git commit -m "test(e2e): happy path add → list → delete"
```

### Task 40: Validation + CV upload tests

**Files:**
- Modify: `e2e/tests/candidates.spec.ts` (append tests)

- [ ] **Step 1: Append tests**:

```ts
test('validation: email invalid + firstName empty shows inline errors', async ({ page }) => {
  await page.goto('/candidates/new');
  await page.getByLabel(ES.email).fill('not-email');
  // leave firstName empty
  await page.getByLabel(ES.cv).setInputFiles(FIX('sample-cv.pdf'));
  await page.getByRole('button', { name: ES.save }).click();
  await expect(page.getByText(/Campo obligatorio/)).toBeVisible();
  await expect(page.getByText(/Email no válido/)).toBeVisible();
});

test('validation: duplicate email shows inline error', async ({ page, request }) => {
  // pre-create via direct API
  await request.post('/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Ana', lastName: 'García', email: 'dup@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: require('fs').readFileSync(FIX('sample-cv.pdf')) },
    },
  });
  // try via UI
  await page.goto('/candidates/new');
  await page.getByLabel(ES.firstName).fill('Otra');
  await page.getByLabel(ES.lastName).fill('Persona');
  await page.getByLabel(ES.email).fill('dup@example.com');
  await page.getByLabel(ES.cv).setInputFiles(FIX('sample-cv.pdf'));
  await page.getByRole('button', { name: ES.save }).click();
  await expect(page.getByText(ES.emailTaken)).toBeVisible();
});

test('CV upload: too large file shows error', async ({ page }) => {
  await page.goto('/candidates/new');
  await page.getByLabel(ES.cv).setInputFiles(FIX('too-large.pdf'));
  await expect(page.getByText(ES.cvSizeError)).toBeVisible();
});

test('CV upload: disguised EXE rejected by server (when client validation bypassed)', async ({ page, request }) => {
  // The .pdf extension passes client-side check; the server should reject by magic byte.
  // Use the request fixture to bypass client and confirm server behavior.
  const r = await request.post('/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Ana', lastName: 'García', email: 'fake@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: require('fs').readFileSync(FIX('disguised.pdf')) },
    },
  });
  expect(r.status()).toBe(415);
});
```

- [ ] **Step 2: Run** — `cd e2e && npm test`. All validation tests pass.

- [ ] **Step 3: Commit**

```bash
git add e2e/tests/candidates.spec.ts
git commit -m "test(e2e): validation + CV upload rejection scenarios"
```

### Task 41: Pagination + language switch + delete-cancel

**Files:**
- Modify: `e2e/tests/candidates.spec.ts` (append)

- [ ] **Step 1: Append tests**:

```ts
test('delete cancelled: candidate remains', async ({ page, request }) => {
  await request.post('/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Keep', lastName: 'Me', email: 'keep@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: require('fs').readFileSync(FIX('sample-cv.pdf')) },
    },
  });
  await page.goto('/candidates');
  await page.getByRole('button', { name: ES.delete }).click();
  await page.getByRole('dialog').getByRole('button', { name: ES.cancel }).click();
  await expect(page.getByRole('cell', { name: 'keep@example.com' })).toBeVisible();
});

test('pagination: 11 candidates → second page has 1', async ({ page, request }) => {
  for (let i = 0; i < 11; i++) {
    await request.post('/api/v1/candidates', {
      multipart: {
        candidate: JSON.stringify({ firstName: `A${i}`, lastName: 'X', email: `u${i}@x.com`, educations: [], workExperiences: [] }),
        cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: require('fs').readFileSync(FIX('sample-cv.pdf')) },
      },
    });
  }
  await page.goto('/candidates');
  await expect(page.getByRole('row')).toHaveCount(11); // header + 10 rows
  await page.getByRole('button', { name: '2' }).click();
  await expect(page.getByRole('row')).toHaveCount(2);   // header + 1 row
});

test('language switcher: ES → EN changes labels', async ({ page }) => {
  await page.goto('/candidates/new');
  await expect(page.getByLabel(ES.firstName)).toBeVisible();   // ES baseline
  await page.getByRole('button', { name: 'EN' }).click();
  await expect(page.getByLabel('First name')).toBeVisible();
});
```

- [ ] **Step 2: Run** — `cd e2e && npm test`. All 9 scenarios pass.

- [ ] **Step 3: Commit**

```bash
git add e2e/tests/candidates.spec.ts
git commit -m "test(e2e): delete cancel + pagination + language switch"
```

---

## Phase 5 — Documentation + orchestration + final verification

### Task 42: Root `package.json` + orchestration scripts

**Files:**
- Create: `package.json` (root)

- [ ] **Step 1: Create `package.json` at repo root**:

```json
{
  "name": "lti-ats",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "db:up":      "docker-compose up -d",
    "db:down":    "docker-compose down",
    "db:setup":   "cd backend && npm run db:create:tests",
    "dev":        "npm-run-all --parallel dev:backend dev:frontend",
    "dev:backend":  "cd backend && npm run dev",
    "dev:frontend": "cd frontend && npm start",
    "test:back":  "cd backend && npm run test:coverage",
    "test:front": "cd frontend && npm run test:coverage",
    "test:e2e":   "cd e2e && npm test",
    "test:all":   "npm run test:back && npm run test:front && npm run test:e2e",
    "lint":       "cd backend && npx eslint . && cd ../frontend && npx eslint . --ext .ts,.tsx"
  },
  "devDependencies": {
    "npm-run-all": "^4.1.5"
  }
}
```

- [ ] **Step 2: Install**

```bash
npm install
```

- [ ] **Step 3: Smoke test scripts**

```bash
npm run db:up
npm run db:setup
```

Expected: containers running; `LTIdb_test` and `LTIdb_e2e` exist with the new schema applied.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: root package.json with orchestration scripts"
```

### Task 43: docs/data-model.md

**Files:**
- Create: `docs/data-model.md`

- [ ] **Step 1: Write `docs/data-model.md`**:

```markdown
# Data Model

## Overview

The "Add Candidate" feature introduces four new tables. The existing `User` table is a placeholder kept for a future recruiter-auth iteration.

## ERD

\`\`\`
candidates (1) ──── (0..N) educations
   │
   ├──── (0..N) work_experiences
   │
   └──── (0..1) candidate_cvs

users     (placeholder — not used in this feature)

All FKs to candidates.id are ON DELETE CASCADE.
\`\`\`

## Tables

### `candidates`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | UUID | PK, default uuid() | Surfaced as string in JSON. |
| firstName | VARCHAR(100) | NOT NULL | Required. |
| lastName | VARCHAR(100) | NOT NULL | Required. |
| email | VARCHAR(255) | NOT NULL, UNIQUE | Required. Translates P2002 → 409 EMAIL_TAKEN. |
| phone | VARCHAR(30) | NULL | Allowed chars: `+()0-9 -`. |
| birthDate | DATE | NULL | ISO YYYY-MM-DD. |
| linkedinUrl | VARCHAR(500) | NULL | Validated as URL. |
| notes | VARCHAR(5000) | NULL | Internal recruiter notes. |
| addressStreet | VARCHAR(200) | NULL | |
| addressCity | VARCHAR(100) | NULL | |
| addressPostalCode | VARCHAR(20) | NULL | |
| addressCountry | VARCHAR(100) | NULL | |
| createdAt | TIMESTAMPTZ | NOT NULL, default now() | |
| updatedAt | TIMESTAMPTZ | NOT NULL, auto | |

**Indexes:** `email` (UNIQUE), `createdAt DESC` (list ordering).

### `educations`

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| candidateId | UUID | FK → candidates.id ON DELETE CASCADE |
| institution | VARCHAR(200) | NOT NULL |
| degree | VARCHAR(200) | NOT NULL |
| startDate | DATE | NOT NULL |
| endDate | DATE | NULL (NULL = en curso) |
| createdAt | TIMESTAMPTZ | NOT NULL |

**Index:** `candidateId`.

### `work_experiences`

| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| candidateId | UUID | FK ON DELETE CASCADE |
| company | VARCHAR(200) | NOT NULL |
| position | VARCHAR(200) | NOT NULL |
| description | VARCHAR(2000) | NULL |
| startDate | DATE | NOT NULL |
| endDate | DATE | NULL |
| createdAt | TIMESTAMPTZ | NOT NULL |

**Index:** `candidateId`.

### `candidate_cvs`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | UUID | PK | |
| candidateId | UUID | FK ON DELETE CASCADE, UNIQUE | 1:1 with candidates. |
| originalName | VARCHAR(255) | NOT NULL | Just metadata. |
| storagePath | VARCHAR(500) | NOT NULL | `<CV_UPLOAD_DIR>/<uuid>.<ext>`. |
| mimeType | VARCHAR(100) | NOT NULL | application/pdf or application/...wordprocessingml.document. |
| sizeBytes | INTEGER | NOT NULL | |
| uploadedAt | TIMESTAMPTZ | NOT NULL | |

## Migration

Single migration: `prisma/migrations/<timestamp>_init/migration.sql` produced by `npx prisma migrate dev --name init`. Recreates the `User` placeholder alongside the four new tables.

## Cascade behavior

`DELETE FROM candidates WHERE id = ...` removes:
- all rows in `educations`, `work_experiences` with that `candidateId`,
- the row in `candidate_cvs`,
- and the physical CV file on disk (handled by the service layer before the SQL DELETE).

## Out-of-scope decisions

- No soft delete (no `deletedAt` column).
- No multi-tenancy.
- No history / audit log.
```

- [ ] **Step 2: Commit**

```bash
git add docs/data-model.md
git commit -m "docs: add data-model.md"
```

### Task 44: docs/api-spec.yml (OpenAPI 3.0)

**Files:**
- Create: `docs/api-spec.yml`

- [ ] **Step 1: Write `docs/api-spec.yml`**:

```yaml
openapi: 3.0.3
info:
  title: LTI ATS API
  version: 0.1.0
  description: "Add Candidate feature endpoints (v1)."
servers:
  - url: http://localhost:3010/api/v1
paths:
  /candidates:
    post:
      summary: Create a candidate with CV
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              type: object
              required: [candidate, cv]
              properties:
                candidate: { type: string, description: "JSON-serialized CandidateCreateInput" }
                cv:        { type: string, format: binary, description: "PDF or DOCX, max 5 MB" }
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                type: object
                properties:
                  candidate: { $ref: '#/components/schemas/CandidateView' }
        '400': { $ref: '#/components/responses/ValidationError' }
        '409': { $ref: '#/components/responses/Conflict' }
        '413': { $ref: '#/components/responses/PayloadTooLarge' }
        '415': { $ref: '#/components/responses/UnsupportedMediaType' }
    get:
      summary: List candidates (paginated)
      parameters:
        - in: query
          name: page
          schema: { type: integer, minimum: 1, default: 1 }
        - in: query
          name: pageSize
          schema: { type: integer, minimum: 1, maximum: 50, default: 10 }
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                type: object
                properties:
                  items:      { type: array, items: { $ref: '#/components/schemas/CandidateListItem' } }
                  total:      { type: integer }
                  page:       { type: integer }
                  pageSize:   { type: integer }
                  totalPages: { type: integer }
        '400': { $ref: '#/components/responses/ValidationError' }
  /candidates/{id}:
    delete:
      summary: Delete a candidate
      parameters:
        - $ref: '#/components/parameters/IdParam'
      responses:
        '204': { description: No content }
        '400': { $ref: '#/components/responses/ValidationError' }
        '404': { $ref: '#/components/responses/NotFound' }
  /candidates/{id}/cv:
    get:
      summary: Download the candidate's CV
      parameters:
        - $ref: '#/components/parameters/IdParam'
      responses:
        '200':
          description: Streamed file
          content:
            application/pdf: { schema: { type: string, format: binary } }
            application/vnd.openxmlformats-officedocument.wordprocessingml.document:
              schema: { type: string, format: binary }
        '400': { $ref: '#/components/responses/ValidationError' }
        '404': { $ref: '#/components/responses/NotFound' }

components:
  parameters:
    IdParam:
      in: path
      name: id
      required: true
      schema: { type: string, format: uuid }
  responses:
    ValidationError:
      description: Validation failed
      content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
    NotFound:
      description: Not found
      content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
    Conflict:
      description: Email already exists
      content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
    PayloadTooLarge:
      description: CV file too large
      content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
    UnsupportedMediaType:
      description: CV file type not allowed
      content: { application/json: { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
  schemas:
    ErrorResponse:
      type: object
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code:    { type: string }
            message: { type: string }
            details: {}
    CandidateCreateInput:
      type: object
      required: [firstName, lastName, email]
      properties:
        firstName:    { type: string, minLength: 1, maxLength: 100 }
        lastName:     { type: string, minLength: 1, maxLength: 100 }
        email:        { type: string, format: email, maxLength: 255 }
        phone:        { type: string, nullable: true }
        birthDate:    { type: string, format: date, nullable: true }
        linkedinUrl:  { type: string, format: uri, nullable: true }
        notes:        { type: string, nullable: true, maxLength: 5000 }
        address:
          nullable: true
          type: object
          properties:
            street:     { type: string, nullable: true }
            city:       { type: string, nullable: true }
            postalCode: { type: string, nullable: true }
            country:    { type: string, nullable: true }
        educations:
          type: array
          maxItems: 50
          items: { $ref: '#/components/schemas/EducationInput' }
        workExperiences:
          type: array
          maxItems: 50
          items: { $ref: '#/components/schemas/WorkExperienceInput' }
    EducationInput:
      type: object
      required: [institution, degree, startDate]
      properties:
        institution: { type: string }
        degree:      { type: string }
        startDate:   { type: string, format: date }
        endDate:     { type: string, format: date, nullable: true }
    WorkExperienceInput:
      type: object
      required: [company, position, startDate]
      properties:
        company:     { type: string }
        position:    { type: string }
        description: { type: string, nullable: true }
        startDate:   { type: string, format: date }
        endDate:     { type: string, format: date, nullable: true }
    CandidateView:
      type: object
      properties:
        id:          { type: string, format: uuid }
        firstName:   { type: string }
        lastName:    { type: string }
        email:       { type: string }
        phone:       { type: string, nullable: true }
        birthDate:   { type: string, nullable: true }
        linkedinUrl: { type: string, nullable: true }
        notes:       { type: string, nullable: true }
        address:     { type: object, nullable: true }
        educations:      { type: array }
        workExperiences: { type: array }
        cv:
          nullable: true
          type: object
          properties:
            id:           { type: string }
            originalName: { type: string }
            mimeType:     { type: string }
            sizeBytes:    { type: integer }
            uploadedAt:   { type: string }
            downloadUrl:  { type: string }
        createdAt: { type: string }
        updatedAt: { type: string }
    CandidateListItem:
      type: object
      properties:
        id:        { type: string, format: uuid }
        firstName: { type: string }
        lastName:  { type: string }
        email:     { type: string }
        phone:     { type: string, nullable: true }
        createdAt: { type: string }
        cv:
          nullable: true
          type: object
          properties:
            originalName: { type: string }
            downloadUrl:  { type: string }
```

- [ ] **Step 2: Validate the YAML**

```bash
npx --yes @redocly/cli@latest lint docs/api-spec.yml
```

Expected: lint passes (or only minor info messages). Fix any errors.

- [ ] **Step 3: Commit**

```bash
git add docs/api-spec.yml
git commit -m "docs: OpenAPI 3.0 spec for candidate endpoints"
```

### Task 45: Update `backend-standards.md` and `frontend-standards.md`

**Files:**
- Modify: `docs/backend-standards.md`
- Modify: `docs/frontend-standards.md`

- [ ] **Step 1: In `docs/backend-standards.md`**, refactor the following TODOs from "pending" to "done" with a brief note next to each:

  - Capas `routes → controllers → services → repositories` → done.
  - `zod` para validación + env loader → done.
  - `helmet`, `cors`, `multer` con `limits.fileSize`, `file-type` magic bytes → done.
  - `PORT` movido a env → done.
  - `Swagger UI`: **still TODO** (api-spec.yml exists but UI no wired).
  - Logger estructurado (`pino`): **still TODO**.
  - Rate limiting: **still TODO**.

  Mark each item with a one-line "Estado:" pointer to where in the codebase it lives (e.g., `src/middlewares/upload.middleware.ts`).

- [ ] **Step 2: In `docs/frontend-standards.md`**, refactor:

  - Prettier en frontend: **TODO** (no change in this story).
  - CRACO + Tailwind: done. `craco.config.js`, `tailwind.config.js`, `postcss.config.js`.
  - React Router v6: done.
  - React Hook Form + zod (espejo del backend, sync manual): done.
  - `react-i18next` bilingüe: done.
  - MSW para tests: done.
  - Jest custom config solo escanea `src/tests/`: sigue siendo así por decisión.
  - Cobertura ≥ 90 %: done con `coverageThreshold`.

- [ ] **Step 3: Commit**

```bash
git add docs/backend-standards.md docs/frontend-standards.md
git commit -m "docs: refresh standards with decisions implemented in Add Candidate"
```

### Task 46: Update root `README.md`

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add a new section "Cómo correr todo" near the top (after the "About the Project" section)**, in both English and Spanish blocks:

```markdown
## How to run everything

Prerequisites: Docker, Node 18+.

1. `npm install` (root deps for orchestration scripts).
2. `cd backend && npm install`
3. `cd frontend && npm install`
4. `cd e2e && npm install && npx playwright install --with-deps chromium`
5. `cp backend/.env.example backend/.env` (fill in if needed) and `cp e2e/.env.test.example e2e/.env.test`.
6. From the repo root:

| Command | What |
|---------|------|
| `npm run db:up`     | Start Postgres in Docker. |
| `npm run db:setup`  | One-time: create LTIdb_test + LTIdb_e2e and apply migrations. |
| `npm run dev`       | Backend on :3010 + Frontend on :3000 in parallel. |
| `npm run test:back` | Backend Jest + integration tests + coverage. |
| `npm run test:front`| Frontend Jest tests + coverage. |
| `npm run test:e2e`  | Playwright end-to-end tests (auto-starts servers). |
| `npm run test:all`  | All three test suites sequentially. |

Add Candidate feature lives at:
- API:      `POST/GET/DELETE /api/v1/candidates`, `GET /api/v1/candidates/:id/cv`
- UI:       `/dashboard`, `/candidates`, `/candidates/new`
- Spec:     `docs/superpowers/specs/2026-05-24-anadir-candidato-design.md`
- Data:     `docs/data-model.md`
- OpenAPI:  `docs/api-spec.yml`
```

Repeat the same content under the Spanish header section ("Cómo correr todo / Sobre el Proyecto" structure).

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs(readme): add 'how to run everything' section"
```

### Task 47: Final Definition-of-Done verification

This is a verification task — no new code. Run through the checklist and fix any failure.

- [ ] **Step 1: All tests green**

```bash
npm run test:all
```

Expected: backend Jest ≥ 90 % all metrics, frontend Jest ≥ 90 % all metrics, 9 e2e specs pass.

- [ ] **Step 2: Lint clean**

```bash
cd backend && npx eslint . && npx prettier --check .
cd ../frontend && npx eslint . --ext .ts,.tsx
```

Expected: no errors.

- [ ] **Step 3: Type-check clean**

```bash
cd backend  && npx tsc --noEmit
cd ../frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Manual smoke**

```bash
npm run db:up
npm run dev
```

Open `http://localhost:3000`, exercise: add candidate (with edu + work + CV) → see toast + list → download CV → delete via confirm → switch language → repeat with email already taken (server-side error). Validate all 7 AC visually.

- [ ] **Step 5: Spec/plan/docs in repo**

```bash
ls docs/superpowers/specs/2026-05-24-anadir-candidato-design.md
ls docs/superpowers/plans/2026-05-24-anadir-candidato.md
ls docs/data-model.md docs/api-spec.yml
ls backend/.env.example e2e/.env.test.example
```

Expected: all exist.

- [ ] **Step 6: Final merge commit (optional)**

If working on `feat/add-candidate`, open a PR to `main` for review. Don't push unless asked.

---

## Self-review (writing-plans skill)

Checked against `docs/superpowers/specs/2026-05-24-anadir-candidato-design.md`:

**Spec coverage:**

| Spec section | Implemented by |
|--------------|----------------|
| §3 Arquitectura | Task 17 (app.ts + index refactor) |
| §4 Modelo de datos | Tasks 1–2 |
| §5 Contrato API (4 endpoints) | Tasks 14–17 |
| §6 Backend (capas, env, errors, security, deps) | Tasks 3–18 |
| §7 Frontend (deps, routing, CRACO, components, i18n) | Tasks 19–35 |
| §8 Infra tests (3 DBs, coverage, /e2e, 9 escenarios) | Tasks 13, 18, 35, 36–41 |
| §9 Cross-cutting (env, package.json raíz, docs) | Tasks 42–46 |
| §10 Plan TDD 5 fases | Ordering of Phases 1–5 |
| §11 DoD | Task 47 |
| §12 Out of scope | No tasks created (correct) |
| §13 Inventario archivos | All listed in per-task Files sections |

**Placeholders fixed inline:**
- Task 32 step 1 used the string `'Dashboard'` directly; resolved by Step 2 adding the i18n key + Step 3 replacing the literal.
- Task 12 step 4 had an explanatory aside about `CV_MISSING`; the final form is documented immediately below.

**Test reuse note:**
- Task 22 step 2 (frontend zod schema mirror tests) reuses the structure of Task 8 step 1 with only the import path changed. The full test bodies are identical and intentionally duplicated by reference because the schemas are mirror images.
- Task 28 step 3 (WorkExperienceListField test) reuses the 3-test structure of EducationListField with `work-row-0` selectors; the test cases are equivalent in shape.
  Both reuses are acceptable because the engineer reads adjacent tasks and the duplication would be verbatim.

**Type consistency:**
- `CandidateView` shape in `services/candidates.service.ts` (Task 15) and `api/candidates.ts` (Task 21): matched (id, firstName, lastName, email, phone, birthDate, linkedinUrl, notes, address, educations, workExperiences, cv, createdAt, updatedAt).
- `CandidateListItem` shape: matched between backend service (Task 15) and frontend api module (Task 21).
- `ApiError` (frontend Task 21) and `AppError` (backend Task 5) both expose `status/statusCode + code + message + details`; error response body shape `{ error: { code, message, details? } }` is consistent across error-handler (Task 10) and the frontend client (Task 21).
- Schema field names (`firstName`, `lastName`, `email`, `phone`, `birthDate`, `linkedinUrl`, `notes`, `address.{street,city,postalCode,country}`, `educations`, `workExperiences`) are identical across Prisma schema (Task 1), Zod backend (Task 8), Zod frontend mirror (Task 22), and `CandidateForm` field registrations (Task 30).
- DB names consistent: `LTIdb`, `LTIdb_test`, `LTIdb_e2e` across env vars (Task 4), test DB script (Task 13), Playwright config (Task 36), and orchestration scripts (Task 42).

**Order check:**
- Each frontend component is consumed only by tasks numbered after its own (Pagination Task 26 → consumed by Task 33; UI primitives Task 23 → consumed by 24–34; etc.). No forward references.

No further fixes required.












