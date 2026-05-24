jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import { CandidatesService } from '../../services/candidates.service';
import { NotFoundError, ConflictError } from '../../lib/errors';

const mockRepo: any = {
  createWithRelations: jest.fn(), findManyPaginated: jest.fn(), count: jest.fn(),
  findByIdWithCv: jest.fn(), findCvByCandidateId: jest.fn(), deleteById: jest.fn(),
};
const mockStorage: any = { save: jest.fn(), delete: jest.fn(), createReadStream: jest.fn() };

const svc = new CandidatesService(mockRepo, mockStorage);

const baseInput = {
  firstName: 'Ana', lastName: 'García', email: 'ana@x.com',
  phone: null, birthDate: null, linkedinUrl: null, notes: null,
  address: null, educations: [], workExperiences: [],
};
const cvFile = { buffer: Buffer.from('pdf'), originalname: 'cv.pdf', mimetype: 'application/pdf', size: 3 } as any;

describe('CandidatesService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('createCandidate saves CV then persists; returns view', async () => {
    mockStorage.save.mockResolvedValue({ storagePath: '/x.pdf', originalName: 'cv.pdf', mimeType: 'application/pdf', sizeBytes: 3 });
    mockRepo.createWithRelations.mockResolvedValue({
      id: 'u1', ...baseInput, addressStreet: null, addressCity: null, addressPostalCode: null, addressCountry: null,
      educations: [], workExperiences: [],
      cv: { id: 'cv1', candidateId: 'u1', originalName: 'cv.pdf', storagePath: '/x.pdf', mimeType: 'application/pdf', sizeBytes: 3, uploadedAt: new Date() },
      createdAt: new Date(), updatedAt: new Date(),
    });
    const result = await svc.createCandidate(baseInput, cvFile, 'application/pdf');
    expect(mockStorage.save).toHaveBeenCalled();
    expect(mockRepo.createWithRelations).toHaveBeenCalled();
    expect(result.id).toBe('u1');
    expect(result.cv?.downloadUrl).toBe('/api/v1/candidates/u1/cv');
  });

  it('createCandidate rolls back CV file when repo throws', async () => {
    mockStorage.save.mockResolvedValue({ storagePath: '/x.pdf', originalName: 'cv.pdf', mimeType: 'application/pdf', sizeBytes: 3 });
    mockRepo.createWithRelations.mockRejectedValue({ code: 'P2002' });
    await expect(svc.createCandidate(baseInput, cvFile, 'application/pdf')).rejects.toBeDefined();
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
  });

  it('listCandidates returns paginated response', async () => {
    mockRepo.count.mockResolvedValue(23);
    mockRepo.findManyPaginated.mockResolvedValue([
      { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', phone: null, createdAt: new Date(), cv: null },
    ]);
    const r = await svc.listCandidates({ page: 2, pageSize: 10 });
    expect(mockRepo.findManyPaginated).toHaveBeenCalledWith(10, 10);
    expect(r.total).toBe(23);
    expect(r.page).toBe(2);
    expect(r.totalPages).toBe(3);
    expect(r.items[0].id).toBe('1');
  });

  it('deleteCandidate throws NotFoundError when missing', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue(null);
    await expect(svc.deleteCandidate('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deleteCandidate deletes CV file then row', async () => {
    mockRepo.findByIdWithCv.mockResolvedValue({ id: 'u1', cv: { storagePath: '/x.pdf' } });
    await svc.deleteCandidate('u1');
    expect(mockStorage.delete).toHaveBeenCalledWith('/x.pdf');
    expect(mockRepo.deleteById).toHaveBeenCalledWith('u1');
  });

  it('getCv throws NotFoundError when CV row missing', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue(null);
    await expect(svc.getCv('id')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('getCv returns stream + metadata when present', async () => {
    mockRepo.findCvByCandidateId.mockResolvedValue({ storagePath: '/x.pdf', mimeType: 'application/pdf', originalName: 'cv.pdf', sizeBytes: 10 });
    mockStorage.createReadStream.mockReturnValue('stream-obj');
    const r = await svc.getCv('u1');
    expect(r.stream).toBe('stream-obj');
    expect(r.metadata.mimeType).toBe('application/pdf');
  });
});
