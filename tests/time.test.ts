import { describe, expect, it } from 'vitest';
import { formatNzTime } from '$lib/time';

describe('formatNzTime', () => {
  it.each([
    // NZDT (UTC+13), input already in NZ offset
    ['2026-12-31T21:00:00+13:00', 'Thu 31 Dec, 9:00 pm NZDT'],
    // NZST (UTC+12), input in UTC: 22:56Z on 29 May is 10:56 am on 30 May
    ['2026-05-29T22:56:31Z', 'Sat 30 May, 10:56 am NZST'],
    // Offset from another zone is converted to NZ time
    ['2026-12-30T08:00:00-05:00', 'Thu 31 Dec, 2:00 am NZDT'],
    // Midnight and noon use 12 am / 12 pm
    ['2026-06-30T12:00:00Z', 'Wed 1 Jul, 12:00 am NZST'],
    ['2026-06-30T00:00:00Z', 'Tue 30 Jun, 12:00 pm NZST']
  ])('renders %s as %s', (iso, expected) => {
    expect(formatNzTime(iso)).toBe(expected);
  });

  it('returns an em dash for missing or unparseable input', () => {
    expect(formatNzTime(undefined)).toBe('—');
    expect(formatNzTime('not a date')).toBe('—');
  });
});
