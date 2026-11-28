import { copy } from './copy';
import { arrow, frame, regCard, external } from './components';
import { em, esc, picture, tbc, tone } from './util';
import { featuredExhibition, exTitle, exhibitionUrl, saidOfUs } from './shared-sections';

function hero(): string {
  const loop = ['stay/stay-06-night-silk', 'stay/stay-05-dusk-suede', 'stay/stay-04-golden-brass']
    .map(
      (k, i) =>
        `<div class="about-hero__layer" style="--i:${i}">${picture(k, { alt: '', sizes: '100vw', eager: i === 0 })}</div>`,
    )
    .join('');
  return `<section class="about-hero" id="top" data-theme="dark" aria-labelledby="about-title">
<div class="about-hero__bg" aria-hidden="true">${loop}<div class="vignette"></div></div>
<div class="wrap about-hero__content">
<h1 class="t-display" id="about-title">${em(copy.about.hero)}</h1>
<p class="t-lead">${esc(copy.hero.statement)}</p>
</div>
</section>`;
}

function leadership(): string {
  const a = copy.about;
  return `<section class="leadership section" id="leadership" data-theme="bone" aria-labelledby="leadership-title">
<div class="wrap leadership__grid">
<div class="leadership__portrait">${tone('portrait of Marc Cox, Q10', { ratio: '4/5', tone: 1 })}</div>
<div class="leadership__text">
<p class="label label--accent">${esc(a.leadershipLabel)}</p>
<h2 class="t-h2" id="leadership-title">${esc(a.leaderName)}</h2>
<p class="label">${esc(a.leaderRole)}</p>
<p class="t-lead leadership__exp">${esc(a.experience)}</p>
<p>${tbc('bio, Q10')}</p>
</div>
</div>
</section>`;
}

function practice(): string {
  const items = [copy.story, copy.image, copy.sound, copy.stay];
  return `<section class="about-practice section" data-theme="bone" aria-labelledby="about-practice-title">
<div class="wrap">
<h2 class="label label--accent" id="about-practice-title">${esc(copy.about.practiceLabel)}</h2>
<ol class="about-practice__list">${items
    .map(
      (c, i) =>
        `<li><a href="/#${c.word.toLowerCase()}"><span class="label">0${i + 1}</span><span class="t-h2">${esc(c.word)}</span><span class="about-practice__def"><em>${esc(
          c.def,
        )}</em></span>${arrow()}</a></li>`,
    )
    .join('')}</ol>
</div>
</section>`;
}

function programmeVoice(): string {
  const ex = featuredExhibition();
  return `<section class="about-pv section" data-theme="racing" aria-label="${esc(copy.prog.label)} and ${esc(copy.voice.label)}">
<div class="wrap about-pv__grid">
<div class="about-pv__col">
<p class="label label--accent-lift">${esc(copy.prog.label)}</p>
<p class="t-lead">${esc(copy.about.programme)}</p>
<a class="about-pv__ex" href="${exhibitionUrl(ex)}">${exTitle(ex, 'span', 't-h2')}<span class="link">${esc(copy.prog.cta1)} ${arrow()}</span></a>
</div>
<div class="about-pv__col">
<p class="label label--accent-lift">${esc(copy.voice.label)}</p>
<p class="t-lead">${esc(copy.about.voice)}</p>
<ul class="about-pv__links">
<li><a class="link" href="/#voice">${esc(copy.voice.title)} ${arrow()}</a></li>
<li><a class="link" href="#">${esc(copy.voice.table)} ${arrow()}</a> ${tbc('URL')}</li>
<li><a class="link" href="#">${esc(copy.voice.books)} ${arrow()}</a> ${tbc('URL')}</li>
</ul>
</div>
</div>
</section>`;
}

function contact(): string {
  const f = copy.footer;
  return `<section class="contact-sec section" id="contact" data-theme="racing" aria-labelledby="contact-title" tabindex="-1">
<div class="wrap contact-sec__grid">
<div class="contact-sec__text">
<p class="label label--accent-lift">${esc(copy.about.contactLabel)}</p>
<h2 class="t-h2" id="contact-title">${esc(copy.contact.line)}</h2>
<p class="contact-sec__email t-display"><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></p>
<button type="button" class="link js-only" data-ak-copy="${esc(f.email)}" data-copied="${esc(copy.about.copied)}">${esc(copy.about.copy)}</button>
<ul class="contact-sec__details">
<li><a class="link" href="${f.phoneHref}">${esc(f.phone)}</a></li>
<li><address>Level 41, Emirates Towers, Sheikh Zayed Road, Dubai</address></li>
<li>${f.follow.map((s) => `<a class="link" href="#" target="_blank" rel="noopener">${esc(s)}${external()}</a>`).join(' · ')} ${tbc('Q14')}</li>
</ul>
</div>
${regCard('contact')}
</div>
</section>`;
}

export function renderAbout(): string {
  return frame(
    'about',
    [hero(), leadership(), practice(), programmeVoice(), saidOfUs('about'), contact()].join('\n'),
  );
}
