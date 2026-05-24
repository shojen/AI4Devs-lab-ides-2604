import {
  PrismaClient,
  Candidate,
  Education,
  WorkExperience,
  CandidateCv,
} from '@prisma/client';

export interface CandidateData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  birthDate: Date | null;
  linkedinUrl: string | null;
  notes: string | null;
  addressStreet: string | null;
  addressCity: string | null;
  addressPostalCode: string | null;
  addressCountry: string | null;
}
export interface EducationData {
  institution: string;
  degree: string;
  startDate: Date;
  endDate: Date | null;
}
export interface WorkExperienceData {
  company: string;
  position: string;
  description: string | null;
  startDate: Date;
  endDate: Date | null;
}
export interface CvData {
  originalName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
}

export type CandidateWithRelations = Candidate & {
  educations: Education[];
  workExperiences: WorkExperience[];
  cv: CandidateCv | null;
};

export class CandidatesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  createWithRelations(
    candidate: CandidateData,
    educations: EducationData[],
    workExperiences: WorkExperienceData[],
    cv: CvData,
  ): Promise<CandidateWithRelations> {
    return this.prisma.candidate.create({
      data: {
        ...candidate,
        educations: { create: educations },
        workExperiences: { create: workExperiences },
        cv: { create: cv },
      },
      include: { educations: true, workExperiences: true, cv: true },
    });
  }

  findManyPaginated(
    skip: number,
    take: number,
  ): Promise<(Candidate & { cv: CandidateCv | null })[]> {
    return this.prisma.candidate.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { cv: true },
    });
  }

  count(): Promise<number> {
    return this.prisma.candidate.count();
  }

  findByIdWithCv(id: string): Promise<CandidateWithRelations | null> {
    return this.prisma.candidate.findUnique({
      where: { id },
      include: { educations: true, workExperiences: true, cv: true },
    });
  }

  findCvByCandidateId(candidateId: string): Promise<CandidateCv | null> {
    return this.prisma.candidateCv.findUnique({ where: { candidateId } });
  }

  async deleteById(id: string): Promise<void> {
    await this.prisma.candidate.delete({ where: { id } });
  }
}
