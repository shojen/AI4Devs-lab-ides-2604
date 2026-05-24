import { mapApiErrorToFormFields, isApiErrorOfCode } from '../../lib/errors';

describe('mapApiErrorToFormFields', () => {
  it('calls setError for each issue', () => {
    const setError = jest.fn();
    mapApiErrorToFormFields([
      { path: ['email'], message: 'Invalid' },
      { path: ['address', 'city'], message: 'Too long' },
    ], setError as any);
    expect(setError).toHaveBeenCalledWith('email', expect.objectContaining({ message: 'Invalid' }));
    expect(setError).toHaveBeenCalledWith('address.city', expect.objectContaining({ message: 'Too long' }));
  });

  it('does nothing when details is not an array', () => {
    const setError = jest.fn();
    mapApiErrorToFormFields(undefined as any, setError as any);
    mapApiErrorToFormFields({ foo: 'bar' } as any, setError as any);
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('isApiErrorOfCode', () => {
  it('matches code', () => {
    expect(isApiErrorOfCode({ code: 'X' }, 'X')).toBe(true);
    expect(isApiErrorOfCode({ code: 'Y' }, 'X')).toBe(false);
    expect(isApiErrorOfCode(null, 'X')).toBe(false);
  });
});
