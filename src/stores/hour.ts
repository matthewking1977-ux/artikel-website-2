/**
 * Shared hour state (docs/02 §4, brief §4.1). One hotel day drives the nav clock,
 * the Image frame, the Sound track and the Stay texture.
 * On first load the site keeps hotel time: the current hour in Asia/Dubai.
 */
export type Hour = 'dawn' | 'morning' | 'midday' | 'golden' | 'dusk' | 'night';
export type HourSource = 'init' | 'image' | 'sound' | 'stay' | 'user';
export const HOURS: Hour[] = ['dawn', 'morning', 'midday', 'golden', 'dusk', 'night'];

export const HOUR_LABELS: Record<Hour, string> = {
  dawn: 'Dawn',
  morning: 'Morning',
  midday: 'Midday',
  golden: 'Golden hour',
  dusk: 'Dusk',
  night: 'Night',
};

/** The representative clock time for each hour (content/hours.json `clock`). */
export const HOUR_CLOCK: Record<Hour, string> = {
  dawn: '06:10',
  morning: '08:40',
  midday: '12:30',
  golden: '17:20',
  dusk: '18:45',
  night: '22:10',
};

export type HourDetail = { hour: Hour; source: HourSource };

/** Current time in Dubai as { h, m }. */
export function dubaiTime(now = new Date()): { h: number; m: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dubai',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { h: get('hour'), m: get('minute') };
}

/** 05–07 dawn · 07–11 morning · 11–15 midday · 15–18 golden · 18–20 dusk · 20–05 night */
export function hourForDubaiTime(h: number): Hour {
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 11) return 'morning';
  if (h >= 11 && h < 15) return 'midday';
  if (h >= 15 && h < 18) return 'golden';
  if (h >= 18 && h < 20) return 'dusk';
  return 'night';
}

// ?hour=golden (etc.) starts the page at that hour; used by the client showcase pages.
const forced = new URLSearchParams(location.search).get('hour') as Hour | null;
let current: Hour = forced && HOURS.includes(forced) ? forced : hourForDubaiTime(dubaiTime().h);
let lastSource: HourSource = 'init';

export function getHour(): Hour {
  return current;
}
export function getSource(): HourSource {
  return lastSource;
}

export function setHour(h: Hour, source: HourSource): void {
  if (!HOURS.includes(h)) return;
  const changed = h !== current || source !== lastSource;
  current = h;
  lastSource = source;
  if (changed)
    document.dispatchEvent(new CustomEvent<HourDetail>('ak:hour', { detail: { hour: h, source } }));
}

export function onHour(fn: (d: HourDetail) => void): () => void {
  const handler = (e: Event) => fn((e as CustomEvent<HourDetail>).detail);
  document.addEventListener('ak:hour', handler);
  return () => document.removeEventListener('ak:hour', handler);
}
