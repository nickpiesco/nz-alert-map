const TIME_ZONE = 'Pacific/Auckland';

const parts = new Intl.DateTimeFormat('en-NZ', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h12',
  timeZoneName: 'longOffset'
});

/** Renders an ISO 8601 timestamp in NZ time, e.g. "Thu 31 Dec, 9:00 pm NZDT". */
export function formatNzTime(iso: string | undefined): string {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) return '—';

  const p = Object.fromEntries(parts.formatToParts(date).map((x) => [x.type, x.value]));
  const abbreviation = p.timeZoneName === 'GMT+13:00' ? 'NZDT' : 'NZST';
  const dayPeriod = p.dayPeriod.toLowerCase().replace(/\./g, '');
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${dayPeriod} ${abbreviation}`;
}
