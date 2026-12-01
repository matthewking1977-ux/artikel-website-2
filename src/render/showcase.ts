/**
 * Client showcase: each home-page chapter on a page of its own, with no site nav or footer.
 * A thin bar links the pieces; an end card leads to the next one. The sections themselves are
 * exactly the home page's markup, so every module runs unchanged.
 */
import { copy } from './copy';
import { esc } from './util';
import { logo, sprite } from './components';
import { PIECES, type PieceName } from './home';

const ORDER: { name: PieceName; label: string; mark: string }[] = [
  { name: 'story', label: copy.nav.story, mark: '01' },
  { name: 'image', label: copy.nav.image, mark: '02' },
  { name: 'sound', label: copy.nav.sound, mark: '03' },
  { name: 'stay', label: copy.nav.stay, mark: '04' },
  { name: 'checkin', label: copy.nav.checkin, mark: '05' },
];

function bar(current: string): string {
  const links = ORDER.map(
    (p) =>
      `<li><a href="/showcase/${p.name}"${p.name === current ? ' aria-current="page"' : ''}><span class="showcase-bar__n">${p.mark}</span> ${esc(p.label)}</a></li>`,
  ).join('');
  return `<header class="showcase-bar" data-theme="dark">
<a class="showcase-bar__logo" href="/showcase/">${logo('', 'artikel:')}</a>
<nav aria-label="Sections"><ul>${links}</ul></nav>
</header>`;
}

function endCard(i: number): string {
  const next = ORDER[i + 1];
  if (!next)
    return `<section class="showcase-end" data-theme="dark"><a class="showcase-end__link" href="/showcase/">${esc(copy.nav.story)} · ${esc(copy.nav.image)} · ${esc(copy.nav.sound)} · ${esc(copy.nav.stay)} · ${esc(copy.nav.checkin)}</a></section>`;
  return `<section class="showcase-end" data-theme="dark"><a class="showcase-end__link" href="/showcase/${next.name}"><span class="showcase-bar__n">${next.mark}</span> ${esc(next.label)} <span aria-hidden="true">→</span></a></section>`;
}

function index(): string {
  const items = ORDER.map(
    (p) =>
      `<li><a href="/showcase/${p.name}"><span class="showcase-bar__n">${p.mark}</span><span class="showcase-index__name">${esc(p.label)}</span></a></li>`,
  ).join('');
  return `<body class="page page--home page--showcase">
${sprite()}
<main id="main" class="showcase-index">
${logo('showcase-index__logo', 'artikel:')}
<ul class="showcase-index__list">${items}</ul>
</main>
<div class="grain" aria-hidden="true"></div>
</body>`;
}

export function renderShowcase(name: string): string {
  if (name === 'index') return index();
  const i = ORDER.findIndex((p) => p.name === name);
  if (i < 0) throw new Error(`Unknown showcase piece "${name}"`);
  return `<body class="page page--home page--showcase page--piece-${name}">
${sprite()}
${bar(name)}
<main id="main" tabindex="-1">
${PIECES[name as PieceName]()}
${endCard(i)}
</main>
<div class="grain" aria-hidden="true"></div>
</body>`;
}
