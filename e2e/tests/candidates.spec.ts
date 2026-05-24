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
