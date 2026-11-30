import { copy } from './copy';
import { consent, external, field, choices, frame, privacyNote, newsletter, arrow } from './components';
import { allExhibitions, dateRange, exTitle, featuredExhibition, type Exhibition } from './shared-sections';
import events from '../../content/events.json';
import prints from '../../content/prints.json';
import partners from '../../content/partners.json';
import { attrs, cms, esc, href, isTbc, tbc, tone } from './util';
import placeholderSizes from './placeholder-prints.json';

/**
 * Print image for number n: the supplied image once Q3 is answered, else a neutral
 * placeholder from scripts/placeholder-prints.mjs (abstract tones, never people).
 */
export function printImage(n: number): {
  src: string;
  thumb: string;
  w: number;
  h: number;
  placeholder: boolean;
} {
  const id = String(n).padStart(2, '0');
  const s = (placeholderSizes as Record<string, { w: number; h: number }>)[String(n)];
  return {
    src: `/assets/gen/prints/print-${id}.webp`,
    thumb: `/assets/gen/prints/print-${id}-thumb.webp`,
    w: s.w,
    h: s.h,
    placeholder: true,
  };
}

const UTM = 'utm_source=artikeluae&utm_medium=website&utm_campaign=astoldby-pattie';
function withUtm(url: string | undefined): string {
  if (isTbc(url)) return '#';
  return `${url}${(url as string).includes('?') ? '&' : '?'}${UTM}`;
}

/** A CMS date as a Dubai-time instant: start of day, or end of day for closing dates. */
function isoDay(v: string, end = false): string {
  if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return v;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  return `${v}T${end ? '23:59:59' : '00:00:00'}+04:00`;
}
/** When the run ends: run-ends if confirmed (Q7), else the last event day. */
function endsAt(ex: Exhibition): string {
  return isoDay(String(ex['run-ends'] ?? ''), true) || isoDay(String(ex['events-end'] ?? ''), true);
}
function endDateLabel(ex: Exhibition): string {
  const e = endsAt(ex).slice(0, 10);
  return e ? dateRange(e) : '';
}

const status = (ex: Exhibition) => String(ex.status).toLowerCase().replace(/\s+/g, '-');

function hero(ex: Exhibition): string {
  const nums = ['14A', '15', '15A', '16', '16A', '17'];
  const frames = nums
    .map((n, i) => {
      const im = printImage(i + 1);
      return `<li role="none" class="contact__frame"${i === 0 ? ' data-active' : ''}>
<button type="button" class="contact__btn" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" aria-label="Frame ${n}" data-ak-src="${im.src}" data-ak-w="${im.w}" data-ak-h="${im.h}">
<img src="${im.thumb}" alt="" width="${im.w}" height="${im.h}" loading="lazy" decoding="async">
</button>
<span class="contact__no tnum" aria-hidden="true">${n}</span>
${i === 0 ? greasePencil() : ''}
</li>`;
    })
    .join('');
  const f = printImage(1);
  return `<section class="ex-hero" id="top" data-theme="dark" data-ak-module="darkroom" aria-labelledby="ex-title">
<div class="ex-hero__safelight" aria-hidden="true"></div>
<div class="wrap ex-hero__grid">
<div class="ex-hero__text">
<p class="label label--accent" data-ak-live-only>${esc(dateRange(ex['events-start'], ex['events-end']))} · ${esc(ex.venue ?? '')}</p>
<p class="label label--accent" data-ak-archive-only>${esc(
    copy.ex.archiveHero
      .replace('{venue}', ex.venue ?? '')
      .replace('{dates}', dateRange(ex['events-start'], endsAt(ex).slice(0, 10) || ex['events-end'])),
  )}</p>
<h1 class="t-display ex-hero__title" id="ex-title"><span class="ex-hero__prefix">${esc(ex['title-prefix'] ?? '')}</span> <em>${esc(
    ex.artist ?? '',
  )}</em></h1>
<p class="t-lead ex-hero__sub"><em>${esc(String(ex.subtitle ?? ''))}</em></p>
<p class="ex-hero__body">${esc(String(ex.intro ?? ''))}</p>
<div class="ex-hero__ctas" data-ak-live-only>
<a class="btn btn--primary" href="${withUtm(ex['tickets-url'])}" target="_blank" rel="noopener"><span>${esc(copy.ex.cta1)}${external()}</span></a>
<a class="btn btn--secondary" href="#week"><span>${esc(copy.ex.cta2)}</span></a>
</div>
${isTbc(ex['tickets-url']) ? `<p class="ex-hero__note">${tbc('Platinumlist URL')}</p>` : ''}
</div>
<div class="ex-hero__media">
<figure class="mount" data-ak-develop>
<div class="mount__print" style="--ratio:${f.w}/${f.h}">
<img class="mount__img" src="${f.src}" alt="${f.placeholder ? 'Placeholder print' : ''}" width="${f.w}" height="${f.h}" fetchpriority="high" decoding="async">
</div>
${f.placeholder ? `<figcaption class="mount__note">${tbc('featured print and contact sheet supplied by Pattie’s team, Q3. Neutral placeholders for now')}</figcaption>` : ''}
</figure>
<ol class="contact" role="radiogroup" aria-label="Contact sheet" data-ak-module="loupe">${frames}</ol>
</div>
</div>
</section>`;
}

