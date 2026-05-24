import { http, HttpResponse } from 'msw';
import { apiFetch, ApiError } from '../../api/client';
import { server } from '../msw/server';

describe('apiFetch', () => {
  it('returns parsed JSON on 200', async () => {
    server.use(http.get('/x', () => HttpResponse.json({ a: 1 }, { status: 200 })));
    expect(await apiFetch('/x')).toEqual({ a: 1 });
  });

  it('returns undefined on 204', async () => {
    server.use(http.delete('/x', () => new HttpResponse(null, { status: 204 })));
    expect(await apiFetch('/x', { method: 'DELETE' })).toBeUndefined();
  });

  it('throws ApiError on 400 with error body', async () => {
    server.use(
      http.get('/x', () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'bad', details: [{ path: 'email' }] } },
          { status: 400 },
        ),
      ),
    );
    await expect(apiFetch('/x')).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      details: [{ path: 'email' }],
    });
  });

  it('throws ApiError UNKNOWN when body is not JSON', async () => {
    server.use(http.get('/x', () => new HttpResponse('boom', { status: 500 })));
    await expect(apiFetch('/x')).rejects.toMatchObject({ status: 500, code: 'UNKNOWN' });
  });
});
