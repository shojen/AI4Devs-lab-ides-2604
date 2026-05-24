# Spec — Añadir Candidato al Sistema

| Field | Value |
|-------|-------|
| Fecha | 2026-05-24 |
| Estado | Draft — pendiente revisión humana |
| Historia | "Como reclutador, quiero añadir candidatos al sistema ATS para gestionar sus datos y procesos de selección de manera eficiente." |
| AC | 7 (ver §11) |
| Origen | Brainstorming guiado por skill `superpowers:brainstorming` (sesión 2026-05-24) |

---

## 1. Resumen

Primera feature funcional del repo LTI ATS (hasta hoy un esqueleto vacío). Implementa el flujo de **alta de candidato** end-to-end: dashboard público → formulario con campos básicos + listas dinámicas de educación/experiencia + subida de CV (PDF/DOCX) → persistencia transaccional → lista paginada con borrado. Cubre los 7 AC originales y los AC implícitos derivados de las decisiones del brainstorming.

**Alcance funcional final:**

- `POST   /api/v1/candidates` — crear candidato + CV (multipart).
- `GET    /api/v1/candidates` — listar paginado.
- `DELETE /api/v1/candidates/:id` — borrar candidato (cascada + CV físico).
- `GET    /api/v1/candidates/:id/cv` — descargar el CV.
- Dashboard (`/dashboard`), lista (`/candidates`), formulario (`/candidates/new`).
- Bilingüe ES/EN desde el principio (i18next) con `LanguageSwitcher` en UI.
- Cobertura Jest ≥ 90 % en backend y frontend.
- 9 escenarios Playwright e2e mapeados a los AC.

**Out of scope** (ver §13).

---

## 2. Decisiones tomadas en brainstorming

### 2.1 Stack y arquitectura

| # | Tema | Decisión |
|---|------|----------|
| 1 | Modelo educación/experiencia | Tablas 1:N (`educations`, `work_experiences`) |
| 2 | Auth reclutador | **Sin auth** — dashboard público; modelo `User` se conserva para historia futura |
| 3 | Storage CV | Filesystem local `backend/uploads/cv/` (UUID + extensión sanitizada) |
| 4 | Librería de validación | **Zod** en backend y frontend (schema duplicado a mano) |
| 5 | UI/estilos | **Tailwind CSS** + componentes propios |
| 6 | Form / router / HTTP | **React Hook Form** + **React Router v6** + `fetch` nativo |
| 7 | Tailwind sobre CRA | **CRACO** |
| 8 | Contrato POST | Único `multipart/form-data` con campos `candidate` (JSON) + `cv` (file) |
| 9 | Playwright | Carpeta raíz `/e2e` con flujo completo |
| 10 | i18n | `react-i18next` bilingüe ES/EN desde el inicio + `LanguageSwitcher` visible |
| 11 | Estructura backend | Capas `routes` → `controllers` → `services` → `repositories` |
| 12 | Restricciones CV | 5 MB máx, MIME validado por header + magic bytes (`file-type`) |
| 13 | Cobertura | ≥ 90 % (lines/branches/functions/statements) Jest threshold en back y front |
| 14 | UX confirmación | Redirect a `/candidates` + toast de éxito |
| 15 | Alcance lista | Lista paginada + delete (con modal de confirmación) |
| 16 | Campos obligatorios | `firstName`, `lastName`, `email`, CV; address estructurada (street/city/postalCode/country) |
| 17 | Paginación/delete | Page size 10, offset/limit, DELETE con modal de confirmación |

### 2.2 Refinamientos posteriores

| # | Tema | Decisión |
|---|------|----------|
| 18 | Modelo `User` placeholder | **No eliminar** (auth futura planeada) |
| 19 | Endpoint descarga CV | **Añadido**: `GET /api/v1/candidates/:id/cv` |
| 20 | `description` en `WorkExperience` | Mantener como `VARCHAR(2000)?` |
| 21 | Límites VARCHAR | Aceptados (firstName/lastName 100, email 255, address 200/100/20/100, etc.) |
| 22 | Campos extra en `Candidate` | Añadir `birthDate DATE?`, `linkedinUrl VARCHAR(500)?`, `notes VARCHAR(5000)?` |
| 23 | Prefijo API | `/api/v1` |
| 24 | `downloadUrl` | **Relativo** (`/api/v1/candidates/:id/cv`) |
| 25 | Topes arrays educ/exp | Subidos a `.max(50)` |
| 26 | Borrado fichero CV | Best-effort: log si `ENOENT`, continúa con DELETE de la fila |
| 27 | Deps backend | `zod`, `multer`, `@types/multer`, `file-type`, `uuid`, `@types/uuid` |
| 28 | Mock red en tests front | **MSW** |
| 29 | `LanguageSwitcher` | Visible en `DashboardLayout` |
| 30 | Date picker | `<input type="date">` nativo |
| 31 | `Pagination` | Clásico con números (`← 1 2 3 … N →`) |
| 32 | Schema zod cliente | Espejo manual del backend (comentario explícito de sync) |
| 33 | `package.json` raíz | **Crear** + documentar en `README.md` |
| 34 | e2e vs CRA | CRA dev server (no build estático) |
| 35 | `resetDb` en e2e | Cliente `pg` directo |
| 36 | Cobertura e2e | No medir (AC cubiertos por tabla de escenarios) |
| 37 | Workflow CI | Fuera de scope |
| 38 | `docs/data-model.md` | Crear en esta historia |
| 39 | `docs/api-spec.yml` (OpenAPI 3) | Crear en esta historia |
| 40 | `PORT` 3010 | Migrado a `env.PORT` |
| 41 | Actualización `backend-standards.md` / `frontend-standards.md` | En esta historia |

