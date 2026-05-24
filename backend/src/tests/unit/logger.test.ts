// Mock dotenv and dotenv-expand so tests control process.env directly
jest.mock('dotenv', () => ({ config: jest.fn(() => ({ parsed: {} })) }));
jest.mock('dotenv-expand', () => ({ expand: jest.fn() }));

describe('logger', () => {
  const ORIGINAL = process.env;
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL, DATABASE_URL: 'postgresql://u:p@h:5432/d' };
  });
  afterAll(() => {
    process.env = ORIGINAL;
  });

  it('respects LOG_LEVEL=warn (info suppressed)', async () => {
    process.env.LOG_LEVEL = 'warn';
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { logger } = await import('../../lib/logger');
    logger.info('hi');
    logger.warn('warn');
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith('warn');
    infoSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it('LOG_LEVEL=debug enables all', async () => {
    process.env.LOG_LEVEL = 'debug';
    const spies = ['error', 'warn', 'info', 'debug'].map((m) =>
      jest.spyOn(console, m as any).mockImplementation(() => {}),
    );
    const { logger } = await import('../../lib/logger');
    logger.error('e');
    logger.warn('w');
    logger.info('i');
    logger.debug('d');
    spies.forEach((s) => expect(s).toHaveBeenCalled());
    spies.forEach((s) => s.mockRestore());
  });
});
