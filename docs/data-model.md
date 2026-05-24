# Data Model

## Overview

The "Add Candidate" feature introduces four new tables. The existing `User` table is a placeholder kept for a future recruiter-auth iteration.

## ERD

```
candidates (1) ─── (0..N) educations
   │
   ├──── (0..N) work_experiences
   │
   └──── (0..1) candidate_cvs

users     (placeholder — not used in this feature)

All FKs to candidates.id are ON DELETE CASCADE.
```

## Tables

### `candidates`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | UUID | PK, default uuid() | Surfaced as string in JSON. |
| firstName | VARCHAR(100) | NOT NULL | Required. |
| lastName | VARCHAR(100) | NOT NULL | Required. |
| email | VARCHAR(255) | NOT NULL, UNIQUE | Required. P2002 → 409 EMAIL_TAKEN. |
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
| originalName | VARCHAR(255) | NOT NULL | Metadata only. |
| storagePath | VARCHAR(500) | NOT NULL | `<CV_UPLOAD_DIR>/<uuid>.<ext>`. |
| mimeType | VARCHAR(100) | NOT NULL | application/pdf or ...wordprocessingml.document. |
| sizeBytes | INTEGER | NOT NULL | |
| uploadedAt | TIMESTAMPTZ | NOT NULL | |

## Migration

Single migration: `backend/prisma/migrations/<timestamp>_init/migration.sql` produced by `npx prisma migrate dev --name init`. Recreates the `User` placeholder alongside the four new tables.

## Cascade behavior

`DELETE FROM candidates WHERE id = ...` removes:
- all rows in `educations`, `work_experiences` with that `candidateId`,
- the row in `candidate_cvs`,
- and the physical CV file on disk (handled by the service layer before the SQL DELETE).

## Out-of-scope decisions

- No soft delete (no `deletedAt` column).
- No multi-tenancy.
- No history / audit log.
