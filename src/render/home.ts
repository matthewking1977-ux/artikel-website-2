import { copy } from './copy';
import { arrow, chapterMark, chapterWord, frame, hourChips, hours, regCard } from './components';
import { em, esc, picture, refKey, imageSrc } from './util';
import { programmeCard, archiveList, saidOfUs, voiceSection, featuredExhibition } from './shared-sections';
import microtext from '../../content/stay-microtext.json';

function hero(): string {
  return `<section class="hero" id="top" data-theme="dark" aria-labelledby="hero-title">
<div class="hero__media">
${picture('story/story-01-eye-face', {
  alt: '',
  priority: true,
  className: 'hero__img',
  position: '55% 32%',
})}
<div class="vignette" aria-hidden="true"></div>
</div>
<div class="hero__content wrap">
<h1 class="hero__tagline t-display" id="hero-title">${em(copy.hero.tagline)}</h1>
<p class="hero__statement t-lead">${esc(copy.hero.statement)}</p>
</div>
<a class="hero__scroll label" href="#story"><span>${esc(copy.hero.scroll)}</span><span class="hero__scroll-line" aria-hidden="true"></span></a>
</section>`;
}

/** Crop per focal length (docs/04 §1): the visible share of the frame, as an area. */
const CROP: Record<string, number> = { '135 mm': 0.18, '85 mm': 0.3, '50 mm': 0.52, '24 mm': 1 };

function story(): string {
  const scene = 'story/story-06-scene-dawn'; // the Story keeps its own room (the depth map is drawn for it)
  const stops = copy.story.stops
    .map((s, i) => {
      const scale = (1 / Math.sqrt(CROP[s.focal])).toFixed(3);
      return `<li class="stop" data-ak-focal="${parseInt(s.focal)}" data-ak-aperture="${parseFloat(s.aperture.replace('f/', ''))}" data-ak-crop="${CROP[s.focal]}" data-ak-focus="${s.focus}">
<figure>
<div class="stop__frame" style="--crop:${scale}" data-focus="${s.focus}">
${picture(scene, { alt: '', sizes: '(min-width: 768px) 45vw, 100vw', className: 'stop__img' })}
<span class="stop__readout label tnum" aria-hidden="true">${esc(s.focal)}&nbsp;&nbsp;${esc(s.aperture)}</span>
</div>
<figcaption><span class="label stop__n"><span class="stop__n-k">${esc(copy.story.lensLabel)}</span><span class="stop__n-v tnum">${esc(s.focal)} · ${esc(s.aperture)}</span></span><span class="stop__line">${esc(s.line)}</span></figcaption>
</figure>
</li>`.replace('<li class="stop"', `<li class="stop" style="--i:${i}"`);
    })
    .join('');
  return `<section class="chapter chapter--story" id="story" data-theme="dark" aria-labelledby="story-title">
<div class="story__dark">
<div class="wrap">${chapterMark(copy.story.mark)}</div>
<p class="story__dark-line t-display">${esc(copy.story.dark)}</p>
</div>
<div class="wrap story__body">
<ol class="story__stops">${stops}</ol>
${chapterWord('story', copy.story.word, copy.story.def, copy.story.services)}
</div>
</section>`;
}

function image(): string {
  const frames = hours
    .map((h) => {
      const c = copy.image.hours[h.id];
      return `<li class="frame" data-ak-hour="${h.id}" data-ak-light-dir="${h.image.lightDir}" data-ak-readout="${esc(
        h.image.readout,
      )}" data-ak-time="${c.time}" data-ak-src="${imageSrc(refKey(h.image.src), 1920)}" data-ak-src-small="${imageSrc(
        refKey(h.image.src),
        1280,
      )}"${h.id === 'dawn' ? ' data-active' : ''}>
<figure>
<div class="frame__media">${picture(refKey(h.image.src), {
        alt: '',
        sizes: '(min-width: 1024px) 90vw, 100vw',
        className: 'frame__img',
      })}</div>
<figcaption class="frame__caption">
<p class="frame__time label tnum"><span class="frame__hour">${esc(h.label)}</span> · ${c.time}</p>
<p class="frame__line t-h2">${em(c.line)}</p>
<p class="frame__readout label tnum">${esc(h.image.readout)}</p>
</figcaption>
</figure>
</li>`;
    })
    .join('');
  return `<section class="chapter chapter--image" id="image" data-ak-module="image" data-theme="dark" aria-labelledby="image-title">
<div class="wrap">
<header class="chapter__head">${chapterMark(copy.image.mark)}${hourChips('image', 'Hour of the day')}</header>
<ol class="frames" data-ak-hour-panels>${frames}</ol>
${chapterWord('image', copy.image.word, copy.image.def, copy.image.services)}
<p class="vf-roll-line t-lead js-only" hidden data-ak-roll-line><em>${esc(copy.image.roll)}</em></p>
<button type="button" class="vf-save link js-only" hidden data-ak-save data-ak-sheet-tagline="${esc(copy.hero.tagline)}" data-ak-sheet-email="${esc(copy.footer.email)}" data-ak-sheet-phone="${esc(copy.footer.phone)}" data-ak-sheet-visit="${esc(copy.footer.visit)}" data-ak-sheet-site="artikeluae.com">${esc(copy.image.save)} ${arrow()}</button>
<p class="vf-hint label js-only" hidden data-ak-hint data-desktop="${esc(copy.image.hintDesktop)}" data-mobile="${esc(copy.image.hintMobile)}"></p>
</div>
</section>`;
}

