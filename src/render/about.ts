import { copy } from './copy';
import { arrow, frame, regCard, external } from './components';
import { em, esc, picture, tbc, tone } from './util';
import team from '../../content/team.json';
import { featuredExhibition, exTitle, exhibitionUrl, saidOfUs } from './shared-sections';

function hero(): string {
  const loop = ['stay/stay-06-night-silk', 'stay/stay-05-dusk-suede', 'stay/stay-04-golden-brass']
    .map(
      (k, i) =>
        `<div class="about-hero__layer" style="--i:${i}">${
          // a 25% texture behind a vignette: a smaller rendition is plenty, and only the first is urgent
          picture(k, {
            alt: '',
            sizes: '60vw',
            eager: i === 0,
            extra: i ? { fetchpriority: 'low' } : undefined,
          })
        }</div>`,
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
<div class="leadership__portrait" data-ak-reveal="image">${tone('portrait of Marc Cox, Q10', { ratio: '4/5', tone: 1 })}</div>
<div class="leadership__text" data-ak-reveal style="--d:0.15s">
<p class="label label--accent">${esc(a.leadershipLabel)}</p>
<h2 class="t-h2" id="leadership-title">${esc(a.leaderName)}</h2>
<p class="label">${esc(a.leaderRole)}</p>
<p class="t-lead leadership__exp">${esc(a.experience)}</p>
<p>${tbc('bio, Q10')}</p>
</div>
</div>
</section>`;
}

type Person = {
  name: string;
  role: string;
  portrait?: string;
  bio?: string;
  order?: number;
  linkedin?: string;
};

/** The team (docs/06 §3, docs/08 §7): optional, and left out entirely while the collection is empty. */
function teamSection(): string {
  const people = (team as Person[]).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!people.length) return '';
  return `<section class="team section" id="team" data-theme="bone" aria-labelledby="team-title">
<div class="wrap">
<h2 class="label label--accent" id="team-title">${esc(copy.about.teamLabel)}</h2>
<ul class="team__grid">${people
    .map(
      (p, i) => `<li class="team__person" data-ak-reveal style="--d:${(i % 4) * 0.08}s">
${p.portrait ? `<img src="${esc(p.portrait)}" alt="" loading="lazy" width="480" height="600">` : tone(`portrait of ${p.name}`, { ratio: '4/5', tone: i % 3 })}
<h3 class="t-h3">${esc(p.name)}</h3>
<p class="label">${esc(p.role)}</p>
${p.bio ? `<p>${esc(p.bio)}</p>` : ''}
${p.linkedin ? `<a class="link" href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn${external()}</a>` : ''}
</li>`,
    )
    .join('')}</ul>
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
        `<li data-ak-reveal style="--d:${i * 0.08}s"><a href="/#${c.word.toLowerCase()}"><span class="label">0${i + 1}</span><span class="t-h2">${esc(c.word)}</span><span class="about-practice__def"><em>${esc(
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
<div class="about-pv__col" data-ak-reveal>
<p class="label label--accent-lift">${esc(copy.prog.label)}</p>
<p class="t-lead">${esc(copy.about.programme)}</p>
<a class="about-pv__ex" href="${exhibitionUrl(ex)}">${exTitle(ex, 'span', 't-h2')}<span class="link">${esc(copy.prog.cta1)} ${arrow()}</span></a>
</div>
<div class="about-pv__col" data-ak-reveal style="--d:0.12s">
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
<div class="contact-sec__text" data-ak-reveal>
<p class="label label--accent-lift">${esc(copy.about.contactLabel)}</p>
<h2 class="t-h2" id="contact-title">${esc(copy.contact.line)}</h2>
<p class="contact-sec__email t-display"><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></p>
<button type="button" class="link js-only" data-ak-copy="${esc(f.email)}" data-copied="${esc(copy.about.copied)}" aria-live="polite">${esc(copy.about.copy)}</button>
<ul class="contact-sec__details">
<li><a class="link" href="${f.phoneHref}">${esc(f.phone)}</a></li>
<li><address>Level 41, Emirates Towers, Sheikh Zayed Road, Dubai</address></li>
<li class="contact-sec__social">${f.follow.map((s) => `<a class="link" href="${esc(s.href)}" target="_blank" rel="noopener">${esc(s.label)}${external()}</a>`).join(' · ')}</li>
</ul>
</div>
${regCard('contact')}
</div>
</section>`;
}

export function renderAbout(): string {
  return frame(
    'about',
    [hero(), leadership(), teamSection(), practice(), programmeVoice(), saidOfUs('about'), contact()].join(
      '\n',
    ),
  );
}
