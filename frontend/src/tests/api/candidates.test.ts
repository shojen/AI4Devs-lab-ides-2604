import { http, HttpResponse } from 'msw';
import { createCandidate, listCandidates, deleteCandidate, cvDownloadUrl } from '../../api/candidates';
import { server } from '../msw/server';

describe('candidates API', () => {
  it('createCandidate sends multipart with candidate + cv', async () => {
    let receivedFields: string[] = [];
    server.use(
      http.post('/api/v1/candidates', async ({ request }) => {
        const text = await request.text();
        receivedFields = text.match(/name="(\w+)"/g) ?? [];
        return HttpResponse.json({ candidate: { id: '1', firstName: 'A' } }, { status: 201 });
      }),
    );
    const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    const out = await createCandidate({ firstName: 'A', lastName: 'B', email: 'a@b.com' } as any, file);
    expect(out.candidate.id).toBe('1');
    expect(receivedFields).toContain('name="candidate"');
    expect(receivedFields).toContain('name="cv"');
  });

  it('listCandidates builds query string', async () => {
    let receivedUrl = '';
    server.use(
      http.get('/api/v1/candidates', ({ request }) => {
        receivedUrl = request.url.toString();
        return HttpResponse.json({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 });
      }),
    );
    await listCandidates({ page: 2, pageSize: 25 });
    expect(receivedUrl).toContain('page=2');
    expect(receivedUrl).toContain('pageSize=25');
  });

  it('deleteCandidate hits DELETE endpoint', async () => {
    server.use(
      http.delete('/api/v1/candidates/abc', () => new HttpResponse(null, { status: 204 })),
    );
    await expect(deleteCandidate('abc')).resolves.toBeUndefined();
  });

  it('cvDownloadUrl builds correct URL', () => {
    expect(cvDownloadUrl('xyz')).toBe('/api/v1/candidates/xyz/cv');
  });
});