function greasePencil(): string {
  return `<svg class="grease" viewBox="0 0 120 84" preserveAspectRatio="none" aria-hidden="true"><path d="M6 9c22-4 70-5 108-2 1 20 2 46 0 68-30 3-78 3-107 1C5 55 4 30 6 9c14-1 30-2 44-1" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function countdown(ex: Exhibition): string {
  const opens = String(ex['opens-at'] ?? '');
  const d = new Date(opens);
  const fallback = isNaN(d.getTime()) ? '' : `${dateRange(opens.slice(0, 10))}, ${opens.slice(11, 16)}`;
  const u = copy.ex.countUnits;
  return `<section class="countdown" data-theme="accent" data-ak-module="countdown" data-ak-opens-at="${esc(opens)}" data-ak-run-ends="${esc(
    String(ex['run-ends'] ?? ''),
  )}" data-ak-live-only aria-label="${esc(copy.ex.countBefore)}" data-ak-not-archive>
<div class="wrap countdown__inner" data-ak-before>
<p class="countdown__label t-h3">${esc(copy.ex.countBefore)}</p>
<p class="countdown__value tnum" data-ak-count>
<span class="countdown__static">${esc(fallback)}</span>
<span class="countdown__live js-only" aria-live="polite"><b data-ak-days>--</b> ${esc(u.days)} <i aria-hidden="true">·</i> <b data-ak-hours>--</b> ${esc(
    u.hours,
  )} <i aria-hidden="true">·</i> <b data-ak-minutes>--</b> ${esc(u.minutes)}</span>
</p>
${isTbc(String(ex['_opens-at-flag'] ?? '')) ? `<p class="countdown__note">${tbc('exact opening time, Q7')}</p>` : ''}
</div>
<div class="wrap countdown__inner" data-ak-during hidden>
<p class="countdown__label t-h3">${esc(copy.ex.countDuring.replace('{endDate}', endDateLabel(ex)))}</p>
${isTbc(String(ex['run-ends'] ?? '')) ? `<p class="countdown__note">${tbc('end of the run, Q7. Using the last event day')}</p>` : ''}
</div>
</section>`;
}

function storySection(ex: Exhibition): string {
  const paras = String(ex['story-body'] ?? '')
    .split(/\n\n+/)
    .map((p) => `<p>${esc(p)}</p>`)
    .join('');
  return `<section class="ex-story section" id="story" data-theme="bone" aria-labelledby="ex-story-title">
<div class="wrap ex-story__grid">
<div><p class="label label--accent">${esc(copy.ex.storyLabel)}</p><h2 class="t-h2" id="ex-story-title">${esc(
    String(ex['story-title'] ?? ''),
  )}</h2></div>
