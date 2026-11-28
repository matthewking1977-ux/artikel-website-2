# 02 · Architecture

## 1. The approach in one line

Build a **standalone prototype** in this repo (fast to iterate, deployable to Vercel for client review), written so that **Webflow can take over layout and content without rewriting the interactive modules**.

```
Prototype:   content/*.json ──render──▶ DOM (data-ak-*) ──▶ modules (vanilla TS)
Production:  Webflow CMS   ──────────▶ DOM (data-ak-*) ──▶ same modules, loaded as one JS bundle
```

### Why not build straight into Webflow?
The signature pieces (WebGL focus pull, Chladni particles, fingerprint loupe, print ring) are custom code anyway. Iterating on them inside the Webflow Designer is slow. The prototype gets the experience signed off first; then the port becomes a careful but mechanical job: rebuild the layout in Webflow, bind the CMS, add one `<script>` tag.

### Why not Webflow Code Components (DevLink / React)?
They're a valid route, but they render in Shadow DOM and each one runs in its own React root, so site classes don't apply and the components don't share state. That's awkward for our shared `hour` and `sound` state and for modules that need to read CMS collection lists. **Vanilla modules plus data attributes** is simpler and more robust here. We'll revisit this if the client team needs to place modules visually themselves.

## 2. Stack

| Concern | Choice | Notes |
|---|---|---|
| Build | Vite 6+, TypeScript, multi-page | `index.html`, `exhibition.html`, `about.html` |
| Scroll | Lenis + GSAP ScrollTrigger | `lerp: 0.08`; turn Lenis off when reduced motion is on |
| Animation | GSAP 3 (core, ScrollTrigger, SplitText, CustomEase) | All free. In production, Webflow hosts GSAP (Site settings → GSAP toggle), so **don't bundle GSAP in the production build**; mark it external. |
| WebGL | Raw WebGL2, or OGL (~8 KB) for convenience | One canvas per module, created lazily, paused when off screen |
| Audio | Web Audio API | One `AudioContext` created on the first user gesture; `AnalyserNode` feeds the Sound plate |
| Images | `sharp` script → AVIF/WebP/JPEG at 640/1280/1920/2560 | `<picture>` with `srcset`; LQIP blur placeholders |
| Video | MP4 (H.264) and WebM (VP9), `muted playsinline`, poster frame | Scroll-scrubbed sequences ship as **WebP frame sequences on canvas**, not scrubbed `<video>` (scrubbing video stutters on Safari) |
| YouTube | `lite-youtube-embed` facade | Loads the iframe only on click (performance and privacy) |
| Forms | Prototype: posts to a stub. Production: native Webflow forms | Field names match docs/08 |
| Hosting | Vercel previews (prototype); Webflow hosting (production) | In production the JS bundle is served from Vercel or jsDelivr and loaded in Webflow's footer custom code |

## 3. Folder layout

```
/brand                    ← fonts, logo SVGs, guidelines PDF (drop in by hand, Q1)
/content                  ← JSON that mirrors the Webflow CMS (docs/08)
/public/assets/ref        ← reference images, sorted by section (docs/09)
/public/assets/gen        ← Higgsfield outputs (docs/10)
/public/audio             ← hour tracks (placeholder until Q2 is answered)
/scripts
  images.mjs              ← responsive image pipeline
  fingerprint/            ← procedural fingerprint → SVG ridge paths
  depth/                  ← optional depth-map generation for the Story focus pull
  frames.mjs              ← video → WebP frame sequence (ffmpeg)
/src
  main.ts                 ← boot: Lenis, ScrollTrigger, stores, lazy module loader
  render/                 ← JSON → DOM (prototype only; Webflow replaces this layer)
  stores/hour.ts          ← shared hour state
  stores/sound.ts         ← shared sound state and audio engine
  modules/
    preloader/  nav/  cursor/
    story/      image/  sound/  stay/  checkin/
    voice-rail/ countdown/  darkroom/  loupe/  print-ring/
  styles/
    tokens.css  base.css  type.css  components/*.css  sections/*.css
index.html  exhibition.html  about.html
PROGRESS.md
```

## 4. The module contract

```ts
// src/modules/<name>/index.ts
export function init(root: HTMLElement): () => void   // returns destroy()
```

- Found by `document.querySelectorAll('[data-ak-module]')` and loaded with a dynamic `import()` when the root comes within 1 viewport of the screen.
- Reads content only from inside `root`: child elements and `data-ak-*` attributes.
- Must handle `prefers-reduced-motion` itself (usually by not initialising and leaving the static DOM).
- Must stop all rAF loops when off screen and on `visibilitychange`.
- Must not assume it's the only instance on the page (the loupe is used twice).

