import { copy } from './copy';
import { wordmark, colon } from './brand';
import hoursData from '../../content/hours.json';
import { attrs, em, esc } from './util';

export type Hour = 'dawn' | 'morning' | 'midday' | 'golden' | 'dusk' | 'night';
export type HourData = (typeof hoursData.hours)[number] & { id: Hour };
export const hours = hoursData.hours as HourData[];

export type PageName = 'home' | 'exhibition' | 'about';

/** SVG sprite with the logo artwork, inlined once per page. Colour follows currentColor. */
export function sprite(): string {
  return `<svg class="sprite" aria-hidden="true" focusable="false" width="0" height="0">
<symbol id="ak-wordmark" viewBox="${wordmark.viewBox}"><path fill="currentColor" fill-rule="evenodd" d="${wordmark.d}"/></symbol>
<symbol id="ak-colon" viewBox="${colon.viewBox}"><path fill="currentColor" fill-rule="evenodd" d="${colon.d}"/></symbol>
<symbol id="ak-arrow" viewBox="0 0 16 10"><path d="M0 5h14M10 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.1"/></symbol>
<symbol id="ak-external" viewBox="0 0 10 10"><path d="M2 8 8 2M3.5 2H8v4.5" fill="none" stroke="currentColor" stroke-width="1.1"/></symbol>
</svg>`;
}

/** The wordmark. Never retyped in a font (style guide p.2). */
export function logo(className = '', label?: string): string {
  const [w, h] = wordmark.viewBox.split(' ').slice(2).map(Number);
  return `<svg class="wordmark ${esc(className)}" viewBox="0 0 ${w} ${h}" ${
    label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'
  }><use href="#ak-wordmark" x="0" y="0" width="${w}" height="${h}" transform="translate(0 0)"/></svg>`;
}

export function arrow(): string {
  return `<svg class="icon icon--arrow" aria-hidden="true"><use href="#ak-arrow"/></svg>`;
}
export function external(): string {
  return `<svg class="icon icon--ext" aria-hidden="true"><use href="#ak-external"/></svg><span class="sr-only"> (opens in a new tab)</span>`;
}

/** Small sun-position glyph for the hour chips: a horizon arc with the sun placed per hour. */
const SUN_ANGLE: Record<Hour, number> = {
  dawn: 172,
  morning: 135,
  midday: 90,
  golden: 40,
  dusk: 8,
  night: -30,
};
export function sunGlyph(h: Hour): string {
  const a = (SUN_ANGLE[h] * Math.PI) / 180;
  const cx = 9 + Math.cos(a) * 7;
  const cy = 10 - Math.sin(a) * 7;
  return `<svg class="sun" viewBox="0 0 18 12" aria-hidden="true"><path d="M1 10h16" stroke="currentColor" stroke-width=".8"/><path d="M2 10a7 7 0 0 1 14 0" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1 1.6" opacity=".6"/><circle cx="${cx.toFixed(
    2,
  )}" cy="${cy.toFixed(2)}" r="1.7" fill="currentColor"${h === 'night' ? ' opacity=".5"' : ''}/></svg>`;
}

/** Hour chips (docs/03 §6): a radio group. Works with the `hours` module and the hour store. */
export function hourChips(name: string, label: string, active: Hour = 'dawn'): string {
  return `<div class="chips js-only" role="radiogroup" aria-label="${esc(label)}" data-ak-hour-select="${esc(name)}">
${hours
  .map(
    (h) =>
      `<button type="button" class="chip" role="radio" data-ak-hour="${h.id}" aria-checked="${
        h.id === active
      }" tabindex="${h.id === active ? 0 : -1}">${sunGlyph(h.id)}<span>${esc(h.label)}</span></button>`,
  )
  .join('')}
</div>`;
}

export function chapterMark(text: string): string {
  return `<p class="chapter-mark label">${esc(text)}</p>`;
}

/** Chapter close: the word in --t-mega, the client's one-liner, the services. */
export function chapterWord(
  id: string,
  word: string,
  def: string,
  services: readonly string[],
  extra = '',
): string {
  return `<div class="chapter-word">