<div class="ex-story__body">${paras}</div>
</div>
<ul class="wrap ex-story__strip">${[0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<li style="--h:${[1.25, 0.9, 1.1, 0.8, 1.2][i]}">${tone(`story image ${i + 1}, rights to clear (Q3)`, { ratio: i % 2 ? '4/5' : '3/4', tone: 5 + i })}</li>`,
    )
    .join('')}</ul>
</section>`;
}

function quote(ex: Exhibition): string {
  return `<section class="quote-band" data-theme="racing" aria-label="Quote">
<div class="wrap"><blockquote><p class="t-display"><em>${esc(String(ex.quote ?? ''))}</em></p></blockquote>
<p class="label">${esc(copy.ex.quoteSub)}</p></div>
</section>`;
}

type Event = (typeof events)[number];
function ctaFor(e: Event): string {
  const label = e['cta-label'];
  if (e['cta-type'] === 'Platinumlist')
    return `<a class="link" href="${withUtm(e['cta-url'])}" target="_blank" rel="noopener">${esc(label.replace(' →', ''))} ${arrow()}</a>`;
  if (e['cta-type'] === 'RSVP')
    return `<a class="link" href="${isTbc(e['cta-url']) ? '#vip' : href(e['cta-url'])}">${esc(label.replace(' →', ''))} ${arrow()}</a>`;
  if (e['cta-type'] === 'Hotel')
    return `<a class="link" href="${href(e['cta-url'])}" target="_blank" rel="noopener">${esc(label.replace(' →', ''))} ${arrow()}</a>`;
  return '';
}

function week(): string {
  const items = [...events].sort((a, b) => a.order - b.order);
  return `<section class="week section" id="week" data-theme="bone" aria-labelledby="week-title" tabindex="-1">
<div class="wrap">
<header class="week__head">
<div><p class="label label--accent">${esc(copy.ex.weekLabel)}</p><h2 class="t-h2" id="week-title">${esc(copy.ex.weekTitle)}</h2></div>
<p class="week__note">${esc(copy.ex.weekNote)}</p>
</header>
<ol class="week__grid">${items
    .map(
      (e, i) => `<li class="event-card">
<div class="event-card__media">${tone('event image', { ratio: '4/5', tone: 6 + i })}</div>
<p class="label tnum event-card__when">${esc(e['date-label'])}</p>
<h3 class="t-h3">${esc(e.name)}</h3>
<p class="event-card__desc">${esc(e.description)}</p>
<p class="event-card__cta" data-ak-live-only>${ctaFor(e)}</p>
${(e as { _flag?: string })._flag ? `<p class="event-card__flag">${tbc((e as { _flag?: string })._flag as string)}</p>` : ''}
${isTbc(e['cta-url']) ? `<p class="event-card__flag">${tbc('CTA URL')}</p>` : ''}
</li>`,
    )
    .join('')}</ol>
</div>
</section>`;
}

type Print = (typeof prints.items)[number];
function printItem(p: Print): string {
  const n = String(p.number).padStart(2, '0');
  const sold = p.remaining <= 0;
  const im = printImage(p.number);
  return `<li class="print" data-ak-print data-ak-number="${p.number}" data-ak-title="${esc(p.name)}" data-ak-year="${esc(
    p.year,
  )}" data-ak-edition="${p.edition}" data-ak-remaining="${p.remaining}" data-ak-size="${esc(p.size)}" data-ak-story="${esc(
    p.story,
  )}" data-ak-src="${im.src}" data-ak-thumb="${im.thumb}" data-ak-w="${im.w}" data-ak-h="${im.h}" data-ak-virtual-link="${esc(
    p['virtual-link'] ?? '',
  )}">
<figure>
<div class="print__img" style="--ratio:${im.w}/${im.h}"><img src="${im.thumb}" alt="${im.placeholder ? `Placeholder for print ${p.number}` : ''}" width="${im.w}" height="${im.h}" loading="lazy" decoding="async"></div>
<figcaption>
<p class="label tnum print__no">${n} / 30</p>
<p class="print__title">${cms(p.name)}</p>
<p class="label tnum print__meta">${esc(copy.ex.editionOf.replace('{n}', String(p.edition)))} · ${
    sold
      ? esc(copy.ex.soldout)
      : esc(copy.ex.remain.replace('{r}', String(p.remaining)).replace('{n}', String(p.edition)))
  }</p>
<button type="button" class="link print__open js-only" data-ak-open-print>${esc(copy.ex.printsEnter)} <span class="sr-only">: ${n} / 30</span></button>
<a class="link print__reserve" href="#reserve" data-ak-reserve data-ak-live-only>${esc(sold ? copy.ex.waitlist : copy.ex.reserve)} ${arrow()}</a>
</figcaption>
</figure>
</li>`;
}

/** The print room overlay (docs/05 §6). Cloned by src/modules/print-ring; all copy stays in the DOM. */
function roomTemplate(ex: Exhibition): string {
  const virtualUrl = String(ex['virtual-url'] ?? '');
  return `<template data-ak-room-template>
<div class="room" data-room-theme="night" role="dialog" aria-modal="true" aria-labelledby="room-title">
<h2 class="sr-only" id="room-title">${esc(copy.ex.printsTitle)}</h2>
<div class="room__stage" data-ak-stage></div>
<div class="room__bar">
<button type="button" class="link room__leave" data-ak-leave>${esc(copy.ex.printsLeave)}</button>
<div class="room__controls label">
<button type="button" class="room__ctl" data-ak-front>${esc(copy.ex.frontView)}</button>
<button type="button" class="room__ctl" data-ak-light aria-pressed="false">${esc(copy.ex.galleryLight)}</button>
</div>
</div>
<p class="room__caption label tnum" data-ak-caption><span data-ak-cap-no></span><span aria-hidden="true">&nbsp;&nbsp;·&nbsp;&nbsp;</span><span class="cap-title"><span data-ak-cap-title></span></span></p>
<ul class="room__thumbs" data-ak-thumbs aria-label="${esc(copy.ex.printsLabel)}" inert></ul>
<section class="room__panel" data-ak-panel aria-live="polite" inert>
<p class="label tnum room__line" data-ak-p-no></p>
<h3 class="t-h2 room__line room__title" data-ak-p-title></h3>
<dl class="room__facts room__line">
<div><dt class="label">${esc(copy.ex.year)}</dt><dd class="tnum" data-ak-p-year></dd></div>
<div><dt class="label">${esc(copy.ex.edition)}</dt><dd data-ak-p-edition></dd></div>
<div><dt class="label">${esc(copy.ex.remaining)}</dt><dd data-ak-p-remaining></dd></div>
<div><dt class="label">${esc(copy.ex.size)}</dt><dd data-ak-p-size></dd></div>
</dl>
<p class="room__story room__line" data-ak-p-story></p>
<div class="room__actions room__line" data-ak-live-only>
<button type="button" class="btn btn--primary" data-ak-p-reserve data-reserve="${esc(copy.ex.reserve)}" data-waitlist="${esc(copy.ex.waitlist)}"><span></span></button>
<a class="btn btn--secondary" data-ak-p-virtual href="${href(virtualUrl)}" target="_blank" rel="noopener" data-from="${esc(
    copy.ex.virtualFrom.replace(
      '{date}',
      dateRange(String(ex['virtual-opens'] ?? '')).replace(/ \d{4}$/, ''),
    ),
  )}" data-label="${esc(copy.ex.virtualSee)}"><span>${esc(copy.ex.virtualSee)}</span></a>
</div>
<button type="button" class="link room__back room__line" data-ak-back>${esc(copy.ex.backToRing)}</button>
</section>
</div>
</template>`;
}

function printsSection(ex: Exhibition): string {
  const items = [...prints.items].sort((a, b) => a.number - b.number);
  const f = copy.ex.reserveFields;
  return `<section class="prints section" id="prints" data-theme="dark" data-ak-module="print-ring" aria-labelledby="prints-title">
<div class="wrap">
<header class="prints__head">
<div><p class="label label--accent">${esc(copy.ex.printsLabel)}</p><h2 class="t-h2" id="prints-title">${esc(copy.ex.printsTitle)}</h2></div>
<div><p>${esc(copy.ex.printsBody)}</p>
<button type="button" class="btn btn--secondary prints__enter js-only" data-ak-enter disabled><span>${esc(copy.ex.printsEnter)}</span></button></div>
</header>
<p class="prints__note">${tbc('30 prints with titles, years and stories, Q3. Neutral placeholder prints until then; never stand-in photos of people')}</p>
</div>
<div class="ring" data-ak-ring hidden>
<div class="ring__track"><div class="ring__stage" data-ak-stage>
<p class="ring__caption label tnum" data-ak-caption><span data-ak-cap-no></span><span aria-hidden="true">&nbsp;&nbsp;·&nbsp;&nbsp;</span><span class="cap-title"><span data-ak-cap-title></span></span></p>
<div class="ring__steps label" data-ak-steps hidden><button type="button" class="link" data-ak-prev>${esc(copy.ex.prev)}</button><button type="button" class="link" data-ak-next>${esc(copy.ex.next)}</button></div>
</div></div>
</div>
<div class="wrap">
<ol class="prints__grid" aria-label="${esc(copy.ex.printsLabel)}">${items.map(printItem).join('')}</ol>
</div>
${roomTemplate(ex)}
<aside class="sheet" id="reserve" aria-labelledby="reserve-title" data-theme="bone" data-ak-live-only>
<a class="sheet__scrim" href="#prints" aria-label="${esc(copy.nav.close)}" tabindex="-1"></a>
<div class="sheet__panel" role="dialog" aria-modal="false" aria-labelledby="reserve-title">
<a class="sheet__close link" href="#prints" data-ak-sheet-close>${esc(copy.nav.close)}</a>
<h2 class="t-h2" id="reserve-title">${esc(copy.ex.reserveTitle)}</h2>
<p class="label tnum sheet__print" data-ak-reserve-label>&nbsp;</p>
<form class="card-form" name="print-reserve" data-name="print-reserve" method="post" action="/api/forms/print-reserve" data-ak-form novalidate>
<input type="hidden" name="print_title" value="">
<input type="hidden" name="print_number" value="">
<div class="card-form__fields">
${field({ form: 'reserve', name: 'name', label: f.name, required: true, autocomplete: 'name' })}
${field({ form: 'reserve', name: 'email', label: f.email, type: 'email', required: true, autocomplete: 'email' })}
${field({ form: 'reserve', name: 'phone', label: f.phone, type: 'tel', required: true, autocomplete: 'tel' })}
${field({ form: 'reserve', name: 'country', label: f.country, autocomplete: 'country-name' })}
${choices({ form: 'reserve', name: 'fulfilment', legend: f.fulfilment, options: f.fulfilmentOptions, type: 'radio' })}
${field({ form: 'reserve', name: 'message', label: f.message, textarea: true })}
${consent('reserve', 'consent_artikel', copy.form.consent)}
${consent('reserve', 'consent_theh', copy.form.consentTheH)}
</div>
<button type="submit" class="btn btn--primary btn--block"><span>${esc(copy.ex.reserveSubmit)}</span></button>
${privacyNote()}
<p class="form-success t-h3" data-ak-form-success tabindex="-1" role="status" hidden>${esc(copy.ex.reserved)}</p>
</form>
</div>
</aside>
</section>`;
}

function virtual(ex: Exhibition): string {
  const url = String(ex['virtual-url'] ?? '');
  return `<section class="virtual section section--tight" id="virtual" data-theme="dark" data-ak-live-only aria-label="Virtual exhibition">
<div class="wrap">
<div class="virtual__card" data-ak-virtual-state="before">
<p class="t-h2">${esc(copy.ex.virtualBefore)}</p>
<p class="label tnum">${esc(dateRange(String(ex['virtual-opens'] ?? '')))}</p>
<a class="link" href="#newsletter-ex">${esc(copy.ex.remindMe)} ${arrow()}</a>
</div>
<div class="virtual__card virtual__card--open" data-ak-virtual-state="open">
${tone('virtual exhibition poster image', { ratio: '16/9', tone: 3 })}
<a class="btn btn--primary" href="${href(url)}" target="_blank" rel="noopener"><span>${esc(copy.ex.virtualCta)}${external()}</span></a>
</div>
${isTbc(url) ? `<p class="virtual__note">${tbc('Exhibbit URL, and whether it can be embedded')}</p>` : ''}
</div>
</section>`;
}

function shop(ex: Exhibition): string {
  return `<section class="shop section section--tight" data-theme="dark" aria-labelledby="shop-title">
<div class="wrap shop__inner">
<div><h2 class="t-h2" id="shop-title">${esc(copy.ex.shopTitle)}</h2><p>${esc(copy.ex.shopBody)}</p></div>
<a class="btn btn--secondary" href="${href(String(ex['shop-url'] ?? ''))}" target="_blank" rel="noopener"><span>${tbc('shop button label')}${external()}</span></a>
</div>
</section>`;
}

function stayEid(ex: Exhibition): string {
  const body = esc(String(ex['stay-body'] ?? '')).replace(/\[([^\]]+)\]/, (_m, t) => tbc(t));
  return `<section class="eid" data-theme="racing" aria-labelledby="eid-title">
<div class="eid__media">${tone('Eid stay image (The H)', { ratio: '4/5', tone: 0 })}</div>
<div class="eid__body">
<p class="label label--accent-lift">${esc(copy.ex.stayLabel)}</p>
<h2 class="t-h2" id="eid-title">${esc(String(ex['stay-title'] ?? ''))}</h2>
<p>${body}</p>
<a class="btn btn--primary" href="${href(String(ex['stay-url'] ?? ''))}" target="_blank" rel="noopener"><span>${esc(
    copy.ex.stayCta,
  )}${external()}</span></a>
${isTbc(String(ex['stay-url'] ?? '')) ? `<p>${tbc('The H package URL')}</p>` : ''}
</div>
</section>`;
}

