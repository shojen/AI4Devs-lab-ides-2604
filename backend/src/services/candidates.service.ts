import {
  CandidatesRepository,
  CandidateWithRelations,
} from '../repositories/candidates.repository';
import { FileStorage } from '../lib/file-storage';
import { NotFoundError, ConflictError } from '../lib/errors';
import type {
  CandidateCreateInput,
  ListQueryInput,
} from '../schemas/candidate.schema';
import { logger } from '../lib/logger';

export interface CandidateView {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  linkedinUrl: string | null;
  notes: string | null;
  address: {
    street: string | null;
    city: string | null;
    postalCode: string | null;
    country: string | null;
  } | null;
  educations: Array<{
    id: string;
    institution: string;
    degree: string;
    startDate: string;
    endDate: string | null;
  }>;
  workExperiences: Array<{
    id: string;
    company: string;
    position: string;
    description: string | null;
    startDate: string;
    endDate: string | null;
  }>;
  cv: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAt: string;
    downloadUrl: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

function toView(c: CandidateWithRelations): CandidateView {
  return {
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    birthDate: isoDate(c.birthDate),
    linkedinUrl: c.linkedinUrl,
    notes: c.notes,
    address:
      c.addressStreet ||
      c.addressCity ||
      c.addressPostalCode ||
      c.addressCountry
        ? {
            street: c.addressStreet,
            city: c.addressCity,
            postalCode: c.addressPostalCode,
            country: c.addressCountry,
          }
        : null,
    educations: c.educations.map((e) => ({
      id: e.id,
      institution: e.institution,
      degree: e.degree,
      startDate: isoDate(e.startDate)!,
      endDate: isoDate(e.endDate),
    })),
    workExperiences: c.workExperiences.map((w) => ({
      id: w.id,
      company: w.company,
      position: w.position,
      description: w.description,
      startDate: isoDate(w.startDate)!,
      endDate: isoDate(w.endDate),
    })),
    cv: c.cv
      ? {
          id: c.cv.id,
          originalName: c.cv.originalName,
          mimeType: c.cv.mimeType,
          sizeBytes: c.cv.sizeBytes,
          uploadedAt: c.cv.uploadedAt.toISOString(),
          downloadUrl: `/api/v1/candidates/${c.id}/cv`,
        }
      : null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export class CandidatesService {
  constructor(
    private readonly repo: CandidatesRepository,
    private readonly storage: FileStorage,
  ) {}

  async createCandidate(
    input: CandidateCreateInput,
    cvFile: Express.Multer.File,
    validatedMime: string,
  ): Promise<CandidateView> {
    const saved = await this.storage.save({
      buffer: cvFile.buffer,
      originalName: cvFile.originalname,
      mimeType: validatedMime,
    });
    try {
      const candidate = await this.repo.createWithRelations(
        {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone ?? null,
          birthDate: input.birthDate ? new Date(input.birthDate) : null,
          linkedinUrl: input.linkedinUrl ?? null,
          notes: input.notes ?? null,
          addressStreet: input.address?.street ?? null,
          addressCity: input.address?.city ?? null,
          addressPostalCode: input.address?.postalCode ?? null,
          addressCountry: input.address?.country ?? null,
        },
        input.educations.map((e) => ({
          institution: e.institution,
          degree: e.degree,
          startDate: new Date(e.startDate),
          endDate: e.endDate ? new Date(e.endDate) : null,
        })),
        input.workExperiences.map((w) => ({
          company: w.company,
          position: w.position,
          description: w.description ?? null,
          startDate: new Date(w.startDate),
          endDate: w.endDate ? new Date(w.endDate) : null,
        })),
        saved,
      );
      return toView(candidate);
    } catch (err: any) {
      await this.storage
        .delete(saved.storagePath)
        .catch((e) => logger.warn('rollback file failed:', e));
      if (err?.code === 'P2002')
        throw new ConflictError('EMAIL_TAKEN', 'Email already exists');
      throw err;
    }
  }

  async listCandidates(query: ListQueryInput) {
    const { page, pageSize } = query;
    const [total, rows] = await Promise.all([
      this.repo.count(),
      this.repo.findManyPaginated((page - 1) * pageSize, pageSize),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        firstName: r.firstName,
        lastName: r.lastName,
        email: r.email,
        phone: r.phone,
        createdAt: r.createdAt.toISOString(),
        cv: r.cv
          ? {
              originalName: r.cv.originalName,
              downloadUrl: `/api/v1/candidates/${r.id}/cv`,
            }
          : null,
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async deleteCandidate(id: string): Promise<void> {
    const c = await this.repo.findByIdWithCv(id);
    if (!c) throw new NotFoundError();
    if (c.cv) await this.storage.delete(c.cv.storagePath);
    await this.repo.deleteById(id);
  }

  async getCv(id: string) {
    const cv = await this.repo.findCvByCandidateId(id);
    if (!cv)
      throw new NotFoundError('CV_NOT_FOUND', 'CV not found for candidate');
    try {
      const stream = this.storage.createReadStream(cv.storagePath);
      return { stream, metadata: cv };
    } catch {
      throw new NotFoundError('CV_FILE_MISSING', 'CV file missing on disk');
    }
  }
}
