import { describe, expect, it } from 'vitest';
import { formatDate } from './format';

describe('formatDate', () => {
  it('formats in UTC so the day never shifts with the build machine time zone', () => {
    expect(formatDate(new Date('2026-12-11T00:00:00Z'))).toBe('11 Dec 2026');
  });
});