function vip(): string {
  const f = copy.ex.vipFields;
  return `<section class="vip section" id="vip" data-theme="bone" data-ak-live-only aria-labelledby="vip-title">
<div class="wrap vip__grid">
<div><h2 class="t-h2" id="vip-title">${esc(copy.ex.vipTitle)}</h2><p class="t-lead">${esc(copy.ex.vipBody)}</p></div>
<form class="card-form vip__form" name="vip" data-name="vip" method="post" action="/api/forms/vip" data-ak-form novalidate>
<div class="card-form__fields card-form__fields--2">
${field({ form: 'vip', name: 'name', label: f.name, required: true, autocomplete: 'name' })}
${field({ form: 'vip', name: 'email', label: f.email, type: 'email', required: true, autocomplete: 'email' })}
${field({ form: 'vip', name: 'phone', label: f.phone, type: 'tel', required: true, autocomplete: 'tel' })}
${field({ form: 'vip', name: 'company', label: f.company, autocomplete: 'organization' })}
${choices({ form: 'vip', name: 'events[]', legend: f.events, options: [...events].sort((a, b) => a.order - b.order).map((e) => e.name), type: 'checkbox' })}
<div class="field"><label class="field__label label" for="vip-guests">${esc(f.guests)}</label>
<select id="vip-guests" name="guests">${[1, 2, 3, 4, 5, 6].map((n) => `<option>${n}</option>`).join('')}</select></div>
${field({ form: 'vip', name: 'message', label: f.message, textarea: true })}
${consent('vip', 'consent_artikel', copy.form.consent)}
${consent('vip', 'consent_theh', copy.form.consentTheH)}
</div>
<button type="submit" class="btn btn--primary"><span>${esc(f.submit)}</span></button>
${privacyNote()}
<p class="form-success t-h3" data-ak-form-success tabindex="-1" role="status" hidden>${tbc('VIP thank-you line')}</p>
</form>
</div>
</section>`;
}