function sound(): string {
  const plates = hours
    .map(
      (h) =>
        `<img class="plate__img" src="/assets/gen/plates/plate-${h.id}.webp" width="1200" height="1200" alt="" loading="lazy" decoding="async" data-ak-hour="${h.id}" data-ak-plate-mode="${h.sound.plateMode.join(
          ',',
        )}"${h.id === 'dawn' ? ' data-active' : ''}>`,
    )
    .join('');
  const tracks = hours
    .map(
      (
        h,
      ) => `<li role="none"><button type="button" class="track" role="radio" data-ak-hour="${h.id}" data-ak-audio="${h.sound.audio}" aria-checked="${
        h.id === 'dawn'
      }" tabindex="${h.id === 'dawn' ? 0 : -1}">
<span class="track__hour label">${esc(h.label)}</span>
<span class="track__title">${esc(h.sound.title)}</span>
<span class="track__mood">${esc(h.sound.mood)}</span>
<span class="track__spectrum" aria-hidden="true">${'<i></i>'.repeat(24)}</span>
</button></li>`,
    )
    .join('');
  return `<section class="chapter chapter--sound" id="sound" data-ak-module="sound" data-theme="dark" aria-labelledby="sound-title">
<div class="wrap sound__grid">
<div class="sound__plate">
<div class="plate" aria-hidden="true">${plates}<div class="plate__light"></div></div>
</div>
<div class="sound__side">
${chapterMark(copy.sound.mark)}
<h2 class="t-mega sound__word" id="sound-title">${esc(copy.sound.word)}</h2>
<p class="t-lead"><em>${esc(copy.sound.def)}</em></p>
<ul class="chapter-word__services label" aria-label="Services">${copy.sound.services.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
<div class="sound__switch">
<button type="button" class="dial js-only" data-ak-sound-toggle aria-pressed="false">
<span class="dial__knob" aria-hidden="true"><span class="dial__mark"></span></span>
<span class="dial__label label" data-on="${esc(copy.sound.on)}" data-off="${esc(copy.sound.off)}">${esc(
    copy.sound.off,
  )}</span>
</button>
<p class="sound__hint">${esc(copy.sound.hint)}</p>
</div>
<ol class="tracks" role="radiogroup" aria-label="Six tracks, one per hour" data-ak-hour-select="sound">${tracks}</ol>
</div>
</div>
</section>`;
}

function stay(): string {
  const textures = hours
    .map(
      (h) =>
        `<div class="stay__texture" data-ak-hour="${h.id}" data-ak-print-color="${h.stay.printColor}" data-ak-print-opacity="${
          h.stay.printOpacity
        }"${h.id === 'dawn' ? ' data-active' : ''}>${picture(refKey(h.stay.texture), {
          alt: '',
          sizes: '100vw',
          className: 'stay__texture-img',
        })}</div>`,
    )
    .join('');
  const lines = hours
    .map(
      (h) =>
        `<li class="stay__line" data-ak-hour="${h.id}"${h.id === 'dawn' ? ' data-active' : ''}><span class="label">${esc(
          h.label,
        )}</span><span class="stay__line-text t-h3">${esc(h.stay.line)}</span></li>`,
    )
    .join('');
  const micro = hours
    .map((h) => (microtext.lines as Record<string, string[]>)[h.id].map((l) => `<li>${esc(l)}</li>`).join(''))
    .join('');
  return `<section class="chapter chapter--stay" id="stay" data-ak-module="stay" data-theme="dark" aria-labelledby="stay-title" data-ak-close-label="${esc(copy.nav.close)}" data-ak-pinch-hint="${esc(copy.stay.pinchHint)}">
<div class="stay__pin">
<div class="stay__sticky">
<div class="stay__textures" aria-hidden="true">${textures}<div class="vignette"></div></div>
<div class="stay__stage wrap">
<div class="stay__top">${chapterMark(copy.stay.mark)}<p class="stay__hero t-display">${esc(copy.stay.hero)}</p></div>
<div class="stay__print" data-ak-print-root data-ak-cursor="loupe" tabindex="0" role="img" aria-label="${esc(copy.stay.aria)}">
<div class="print-tint" aria-hidden="true"></div><div class="print-tint" aria-hidden="true"></div>
<span class="stay__tap label only-coarse" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>${esc(copy.stay.instructionMobile)}</span>
</div>
<ul class="sr-only" aria-label="The words on the fingerprint">${micro}</ul>
<div class="stay__bottom">
<div class="stay__hours">
${hourChips('stay', 'Hour of the day')}
<ul class="stay__lines" data-ak-hour-panels>${lines}</ul>
</div>
<p class="stay__instruction label only-fine">${esc(copy.stay.instructionDesktop)}</p>
</div>
</div>
</div>
</div>
<div class="wrap stay__close">
${chapterWord('stay', copy.stay.word, copy.stay.def, copy.stay.services, `<p class="stay__close-line">${esc(copy.stay.close)}</p>`)}
</div>
</section>`;
}