---

## 3. Arquitectura general

```
┌───────────────────────┐         multipart/form-data         ┌────────────────────────┐
│   Frontend            │ ──────── POST /api/v1/candidates ──▶│   Backend (Express+TS) │
│   CRA+CRACO+Tailwind  │ ◀── 201 + CandidateView ────────────│   localhost:3010       │
│   localhost:3000      │                                     │                        │
│                       │ ──── GET /api/v1/candidates?page ──▶│  routes/                │
│  - /dashboard         │ ──── DELETE /api/v1/candidates/:id ▶│   └ controllers/        │
│  - /candidates        │ ──── GET /api/v1/candidates/:id/cv ▶│     └ services/         │
│  - /candidates/new    │                                     │       └ repositories/   │
│                       │                                     │         └ Prisma client │
│  React Router v6      │                                     │                        │
│  React Hook Form+Zod  │                                     │  helmet, cors,         │
│  react-i18next ES/EN  │                                     │  multer + file-type    │
│  MSW (tests)          │                                     │     ↓                  │
└───────────────────────┘                                     │  backend/uploads/cv/   │
                                                              │     ↓ Prisma           │
                                                              └─────┬──────────────────┘
                                                                    ▼
                                                              ┌─────────────────────┐
                                                              │ PostgreSQL (Docker) │
                                                              │  LTIdb (dev)        │
                                                              │  LTIdb_test (jest)  │
                                                              │  LTIdb_e2e (PW)     │
                                                              └─────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│ /e2e (Playwright)                                                                │
│   webServer arranca backend (DATABASE_URL_E2E) + frontend (BROWSER=none)         │
│   resetDb() vía cliente pg directo entre tests                                   │
│   9 escenarios → cubren los 7 AC + lista/paginación                              │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Tres paquetes independientes** (sin monorepo tooling) + `package.json` raíz mínimo con scripts orquestadores.

---

## 4. Modelo de datos

### 4.1 ERD

```
candidates (1) ─── (0..N) educations
   │
   ├──── (0..N) work_experiences
   │
   └──── (0..1) candidate_cvs

users           (placeholder, sin relaciones — para historia futura de auth)

Todas las FK a candidates.id usan ON DELETE CASCADE.
```

### 4.2 Esquema Prisma final

Reemplaza `backend/prisma/schema.prisma`. **El modelo `User` se mantiene a propósito**.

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

### 4.3 Migración inicial

- Comando: `npx prisma migrate dev --name init`.
- Genera `prisma/migrations/<ts>_init/migration.sql` con: `CREATE TABLE candidates`, `educations`, `work_experiences`, `candidate_cvs`, FKs con `ON DELETE CASCADE`, índices declarados (`@@index`).
- `User` permanece intacto (ya estaba en la DB de dev).

`endDate` nullable = "en curso" (estudios/empleos activos).

---

## 5. Contrato de API

Prefijo: **`/api/v1`**. Todas las respuestas JSON salvo el stream del CV. Formato uniforme de error:

```json
{ "error": { "code": "STRING_CONSTANT", "message": "human readable", "details": [...optional] } }
```

### 5.1 Endpoints

| # | Método + ruta | Request | Success | Errores |
|---|---|---|---|---|
| 1 | `POST /candidates` (multipart/form-data) | `candidate`: JSON string (parseado y validado contra `candidateCreateSchema`)<br>`cv`: file (PDF/DOCX, ≤ 5 MB) | `201` `{ candidate: CandidateView }` | `400 VALIDATION_ERROR`, `400 CV_MISSING`, `409 EMAIL_TAKEN`, `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `500` |
| 2 | `GET /candidates?page=N&pageSize=M` | query: `page ≥ 1` (def. 1), `pageSize` ∈ [1, 50] (def. 10) | `200` `{ items: CandidateListItem[], total, page, pageSize, totalPages }` | `400 VALIDATION_ERROR`, `500` |
| 3 | `DELETE /candidates/:id` | param: `id` (uuid) | `204` | `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `500` |
| 4 | `GET /candidates/:id/cv` | param: `id` (uuid) | `200` stream con `Content-Type` original, `Content-Disposition: attachment; filename*=UTF-8''…`, `Content-Length` | `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `500` |

### 5.2 Formas de respuesta

```ts
type CandidateView = {
  id: string;
  firstName: string; lastName: string; email: string;
  phone: string | null; birthDate: string | null; linkedinUrl: string | null; notes: string | null;
  address: { street: string|null; city: string|null; postalCode: string|null; country: string|null } | null;
  educations: Array<{ id: string; institution: string; degree: string; startDate: string; endDate: string | null }>;
  workExperiences: Array<{ id: string; company: string; position: string; description: string | null;
                          startDate: string; endDate: string | null }>;
  cv: { id: string; originalName: string; mimeType: string; sizeBytes: number;
        uploadedAt: string; downloadUrl: string } | null;
  createdAt: string; updatedAt: string;
};

type CandidateListItem = {
  id: string; firstName: string; lastName: string; email: string; phone: string | null;
  createdAt: string; cv: { originalName: string; downloadUrl: string } | null;
};

type CandidateListResponse = {
  items: CandidateListItem[];
  total: number; page: number; pageSize: number; totalPages: number;
};
```