function partnersSection(ex: Exhibition): string {
  const items = partners.filter((p) => p.exhibitions.includes(ex.slug));
  if (!items.length) return '';
  const order = { Host: 0, Title: 1, Partner: 2 } as Record<string, number>;
  items.sort((a, b) => order[a.tier] - order[b.tier]);
  return `<section class="partners section section--tight" data-theme="bone" aria-labelledby="partners-title">
<div class="wrap partners__inner">
<h2 class="label" id="partners-title">${esc(copy.ex.partners)}</h2>
<ul class="partners__list">${items
    .map(
      (p) =>
        `<li><a href="${href(p.url)}" target="_blank" rel="noopener" class="partners__item">${esc(p.name)}</a>${
          isTbc(p.logo) ? ` ${tbc('mono SVG logo and URL')}` : ''
        }</li>`,
    )
    .join('')}</ul>
</div>
</section>`;
}

function news(): string {
  return `<section class="ex-news section" id="newsletter-ex" data-theme="bone" aria-labelledby="ex-news-title">
<div class="wrap ex-news__grid">
<div><h2 class="t-h2" id="ex-news-title">${esc(copy.ex.newsTitle)}</h2><p>${esc(copy.ex.newsBody)}</p></div>
${newsletter({ id: 'news-ex', name: 'newsletter-exhibition', theH: true, tone: 'light' })}
</div>
</section>`;
}