<h2 class="chapter-word__word t-mega" id="${esc(id)}-title">${esc(word)}</h2>
<div class="chapter-word__meta">
<p class="chapter-word__def t-lead"><em>${esc(def)}</em></p>
<ul class="chapter-word__services label" aria-label="Services">${services.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
${extra}
</div>
</div>`;
}

export function clock(className = ''): string {
  return `<span class="clock js-only ${esc(className)}" data-ak-clock><span class="sr-only">Hotel time in Dubai: </span><time class="clock__time">--:--</time><span class="clock__sep" aria-hidden="true"> · </span><span class="clock__hour">&nbsp;</span></span>`;
}

export function soundPill(): string {
  return `<button type="button" class="sound-pill js-only" data-ak-sound-toggle aria-pressed="false">
<span class="sound-pill__bars" aria-hidden="true"><i></i><i></i></span>
<span class="sound-pill__label" data-on="${esc(copy.soundPill.on)}" data-off="${esc(copy.soundPill.off)}">${esc(
    copy.soundPill.off,
  )}</span></button>`;
}

const chapters = [
  ['story', copy.nav.story],
  ['image', copy.nav.image],
  ['sound', copy.nav.sound],
  ['stay', copy.nav.stay],
] as const;

export function nav(page: PageName): string {
  const home = page === 'home' ? '' : '/';
  const checkinHref = page === 'about' ? '#contact' : `${home}#checkin`;
  const pageLinks = `<li><a href="/exhibition.html"${page === 'exhibition' ? ' aria-current="page"' : ''}>${esc(
    copy.nav.programme,
  )}</a></li><li><a href="/about.html"${page === 'about' ? ' aria-current="page"' : ''}>${esc(copy.nav.about)}</a></li>`;
  const chapterLinks = chapters
    .map(([id, label]) => `<li><a href="${home}#${id}" data-ak-nav="${id}">${esc(label)}</a></li>`)
    .join('');
  return `<a class="skip-link" href="${page === 'home' ? '#checkin' : '#main'}">${esc(copy.nav.skip)}</a>
<header class="nav" data-ak-module="nav" data-theme="dark">
<a class="nav__brand" href="/" aria-label="artikel: home">${logo('nav__logo')}</a>
<nav class="nav__links" aria-label="Main">
<ul class="nav__chapters">${chapterLinks}</ul>
<ul class="nav__pages">${pageLinks}</ul>
</nav>
<div class="nav__tools">
${clock('nav__clock')}
${soundPill()}
<a class="btn btn--outline btn--sm nav__checkin" href="${checkinHref}">${esc(copy.nav.checkin)}</a>
<button type="button" class="nav__menu-btn js-only" aria-expanded="false" aria-controls="menu"><span class="nav__menu-icon" aria-hidden="true"></span><span class="nav__menu-label" data-open="${esc(
    copy.nav.menu,
  )}" data-close="${esc(copy.nav.close)}">${esc(copy.nav.menu)}</span></button>
</div>
</header>
<div class="menu" id="menu" data-theme="racing" hidden>
<nav aria-label="Menu" class="menu__inner">
<ol class="menu__chapters">${chapters
    .map(
      ([id, label], i) =>
        `<li><a href="${home}#${id}"><span class="label">0${i + 1}</span><span class="menu__word">${esc(label)}</span></a></li>`,
    )
    .join('')}</ol>
<ul class="menu__pages">${pageLinks}<li><a href="${checkinHref}">${esc(copy.nav.checkin)}</a></li></ul>
<div class="menu__foot">${clock()}${soundPill()}</div>
</nav>
</div>`;
}

