import {
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  PayloadTooLargeError,
  UnsupportedMediaError,
} from '../../lib/errors';

describe('errors', () => {
  it('AppError carries code, statusCode, details', () => {
    const e = new AppError('FOO', 'msg', 418, { x: 1 });
    expect(e.code).toBe('FOO');
    expect(e.statusCode).toBe(418);
    expect(e.message).toBe('msg');
    expect(e.details).toEqual({ x: 1 });
    expect(e).toBeInstanceOf(Error);
  });

  it('AppError without details has undefined details', () => {
    const e = new AppError('BAR', 'msg', 400);
    expect(e.details).toBeUndefined();
  });

  it('ValidationError defaults to 400 VALIDATION_ERROR', () => {
    const e = new ValidationError('bad', [{ path: 'email' }]);
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.statusCode).toBe(400);
    expect(e.details).toEqual([{ path: 'email' }]);
  });

  it('ValidationError uses default message when none provided', () => {
    const e = new ValidationError();
    expect(e.message).toBe('Validation failed');
    expect(e.details).toBeUndefined();
  });

  it('NotFoundError defaults to 404 NOT_FOUND with custom code optional', () => {
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new NotFoundError().code).toBe('NOT_FOUND');
    expect(new NotFoundError('CV_FILE_MISSING', 'no').code).toBe(
      'CV_FILE_MISSING',
    );
  });

  it('ConflictError carries 409 with custom code', () => {
    const e = new ConflictError('EMAIL_TAKEN', 'taken');
    expect(e.statusCode).toBe(409);
    expect(e.code).toBe('EMAIL_TAKEN');
  });

  it('PayloadTooLargeError is 413', () => {
    expect(new PayloadTooLargeError().statusCode).toBe(413);
    expect(new PayloadTooLargeError().message).toBe('Payload too large');
  });

  it('PayloadTooLargeError accepts custom message', () => {
    expect(new PayloadTooLargeError('too big').message).toBe('too big');
  });

  it('UnsupportedMediaError is 415', () => {
    expect(new UnsupportedMediaError().statusCode).toBe(415);
    expect(new UnsupportedMediaError().message).toBe('Unsupported media type');
  });

  it('UnsupportedMediaError accepts custom message', () => {
    expect(new UnsupportedMediaError('only pdf').message).toBe('only pdf');
  });

  it('NotFoundError uses default message when none provided', () => {
    const e = new NotFoundError();
    expect(e.message).toBe('Resource not found');
  });
});