function visit(ex: Exhibition): string {
  const q = encodeURIComponent(`${ex.venue}, ${String(ex['venue-address'] ?? '')}`);
  return `<section class="visit section" id="visit" data-theme="bone" aria-labelledby="visit-title">
<div class="wrap visit__grid">
<div>
<h2 class="label label--accent" id="visit-title">${esc(copy.ex.visitLabel)}</h2>
<p class="t-h2">${esc(ex.venue ?? '')}</p>
<address class="t-lead">${esc(String(ex['venue-address'] ?? ''))}</address>
<p class="label tnum">${esc(dateRange(ex['events-start'], ex['events-end']))}</p>
<ul class="visit__links">
<li><a class="link" href="#">${esc(copy.ex.gettingHere)} ${arrow()}</a> ${tbc('content')}</li>
<li><a class="link" href="#">${esc(copy.ex.faqs)} ${arrow()}</a> ${tbc('Q14')}</li>
<li><a class="link" href="#terms">${esc(copy.ex.terms)}</a></li>
<li><a class="link" href="#privacy">${esc(copy.ex.privacy)}</a></li>
</ul>
</div>
<a class="visit__map" href="https://www.google.com/maps/search/?api=1&amp;query=${q}" target="_blank" rel="noopener">
${tone('static map image', { ratio: '4/3', tone: 2 })}
<span class="visit__map-label label">${esc(copy.ex.mapLink)}${external()}</span>
</a>
</div>
</section>`;
}

