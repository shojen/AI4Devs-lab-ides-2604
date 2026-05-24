import { test, expect } from '@playwright/test';
import { resetDb } from '../helpers/db';
import { ES } from '../helpers/i18n';
import * as path from 'path';

const FIX = (n: string) => path.join(__dirname, '..', 'fixtures', n);

test.beforeEach(async () => { await resetDb(); });

test('happy path: add candidate, see in list, delete', async ({ page }) => {
  // Navigate to dashboard and click the "Añadir candidato" nav link
  await page.goto('/dashboard');
  await page.getByRole('link', { name: ES.addCandidate }).first().click();
  await expect(page).toHaveURL(/\/candidates\/new$/);

  // Fill required fields
  await page.getByLabel(ES.firstName, { exact: false }).first().fill('Ana');
  await page.getByLabel(ES.lastName, { exact: false }).first().fill('García');
  await page.getByLabel(ES.email, { exact: false }).first().fill('ana.garcia@example.com');

  // Upload CV via the file input associated with the CV label
  await page.getByLabel(ES.cv, { exact: false }).setInputFiles(FIX('sample-cv.pdf'));

  // Submit the form
  await page.getByRole('button', { name: ES.save }).click();

  // Should redirect to /candidates and show success toast
  await expect(page).toHaveURL(/\/candidates$/, { timeout: 15_000 });
  await expect(page.getByRole('status')).toContainText(/ana garcía/i);

  // Candidate should appear in the table
  await expect(page.getByRole('cell', { name: 'ana.garcia@example.com' })).toBeVisible();

  // Delete: click the table row's delete button (before dialog opens, only one "Borrar" exists)
  await page.getByRole('button', { name: ES.delete }).click();

  // Confirm deletion in the dialog
  await page.getByRole('dialog').getByRole('button', { name: ES.confirm }).click();

  // Success toast — filter by text since the "added" toast may still be visible
  await expect(page.getByRole('status').filter({ hasText: ES.deleted })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'ana.garcia@example.com' })).toHaveCount(0);
});

test('validation: email invalid + firstName empty shows inline errors', async ({ page }) => {
  await page.goto('/candidates/new');
  await page.getByLabel(ES.email, { exact: false }).first().fill('not-email');
  await page.getByLabel(ES.cv).setInputFiles(FIX('sample-cv.pdf'));
  // leave firstName empty, submit
  await page.getByRole('button', { name: ES.save }).click();
  // zod validation shows inline errors with role=alert; at least one appears
  await expect(page.getByRole('alert').first()).toBeVisible();
  // we stay on the form (no redirect)
  await expect(page).toHaveURL(/\/candidates\/new$/);
});

test('validation: duplicate email shows inline error', async ({ page, request }) => {
  // pre-create a candidate via the API directly (faster + isolates server-side check)
  const buffer = require('fs').readFileSync(FIX('sample-cv.pdf'));
  await request.post('http://localhost:3010/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Dup', lastName: 'Licate', email: 'dup@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer },
    },
  });
  // now try to create the same email via the UI
  await page.goto('/candidates/new');
  await page.getByLabel(ES.firstName, { exact: false }).first().fill('Otra');
  await page.getByLabel(ES.lastName).first().fill('Persona');
  await page.getByLabel(ES.email, { exact: false }).first().fill('dup@example.com');
  await page.getByLabel(ES.cv).setInputFiles(FIX('sample-cv.pdf'));
  await page.getByRole('button', { name: ES.save }).click();
  await expect(page.getByText(ES.emailTaken)).toBeVisible();
});

test('CV upload: too large file shows client error', async ({ page }) => {
  await page.goto('/candidates/new');
  await page.getByLabel(ES.cv).setInputFiles(FIX('too-large.pdf'));
  // client-side validation in CvUploadField rejects >5MB before submit
  await expect(page.getByText(ES.cvSizeError)).toBeVisible();
});

test('CV upload: disguised EXE rejected by server (415)', async ({ request }) => {
  // client validation passes (.pdf extension) but server rejects by magic bytes.
  // Verify server behavior directly via API request.
  const buffer = require('fs').readFileSync(FIX('disguised.pdf'));
  const r = await request.post('http://localhost:3010/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Ana', lastName: 'García', email: 'fake@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer },
    },
  });
  expect(r.status()).toBe(415);
});

test('delete cancelled: candidate remains', async ({ page, request }) => {
  const buffer = require('fs').readFileSync(FIX('sample-cv.pdf'));
  await request.post('http://localhost:3010/api/v1/candidates', {
    multipart: {
      candidate: JSON.stringify({ firstName: 'Keep', lastName: 'Me', email: 'keep@example.com', educations: [], workExperiences: [] }),
      cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer },
    },
  });
  await page.goto('/candidates');
  await expect(page.getByRole('cell', { name: 'keep@example.com' })).toBeVisible();
  await page.getByRole('button', { name: ES.delete }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: ES.cancel }).click();
  // still there
  await expect(page.getByRole('cell', { name: 'keep@example.com' })).toBeVisible();
});

test('pagination: 11 candidates → second page has 1', async ({ page, request }) => {
  const buffer = require('fs').readFileSync(FIX('sample-cv.pdf'));
  for (let i = 0; i < 11; i++) {
    await request.post('http://localhost:3010/api/v1/candidates', {
      multipart: {
        candidate: JSON.stringify({ firstName: `A${i}`, lastName: 'X', email: `u${i}@x.com`, educations: [], workExperiences: [] }),
        cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer },
      },
    });
  }
  await page.goto('/candidates');
  // page 1: header row + 10 data rows = 11 rows
  await expect(page.getByRole('row')).toHaveCount(11);
  // go to page 2
  await page.getByRole('button', { name: '2' }).click();
  // page 2: header row + 1 data row = 2 rows
  await expect(page.getByRole('row')).toHaveCount(2);
});

test('language switcher: ES → EN changes labels', async ({ page }) => {
  await page.goto('/candidates/new');
  await expect(page.getByLabel(ES.firstName, { exact: false }).first()).toBeVisible(); // ES baseline "Nombre"
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  // after switching, the firstName label becomes "First name"
  await expect(page.getByLabel('First name', { exact: false }).first()).toBeVisible();
});
