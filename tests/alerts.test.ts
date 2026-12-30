import { describe, expect, it } from 'vitest';
import { sortAlerts } from '$lib/alerts';
import type { Alert, Severity } from '$lib/types';

const alert = (id: string, severity: Severity, extra: Partial<Alert> = {}): Alert => ({
  id,
  source: 'metservice',
  hazard: 'weather',
  title: id,
  description: '',
  severity,
  updated: '2026-12-30T00:00:00Z',
  areas: [],
  regions: [],
  ...extra
});

const ids = (alerts: Alert[]) => alerts.map((a) => a.id);

describe('sortAlerts', () => {
  it('puts higher severity first', () => {
    const sorted = sortAlerts([alert('watch', 2), alert('red', 4), alert('orange', 3)]);
    expect(ids(sorted)).toEqual(['red', 'orange', 'watch']);
  });

  it('breaks severity ties by soonest expiry, with no expiry last', () => {
    const sorted = sortAlerts([
      alert('none', 2),
      alert('later', 2, { expires: '2026-12-31T12:00:00Z' }),
      alert('sooner', 2, { expires: '2026-12-30T12:00:00Z' })
    ]);
    expect(ids(sorted)).toEqual(['sooner', 'later', 'none']);
  });

  it('breaks remaining ties by most recently updated', () => {
    const sorted = sortAlerts([
      alert('old', 2, { updated: '2026-12-29T00:00:00Z' }),
      alert('new', 2, { updated: '2026-12-30T00:00:00Z' })
    ]);
    expect(ids(sorted)).toEqual(['new', 'old']);
  });

  it('compares instants, not strings, across time zone offsets', () => {
    // 09:00+13:00 is 20:00Z the previous day: earlier than 2026-12-30T10:00:00Z.
    const sorted = sortAlerts([
      alert('b', 2, { expires: '2026-12-30T10:00:00Z' }),
      alert('a', 2, { expires: '2026-12-30T09:00:00+13:00' })
    ]);
    expect(ids(sorted)).toEqual(['a', 'b']);
  });

  it('does not mutate its input', () => {
    const input = [alert('watch', 2), alert('red', 4)];
    sortAlerts(input);
    expect(ids(input)).toEqual(['watch', 'red']);
  });
});
