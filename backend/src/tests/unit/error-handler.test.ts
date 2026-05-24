jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { errorHandler } from '../../middlewares/error-handler';
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  PayloadTooLargeError,
} from '../../lib/errors';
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
    errorHandler(
      new ValidationError('bad', [{ path: 'x' }]),
      {} as any,
      res,
      jest.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'bad',
        details: [{ path: 'x' }],
      },
    });
  });

  it('maps NotFoundError', () => {
    const res = mockRes();
    errorHandler(new NotFoundError(), {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('maps ConflictError', () => {
    const res = mockRes();
    errorHandler(
      new ConflictError('EMAIL_TAKEN', 'taken'),
      {} as any,
      res,
      jest.fn(),
    );
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'EMAIL_TAKEN', message: 'taken' },
    });
  });

  it('maps ZodError to 400 VALIDATION_ERROR', () => {
    const res = mockRes();
    let zErr!: ZodError;
    try {
      z.object({ a: z.string() }).parse({});
    } catch (e) {
      zErr = e as ZodError;
    }
    errorHandler(zErr, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('maps Prisma P2002 to 409 EMAIL_TAKEN', () => {
    const res = mockRes();
    const err = new Prisma.PrismaClientKnownRequestError('unique violation', {
      code: 'P2002',
      clientVersion: 'x',
      meta: { target: ['email'] },
    } as any);
    errorHandler(err, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('EMAIL_TAKEN');
  });

  it('maps Prisma P2002 non-email target to 409 CONFLICT', () => {
    const res = mockRes();
    const err = new Prisma.PrismaClientKnownRequestError('unique violation', {
      code: 'P2002',
      clientVersion: 'x',
      meta: { target: ['phone'] },
    } as any);
    errorHandler(err, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('CONFLICT');
  });

  it('maps Prisma P2002 with undefined meta.target to 409 CONFLICT', () => {
    const res = mockRes();
    const err = new Prisma.PrismaClientKnownRequestError('unique violation', {
      code: 'P2002',
      clientVersion: 'x',
      meta: {},
    } as any);
    errorHandler(err, {} as any, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect((res.json.mock.calls[0][0] as any).error.code).toBe('CONFLICT');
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
