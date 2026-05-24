import { Client } from 'pg';

export async function resetDb(): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL_E2E });
  await client.connect();
  try {
    await client.query('TRUNCATE candidate_cvs, work_experiences, educations, candidates RESTART IDENTITY CASCADE');
  } finally { await client.end(); }
}
