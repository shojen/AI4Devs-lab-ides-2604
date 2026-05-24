import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError, PayloadTooLargeError } from '../lib/errors';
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
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.issues,
      },
    });
    return;
  }
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2002'
  ) {
    const target = (err.meta?.target as string[] | undefined) ?? [];
    if (target.includes('email')) {
      res.status(409).json({
        error: { code: 'EMAIL_TAKEN', message: 'Email already exists' },
      });
      return;
    }
    res.status(409).json({
      error: { code: 'CONFLICT', message: 'Unique constraint violation' },
    });
    return;
  }
  if (
    err &&
    (err as any).name === 'MulterError' &&
    (err as any).code === 'LIMIT_FILE_SIZE'
  ) {
    const e = new PayloadTooLargeError('CV exceeds maximum allowed size');
    res
      .status(e.statusCode)
      .json({ error: { code: e.code, message: e.message } });
    return;
  }
  logger.error('Unhandled error:', err);
  res
    .status(500)
    .json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
};
