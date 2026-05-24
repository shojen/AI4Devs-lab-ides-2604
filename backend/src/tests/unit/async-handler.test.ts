jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { asyncHandler } from '../../lib/async-handler';

describe('asyncHandler', () => {
  it('passes value-returning handler through', async () => {
    const next = jest.fn();
    const fn = asyncHandler(async (_req: any, res: any) => {
      res.body = 'ok';
    });
    const res: any = {};
    await fn({} as any, res, next);
    expect(res.body).toBe('ok');
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards async errors to next()', async () => {
    const next = jest.fn();
    const err = new Error('boom');
    const fn = asyncHandler(async () => {
      throw err;
    });
    await fn({} as any, {} as any, next);
    expect(next).toHaveBeenCalledWith(err);
  });
});
