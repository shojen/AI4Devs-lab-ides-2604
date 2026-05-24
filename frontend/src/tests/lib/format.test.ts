import { formatBytes, formatDate } from '../../lib/format';

describe('formatBytes', () => {
  it('formats B / KB / MB', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(2_500_000)).toMatch(/MB$/);
  });
});
describe('formatDate', () => {
  it('returns empty string for null', () => { expect(formatDate(null)).toBe(''); });
  it('formats ISO date', () => { expect(formatDate('2024-01-15T00:00:00Z', 'en-US')).toContain('2024'); });
});
