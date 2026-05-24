import { z } from 'zod';
import * as dotenv from 'dotenv';
import { expand } from 'dotenv-expand';

expand(dotenv.config());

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
