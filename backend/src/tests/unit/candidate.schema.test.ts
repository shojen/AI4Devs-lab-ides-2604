jest.mock('dotenv', () => ({ config: () => ({ parsed: {} }) }));
jest.mock('dotenv-expand', () => ({ expand: () => undefined }));
process.env.DATABASE_URL = 'postgresql://u:p@h:5432/d';

import {
  candidateCreateSchema,
  educationSchema,
  workExperienceSchema,
  listQuerySchema,
  uuidParamSchema,
} from '../../schemas/candidate.schema';

const baseCandidate = {
  firstName: 'Ana',
  lastName: 'García',
  email: 'ana@example.com',
};

describe('candidateCreateSchema', () => {
  it('accepts minimal required input', () => {
    expect(candidateCreateSchema.safeParse(baseCandidate).success).toBe(true);
  });
  it('rejects missing firstName', () => {
    expect(
      candidateCreateSchema.safeParse({ ...baseCandidate, firstName: '' })
        .success,
    ).toBe(false);
  });
  it('rejects invalid email', () => {
    expect(
      candidateCreateSchema.safeParse({
        ...baseCandidate,
        email: 'not-an-email',
      }).success,
    ).toBe(false);
  });
  it('accepts valid optional fields', () => {
    const r = candidateCreateSchema.safeParse({
      ...baseCandidate,
      phone: '+34 600 123 456',
      birthDate: '1990-01-15',
      linkedinUrl: 'https://linkedin.com/in/ana',
      notes: 'Top candidate',
      address: {
        street: 'Calle X 1',
        city: 'Madrid',
        postalCode: '28001',
        country: 'ES',
      },
      educations: [
        {
          institution: 'UPM',
          degree: 'MSc CS',
          startDate: '2018-09-01',
          endDate: '2020-06-30',
        },
      ],
      workExperiences: [
        { company: 'Acme', position: 'Dev', startDate: '2020-07-01' },
      ],
    });
    expect(r.success).toBe(true);
  });
  it('rejects linkedinUrl that is not a URL', () => {
    expect(
      candidateCreateSchema.safeParse({
        ...baseCandidate,
        linkedinUrl: 'not-a-url',
      }).success,
    ).toBe(false);
  });
  it('rejects phone with weird chars', () => {
    expect(
      candidateCreateSchema.safeParse({
        ...baseCandidate,
        phone: 'abc<script>',
      }).success,
    ).toBe(false);
  });
  it('rejects more than 50 educations', () => {
    const edu = { institution: 'X', degree: 'Y', startDate: '2020-01-01' };
    expect(
      candidateCreateSchema.safeParse({
        ...baseCandidate,
        educations: Array(51).fill(edu),
      }).success,
    ).toBe(false);
  });
  it('rejects more than 50 workExperiences', () => {
    const we = { company: 'X', position: 'Y', startDate: '2020-01-01' };
    expect(
      candidateCreateSchema.safeParse({
        ...baseCandidate,
        workExperiences: Array(51).fill(we),
      }).success,
    ).toBe(false);
  });
});

describe('educationSchema', () => {
  it('rejects endDate before startDate', () => {
    expect(
      educationSchema.safeParse({
        institution: 'X',
        degree: 'Y',
        startDate: '2020-06-01',
        endDate: '2019-06-01',
      }).success,
    ).toBe(false);
  });
  it('accepts endDate null (en curso)', () => {
    expect(
      educationSchema.safeParse({
        institution: 'X',
        degree: 'Y',
        startDate: '2020-01-01',
        endDate: null,
      }).success,
    ).toBe(true);
  });
});

describe('workExperienceSchema', () => {
  it('accepts description up to 2000 chars', () => {
    expect(
      workExperienceSchema.safeParse({
        company: 'X',
        position: 'Y',
        startDate: '2020-01-01',
        description: 'a'.repeat(2000),
      }).success,
    ).toBe(true);
  });
  it('rejects description over 2000 chars', () => {
    expect(
      workExperienceSchema.safeParse({
        company: 'X',
        position: 'Y',
        startDate: '2020-01-01',
        description: 'a'.repeat(2001),
      }).success,
    ).toBe(false);
  });
  it('rejects endDate before startDate', () => {
    expect(
      workExperienceSchema.safeParse({
        company: 'X',
        position: 'Y',
        startDate: '2020-06-01',
        endDate: '2019-06-01',
      }).success,
    ).toBe(false);
  });
  it('accepts valid endDate after startDate', () => {
    expect(
      workExperienceSchema.safeParse({
        company: 'X',
        position: 'Y',
        startDate: '2020-01-01',
        endDate: '2021-01-01',
      }).success,
    ).toBe(true);
  });
});

describe('listQuerySchema', () => {
  it('uses defaults when empty', () => {
    const r = listQuerySchema.parse({});
    expect(r.page).toBe(1);
    expect(r.pageSize).toBe(10);
  });
  it('coerces strings', () => {
    const r = listQuerySchema.parse({ page: '3', pageSize: '25' });
    expect(r.page).toBe(3);
    expect(r.pageSize).toBe(25);
  });
  it('rejects pageSize > 50', () => {
    expect(listQuerySchema.safeParse({ pageSize: '51' }).success).toBe(false);
  });
  it('rejects page < 1', () => {
    expect(listQuerySchema.safeParse({ page: '0' }).success).toBe(false);
  });
});

describe('uuidParamSchema', () => {
  it('accepts a valid uuid', () => {
    expect(
      uuidParamSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' })
        .success,
    ).toBe(true);
  });
  it('rejects non-uuid', () => {
    expect(uuidParamSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });
});