### Shared stores

```ts
// stores/hour.ts
type Hour = 'dawn' | 'morning' | 'midday' | 'golden' | 'dusk' | 'night';
export const HOURS: Hour[] = ['dawn','morning','midday','golden','dusk','night'];
export function getHour(): Hour;
export function setHour(h: Hour, source: 'init'|'image'|'sound'|'stay'|'user'): void;
// dispatches: document 'ak:hour' CustomEvent { hour, source }
// init: from current Asia/Dubai time:
//   05–07 dawn · 07–11 morning · 11–15 midday · 15–18 golden · 18–20 dusk · 20–05 night
```

```ts
// stores/sound.ts
export function isOn(): boolean;                  // from localStorage 'ak:sound', default false
export async function enable(): Promise<void>;    // must be called inside a user gesture
export function disable(): void;                  // 1.2 s fade out
export function playHour(h: Hour): void;          // 2.5 s equal-power crossfade
export function setDucked(d: boolean): void;      // -12 dB outside the Sound section
export function analyser(): AnalyserNode | null;
// dispatches: document 'ak:sound' CustomEvent { on }
```

### Data attribute vocabulary

| Attribute | On | Meaning |
|---|---|---|
| `data-ak-module="story"` | section root | module to initialise |
| `data-ak-hour="dawn"` | children of image/sound/stay | which hour this child belongs to |
| `data-ak-src`, `data-ak-src-mobile` | `<img>`/`<div>` | high-res source the module loads itself |
| `data-ak-focal="135"` | Story lens stops | focal length label |
| `data-ak-focus="0.82"` | Story lens stops | focus depth, 0 (near) to 1 (far) |
| `data-ak-light-dir="left / right / top"` | Image frames | the side the light comes from, for the hour wipe |
| `data-ak-audio="/audio/dawn"` | Sound tracks | base path; the module picks `.opus`/`.m4a` |
| `data-ak-print` | print items | marks a print; carries `data-ak-remaining`, `data-ak-edition`, `data-ak-year` |
| `data-ak-cursor="viewfinder / loupe / drag / open"` | any element | cursor state while hovered |

## 5. Performance

- Budget: LCP < 2.5 s (mid-range Android, 4G); CLS < 0.05; INP < 200 ms.
- Hero LCP = the eye still as a `<picture>` (AVIF, 1280 w on mobile, 2560 w on desktop), `fetchpriority="high"`. WebGL takes over *after* LCP.
- Device-pixel ratio is capped at 2 for every canvas, and at 1.5 when `navigator.hardwareConcurrency <= 4`.
- Frame sequences: at most 90 frames; 1600 w desktop / 900 w mobile; WebP q70; decoded progressively, nearest-first.
- Particle counts: Sound plate 30k desktop / 8k mobile; if FPS drops below 45 for 1 s, halve it.

## 6. Accessibility and quiet modes

| Situation | Behaviour |
|---|---|
| `prefers-reduced-motion` | No Lenis, no pinning. Each chapter becomes a well-composed static block: Story shows the eye, then the four lens stops as stills with captions; Image is a 6-frame strip with an hour selector; Sound keeps the toggle and the hour chips but the plate shows a still; Stay shows the print with the loupe (user-driven) and the hours as a selector. |
| JS off | Everything is readable; forms post to Webflow; images load. |
| Keyboard | Sound toggle is a `<button aria-pressed>`. Hour chips are a radio group. The loupe can be toggled with `L` on a focused print and moved with the arrow keys. The print ring is keyboard-driven (spec in docs/05). "Skip the experience" is the first focusable element. |
| Screen readers | Chapters are `<section aria-labelledby>`. The fingerprint has `role="img"` with an `aria-label` and a visually hidden `<ul>` of the microtext lines. |

## 7. The Webflow port (phase 9)

1. Create the Webflow site (CMS plan). Rebuild the global styles from `tokens.css` as Webflow **Variables** (colour, type, spacing).
2. Build the pages in the Designer using the **same class names and data attributes** as the prototype. The Webflow MCP can do much of this from Claude Code.
3. Create the CMS collections in docs/08, import the JSON (convert to CSV) and bind the template page.
4. Site settings → turn on GSAP with ScrollTrigger, SplitText and CustomEase.
5. Footer custom code: `<script type="module" src="https://<host>/ak.[hash].js"></script>` plus the CSS for module internals. Keep inline custom code tiny: Webflow allows 50,000 characters per embed, but don't go near it.
6. Forms: rename the fields to match docs/08; notification to contact@artikeluae.com.
7. Swap the `render/` layer for nothing: the CMS now renders the DOM.
8. QA again against section 5 and section 6. Move DNS for artikeluae.com last.
