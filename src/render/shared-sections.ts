import { copy } from './copy';
import { arrow, external } from './components';
import exhibitions from '../../content/exhibitions.json';
import episodes from '../../content/episodes.json';
import endorsements from '../../content/endorsements.json';
import { cms, em, esc, href, isTbc, tbc, tone } from './util';

/**
 * Prototype switch: show [TBC] placeholder items for collections whose real content
 * isn't in yet (episodes, endorsements), so the layout can be reviewed. In production the
 * CMS filters apply: endorsements only with permission = true (Q9).
 */
export const SHOW_PLACEHOLDERS = true;

export type Exhibition = Partial<Record<string, unknown>> & {
  name: string;
  slug: string;
  artist?: string;
  'title-prefix'?: string;
  status: string;
  featured?: boolean;
  accent?: string;
  genre?: string;
  'events-start'?: string;
  'events-end'?: string;
  venue?: string;
  'tickets-url'?: string;
  'card-image'?: string;
  'archive-caption'?: string;
};

export const allExhibitions = exhibitions as Exhibition[];

/** Never show drafts (docs/04 §7). */
export function featuredExhibition(): Exhibition {
  const ex = allExhibitions.find((e) => e.featured && e.status !== 'Draft');
  if (!ex) throw new Error('No featured exhibition in content/exhibitions.json');
  return ex;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "11 to 13 March 2027" from the CMS dates. Falls back to the raw value (e.g. "2005"). */
export function dateRange(start?: string, end?: string): string {
  if (!start) return '';
  const s = /^\d{4}-\d{2}-\d{2}/.test(start) ? new Date(start + 'T12:00:00Z') : null;
  const e = end && /^\d{4}-\d{2}-\d{2}/.test(end) ? new Date(end + 'T12:00:00Z') : null;
  if (!s) return start;
  if (!e) return `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]} ${s.getUTCFullYear()}`;
  if (s.getUTCMonth() === e.getUTCMonth())
    return `${s.getUTCDate()} to ${e.getUTCDate()} ${MONTHS[s.getUTCMonth()]} ${s.getUTCFullYear()}`;
  return `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]} to ${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`;
}

/** "As told by / *Pattie Boyd*", from title-prefix + artist. */
export function exTitle(ex: Exhibition, tag = 'h3', cls = 't-h2'): string {
  if (ex['title-prefix'] && ex.artist)
    return `<${tag} class="${cls} ex-title"><span>${esc(ex['title-prefix'])}</span> <em>${esc(ex.artist)}</em></${tag}>`;
  return `<${tag} class="${cls} ex-title">${esc(ex.name)}</${tag}>`;
}

export function exhibitionUrl(_ex: Exhibition): string {
  // Production: /exhibitions/[slug]. The prototype has one template page.
  return '/exhibition.html';
}

export function programmeCard(ex: Exhibition): string {
  const tickets = ex['tickets-url'];
  return `<article class="ex-card" style="--ak-accent:${esc(ex.accent ?? '#6E2B2B')}">
<a class="ex-card__media" href="${exhibitionUrl(ex)}" tabindex="-1" aria-hidden="true">
${isTbc(ex['card-image']) ? tone('exhibition card image (Q3)', { ratio: '4/5', tone: 1 }) : ''}
</a>
<div class="ex-card__body">
${exTitle(ex)}
<p class="label ex-card__meta">${esc(dateRange(ex['events-start'], ex['events-end']))} · ${esc(ex.venue ?? '')}</p>
<div class="ex-card__ctas">
<a class="btn btn--primary" href="${exhibitionUrl(ex)}"><span>${esc(copy.prog.cta1)}</span></a>
<a class="btn btn--secondary" href="${href(tickets)}" target="_blank" rel="noopener"><span>${esc(copy.prog.cta2)}${external()}</span></a>
</div>
${isTbc(tickets) ? `<p class="ex-card__note">${tbc('Platinumlist URL')}</p>` : ''}
</div>
</article>`;
}

export function archiveList(): string {
  const items = allExhibitions.filter((e) => e.status === 'Archive');
  if (!items.length) return '';
  return `<div class="archive">
<p class="label">${esc(copy.prog.archive)}</p>
<ul class="archive__list">${items
    .map(
      (e) =>
        `<li><span class="archive__name">${esc(e.name)}</span><span class="label tnum">${esc(e['events-start'] ?? '')}</span></li>`,
    )
    .join('')}</ul>
</div>`;
}

type Episode = (typeof episodes.items)[number];

function epNo(n: number): string {
  return `Ep. ${String(n).padStart(2, '0')}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** YouTube's own thumbnail for the episode (loaded from YouTube, lazily), or a tone placeholder
 *  while the video ID is [TBC]. hqdefault is letterboxed 4:3, so it is cropped to 16:9. */
function ytThumb(id: string, size: 'hqdefault' | 'maxresdefault', label: string): string {
  if (isTbc(id)) return tone(label, { ratio: '16/9', tone: 2 });
  return `<div class="yt-thumb"><img src="https://i.ytimg.com/vi/${esc(id)}/${size}.jpg" alt="" width="480" height="270" loading="lazy" decoding="async" data-ak-thumb></div>`;
}

/** One rail card. Its data attributes are what the voice-rail module copies into the player. */
function episodeCard(e: Episode, current: boolean): string {
  return `<li class="ep-card">
<a class="ep-card__link" href="#ep-${pad(e.number)}" id="ep-${pad(e.number)}" data-ak-episode${current ? ' aria-current="true"' : ''}
 data-ak-ep-no="${esc(epNo(e.number))}" data-ak-ep-guest="${esc(e.guest)}" data-ak-ep-role="${esc(e['guest-role'])}"
 data-ak-ep-date="${esc(e.published)}" data-ak-ep-duration="${esc(e.duration)}" data-ak-ep-youtube="${esc(e['youtube-id'])}">
${ytThumb(e['youtube-id'], 'hqdefault', 'episode thumbnail')}
<p class="label ep-card__no tnum">${epNo(e.number)}</p>
<h3 class="ep-card__title">${cms(e.name)}</h3>
<p class="ep-card__meta">${cms(e.guest)} · ${cms(e.duration)}</p>
</a>
</li>`;
}

export function voiceSection(): string {
  const items = SHOW_PLACEHOLDERS ? episodes.items : episodes.items.filter((e) => !isTbc(e.name));
  if (!items.length) return '';
  const featured = items.find((e) => e.featured) ?? items[0];
  const platforms = copy.voice.platforms
    .map(
      (p) =>
        `<li><a class="link" href="${esc(p.href)}" target="_blank" rel="noopener">${esc(p.label)}${external()}</a></li>`,
    )
    .join('');
  const yt = featured['youtube-id'];
  return `<section class="voice section" id="voice" data-ak-module="voice-rail" data-theme="bone" aria-labelledby="voice-title">
<div class="wrap">
<header class="voice__head">
<p class="label label--accent">${esc(copy.voice.label)}</p>
<h2 class="t-h2" id="voice-title">${esc(copy.voice.title)}</h2>
<p class="voice__body">${esc(copy.voice.body)}</p>
</header>
<div class="voice__featured" aria-live="polite">
<div class="voice__player" data-ak-player>
${ytThumb(featured['youtube-id'], 'maxresdefault', 'featured episode (Q8)')}
<button type="button" class="play" data-ak-play aria-label="Play ${esc(epNo(featured.number))}"${isTbc(yt) ? ' disabled' : ''}><span class="play__icon" aria-hidden="true"></span></button>
</div>
<div class="voice__meta">
<p class="label tnum" data-ak-ep="no">${epNo(featured.number)}</p>
<h3 class="t-h3" data-ak-ep="title">${cms(featured.name)}</h3>
<p><span data-ak-ep="guest">${cms(featured.guest)}</span>, <span data-ak-ep="role">${cms(featured['guest-role'])}</span></p>
<p class="label tnum"><span data-ak-ep="date">${cms(featured.published)}</span> · <span data-ak-ep="duration">${cms(featured.duration)}</span></p>
<div class="voice__listen"><p class="label">${esc(copy.voice.listen)}</p><ul class="voice__platforms">${platforms}</ul></div>
</div>
</div>
<ul class="voice__rail" aria-label="Episodes" data-ak-cursor="drag" data-ak-rail>${items.map((e) => episodeCard(e, e === featured)).join('')}</ul>
<ul class="voice__more label">
<li><a class="link" href="#">${esc(copy.voice.table)} ${arrow()}</a></li>
<li><a class="link" href="#">${esc(copy.voice.books)} ${arrow()}</a></li>
<li>${tbc('podcast, Table and books URLs, Q8')}</li>
</ul>
</div>
</section>`;
}

export function saidOfUs(page: 'home' | 'about'): string {
  const items = endorsements.items
    .filter((e) => (SHOW_PLACEHOLDERS ? true : e.permission) && (page === 'about' || e.home))
    .sort((a, b) => a.order - b.order);
  if (!items.length) return '';
  return `<section class="said section" id="said" data-ak-module="carousel" data-theme="bone" aria-labelledby="said-title" aria-roledescription="carousel">
<div class="wrap">
<h2 class="label label--accent" id="said-title">${esc(copy.said.label)}</h2>
<div class="said__track">
${items
  .map(
    (
      e,
      i,
    ) => `<figure class="said__item" data-ak-slide aria-roledescription="slide" aria-label="${i + 1} of ${items.length}"${
      i === 0 ? ' data-active' : ''
    }>
<blockquote class="t-h2 said__quote"><p>${em(e.quote.includes('[TBC') ? e.quote : `*${e.quote}*`).replace(
      /\[TBC[^\]]*\]/,
      (m) => `<span class="tbc">${m}</span>`,
    )}</p></blockquote>
<figcaption class="label said__who">${
      e.sample ? `<span class="said__sample">Sample quote</span> ` : ''
    }${e.name ? `${cms(e.name)} · ` : ''}${cms(e.role)}, ${cms(e.organisation)}</figcaption>
</figure>`,
  )
  .join('')}
</div>
<div class="said__controls js-only">
<button type="button" class="link" data-ak-prev>Previous</button>
<span class="said__progress" aria-hidden="true"><span data-ak-progress></span></span>
<button type="button" class="link" data-ak-next>Next</button>
</div>
${SHOW_PLACEHOLDERS ? `<p class="said__note">${tbc('sample quotes only. Replace with real endorsements of Marc, with names and permission, Q9. Hidden until permission = true')}</p>` : ''}
</div>
</section>`;
}