function more(ex: Exhibition): string {
  const others = allExhibitions.filter(
    (e) =>
      e.slug !== ex.slug && (e.status === 'Archive' || (e.status === 'Upcoming' && e.featured !== undefined)),
  );
  if (!others.length) return '';
  return `<section class="more section" data-theme="bone" aria-labelledby="more-title">
<div class="wrap">
<h2 class="t-h2" id="more-title">${esc(copy.ex.moreFromProgramme)}</h2>
<ul class="more__grid">${others
    .map(
      (e) => `<li class="more__card">${tone('exhibition card image', { ratio: '4/5', tone: 7 })}
<p class="label tnum">${esc(e['events-start'] ?? '')} · ${esc(String(e.genre ?? ''))}</p>
${exTitle(e, 'h3', 't-h3')}
<p>${cms(e['archive-caption'] || '[TBC: one line]')}</p></li>`,
    )
    .join('')}</ul>
</div>
</section>`;
}

export function renderExhibition(): string {
  const ex = featuredExhibition();
  const main = [
    hero(ex),
    countdown(ex),
    storySection(ex),
    quote(ex),
    week(),
    printsSection(ex),
    virtual(ex),
    shop(ex),
    stayEid(ex),
    vip(),
    partnersSection(ex),
    news(),
    visit(ex),
    more(ex),
  ].join('\n');
  return frame(
    'exhibition',
    main,
    attrs({
      'data-ak-status': status(ex) === 'archive' ? 'archive' : 'upcoming',
      'data-ak-cms-status': status(ex),
      'data-ak-opens-at': String(ex['opens-at'] ?? ''),
      'data-ak-ends-at': endsAt(ex),
      'data-ak-virtual': 'before',
      'data-ak-virtual-opens': isoDay(String(ex['virtual-opens'] ?? '')),
      'data-ak-virtual-closes': isoDay(String(ex['virtual-closes'] ?? ''), true),
      style: `--ak-accent:${ex.accent ?? '#6E2B2B'}`,
    }),
  );
}