### 5.3 Zod schemas (fuente única backend)

`backend/src/schemas/candidate.schema.ts`:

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
  startDate:   z.string().date(),
  endDate:     z.string().date().nullish(),
}).refine(d => !d.endDate || d.endDate >= d.startDate,
          { message: 'END_BEFORE_START', path: ['endDate'] });

export const workExperienceSchema = z.object({
  company:     z.string().min(1).max(200),
  position:    z.string().min(1).max(200),
  description: z.string().max(2000).nullish(),
  startDate:   z.string().date(),
  endDate:     z.string().date().nullish(),
}).refine(d => !d.endDate || d.endDate >= d.startDate,
          { message: 'END_BEFORE_START', path: ['endDate'] });

export const candidateCreateSchema = z.object({
  firstName:   z.string().min(1).max(100),
  lastName:    z.string().min(1).max(100),
  email:       z.string().email().max(255),
  phone:       z.string().regex(/^[+()\d\s-]{7,30}$/).nullish(),
  birthDate:   z.string().date().nullish(),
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

export const uuidParamSchema = z.object({ id: z.string().uuid() });
```

`frontend/src/schemas/candidate.schema.ts`: copia literal con cabecera:

```ts
/**
 * Espejo manual de backend/src/schemas/candidate.schema.ts
 * Cualquier cambio aquí DEBE replicarse allí. No hay paquete compartido — ver docs/backend-standards.md.
 */
```

---

## 6. Backend

### 6.1 Estructura de archivos

```
backend/
├── src/
│   ├── index.ts                            # app.listen(env.PORT, ...)
│   ├── app.ts                              # construye Express app, registra middleware + routes
│   ├── config/
│   │   └── env.ts                          # zod-validated env loader
│   ├── lib/
│   │   ├── prisma.ts                       # singleton PrismaClient (export default)
│   │   ├── file-storage.ts                 # save/read/delete CV en filesystem
│   │   ├── errors.ts                       # AppError + subclases
│   │   ├── async-handler.ts                # Promise → next(err)
│   │   └── logger.ts                       # wrapper sobre console respetando LOG_LEVEL
│   ├── middlewares/
│   │   ├── error-handler.ts                # mapea AppError → JSON {error:{code,message,details?}}
│   │   └── upload.middleware.ts            # multer + file-type validation
│   ├── schemas/
│   │   └── candidate.schema.ts
│   ├── routes/
│   │   └── candidates.routes.ts            # Router /api/v1/candidates
│   ├── controllers/
│   │   └── candidates.controller.ts        # 4 handlers thin
│   ├── services/
│   │   └── candidates.service.ts           # lógica + transacciones
│   ├── repositories/
│   │   └── candidates.repository.ts        # Prisma
│   └── tests/
│       ├── unit/
│       │   ├── candidate.schema.test.ts
│       │   ├── candidates.service.test.ts
│       │   ├── candidates.controller.test.ts
│       │   ├── file-storage.test.ts
│       │   ├── error-handler.test.ts
│       │   ├── errors.test.ts
│       │   └── env.test.ts
│       └── integration/
│           ├── candidates.repository.test.ts
│           └── candidates.routes.test.ts
└── uploads/cv/                             # gitignored (con .gitkeep)
```

### 6.2 Invariantes de la capa de servicio

**`createCandidate(input, cvFile)`:**
1. `candidateCreateSchema.parse(input)` → si falla, `ValidationError`.
2. `fileStorage.save(cvFile)` → devuelve `{ storagePath, mimeType, sizeBytes, originalName }`.
3. `prisma.$transaction([repo.create(...candidate, education, workExperience, cvMeta)])`.
4. Si falla con `P2002` (unique violation) → `ConflictError('EMAIL_TAKEN')`.
5. **Si paso 3-4 falla → `fileStorage.delete(storagePath)` (rollback de fichero)** y re-throw.
6. Devuelve `CandidateView`.

**`deleteCandidate(id)`:**
1. `repo.findByIdWithCv(id)` → si no existe → `NotFoundError`.
2. Si tiene CV → `fileStorage.delete(cv.storagePath)` (`try/catch ENOENT` con warn, no fallar).
3. `repo.deleteById(id)` (cascade borra hijos en DB).

**`listCandidates({page, pageSize})`:** `Promise.all([repo.count(), repo.findManyPaginated(skip, take)])` → `{items, total, page, pageSize, totalPages: Math.ceil(total/pageSize)}`. Orden por `createdAt DESC`.

**`getCv(id)`:** `repo.findCvByCandidateId(id)` → si no existe → `NotFoundError`. `fs.statSync(p)` → si `ENOENT` → `NotFoundError('CV_FILE_MISSING')`. Devuelve `{ stream: fs.createReadStream(p), metadata }`.

### 6.3 Error taxonomy

```ts
// lib/errors.ts
export class AppError extends Error {
  constructor(public code: string, message: string,
              public statusCode: number, public details?: unknown) { super(message); }
}
export class ValidationError      extends AppError { /* 400 VALIDATION_ERROR */ }
export class NotFoundError        extends AppError { /* 404 NOT_FOUND (o code custom)  */ }
export class ConflictError        extends AppError { /* 409 (code custom)              */ }
export class PayloadTooLargeError extends AppError { /* 413 PAYLOAD_TOO_LARGE          */ }
export class UnsupportedMediaError extends AppError {/* 415 UNSUPPORTED_MEDIA_TYPE     */ }
```

El `error-handler` mapea:
- `ZodError` → `ValidationError` (con `details = err.issues`).
- `Prisma.PrismaClientKnownRequestError` con `code === 'P2002'` → `ConflictError('EMAIL_TAKEN')`.
- `MulterError` con `code === 'LIMIT_FILE_SIZE'` → `PayloadTooLargeError`.
- Cualquier otra cosa → `500 INTERNAL`, `logger.error(err.stack)`, nunca exponer stack al cliente.

### 6.4 Env loader (`config/env.ts`)

```ts
const envSchema = z.object({
  DATABASE_URL:      z.string().url(),
  DATABASE_URL_TEST: z.string().url().optional(),
  DATABASE_URL_E2E:  z.string().url().optional(),
  PORT:              z.coerce.number().int().min(1).max(65535).default(3010),
  NODE_ENV:          z.enum(['development','test','production','e2e']).default('development'),
  LOG_LEVEL:         z.enum(['error','warn','info','debug']).default('info'),
  CV_UPLOAD_DIR:     z.string().default('./uploads/cv'),
  CV_MAX_BYTES:      z.coerce.number().int().positive().default(5_242_880),
});
export const env = envSchema.parse(process.env);
```

`src/index.ts` queda en 1 línea: `app.listen(env.PORT, () => logger.info(\`Server on :${env.PORT}\`));`.

### 6.5 Seguridad mínima

| Mecanismo | Implementación |
|-----------|----------------|
| Headers | `app.use(helmet())` |
| CORS | `app.use(cors({ origin: ['http://localhost:3000'] }))` |
| JSON body | `express.json({ limit: '100kb' })` |
| Multipart | `multer({ limits: { fileSize: env.CV_MAX_BYTES } })` |
| MIME check | `file-type.fromBuffer(buffer)` → solo `application/pdf` y `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| Filename | `storagePath = path.join(env.CV_UPLOAD_DIR, \`${uuidv4()}${path.extname(originalName).toLowerCase()}\`)` |
| Path traversal | Antes de `createReadStream`: `path.resolve(p).startsWith(path.resolve(env.CV_UPLOAD_DIR))` |
| `Content-Disposition` | `attachment; filename="${sanitize}"; filename*=UTF-8''${encodeURIComponent(originalName)}` |
| Rate limit | **Fuera de scope** (sin auth, sin tráfico público) |
| Logger estructurado | **Fuera de scope** (`pino` queda como TODO en `backend-standards.md`) |

### 6.6 Dependencias nuevas backend

| Paquete | Versión sugerida | Tipo |
|---------|------------------|------|
| `zod` | latest 3.x | dep |
| `multer` | latest 1.x | dep |
| `file-type` | latest 19.x (CJS-compatible) o pin a versión CJS si hace falta por TS targeting ES5 | dep |
| `uuid` | latest 10.x | dep |
| `helmet` | latest 7.x | dep |
| `cors` | latest 2.x | dep |
| `@types/multer` | latest | devDep |
| `@types/uuid` | latest | devDep |
| `@types/cors` | latest | devDep |

> ⚠️ **Pendiente confirmación humana**: `helmet`, `cors`, `@types/cors` se introducen en §6.5 como mínimos de seguridad. No estaban en la lista que el usuario aprobó explícitamente en la pregunta 5 de la Sección 3/6 (`zod`, `multer`, `@types/multer`, `file-type`, `uuid`, `@types/uuid`). El revisor humano debe confirmar o vetar la inclusión.

---

## 7. Frontend

### 7.1 Estructura

```
frontend/
├── craco.config.js                          # NEW
├── tailwind.config.js                       # NEW
├── postcss.config.js                        # NEW
├── src/
│   ├── index.tsx                            # mounts <App/>, importa tailwind.css + i18n
│   ├── App.tsx                              # BrowserRouter + Routes + ToastProvider + I18nextProvider
│   ├── styles/
│   │   └── tailwind.css                     # @tailwind base/components/utilities
│   ├── i18n/
│   │   ├── index.ts
│   │   └── locales/
│   │       ├── es.json
│   │       └── en.json
│   ├── api/
│   │   ├── client.ts                        # apiFetch<T>() + ApiError
│   │   └── candidates.ts
│   ├── schemas/
│   │   └── candidate.schema.ts              # espejo zod
│   ├── lib/
│   │   ├── errors.ts                        # mapApiErrorToFormFields, mapApiErrorToToast
│   │   └── format.ts
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── FileInput.tsx
│   │   │   ├── FormField.tsx
│   │   │   ├── ToastProvider.tsx + Toast.tsx
│   │   │   ├── ConfirmDialog.tsx
│   │   │   ├── Pagination.tsx
│   │   │   └── LanguageSwitcher.tsx
│   │   ├── candidates/
│   │   │   ├── CandidateForm.tsx
│   │   │   ├── EducationListField.tsx
│   │   │   ├── WorkExperienceListField.tsx
│   │   │   ├── CvUploadField.tsx
│   │   │   └── CandidatesTable.tsx
│   │   └── layout/
│   │       └── DashboardLayout.tsx
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── CandidatesPage.tsx
│   │   └── NewCandidatePage.tsx
│   └── tests/                               # Jest config sigue escaneando solo aquí
│       ├── api/  components/  pages/  schemas/  i18n/
└── package.json                             # scripts: craco start|build, jest test config, "proxy": "http://localhost:3010"
```

### 7.2 Routing

```tsx
<BrowserRouter>
  <ToastProvider>
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard"      element={<DashboardPage />} />
        <Route path="/candidates"     element={<CandidatesPage />} />
        <Route path="/candidates/new" element={<NewCandidatePage />} />
        <Route path="*"               element={<NotFoundPage />} />
      </Route>
    </Routes>
  </ToastProvider>
</BrowserRouter>
```

### 7.3 CRACO + Tailwind

`craco.config.js`:
```js
module.exports = { style: { postcss: { plugins: [require('tailwindcss'), require('autoprefixer')] } } };
```
`tailwind.config.js`: `content: ['./src/**/*.{ts,tsx}']`, theme default (sin customización en esta historia).
`package.json` scripts: `"start": "craco start"`, `"build": "craco build"`. `test` mantiene `jest --config jest.config.js`.

### 7.4 Dev proxy

`"proxy": "http://localhost:3010"` en `frontend/package.json` → en dev, `/api/v1/*` se proxya al backend sin CORS.

### 7.5 Cliente API

```ts
// api/client.ts
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); }
}
export async function apiFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> { /* ver §3 spec */ }

// api/candidates.ts
const BASE = '/api/v1/candidates';
export const createCandidate = (data, cv) => { const fd = new FormData();
  fd.append('candidate', JSON.stringify(data)); fd.append('cv', cv);
  return apiFetch<CandidateView>(BASE, { method: 'POST', body: fd }); };
export const listCandidates  = (p) => apiFetch<CandidateListResponse>(
  `${BASE}?${new URLSearchParams({page:String(p.page), pageSize:String(p.pageSize)})}`);
export const deleteCandidate = (id) => apiFetch<void>(`${BASE}/${id}`, { method: 'DELETE' });
export const cvDownloadUrl   = (id) => `${BASE}/${id}/cv`;
```

### 7.6 Componentes clave

- **`CandidateForm`** — `useForm<CandidateCreateInput>({ resolver: zodResolver(candidateCreateSchema), mode: 'onBlur', defaultValues: { educations: [], workExperiences: [], address: null } })`.
- **`EducationListField`** / **`WorkExperienceListField`** — `useFieldArray` con botones "Añadir" y "Quitar" (a11y: labels traducibles, índice en el aria-label).
- **`CvUploadField`** — input file controlado por estado local (RHF no maneja `File` perfectamente); validación cliente: PDF/DOCX y ≤ 5 MB (espejo del backend para feedback instantáneo).
- **`ConfirmDialog`** — `role="dialog"`, `aria-labelledby`, `aria-describedby`, focus trap mínimo, ESC cierra.
- **`Toast`** — `role="status"` éxito, `role="alert"` error. Auto-dismiss configurable.
- **`Pagination`** — clásico `← 1 2 3 … N →` con truncado.
- **`LanguageSwitcher`** — toggle ES/EN visible en header del `DashboardLayout`.

### 7.7 i18n

- `i18next` con `react-i18next`. `lng: 'es'`, `fallback: 'es'`. Sin detector automático.
- Namespaces planos en un solo JSON por idioma. Secciones: `common`, `validation`, `errors`, `candidates`.
- En tests: helper que monta el componente envuelto en `I18nextProvider` con i18n inicializado en memoria (sin red).

### 7.8 Mapeo de errores API → UI

```ts
onSubmit(data) {
  try {
    const candidate = await createCandidate(data, cvFile);
    toast.success(t('candidates.created', { name: `${candidate.firstName} ${candidate.lastName}` }));
    navigate('/candidates');
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.code === 'VALIDATION_ERROR' && err.details) mapApiErrorToFormFields(err.details, form.setError);
      else if (err.code === 'EMAIL_TAKEN')         form.setError('email', { message: t('validation.emailTaken') });
      else if (err.code === 'PAYLOAD_TOO_LARGE')   toast.error(t('errors.cvTooLarge'));
      else if (err.code === 'UNSUPPORTED_MEDIA_TYPE') toast.error(t('errors.cvType'));
      else                                          toast.error(t('errors.generic'));
    } else toast.error(t('errors.network'));
  }
}
```

### 7.9 Accesibilidad mínima

- Inputs en `FormField` con `<label htmlFor>` + `aria-describedby` para error y descripción.
- `<button type="button|submit">` — nunca `<div onClick>`.
- Estado focus visible via Tailwind `focus-visible:ring`.
- Navegación por teclado verificada en e2e.

### 7.10 Dependencias nuevas frontend

| Paquete | Tipo |
|---------|------|
| `@craco/craco` | devDep |
| `tailwindcss`, `postcss`, `autoprefixer` | devDep |
| `react-router-dom` | dep |
| `react-hook-form`, `@hookform/resolvers` | dep |
| `zod` | dep |
| `react-i18next`, `i18next` | dep |
| `clsx` | dep |
| `msw` | devDep |

---

## 8. Infraestructura de tests

### 8.1 Bases de datos de tests

Tres BBDD sobre el mismo contenedor Postgres ya existente:

| DB | Propósito |
|----|-----------|
| `LTIdb`      | Dev (existente). |
| `LTIdb_test` | Jest integración backend. |
| `LTIdb_e2e`  | Playwright. |

URLs en `backend/.env`: `DATABASE_URL`, `DATABASE_URL_TEST`, `DATABASE_URL_E2E`.

Script raíz `npm run db:setup` crea las DBs adicionales si no existen y ejecuta `prisma migrate deploy` en ambas.

### 8.2 Aislamiento

**Backend integración:**
- `globalSetup` sobrescribe `process.env.DATABASE_URL` con `DATABASE_URL_TEST` y aplica `prisma migrate deploy`.
- `beforeEach`: `TRUNCATE candidate_cvs, work_experiences, educations, candidates RESTART IDENTITY CASCADE`.
- `users` no se trunca (no se toca en esta historia).

**Backend unit:** sin DB; mock de `repository` y `fileStorage`.

### 8.3 Coverage threshold

`backend/jest.config.js` y `frontend/jest.config.js`:

```js
collectCoverage: true,
collectCoverageFrom: [
  /* ver §6.1 y §7.1 para exclusiones */
],
coverageThreshold: { global: { lines: 90, branches: 90, functions: 90, statements: 90 } },
coverageReporters: ['text', 'lcov', 'html'],
```

Exclusiones backend: `src/index.ts`, `src/lib/prisma.ts`, `*.d.ts`, `src/tests/**`.
Exclusiones frontend: `src/index.tsx`, `src/App.tsx`, `react-app-env.d.ts`, `reportWebVitals.ts`, `setupTests.ts`, `i18n/locales/**`, `tests/**`.

### 8.4 Paquete `/e2e`

```
e2e/
├── package.json                 # @playwright/test, ts-node, dotenv, pg como devDeps
├── tsconfig.json
├── playwright.config.ts
├── .env.test                    # gitignored
├── .env.test.example
├── tests/
│   └── candidates.spec.ts
├── fixtures/
│   ├── sample-cv.pdf
│   ├── sample-cv.docx
│   ├── too-large.pdf
│   └── disguised.pdf            # EXE renombrado a .pdf
├── helpers/
│   ├── db.ts                    # resetDb() vía cliente pg
│   └── i18n.ts                  # textos esperados ES/EN
└── README.md
```

`playwright.config.ts`:
```ts
export default defineConfig({
  testDir: './tests',
  fullyParallel: false, workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  webServer: [
    { command: 'npm run dev', cwd: '../backend',
      port: 3010, reuseExistingServer: !process.env.CI,
      env: { DATABASE_URL: process.env.DATABASE_URL_E2E! } },
    { command: 'npm start',   cwd: '../frontend',
      port: 3000, reuseExistingServer: !process.env.CI,
      env: { BROWSER: 'none' } },
  ],
});
```

### 8.5 Escenarios Playwright (mapeados a AC)

| # | Escenario | AC |
|---|-----------|----|
| 1 | Happy path: dashboard → form → 1 educación + 1 experiencia → PDF válido → redirect + toast + visible en lista | #1 #2 #4 #5 |
| 2 | Validación cliente: email inválido + firstName vacío → errores inline | #3 |
| 3 | Email duplicado (servidor) → error inline en email | #3 #6 |
| 4 | CV > 5 MB → mensaje de error en campo CV | #4 #6 |
| 5 | CV disfrazado (EXE renombrado) → rechazo por magic bytes → toast error | #4 #6 |
| 6 | Borrar candidato (confirm) → toast + desaparece de tabla | extra |
| 7 | Cancelar confirm → no borra | extra |
| 8 | Paginación: 11 candidatos → página 2 con 1 | extra |
| 9 | `LanguageSwitcher` ES→EN cambia textos | #7 (parcial) |

`resetDb()` se invoca en cada `beforeEach` vía cliente `pg` directo.

---

## 9. Cross-cutting

### 9.1 Variables de entorno

`backend/.env` (mantiene credenciales dev existentes, **añade**):
```
DATABASE_URL_TEST="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_test"
DATABASE_URL_E2E="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}_e2e"
PORT=3010
NODE_ENV=development
LOG_LEVEL=info
CV_UPLOAD_DIR=./uploads/cv
CV_MAX_BYTES=5242880
```

`backend/.env.example` (nuevo): mismas claves, valores placeholder.
`e2e/.env.test.example` (nuevo): plantilla con `DATABASE_URL_E2E`.

### 9.2 `package.json` raíz (nuevo)

Sin dependencias. Scripts orquestadores:

| Script | Hace |
|--------|------|
| `db:up`            | `docker-compose up -d` |
| `db:down`          | `docker-compose down` |
| `db:setup`         | crea `LTIdb_test` y `LTIdb_e2e` + `prisma migrate deploy` en ambas |
| `dev`              | levanta backend y frontend en paralelo (con `npm-run-all` o `concurrently` — decisión menor en plan) |
| `test:back`        | `cd backend && npm run test:coverage` |
| `test:front`       | `cd frontend && npm run test:coverage` |
| `test:e2e`         | `cd e2e && npx playwright test` |
| `test:all`         | `npm run test:back && npm run test:front && npm run test:e2e` |
| `lint`             | `npx eslint backend frontend` (más targets) |

### 9.3 Documentación

| Archivo | Acción |
|---------|--------|
| `README.md` (raíz) | Sección nueva "Cómo correr todo" + comandos del package.json raíz (EN y ES). |
| `docs/backend-standards.md` | Refresco: marcar como hecho lo que sale de TODO (PORT en env, zod, multer, capas, helmet, cors). |
| `docs/frontend-standards.md` | Refresco: CRACO+Tailwind cableado, RHF, react-router v6, i18next, MSW. |
| `docs/data-model.md` | **NUEVO**: ERD ASCII + Prisma schema completo + diccionario de campos + reglas de cascada. |
| `docs/api-spec.yml` | **NUEVO**: OpenAPI 3.0 con los 4 endpoints, schemas (CandidateView, CandidateListItem, ErrorResponse, CandidateCreateInput), y responses. |
| `backend/.env.example` | **NUEVO**: plantilla. |
| `e2e/README.md` | **NUEVO**: cómo correr Playwright. |
| `e2e/.env.test.example` | **NUEVO**: plantilla. |

---

## 10. Plan TDD (orden de implementación de alto nivel)

El detalle paso-a-paso saldrá de la skill `writing-plans`. Aquí solo el orden global.

### Fase 1 — Base de datos
1. Editar `prisma/schema.prisma` con los 4 modelos nuevos (manteniendo `User`).
2. `npx prisma migrate dev --name init`.
3. Verificar migración aplicada en `LTIdb`.

### Fase 2 — Backend (TDD por unidad, cada una con commit)
1. `config/env.ts` + tests.
2. `lib/errors.ts` + tests.
3. `lib/file-storage.ts` + tests con `tmpdir`.
4. `schemas/candidate.schema.ts` + tests exhaustivos.
5. `middlewares/upload.middleware.ts` + tests con supertest + fixtures PDF/EXE.
6. `middlewares/error-handler.ts` + tests.
7. `repositories/candidates.repository.ts` + tests **integración** contra `LTIdb_test`.
8. `services/candidates.service.ts` + tests unit con repo y fileStorage mockeados (incluye rollback de fichero).
9. `controllers/candidates.controller.ts` + tests unit.
10. `routes/candidates.routes.ts` + `app.ts` + tests **integración** end-to-end con supertest.
11. Verificar `npm run test:coverage` ≥ 90 %.

### Fase 3 — Frontend (TDD por unidad)
1. Instalar deps + cableado CRACO + Tailwind + proxy + i18n init.
2. UI primitives (`Button`, `Input`, `Textarea`, `FileInput`, `FormField`, `Toast`, `ConfirmDialog`, `Pagination`, `LanguageSwitcher`) + tests.
3. `lib/errors.ts` + `lib/format.ts` + tests.
4. `api/client.ts` + `api/candidates.ts` + tests con MSW.
5. `schemas/candidate.schema.ts` (espejo) + tests.
6. `candidates/EducationListField`, `WorkExperienceListField`, `CvUploadField` + tests.
7. `candidates/CandidateForm` + tests (validación cliente + mapeo de errores API).
8. `candidates/CandidatesTable` + tests.
9. `pages/DashboardPage`, `CandidatesPage`, `NewCandidatePage` + tests (RTL + MSW).
10. `layout/DashboardLayout` con `LanguageSwitcher` + tests.
11. Verificar `npm run test:coverage` ≥ 90 %.

### Fase 4 — e2e Playwright
1. Crear paquete `/e2e` con config, fixtures, helpers.
2. Implementar los 9 escenarios.
3. `npm run test:e2e` verde.

### Fase 5 — Documentación + verificación final
1. Crear/actualizar `docs/data-model.md`, `docs/api-spec.yml`.
2. Refrescar `docs/backend-standards.md` y `docs/frontend-standards.md`.
3. Actualizar `README.md` raíz + crear `package.json` raíz + `e2e/README.md` + `.env.example`s.
4. Pase final del DoD (§11).

---

## 11. Definition of Done

**Funcionales (mapeo de los 7 AC):**

- [ ] **AC #1** — Botón "Añadir candidato" visible en `/dashboard`, navega a `/candidates/new`.
- [ ] **AC #2** — Formulario con `firstName`, `lastName`, `email`, `phone`, `birthDate`, `linkedinUrl`, `notes`, `address.{street,city,postalCode,country}`, `educations[]` (dinámico), `workExperiences[]` (dinámico), `cv`.
- [ ] **AC #3** — Validación cliente (zod + RHF) y servidor (zod) con feedback por campo. Obligatorios: `firstName`, `lastName`, `email`, CV.
- [ ] **AC #4** — Upload PDF/DOCX, ≤ 5 MB, MIME validado por magic bytes.
- [ ] **AC #5** — Tras `201`, toast `t('candidates.created')` + redirect a `/candidates`.
- [ ] **AC #6** — Errores de red, validación servidor, conflictos (email duplicado), tamaño/tipo de fichero → mensajes específicos vía toast o `setError`.
- [ ] **AC #7** — Layout Tailwind responsive, a11y verificada en e2e (roles, labels, navegación por teclado).

**Calidad:**

- [ ] `cd backend  && npm run test:coverage`  → threshold 90/90/90/90.
- [ ] `cd frontend && npm run test:coverage` → threshold 90/90/90/90.
- [ ] `cd e2e     && npx playwright test`    → 9 escenarios verdes.
- [ ] `npx eslint .` limpio en backend y frontend.
- [ ] `npx prettier --check .` limpio en backend.
- [ ] `npx tsc --noEmit` limpio en backend y frontend.

**Documentación:**

- [ ] `README.md` raíz actualizado con "Cómo correr todo".
- [ ] `docs/backend-standards.md` y `docs/frontend-standards.md` refrescados con decisiones tomadas.
- [ ] `docs/data-model.md` creado.
- [ ] `docs/api-spec.yml` (OpenAPI 3.0) creado y validable con un linter OpenAPI.
- [ ] `backend/.env.example` y `e2e/.env.test.example` creados.
- [ ] `e2e/README.md` creado.
- [ ] `package.json` raíz creado con scripts orquestadores.

---

## 12. Out of scope (explícitos)

- Autenticación de reclutadores (`User` se conserva; historia futura dedicada).
- Edición y página de detalle del candidato.
- Búsqueda / filtros / ordenación en la lista.
- Soft delete / papelera.
- Object storage (S3 / MinIO).
- Autocompletado de educación / experiencia.
- Detección automática del idioma del navegador.
- CI workflow (GitHub Actions u otro).
- Rate limiting.
- Logger estructurado (`pino`).
- Swagger UI cableado contra el OpenAPI (el YAML se crea, no la UI).
- Tests visuales / regression visual.
- Notificaciones email / webhooks.

---

## 13. Inventario completo de archivos a crear o modificar

### Crear

```
backend/.env.example
backend/src/app.ts
backend/src/config/env.ts
backend/src/lib/prisma.ts
backend/src/lib/file-storage.ts
backend/src/lib/errors.ts
backend/src/lib/async-handler.ts
backend/src/lib/logger.ts
backend/src/middlewares/error-handler.ts
backend/src/middlewares/upload.middleware.ts
backend/src/schemas/candidate.schema.ts
backend/src/routes/candidates.routes.ts
backend/src/controllers/candidates.controller.ts
backend/src/services/candidates.service.ts
backend/src/repositories/candidates.repository.ts
backend/src/tests/unit/*.test.ts             (varios)
backend/src/tests/integration/*.test.ts      (varios)
backend/uploads/cv/.gitkeep
backend/prisma/migrations/<ts>_init/migration.sql

frontend/craco.config.js
frontend/tailwind.config.js
frontend/postcss.config.js
frontend/src/styles/tailwind.css
frontend/src/i18n/index.ts
frontend/src/i18n/locales/es.json
frontend/src/i18n/locales/en.json
frontend/src/api/client.ts
frontend/src/api/candidates.ts
frontend/src/schemas/candidate.schema.ts
frontend/src/lib/errors.ts
frontend/src/lib/format.ts
frontend/src/components/ui/Button.tsx
frontend/src/components/ui/Input.tsx
frontend/src/components/ui/Textarea.tsx
frontend/src/components/ui/FileInput.tsx
frontend/src/components/ui/FormField.tsx
frontend/src/components/ui/ToastProvider.tsx
frontend/src/components/ui/Toast.tsx
frontend/src/components/ui/ConfirmDialog.tsx
frontend/src/components/ui/Pagination.tsx
frontend/src/components/ui/LanguageSwitcher.tsx
frontend/src/components/candidates/CandidateForm.tsx
frontend/src/components/candidates/EducationListField.tsx
frontend/src/components/candidates/WorkExperienceListField.tsx
frontend/src/components/candidates/CvUploadField.tsx
frontend/src/components/candidates/CandidatesTable.tsx
frontend/src/components/layout/DashboardLayout.tsx
frontend/src/pages/DashboardPage.tsx
frontend/src/pages/CandidatesPage.tsx
frontend/src/pages/NewCandidatePage.tsx
frontend/src/pages/NotFoundPage.tsx
frontend/src/tests/**/*.test.tsx             (varios)

e2e/package.json
e2e/tsconfig.json
e2e/playwright.config.ts
e2e/.env.test.example
e2e/README.md
e2e/tests/candidates.spec.ts
e2e/fixtures/sample-cv.pdf
e2e/fixtures/sample-cv.docx
e2e/fixtures/too-large.pdf
e2e/fixtures/disguised.pdf
e2e/helpers/db.ts
e2e/helpers/i18n.ts

docs/data-model.md
docs/api-spec.yml

package.json                                 (raíz, nuevo)
```

### Modificar

```
backend/package.json                         # nuevas deps + scripts test:coverage / test:unit / test:integration
backend/.env                                 # nuevas claves (PORT, NODE_ENV, LOG_LEVEL, CV_UPLOAD_DIR, CV_MAX_BYTES, DATABASE_URL_TEST, DATABASE_URL_E2E)
backend/.gitignore                           # uploads/cv/* (excepto .gitkeep)
backend/jest.config.js                       # collectCoverage + threshold + exclusiones
backend/prisma/schema.prisma                 # añade Candidate, Education, WorkExperience, CandidateCv (User intacto)
backend/src/index.ts                         # reducir a app.listen(env.PORT)

frontend/package.json                        # nuevas deps + scripts craco + proxy
frontend/jest.config.js                      # collectCoverage + threshold + exclusiones
frontend/src/index.tsx                       # importa tailwind.css + i18n init + monta <App/>
frontend/src/App.tsx                         # BrowserRouter + Routes + providers (reemplaza el componente default)

README.md                                    # sección "Cómo correr todo" (EN y ES)
docs/backend-standards.md                    # refresco TODOs resueltos
docs/frontend-standards.md                   # refresco TODOs resueltos
.gitignore                                   # añadir backend/uploads/cv/* (excepto .gitkeep)
```

### No se modifica

```
docker-compose.yml                           # las DBs adicionales LTIdb_test/LTIdb_e2e se crean por el script db:setup, no por compose
```

---

## 14. Próximos pasos tras aprobación de este spec

1. Auto-revisión (placeholder scan, consistencia, scope, ambigüedad). Hecha en este mismo turno.
2. Revisión humana por parte del usuario.
3. Si aprobado, invocar `superpowers:writing-plans` para producir el plan de implementación paso-a-paso.
4. Implementación TDD siguiendo el plan (cinco fases del §10).