/** Text field for the card forms. `n` is the printed field number. */
type FieldOpts = {
  form: string;
  n?: number;
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  autocomplete?: string;
  textarea?: boolean;
};
export function field(o: FieldOpts): string {
  const id = `${o.form}-${o.name}`;
  const control = o.textarea
    ? `<textarea id="${id}" name="${esc(o.name)}" rows="3"${attrs({ required: o.required })}></textarea>`
    : `<input id="${id}" name="${esc(o.name)}" type="${o.type ?? 'text'}"${attrs({
        required: o.required,
        autocomplete: o.autocomplete,
        inputmode: o.type === 'tel' ? 'tel' : undefined,
      })}>`;
  return `<div class="field${o.textarea ? ' field--wide' : ''}">
${o.n ? `<span class="field__no" aria-hidden="true">${String(o.n).padStart(2, '0')}</span>` : ''}
<label class="field__label label" for="${id}">${esc(o.label)}${o.required ? '<span class="field__req" aria-hidden="true"> *</span>' : ''}</label>
${control}
<p class="field__error" id="${id}-error" data-ak-error hidden></p>
</div>`;
}

type ChoiceOpts = {
  form: string;
  n?: number;
  name: string;
  legend: string;
  options: readonly string[];
  type: 'checkbox' | 'radio';
};
export function choices(o: ChoiceOpts): string {
  return `<fieldset class="field field--wide field--choices">
${o.n ? `<span class="field__no" aria-hidden="true">${String(o.n).padStart(2, '0')}</span>` : ''}
<legend class="field__label label">${esc(o.legend)}</legend>
<div class="choices">${o.options
    .map(
      (opt, i) =>
        `<label class="choice"><input type="${o.type}" name="${esc(o.name)}" value="${esc(opt)}" id="${o.form}-${o.name.replace(
          /\W/g,
          '',
        )}-${i}"><span>${esc(opt)}</span></label>`,
    )
    .join('')}</div>
</fieldset>`;
}

export function consent(form: string, name: string, label: string, n?: number): string {
  return `<div class="field field--wide field--consent">
${n ? `<span class="field__no" aria-hidden="true">${String(n).padStart(2, '0')}</span>` : ''}
<label class="choice choice--consent"><input type="checkbox" name="${esc(name)}" value="yes" id="${form}-${name}"><span>${em(
    label,
  )}</span></label>
</div>`;
}

export function privacyNote(): string {
  return `<p class="form-privacy label"><a class="link" href="#privacy">${esc(copy.form.privacy)}</a></p>`;
}

/** The registration card (docs/04 §5). Webflow form name: check-in. */
export function regCard(idPrefix = 'checkin'): string {
  const f = copy.form.checkinFields;
  const form = idPrefix;
  return `<div class="regcard" data-ak-regcard>
<div class="regcard__inner">
<form class="regcard__front" name="check-in" data-name="check-in" method="post" action="/api/forms/check-in" data-ak-form novalidate>
<header class="regcard__head">
${logo('regcard__logo', 'artikel:')}
<div>
<h3 class="regcard__title">${esc(copy.checkin.cardTitle)}</h3>
<p class="regcard__no label">No. 2027-<span data-ak-regno>____</span></p>
</div>
</header>
<div class="regcard__fields">
${field({ form, n: 1, name: 'name', label: f.name, required: true, autocomplete: 'name' })}
${field({ form, n: 2, name: 'property', label: f.property, required: true, autocomplete: 'organization' })}
${field({ form, n: 3, name: 'role', label: f.role, autocomplete: 'organization-title' })}
${field({ form, n: 4, name: 'email', label: f.email, type: 'email', required: true, autocomplete: 'email' })}
${field({ form, n: 5, name: 'phone', label: f.phone, type: 'tel', autocomplete: 'tel' })}
${choices({ form, n: 6, name: 'services[]', legend: f.services, options: f.servicesOptions, type: 'checkbox' })}
${choices({ form, n: 7, name: 'timing', legend: f.timing, options: f.timingOptions, type: 'radio' })}
${field({ form, n: 8, name: 'message', label: f.message, textarea: true })}
${consent(form, 'consent_artikel', copy.form.consent, 9)}
</div>
<button type="submit" class="btn btn--primary btn--block"><span>${esc(copy.checkin.submit)}</span></button>
${privacyNote()}
</form>
<div class="regcard__back keycard" data-ak-form-success tabindex="-1" hidden>
<div class="keycard__chip" aria-hidden="true"></div>
${logo('keycard__logo')}
<p class="keycard__msg t-h3" role="status">${esc(copy.checkin.success)}</p>
<p class="keycard__no label">No. 2027-<span data-ak-regno>____</span></p>
</div>
</div>
</div>`;
}

/** Newsletter form. `theH` adds the second, separate consent (exhibition page only). */
export function newsletter(o: {
  id: string;
  name: 'newsletter' | 'newsletter-exhibition';
  theH?: boolean;
  tone?: 'dark' | 'light';
}): string {
  return `<form class="news-form" name="${o.name}" data-name="${o.name}" method="post" action="/api/forms/${o.name}" data-ak-form novalidate>
