/**
 * Mirror of backend/src/schemas/candidate.schema.ts.
 * Any change here MUST be replicated there — there is no shared package.
 * See docs/backend-standards.md for rationale.
 */
import { z } from 'zod';

export const addressSchema = z.object({
  street:     z.string().max(200).nullish(),
  city:       z.string().max(100).nullish(),
  postalCode: z.string().max(20).nullish(),
  country:    z.string().max(100).nullish(),
}).nullish();

export const educationSchema = z.object({
  institution: z.string().min(1).max(200),
  degree:      z.string().min(1).max(200),
  startDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  endDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
}).refine(
  (d) => !d.endDate || d.endDate >= d.startDate,
  { message: 'END_BEFORE_START', path: ['endDate'] },
);

export const workExperienceSchema = z.object({
  company:     z.string().min(1).max(200),
  position:    z.string().min(1).max(200),
  description: z.string().max(2000).nullish(),
  startDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  endDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
}).refine(
  (d) => !d.endDate || d.endDate >= d.startDate,
  { message: 'END_BEFORE_START', path: ['endDate'] },
);

export const candidateCreateSchema = z.object({
  firstName:   z.string().min(1).max(100),
  lastName:    z.string().min(1).max(100),
  email:       z.string().email().max(255),
  phone:       z.string().regex(/^[+()\d\s-]{7,30}$/).nullish(),
  birthDate:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  linkedinUrl: z.string().url().max(500).nullish(),
  notes:       z.string().max(5000).nullish(),
  address:     addressSchema,
  educations:      z.array(educationSchema).max(50).default([]),
  workExperiences: z.array(workExperienceSchema).max(50).default([]),
});

export const listQuerySchema = z.object({
  page:     z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export type CandidateCreateInput   = z.infer<typeof candidateCreateSchema>;
export type EducationInput         = z.infer<typeof educationSchema>;
export type WorkExperienceInput    = z.infer<typeof workExperienceSchema>;
export type ListQueryInput         = z.infer<typeof listQuerySchema>;
