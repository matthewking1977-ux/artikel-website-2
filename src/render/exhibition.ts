import { copy } from './copy';
import { consent, external, field, choices, frame, privacyNote, newsletter, arrow } from './components';
import { allExhibitions, dateRange, exTitle, featuredExhibition, type Exhibition } from './shared-sections';
import events from '../../content/events.json';
import prints from '../../content/prints.json';
import partners from '../../content/partners.json';
import { cms, esc, href, isTbc, tbc, tone } from './util';

const UTM = 'utm_source=artikeluae&utm_medium=website&utm_campaign=astoldby-pattie';
function withUtm(url: string | undefined): string {
  if (isTbc(url)) return '#';
  return `${url}${(url as string).includes('?') ? '&' : '?'}${UTM}`;
}

const status = (ex: Exhibition) => String(ex.status).toLowerCase().replace(/\s+/g, '-');

function hero(ex: Exhibition): string {
  const frames = ['14A', '15', '15A', '16', '16A', '17']
    .map(
      (n, i) => `<li class="contact__frame"${i === 0 ? ' data-active' : ''}>
<button type="button" class="contact__btn" aria-pressed="${i === 0}" aria-label="Frame ${n}">
${tone(`contact-sheet frame ${i + 1}`, { ratio: '3/2', tone: 3 + (i % 3) })}
</button>
<span class="contact__no tnum" aria-hidden="true">${n}</span>
${i === 0 ? greasePencil() : ''}
</li>`,
    )
    .join('');
  return `<section class="ex-hero" id="top" data-theme="dark" data-ak-module="darkroom" aria-labelledby="ex-title">
<div class="ex-hero__safelight" aria-hidden="true"></div>
<div class="wrap ex-hero__grid">
<div class="ex-hero__text">
<p class="label label--accent" data-ak-live-only>${esc(dateRange(ex['events-start'], ex['events-end']))} · ${esc(ex.venue ?? '')}</p>
<p class="label label--accent" data-ak-archive-only>${cms(ex['archive-caption'] || '[TBC: archive caption]')}</p>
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
${tone('featured print, supplied by Pattie’s team (Q3)', { ratio: '4/5', tone: 4, className: 'mount__print' })}
</figure>
<ol class="contact" aria-label="Contact sheet" data-ak-module="loupe">${frames}</ol>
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
  )}" data-ak-live-only aria-label="${esc(copy.ex.countBefore)}">
<div class="wrap countdown__inner">
<p class="countdown__label t-h3">${esc(copy.ex.countBefore)}</p>
<p class="countdown__value tnum" data-ak-count>
<span class="countdown__static">${esc(fallback)}</span>
<span class="countdown__live js-only" aria-live="polite"><b data-ak-days>--</b> ${esc(u.days)} <i aria-hidden="true">·</i> <b data-ak-hours>--</b> ${esc(
    u.hours,
  )} <i aria-hidden="true">·</i> <b data-ak-minutes>--</b> ${esc(u.minutes)}</span>
</p>
${isTbc(String(ex['_opens-at-flag'] ?? '')) ? `<p class="countdown__note">${tbc('exact opening time, Q7')}</p>` : ''}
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
  return `<li class="print" data-ak-print data-ak-number="${p.number}" data-ak-title="${esc(p.name)}" data-ak-year="${esc(
    p.year,
  )}" data-ak-edition="${p.edition}" data-ak-remaining="${p.remaining}" data-ak-size="${esc(p.size)}" data-ak-src="${esc(
    isTbc(p.image) ? '' : p.image,
  )}">
<figure>
${tone(`print ${p.number}`, { ratio: '4/5', tone: (p.number * 7) % 9 })}
<figcaption>
<p class="label tnum print__no">${n} / 30</p>
<p class="print__title">${cms(p.name)}</p>
<p class="label tnum print__meta">${esc(copy.ex.editionOf.replace('{n}', String(p.edition)))} · ${
    sold
      ? esc(copy.ex.soldout)
      : esc(copy.ex.remain.replace('{r}', String(p.remaining)).replace('{n}', String(p.edition)))
  }</p>
<a class="link print__reserve" href="#reserve" data-ak-reserve data-ak-live-only>${esc(sold ? copy.ex.waitlist : copy.ex.reserve)} ${arrow()}</a>
</figcaption>
</figure>
</li>`;
}

function printsSection(): string {
  const items = [...prints.items].sort((a, b) => a.number - b.number);
  const f = copy.ex.reserveFields;
  return `<section class="prints section" id="prints" data-theme="dark" data-ak-module="print-ring" aria-labelledby="prints-title">
<div class="wrap">
<header class="prints__head">
<div><p class="label label--accent">${esc(copy.ex.printsLabel)}</p><h2 class="t-h2" id="prints-title">${esc(copy.ex.printsTitle)}</h2></div>
<div><p>${esc(copy.ex.printsBody)}</p>
<button type="button" class="btn btn--secondary prints__enter" disabled title="Phase 6"><span>${esc(copy.ex.printsEnter)}</span></button></div>
</header>
<p class="prints__note">${tbc('30 prints with titles, years and stories, Q3. Neutral tone cards until then; never stand-in photos of people')}</p>
<ol class="prints__grid">${items.map(printItem).join('')}</ol>
</div>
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
  return `<section class="virtual section section--tight" id="virtual" data-theme="dark" data-ak-live-only aria-label="Virtual exhibition">
<div class="wrap">
<div class="virtual__card">
<p class="t-h2">${esc(copy.ex.virtualBefore)}</p>
<p class="label tnum">${esc(dateRange(String(ex['virtual-opens'] ?? '')))}</p>
<a class="link" href="#newsletter-ex">${esc(copy.ex.remindMe)} ${arrow()}</a>
${isTbc(String(ex['virtual-url'] ?? '')) ? `<p>${tbc('Exhibbit URL; "Walk the exhibition" appears from virtual-opens')}</p>` : ''}
</div>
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
    printsSection(),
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
    ` data-ak-status="${status(ex)}" style="--ak-accent:${esc(ex.accent ?? '#6E2B2B')}"`,
  );
}