${field({ form: o.id, name: 'email', label: copy.form.checkinFields.email, type: 'email', required: true, autocomplete: 'email' })}
<div class="news-form__consents">
${consent(o.id, 'consent_artikel', copy.form.consent)}
${o.theH ? consent(o.id, 'consent_theh', copy.form.consentTheH) : ''}
</div>
<div class="news-form__actions"><button type="submit" class="btn ${o.tone === 'light' ? 'btn--primary' : 'btn--primary'}"><span>${esc(
    copy.footer.subscribe,
  )}</span></button>${privacyNote()}</div>
<p class="form-success t-lead" data-ak-form-success tabindex="-1" role="status" hidden><span class="tbc">[TBC: newsletter thank-you line]</span></p>
</form>`;
}

export function footer(page: PageName): string {
  const f = copy.footer;
  const exRow =
    page === 'exhibition'
      ? `<ul class="footer__ex label"><li>${esc(copy.ex.presentedBy)} <span class="tbc">[TBC: presenter]</span></li><li><a class="link" href="#visit">${esc(
          copy.ex.faqs,
        )}</a></li><li><a class="link" href="#terms">${esc(copy.ex.terms)}</a></li><li><a class="link" href="#privacy">${esc(
          copy.ex.privacy,
        )}</a></li><li><a class="link" href="${esc(copy.footer.follow.find((f) => f.label === 'Instagram')?.href ?? '#')}" target="_blank" rel="noopener">${esc(copy.ex.instagram)}</a></li></ul>`
      : '';
  return `<footer class="footer" data-theme="racing" id="footer">
<div class="footer__inner wrap">
<a class="footer__brand" href="/" aria-label="artikel: home">${logo('footer__logo')}</a>
<div class="footer__cols">
<div class="footer__col"><h2 class="label footer__head">${esc(f.cols.visit)}</h2><address>${esc(f.visit)}</address></div>
<div class="footer__col"><h2 class="label footer__head">${esc(f.cols.talk)}</h2><p><a class="link" href="mailto:${esc(
    f.email,
  )}">${esc(f.email)}</a></p><p><a class="link" href="${f.phoneHref}">${esc(f.phone)}</a></p></div>
<div class="footer__col"><h2 class="label footer__head">${esc(f.cols.follow)}</h2><ul>${f.follow
    .map(
      (s) =>
        `<li><a class="link" href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.label)}${external()}</a></li>`,
    )
    .join('')}</ul></div>
${
  page === 'exhibition'
    ? ''
    : `<div class="footer__col footer__col--news" id="newsletter"><h2 class="label footer__head">${esc(f.cols.newsletter)}</h2>
<p class="footer__news-title t-h3">${esc(f.newsTitle)}</p><p class="footer__news-body">${esc(f.newsBody)}</p>
${newsletter({ id: 'news-footer', name: 'newsletter' })}</div>`
}
</div>
${exRow}
<div class="footer__bottom label">
<p>${esc(f.legal)}</p>
<ul><li><a class="link" href="#privacy" id="privacy">${esc(f.privacy)}</a></li><li><a class="link" href="#terms" id="terms">${esc(
    f.terms,
  )}</a></li></ul>
${clock('footer__clock')}
</div>
</div>
</footer>`;
}

/** Shared page frame. */
export function frame(page: PageName, main: string, bodyAttrs = ''): string {
  return `<body class="page page--${page}"${bodyAttrs}>
${sprite()}
${nav(page)}
<main id="main" tabindex="-1">
${main}
</main>
${footer(page)}
<div class="grain" aria-hidden="true"></div>
</body>`;
}

export { esc, em };
