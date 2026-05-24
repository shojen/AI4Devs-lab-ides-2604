// Mock dotenv and dotenv-expand so tests control process.env directly
jest.mock('dotenv', () => ({ config: jest.fn(() => ({ parsed: {} })) }));
jest.mock('dotenv-expand', () => ({ expand: jest.fn() }));

describe('env loader', () => {
  const ORIGINAL = process.env;
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL };
  });
  afterAll(() => {
    process.env = ORIGINAL;
  });

  it('parses defaults when only DATABASE_URL provided', async () => {
    process.env = { DATABASE_URL: 'postgresql://u:p@h:5432/d' } as any;
    const { env } = await import('../../config/env');
    expect(env.PORT).toBe(3010);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.CV_UPLOAD_DIR).toBe('./uploads/cv');
    expect(env.CV_MAX_BYTES).toBe(5_242_880);
  });

  it('coerces PORT and CV_MAX_BYTES to numbers', async () => {
    process.env = {
      DATABASE_URL: 'postgresql://u:p@h:5432/d',
      PORT: '8080',
      CV_MAX_BYTES: '1024',
    } as any;
    const { env } = await import('../../config/env');
    expect(env.PORT).toBe(8080);
    expect(env.CV_MAX_BYTES).toBe(1024);
  });

  it('throws when DATABASE_URL missing', async () => {
    process.env = {} as any;
    await expect(import('../../config/env')).rejects.toThrow();
  });

  it('throws when NODE_ENV invalid', async () => {
    process.env = {
      DATABASE_URL: 'postgresql://u:p@h:5432/d',
      NODE_ENV: 'bogus',
    } as any;
    await expect(import('../../config/env')).rejects.toThrow();
  });

  it('accepts a complete expanded DATABASE_URL', async () => {
    process.env = {
      DATABASE_URL: 'postgresql://LTIdbUser:secret@localhost:5432/LTIdb',
    } as any;
    const { env } = await import('../../config/env');
    expect(env.DATABASE_URL).toBe(
      'postgresql://LTIdbUser:secret@localhost:5432/LTIdb',
    );
  });
});
