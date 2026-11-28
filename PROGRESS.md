# PROGRESS

## Phase 0 · Scaffold, design system, static pages: done (28 Nov 2026), waiting for review

### Run it

```bash
npm install
npm run images      # ~15 min the first time (AVIF is slow); incremental afterwards
npm run dev         # http://localhost:5173  ·  /exhibition.html  ·  /about.html
```

Fonts (`npm run fonts`, needs `pip install fonttools brotli`), the logo sprite (`npm run brand`) and the still Sound plates (`npm run plates`) are already generated and committed.

### Done

- **Scaffold** exactly as docs/02 §3: Vite multi-page (index, exhibition, about), TypeScript (strict), GSAP + ScrollTrigger, Lenis (off under reduced motion), ESLint + Prettier, npm scripts from CLAUDE.md. `npm run lint`, `npm run typecheck` and `npm run build` all pass.
- **Brand pack (Q1 answered by the Drive download)** is in `/brand`: fonts, logo SVG/PDF/PNG, licences, style guide. Web fonts are pinned to the axes the style guide uses (Noto Serif Display Light/Light Italic; Archivo at SemiExpanded width, Regular/Medium) and subset to Latin: 96 KB for all four. The wordmark is the supplied artwork, inlined once per page as an SVG sprite and coloured with `currentColor` (bone, racing green; never retyped).
- **Image pipeline** `scripts/images.mjs` (sharp): AVIF / WebP / JPEG at 640 / 1280 / 1920 / 2560 plus a 24 px LQIP and a dominant colour, into `public/assets/img`, manifest in `src/render/images.json`. 34 images processed; the 7 in `_hold-licence-check` are skipped.
- **Tokens** `src/styles/tokens.css` from docs/03 and the style guide: colour (brand + derived), surfaces via `data-theme` (dark, racing, accent, bone), type scale, layout, motion tokens, metric-matched fallback fonts for low CLS.
- **Render layer** `src/render/`: a Vite plugin turns `/content/*.json` plus the copy deck (`src/render/copy.ts`, transcribed from docs/07 with source tags) into complete static HTML at dev and build time. Pages work with **JS off**. Modules only ever read the DOM (`data-ak-*`), so Webflow can replace this layer.
- **All three pages**, every section from docs/04–06 in order, using the reduced-motion layouts for the pinned chapters:
  - Home: hero · Story (black band, four lens stops as stills with focal lengths and captions, chapter word) · Image (2×3 grid; with JS the hour chips bring one frame up into a large view) · Sound (still Chladni plate per hour, brass dial, six tracks) · Stay (texture per hour with the explicit print colour pairs, placeholder print, hidden microtext list) · Ready to check in? (placeholder doors + registration card) · The practice · The Programme · The Voice · Said of us · footer.
  - Exhibition: darkroom hero (static) with contact strip and grease-pencil box · countdown · the story · quote band · the week (4 event cards, UTM on Platinumlist links) · prints (static grid of 30 `data-ak-print` items) + reserve side sheet (`:target`, works without JS) · virtual teaser · shop · Stay for Eid · VIP form · partners · newsletter (two separate consents) · visit · More from the Programme. Archive state is CSS-driven from `data-ak-status`.
  - About & Contact: hero with the 12 s texture loop (static under reduced motion) · leadership · the practice · Programme and Voice · Said of us · contact (selectable email, copy button) + registration card.
- **Hour store** `src/stores/hour.ts` (API as docs/02 §4; starts from the real hour in Asia/Dubai). Image, Sound and Stay all follow it, so picking Night in Image also moves Stay and Sound.
- **Hotel clock**: live Asia/Dubai time in nav, menu and footer; when a chapter moves the hour it shows that hour's time (`18:45 · Dusk`).
- **Nav**: theme follows the section under it (transparent over dark, bone over daylight), copper underline on the active chapter, full-screen racing-green menu on mobile (Esc closes), "Skip the experience" is the first focusable element.
- **Forms**: check-in card (docs/08 field names, numbered fields, random `No. 2027-____` per session), newsletter, reserve, VIP. Plain-language inline errors from the copy deck; **submit is stubbed** (payload logged; a dev-server stub also accepts no-JS posts). Check-in success flips to the key card (crossfade under reduced motion).
- **Sound toggle**: nav pill, menu pill and dial stay in sync and store `ak:sound` (default off). **No audio yet** (Phase 3).
- Countdown (minutes, no seconds) and the Said of us carousel (9 s auto-advance only in view, never with reduced motion).
- Checked at 375, 1440 and 2560 wide, with reduced motion on and with JS off. No horizontal scroll, no failed requests, no console errors.

