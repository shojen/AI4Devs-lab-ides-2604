jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { CandidatesController } from '../../controllers/candidates.controller';
import { ValidationError } from '../../lib/errors';

const mockSvc: any = {
  createCandidate: jest.fn(),
  listCandidates: jest.fn(),
  deleteCandidate: jest.fn(),
  getCv: jest.fn(),
};
const ctrl = new CandidatesController(mockSvc);

function mockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.set = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
}

describe('CandidatesController', () => {
  beforeEach(() => jest.clearAllMocks());

  it('create: parses candidate JSON, calls service, returns 201', async () => {
    const view = { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com' };
    mockSvc.createCandidate.mockResolvedValue(view);
    const req: any = {
      body: {
        candidate: JSON.stringify({
          firstName: 'A',
          lastName: 'B',
          email: 'a@b.com',
        }),
      },
      file: { buffer: Buffer.from('x'), originalname: 'cv.pdf' },
      cvMimeType: 'application/pdf',
    };
    const res = mockRes();
    await ctrl.create(req, res, jest.fn() as any);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ candidate: view });
  });

  it('create: forwards ValidationError when candidate JSON malformed', async () => {
    const next = jest.fn();
    const req: any = {
      body: { candidate: 'not-json' },
      file: { buffer: Buffer.from('x') },
      cvMimeType: 'application/pdf',
    };
    await ctrl.create(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
  });

  it('list: parses query, returns 200 with body', async () => {
    const body = { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };
    mockSvc.listCandidates.mockResolvedValue(body);
    const res = mockRes();
    await ctrl.list(
      { query: { page: '1', pageSize: '10' } } as any,
      res,
      jest.fn() as any,
    );
    expect(res.json).toHaveBeenCalledWith(body);
  });

  it('remove: validates uuid, calls service, returns 204', async () => {
    const res = mockRes();
    await ctrl.remove(
      { params: { id: '550e8400-e29b-41d4-a716-446655440000' } } as any,
      res,
      jest.fn() as any,
    );
    expect(mockSvc.deleteCandidate).toHaveBeenCalledWith(
      '550e8400-e29b-41d4-a716-446655440000',
    );
    expect(res.status).toHaveBeenCalledWith(204);
  });

  it('downloadCv: sets headers and streams', async () => {
    const fakeStream: any = { pipe: jest.fn() };
    mockSvc.getCv.mockResolvedValue({
      stream: fakeStream,
      metadata: {
        mimeType: 'application/pdf',
        originalName: 'cv.pdf',
        sizeBytes: 5,
      },
    });
    const res = mockRes();
    await ctrl.downloadCv(
      { params: { id: '550e8400-e29b-41d4-a716-446655440000' } } as any,
      res,
      jest.fn() as any,
    );
    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({
        'Content-Type': 'application/pdf',
        'Content-Length': '5',
      }),
    );
    expect(fakeStream.pipe).toHaveBeenCalledWith(res);
  });

  it('create: forwards ValidationError when cv file missing', async () => {
    const next = jest.fn();
    const req: any = {
      body: {
        candidate: JSON.stringify({
          firstName: 'A',
          lastName: 'B',
          email: 'a@b.com',
        }),
      },
      file: undefined,
      cvMimeType: 'application/pdf',
    };
    await ctrl.create(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
  });

  it('create: forwards ZodError to next when candidate JSON fails schema validation', async () => {
    const next = jest.fn();
    // Pass JSON that fails schema (missing required fields)
    const req: any = {
      body: { candidate: JSON.stringify({ firstName: '' }) },
      file: { buffer: Buffer.from('x'), originalname: 'cv.pdf' },
      cvMimeType: 'application/pdf',
    };
    await ctrl.create(req, mockRes(), next);
    expect(next).toHaveBeenCalled();
  });

  it('list: forwards errors from service to next', async () => {
    const next = jest.fn();
    mockSvc.listCandidates.mockRejectedValue(new Error('db error'));
    await ctrl.list(
      { query: { page: '1', pageSize: '10' } } as any,
      mockRes(),
      next,
    );
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it('remove: forwards errors to next (invalid uuid)', async () => {
    const next = jest.fn();
    await ctrl.remove({ params: { id: 'not-a-uuid' } } as any, mockRes(), next);
    expect(next).toHaveBeenCalled();
  });

  it('downloadCv: forwards errors to next (invalid uuid)', async () => {
    const next = jest.fn();
    await ctrl.downloadCv(
      { params: { id: 'not-a-uuid' } } as any,
      mockRes(),
      next,
    );
    expect(next).toHaveBeenCalled();
  });
});