function checkin(): string {
  // Static first: the door photo (licensed stock, Unsplash, Daniel Romero) with the leaves ajar over warm light, the title, then the card. With JS, on every screen size
  // (src/modules/checkin), the stage pins for the door scrub and the card rises into the opening.
  return `<section class="checkin" id="checkin" data-ak-module="checkin" data-theme="dark" aria-labelledby="checkin-title" tabindex="-1">
<div class="checkin__pin">
<div class="checkin__stage">
<div class="checkin__doors" aria-hidden="true">
<div class="checkin__scene">
<div class="checkin__photo"></div>
<div class="checkin__inside"></div>
<div class="leaf leaf--l"></div>
<div class="leaf leaf--r"></div>
<div class="checkin__spill"></div>
</div>
</div>
<header class="wrap checkin__head">
<h2 class="t-display" id="checkin-title">${esc(copy.checkin.title)}</h2>
<p class="t-lead">${esc(copy.checkin.intro)}</p>
</header>
</div>
<div class="checkin__spacer" aria-hidden="true"></div>
<div class="wrap checkin__card" data-ak-checkin-card>
${regCard('checkin')}
</div>
</div>
</section>`;
}

function practice(): string {
  const items = [
    ['story', copy.story],
    ['image', copy.image],
    ['sound', copy.sound],
    ['stay', copy.stay],
  ] as const;
  return `<section class="practice section" id="practice" data-theme="bone" aria-labelledby="practice-title">
<div class="wrap">
<h2 class="t-h2 practice__title" id="practice-title">${esc(copy.practice.title)}</h2>
<ol class="practice__grid">${items
    .map(
      ([id, c], i) => `<li class="practice__item">
<a class="practice__head" href="#${id}"><span class="label practice__n">0${i + 1}</span><span class="t-h2 practice__name">${esc(
        c.word,
      )}</span>${arrow()}</a>
<p class="practice__def"><em>${esc(c.def)}</em></p>
<ul class="practice__services">${c.services.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
</li>`,
    )
    .join('')}</ol>
<div class="practice__foot">
<p class="t-lead practice__statement">${esc(copy.hero.statement)}</p>
<p class="label practice__market">${esc(copy.practice.market)}</p>
</div>
</div>
</section>`;
}

function programme(): string {
  const ex = featuredExhibition();
  return `<section class="programme section" id="programme" data-theme="racing" style="--ak-accent:${esc(
    ex.accent ?? '#6E2B2B',
  )}" aria-labelledby="programme-title">
<div class="wrap programme__grid">
<div class="programme__intro">
<p class="label label--accent">${esc(copy.prog.label)}</p>
<h2 class="t-h2" id="programme-title">${esc(copy.prog.title)}</h2>
<p class="programme__body">${esc(copy.prog.body)}</p>
${archiveList()}
</div>
${programmeCard(ex)}
</div>
</section>`;
}

/**
 * Hero + Story as one pinned WebGL sequence (docs/04 §1, src/modules/story). The two sections stay
 * complete static layouts; the wrapper only carries what the shader needs. Anchors are fractions of
 * each image; pupil radii are fractions of the image width; the 4th value is the iris radius in pupil radii.
 */
function heroAndStory(): string {
  const gen = '/assets/gen/story';
  const data = {
    'data-ak-module': 'story',
    'data-ak-face': `${gen}/face-3200.webp`,
    'data-ak-face-small': imageSrc('story/story-01-eye-face', 1920),
    'data-ak-face-anchor': '0.55 0.32 0.0179 3.7', // Volodymyr Lymariev, Unsplash ugqI4poLV-g
    'data-ak-face-pos': '0.55 0.32',
    'data-ak-face-pos-phone': '0.57 0.32',
    'data-ak-macro-grade': '0.7 1 0.96 0.8 0',
    // one face per part of the day, by the hotel clock; ?face=amber|bw|petal|blue to force one
    // (src/ui/hero-face.ts). grade = how the iris close-up is recoloured to match that face.
    'data-ak-face-alts': JSON.stringify({
      amber: {
        src: '/assets/gen/story/face-3200.webp',
        small: imageSrc('story/story-01-eye-face', 1920),
        anchor: '0.55 0.32 0.0179 3.7',
        pos: '0.55 0.32',
        phone: '0.57 0.32',
        grade: '0.7 1 0.96 0.8 0',
      },
      blue: {
        src: imageSrc('alternates/story-alt-eye-face-blue', 2560),
        small: imageSrc('alternates/story-alt-eye-face-blue', 1920),
        anchor: '0.385 0.424 0.018 3',
        pos: '0.385 0.42',
        phone: '0.38 0.3',
        grade: '0.18 0.82 0.95 1.18 0',
      },
      bw: {
        src: imageSrc('alternates/story-alt-face-bw', 2560),
        small: imageSrc('alternates/story-alt-face-bw', 1920),
        anchor: '0.6488 0.5771 0.0141 3.8',
        pos: '0.65 0.58',
        phone: '0.65 0.5',
        grade: '0 1.02 1.02 1.02 0',
      },
      petal: {
        src: imageSrc('alternates/story-alt-face-petal', 2560),
        small: imageSrc('alternates/story-alt-face-petal', 1920),
        anchor: '0.6386 0.4198 0.0273 1.6',
        pos: '0.64 0.42',
        phone: '0.64 0.42',
        grade: '0.2 0.8 0.95 1.15 1.3',
      },
    }),
    'data-ak-macro': `${gen}/macro-4096.webp`,
    'data-ak-macro-small': `${gen}/macro-2048.webp`,
    'data-ak-macro-anchor': '0.502 0.3947 0.0815 3.45',
    'data-ak-golden': `${gen}/golden-1926.webp`,
    'data-ak-golden-anchor': '0.535 0.4373 0.0713',
    'data-ak-scene': imageSrc('story/story-06-scene-dawn', 2560),
    'data-ak-scene-depth': '/assets/gen/depth/dawn.png',
    'data-ak-scene-alt': `${gen}/btl-2560.webp`,
    'data-ak-scene-alt-depth': `${gen}/btl-depth.png`,
  };
  const attrs = Object.entries(data)
    .map(([k, v]) => `${k}="${esc(v)}"`)
    .join(' ');
  return `<div class="seq" ${attrs}>
<div class="seq__stage">
${hero()}
${story()}
</div>
</div>`;
}

/**
 * Sound invite (replaces the preloader, Matt's review 2026-11-30): a small note that offers
 * sound from the page itself. JS only, home only (the music lives here), shown until the visitor
 * answers it or turns sound on. Never plays anything by itself: the button is the gesture.
 */
function soundInvite(): string {
  return `<aside class="sound-invite js-only" data-ak-sound-invite hidden aria-label="${esc(copy.nav.sound)}">
<p class="sound-invite__text">${esc(copy.sound.hint)}</p>
<button type="button" class="sound-invite__on" data-ak-sound-toggle aria-pressed="false"><span class="sound-pill__bars" aria-hidden="true"><i></i><i></i></span><span data-on="${esc(copy.soundPill.on)}" data-off="${esc(copy.soundPill.on)}">${esc(copy.soundPill.on)}</span></button>
<button type="button" class="sound-invite__close" data-ak-sound-invite-close aria-label="${esc(copy.nav.close)}"><span aria-hidden="true">×</span></button>
</aside>`;
}

/** Single sections for the client showcase (showcase/*.html): each chapter on its own page. */
export const PIECES = {
  story: () => heroAndStory(),
  image: () => image(),
  sound: () => sound(),
  stay: () => stay(),
  checkin: () => checkin(),
} as const;
export type PieceName = keyof typeof PIECES;

export function renderHome(): string {
  const main = [
    heroAndStory(),
    image(),
    sound(),
    stay(),
    checkin(),
    practice(),
    programme(),
    voiceSection(),
    saidOfUs('home'),
  ].join('\n');
  return frame('home', main + soundInvite());
}