### Stubbed or placeholder (by design for Phase 0)

| What | Where it's replaced |
|---|---|
| Story is the reduced-motion layout (no pinned eye-to-lens sequence) | Phase 1 |
| Image is the static grid, no viewfinder cursor / light wipe / roll | Phase 2 |
| Sound store plays nothing; the plate is 6 pre-rendered stills (`scripts/plates.mjs`, same Chladni maths) | Phase 3 |
| **Stay print is a procedural placeholder** (warped loops, marked on the page); no loupe | Phase 4 (`scripts/fingerprint`) |
| Doors are CSS panels over a warm gradient; no preloader | Phase 5 (H7 frames) |
| Exhibition hero shows a tone card, no develop shader; prints are a grid, "Enter the print room" is disabled | Phase 6 |
| Film grain is static (no 12 fps shimmer) | with the motion layer |
| Tone-only cards stand in for every missing image (never stand-in photos of people) | as assets arrive |

### Decisions made, for your review

1. **Tagline emphasis.** The style guide (p.6) puts the copper italic on *art* ("told as an *art* form"); the copy deck puts italic on *told*. I followed the style guide. One-line change in `src/render/copy.ts` if you prefer *told*.
2. **Labels are sentence case**, Archivo Medium 13 px, copper (style guide p.6), not the uppercase tracked labels in docs/03.
3. **Nav** carries The Programme and About & Contact after the four chapters (docs/03 only lists the chapters, but the copy deck has both items and the pages need them).
4. **Exhibition page** has its own newsletter (two consents), so the footer newsletter is left off that page to avoid two forms.
5. `--muted` on racing green is a lifted stone `#B5B3A9` for small text (derived, for sign-off).
6. Endorsements and episodes show `[TBC]` placeholder items so the layout can be reviewed (`SHOW_PLACEHOLDERS` in `src/render/shared-sections.ts`). In production endorsements only show with `permission = true` (Q9).

### Interface labels not in the copy deck (need approval)

Menu · Close · Previous · Next · Subscribe · Send (VIP) · Copy / Copied · Open in Google Maps · days / hours / minutes · Contact · The practice (about) · field labels from docs/04 §5, docs/05 §6 and §10. Still `[TBC]`: newsletter thank-you line, VIP thank-you line, shop button label, presenter in the exhibition footer.

### Waiting on open questions (docs/11)

- **Q2** music · **Q3** all Pattie images, titles, years, stories, rights · **Q4** price display · **Q5** brunch venue (flagged on the card) · **Q6** RSVP codes (the CTA links to the VIP form for now) · **Q7** opening time, run end, virtual close · **Q8** podcast · **Q9** endorsements · **Q10** Marc's portrait, bio, team · **Q11** own photography for Image · **Q13** tagline/statement sign-off · **Q14** social URLs, privacy, terms, FAQs · **Q15** "within one working day" (kept as written, flagged) · URLs for Platinumlist, Exhibbit, Pattie's shop, The H package.
- **Q1 is answered**: fonts and logo came from the Drive downloads.

### Notes for later phases

- `image-06-night` is the Kuala Lumpur skyline (docs/09): swap before launch.
- Initial JS is 54.5 KB gzipped *including* GSAP, ScrollTrigger and Lenis; everything else is lazy.
- `public/assets/ref` (originals) is still copied into `dist`; move it out of `public/` before deploying if we don't need the originals served.
