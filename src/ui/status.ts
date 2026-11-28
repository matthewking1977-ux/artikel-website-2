/**
 * Exhibition status from dates (docs/05 §2, §14).
 * The render step writes the CMS status on <body data-ak-status>. In the browser we refine it
 * from the dates, so a cached page flips over on time:
 *   upcoming → before opens-at · live → until ends-at · archive → after.
 * A CMS status of "archive" always wins. `?status=upcoming|live|archive` previews a state.
 */
export type Status = 'upcoming' | 'live' | 'archive';

const VALID: Status[] = ['upcoming', 'live', 'archive'];

export function computeStatus(now = Date.now()): Status | null {
  const body = document.body;
  if (!body.classList.contains('page--exhibition')) return null;
  const forced = new URLSearchParams(location.search).get('status') as Status | null;
  if (forced && VALID.includes(forced)) return forced;
  const cms = (body.dataset.akCmsStatus ?? '').toLowerCase();
  if (cms === 'archive') return 'archive';
  const opens = Date.parse(body.dataset.akOpensAt ?? '');
  const ends = Date.parse(body.dataset.akEndsAt ?? '');
  if (!Number.isNaN(ends) && now >= ends) return 'archive';
  if (!Number.isNaN(opens) && now >= opens) return 'live';
  return 'upcoming';
}

export function getStatus(): Status {
  return (document.body.dataset.akStatus as Status) ?? 'upcoming';
}

export function initStatus(): void {
  const apply = () => {
    virtualWindow();
    const s = computeStatus();
    if (!s || s === document.body.dataset.akStatus) return;
    document.body.dataset.akStatus = s;
    document.dispatchEvent(new CustomEvent<Status>('ak:status', { detail: s }));
  };
  apply();
  // Re-check each minute: the countdown reaching zero flips the page to "live".
  if (document.body.classList.contains('page--exhibition')) setInterval(apply, 60_000);
}

export function onStatus(fn: (s: Status) => void): () => void {
  const h = (e: Event) => fn((e as CustomEvent<Status>).detail);
  document.addEventListener('ak:status', h);
  return () => document.removeEventListener('ak:status', h);
}

/** Virtual exhibition window (docs/05 §7): before · open · closed, on <body data-ak-virtual>. */
function virtualWindow(now = Date.now()): void {
  const b = document.body;
  if (!b.classList.contains('page--exhibition')) return;
  const forced = new URLSearchParams(location.search).get('virtual');
  const opens = Date.parse(b.dataset.akVirtualOpens ?? '');
  const closes = Date.parse(b.dataset.akVirtualCloses ?? '');
  let v = 'before';
  if (!Number.isNaN(opens) && now >= opens) v = 'open';
  if (!Number.isNaN(closes) && now >= closes) v = 'closed';
  if (forced === 'before' || forced === 'open' || forced === 'closed') v = forced;
  b.dataset.akVirtual = v;
}
