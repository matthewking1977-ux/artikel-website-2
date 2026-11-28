# 04 · Home page: section-by-section spec

Order on the page:

| # | Section | Module | Surface |
|---|---|---|---|
| 0 | Preloader (first visit per session) | `preloader` | night |
| 1 | Hero + **01 Story** (one continuous pinned sequence) | `story` | night |
| 2 | **02 Image** | `image` | night |
| 3 | **03 Sound** | `sound` | night |
| 4 | **04 Stay** | `stay`, `loupe` | textures |
| 5 | Ready to check in? | `checkin` | night → warm |
| 6 | The practice (text index of the four services) | none | bone |
| 7 | The Programme (current exhibition) | none | racing / accent |
| 8 | The Voice (podcast) | `voice-rail` | bone |
| 9 | Said of us (endorsements) | none | bone |
| 10 | Footer + newsletter | none | racing |

Every section below lists: **Intent · Layout · Interaction (desktop / mobile) · Reduced motion · Assets · Done when.** All copy comes from `docs/07-content.md`; the IDs in `{braces}` point to it.

---

## 0 · Preloader

**Intent:** set the tone, and capture the one user gesture that can unlock sound.

- Full screen, night. Centre: the wordmark SVG. Under it, a 120 px hairline fills as the critical assets load (eye image, fonts, first frames).
- Under the line, the hotel clock fades in: `{pre.clock}` → "Dubai · 06:12 · Dawn" (live).
- When loading finishes, two text buttons appear: **{pre.enterSound}** and **{pre.enterQuiet}**. Either one dismisses the loader (curtain rises: `clip-path` inset from the bottom, 1.2 s `--ease-inout`). "With sound" calls `sound.enable()` inside the click handler.
- Shown once per session (`sessionStorage 'ak:entered'`). Skipped entirely when reduced motion is on, and for bots/no-JS.
- **Done when:** the loader never shows for more than 2.5 s on 4G (the buttons appear by then even if the frame sequences haven't finished; they keep loading in the background).

---

## 1 · Hero + 01 Story: "Iris to iris"

**Intent:** a hotel is *seen* before it is *stayed in*. We go into the eye, through the dark, and come out through a camera lens. Story = who the hotel is, and how it speaks.

**Pinned length:** 500 vh desktop, 420 vh mobile. One ScrollTrigger timeline with `scrub: 1`.

### Beats (scroll progress 0 → 1)

| Progress | Beat | What happens |
|---|---|---|
| 0.00–0.06 | **Hero hold** | Full-bleed `story-01-eye-face` (cover-fit; pupil anchor at **x 0.385, y 0.42** of the image). Over it, bottom-left: `{hero.tagline}` "Hospitality, *told* as an art form." in `--t-display`; `{hero.statement}` under it in `--t-lead`. Bottom-right: "Scroll" label with a 1 px line that draws down on a loop. If the Higgsfield eye-idle loop is available (`docs/10` H1), it plays muted over the still once loaded (blinks, micro-saccades). |
| 0.06–0.30 | **Push in** | Hero text rises out. The camera scales towards the pupil (scale 1 → ~9, origin = pupil anchor). At 0.16, crossfade (0.06 long) to `story-02-eye-macro` (pupil anchor **x 0.501, y 0.395**, pupil radius ≈ 0.08 of the image width), aligned so the two pupils overlap exactly. Keep scaling (macro scale 1 → 14) until the pupil covers the viewport. A pupil-shaped black mask grows with it so the specular highlights inside the pupil vanish: the final frame is pure `#050807`. |
| 0.30–0.38 | **In the dark** | Black. Centred, `{story.dark}` "Every hotel is seen before it is stayed in." fades up, holds, fades. The chapter mark `01 · Story` appears top-left. |
| 0.38–0.50 | **Iris opens** | A closed **iris diaphragm** (9 curved blades, drawn in the shader, dark graphite with a faint copper rim light) is the black. The blades rotate open. Through the growing aperture: the scene. |
| 0.50–0.88 | **Pull back through the lens** | Four lens stops. Between stops, glass elements (annuli with chromatic edge fringing and soft highlights, after `story-03-lens-ring` / `story-04-lens-elements`) slide outward past the viewport edges, so the visitor seems to be pulling back through the barrel. At each stop the **focal length** readout changes and the **focus plane** racks. See the table below. |
| 0.88–1.00 | **Settle** | The last element clears; the scene is full-bleed and sharp. The chapter word **Story** in `--t-mega` rises bottom-left, with `{story.def}` "Who the hotel is, and how it speaks." and `{story.services}` in `--t-label`. Pin releases into Image, whose first frame **is this same scene at dawn**. |

### Lens stops

The scene behind the lens defaults to `image-01-dawn` (so the handover to Image is seamless). The alternate `story-05-behind-the-lens` has stronger foreground/background layering; try both.

| Stop | Focal length | Focus (0 near → 1 far) | Caption ID |
|---|---|---|---|
| 1 | 135 mm · f/1.4 | 0.15 (a foreground detail) | `{story.stop1}` |
| 2 | 85 mm · f/1.8 | 0.40 | `{story.stop2}` |
| 3 | 50 mm · f/2 | 0.70 | `{story.stop3}` |
| 4 | 24 mm · f/8 | everything sharp | `{story.stop4}` |

Focal length also sets the crop: 135 mm shows ~18% of the frame, 85 mm 30%, 50 mm 52%, 24 mm 100% (the field of view widens as we pull back). The readout sits bottom-right in `--t-label` with tabular numerals: `135 mm  f/1.4  ·  focus 0.6 m`.

### Rendering

- One WebGL2 canvas for the whole sequence. Layers: eye textures → black → iris blades → lens elements → scene with depth of field.
- **Depth of field:** use a depth map of the scene (`scripts/depth/` runs Depth Anything V2 Small locally with Python and `transformers`, and writes a 16-bit PNG). In the shader, blur radius = `|depth − focus| × maxCoC`, sampled with a 16-tap Poisson disc from a mipmapped texture. **Fallback if depth generation is a hassle:** three hand-painted masks (near/mid/far) as one RGB PNG.
- Inside each lens element: slight barrel distortion (k = 0.04) and chromatic aberration at the rim (RGB offset 1.5 px).
- **Technique reference:** `reference/motionsites/infinity-zoom.md` (single-pass, nested-image zoom drawing). Use its approach of "one pass, no per-layer cost" and its mip-bias detail.

### Mobile
Same sequence, portrait crops. The face crop keeps the eye in the upper third. Pinned length is 420 vh. The DPR cap of 1.5 matters here.

### Reduced motion
A static hero (face still, tagline, statement), then a black band with `{story.dark}`, then a 2×2 grid of the scene at four crops, each with its focal-length label and caption, then the Story chapter mark.

### Assets
`story-01-eye-face`, `story-02-eye-macro`, `image-01-dawn` (+ depth map), optional Higgsfield H1 (eye idle) and H2 (iris detail push).

### Done when
- [ ] The pupil-to-pupil crossfade has no visible jump (anchors aligned within 2 px at 1440 w).
- [ ] The black frame is truly black: no highlights leak through.
- [ ] Focus visibly racks between near and far at stops 1–3.
- [ ] Scrolling back up plays everything in reverse cleanly.
- [ ] 60 fps on an M1 MacBook Air; 50 fps or better on an iPhone 13.

---

## 2 · 02 Image: "The viewfinder"

**Intent:** Image = pictures that make a promise the hotel can keep. The visitor *looks through the camera* while one hotel day passes.

**Pinned length:** 600 vh (100 vh per hour).

### Layout
- Full-bleed frame, cover-fit, slight overscan (106%) for cursor parallax.
- Top-left: chapter mark `02 · Image`.
- Bottom-left: hour caption, swapping per hour. The time from `{image.<hour>}` (e.g. "06:10") in `--t-label`, then its line in `--t-h2` with one italic word.
- Bottom-centre: **hour chips** (the shared component), clickable to jump.
- After Night, the chapter word **Image** rises with `{image.def}` and `{image.services}`.

### Hours

| Hour | Frame | EXIF-style readout |
|---|---|---|
| Dawn | `image-01-dawn` | ISO 800 · f/2 · 1/30 |
| Morning | `image-02-morning` | ISO 200 · f/4 · 1/125 |
| Midday | `image-03-midday` | ISO 100 · f/8 · 1/500 |
| Golden hour | `image-04-golden-hour` | ISO 200 · f/2.8 · 1/250 |
| Dusk | `image-05-dusk` | ISO 1600 · f/2 · 1/60 |
| Night | `image-06-night` | ISO 3200 · f/1.4 · 1/30 |

> **Preferred production route:** one room, six lights. The same composition relit for each hour (Higgsfield H4, *or better, artikel:'s own photography*; see brief risk 4). It's far more powerful than six different rooms. Build the module so the frames are just a list; swapping them later is a content change.

### Hour transition ("light moving", not a crossfade)
WebGL. The next frame is revealed through a soft-edged gradient wipe that travels **from the window side** of the frame (`data-ak-light-dir` per frame: left, right or top), while the outgoing frame's exposure lifts by +0.3 EV and settles. 1.8 s, scrubbed with scroll. A gentle bloom on the highlights during the transition.

### Viewfinder cursor (desktop, fine pointer)
- 3:2 corner brackets (120×80 px, 1.5 px bone strokes) following the pointer with lerp 0.18.
- Centre AF point: a 10 px square. When the pointer rests for 350 ms it "locks": the square turns copper and the brackets tighten 6% with a tiny 80 ms settle.
- Readout strip under the brackets: `06:12  ISO 800  f/2  1/30` (values per hour). Tabular numerals.
- The frame pans subtly towards the pointer (max 2% translate) and the area inside the brackets is 4% sharper and brighter than outside (shader vignette mask that follows the cursor).
- **Click = shutter:** a 60 ms black blink inside the brackets, the shutter sound if sound is on (`/audio/sfx/shutter`), and the framed crop drops into a small **"Your roll"** strip bottom-right (max 6 thumbnails, 3:2, 48 px tall). At the end of the chapter: `{image.roll}` "Six frames. That's a morning's work for us." ← *NEW copy, for approval.* The roll is decorative and isn't saved.

### Mobile
No cursor. A fixed centred viewfinder (brackets and AF point) sits over the frame. Swipe or scroll changes the hour. Tapping fires the shutter. The readout moves to the top.

### Reduced motion
Six-frame grid (2×3) with captions; the hour chips filter to a large view; no pinning.

### Done when
- [ ] The hour store updates (nav clock changes) as each hour passes the 50% point.
- [ ] Clicking a chip scrolls (Lenis) to that hour within the pinned range.
- [ ] Shutter, lock and roll work, and nothing breaks without sound.

---

## 3 · 03 Sound: "The plate"

**Intent:** Sound = what the hotel sounds like, breakfast to last orders. Audio can't autoplay, so we make sound *visible*: a **Chladni plate**, sand on a resonating brass plate, drawing the music's geometry.

### Layout (desktop)
- Night background. Centre-left (60% width): the **plate**, a square WebGL canvas showing ~30k fine brass-coloured grains on a dark graphite plate seen from directly above, with a soft top light.
- Right column:
  - Chapter mark `03 · Sound`; chapter word **Sound** in `--t-mega`; `{sound.def}`.
  - **The switch** (the most prominent control on the page): a 96 px round brass dial with a knurled edge (CSS conic gradients, no images), labelled `{sound.off}` / `{sound.on}`. Clicking rotates it 90° with a soft detent (`--ease-snap`, 0.35 s) and calls `sound.enable()` / `disable()`. `aria-pressed`.
  - Under it, a quiet line: `{sound.hint}` "Turn it on. We'll keep it low."
  - **Six tracks**, one per hour, as a vertical list: `Dawn · {sound.dawn.title}` … each with its place and a 1-line mood (`{sound.<hour>.mood}`). The active one shows a live 24-bar mini spectrum.
- Behind/beside the plate: a slow-motion **record player** loop (Higgsfield H6), masked into a circle in the bottom-left corner of the plate area, 22% of plate size, 70% opacity, so it reads as *the source*. It plays only while sound is on; otherwise it shows its poster frame.

### The plate (real-time, not video)
- Chladni nodal lines for a square plate: `f(x,y) = cos(nπx)·cos(mπy) − cos(mπx)·cos(nπy)`. Each grain moves down the gradient of `|f|` with noise (jitter ∝ |f|) so grains collect on the nodal lines. Simulate in a fragment shader (ping-pong position textures, 256×128 for 32k grains).
- **Sound off:** each hour has a resting mode `(n, m)`: dawn (1,2) → morning (2,3) → midday (3,5) → golden (4,5) → dusk (5,7) → night (6,7). Every 9 s the plate drifts to a neighbouring mode of the current hour, silently.
- **Sound on:** an `AnalyserNode` (fftSize 2048). The spectral centroid picks `(n, m)` from a table of 12 modes; RMS energy sets the jitter amplitude; onsets (an energy flux spike) give a brief "kick" that scatters the grains, which then resettle. The pattern really *follows* the track.
- When the hour store changes (from Image or Stay), the plate and the track follow.

### Audio behaviour
- Six loops, 90–120 s each, seamless, −16 LUFS, delivered as `.opus` (primary) and `.m4a` (Safari fallback).
- When enabled, the current hour's track plays at volume 0.5; switching tracks is a 2.5 s equal-power crossfade.
- **Outside the Sound section** the soundtrack continues but is ducked (−12 dB). Through Image and Stay it follows the hour. Leaving the home page fades it out over 1.2 s. It resumes on return if `ak:sound` = on, but only after the next user gesture (browser rules).
- A `sfx/shutter` and `sfx/door` one-shot (Image shutter, Check-in doors) only when sound is on.

### Mobile
The plate goes full width (square), the dial overlaps its bottom edge, and the track list is a horizontal chip row. 8k grains.

### Reduced motion
The plate shows a static rendered pattern per hour (pre-render 6 PNGs with the same shader). Sound still works.

### Done when
- [ ] No sound ever plays before a click or tap.
- [ ] The plate visibly reorganises when the track changes, and jitters with loud passages.
- [ ] The sound pill in the nav and the dial stay in sync.
- [ ] The tab hidden → audio suspends; visible again → resumes (if it was on).

---

## 4 · 04 Stay: "Every hotel has one"

**Intent:** Stay = testing the experience against the story: unannounced stays, a written report, recommendations. The fingerprint is the hotel's identity. **The loupe is the inspector.** From across the room it's a fingerprint; up close it's language.

**Pinned length:** 600 vh (100 vh per hour).

### Layout
- Full-bleed **texture** background per hour (cover, with a slow 24 s Ken Burns drift of 1.0 → 1.06), crossfading over 1.8 s.
- Centre: the **fingerprint**, size `min(78vh, 86vw)`.
- Top-left: chapter mark `04 · Stay`.
- Left third: `{stay.hero}` **"Every hotel has one."** in `--t-display`.
- Bottom-left: hour label and `{stay.<hour>}` (Matt's lines, table below).
- Bottom-right: the loupe instruction, `{stay.instruction.desktop}` "Look closely." / `{stay.instruction.mobile}` "Tap to look closely."
- After Night: the chapter word **Stay**, `{stay.def}`, `{stay.services}`, `{stay.close}`.

### Hours

| Hour | Texture (file) | Print colour (contrast) | Line (Matt's outline) |
|---|---|---|---|
| Dawn | `stay-01-dawn-linen` | ink `#1C2420` at 88% | The city's still asleep. The pool isn't. |
| Morning | `stay-02-morning-cotton` | ink `#1C2420` at 92% | Coffee's on. The paper's folded. Take your time. |
| Midday | `stay-03-midday-marble` | racing `#0F2E22` at 90% | Shade by the water. Cold towels on the hour. |
| Golden hour | `stay-04-golden-brass` | night `#0A120E` at 85% | The terrace faces west for a reason. |
| Dusk | `stay-05-dusk-suede` | bone `#F3EFE6` at 90% | The lights come down. The bar comes up. |
| Night | `stay-06-night-silk` | copper-lift `#D08A4C` → bone, 90% | Turndown at nine. Nowhere you need to be. |

The print's colour tweens with the texture over the same 1.8 s, so it's always in contrast: light becomes dark and dark becomes light. Use explicit colour pairs, **not** `mix-blend-mode: difference`, which gives off-brand colours. A soft 40 px outer glow in the background's average colour separates the print from busy textures.

### The fingerprint
- **Procedural**, generated offline by `scripts/fingerprint/`:
  1. Build a scalar field for a whorl pattern: distance from a slightly off-centre core, warped by a low-frequency noise and a delta-point twist, with elliptical aspect 0.78.
  2. Extract ~70–90 iso-lines (marching squares; `d3-contour` is fine), clip them to the fingerprint's oval silhouette, break each into ridge segments where the field has "minutiae" (random short gaps and bifurcations: 6–10 ridge endings, 3–5 forks) so it reads as a real print.
  3. Smooth (Chaikin, 2 passes) and simplify (Ramer–Douglas–Peucker, ε 0.4) the paths; output `src/modules/stay/fingerprint.svg.ts` with path data and each path's length.
- **Ridges are text, not strokes.** Each ridge path carries an SVG `<textPath>` set in the text font at an effective 3.2 px (desktop at 1440 w), `letter-spacing: .02em`, text colour = print colour. The text on each ridge repeats one line from `{stay.microtext[]}` until the path is full (use `textLength` to fit exactly, `lengthAdjust="spacing"`). Assign lines in order around the whorl so neighbouring ridges carry different hours' lines.
- Where a ridge is shorter than 40 px, render a plain stroke instead (it's too small to carry a word anyway).
- Performance: ~90 `<textPath>` elements is fine for SVG. Render once and keep it static; only `fill` changes per hour.

### The loupe (shared module `loupe`)
- **Desktop:** a 240 px circular lens follows the pointer (lerp 0.2). Inside, a **second copy of the fingerprint SVG** scaled ×4.5, positioned so the point under the pointer stays fixed, clipped to the circle. The microtext is readable inside it.
- Lens styling: 1 px bone rim, a 14 px inner shadow, a faint top-left specular arc, and 0.6 px chromatic fringe at the edge (two offset copies of the rim). The background texture inside the loupe is magnified ×1.6 as well, so it reads as glass, not as a cut-out.
- Hovering the print hides the cursor (`data-ak-cursor="loupe"`). Leaving it shrinks the loupe to 0 over 0.3 s.
- **Keyboard:** the print is focusable; `L` toggles the loupe; the arrow keys move it 24 px per press; `Esc` closes.
- **Mobile:** tap the print → it expands to a full-screen sheet (night background, texture at 30%), pannable and pinch-zoomable from ×1 to ×6, with a close button. The microtext is readable from ×3.
- Reused on the exhibition page over the contact sheet (docs/05).

### Reduced motion
No pinning. The texture is a selector (hour chips) with an instant swap. The print and loupe still work (they're user-driven).

### Done when
- [ ] From 2 m away it reads as a fingerprint; in the loupe it reads as sentences.
- [ ] Contrast between print and background holds in every hour (check the tween midpoints).
- [ ] The microtext is also present as a visually hidden list for screen readers.
- [ ] There's no layout shift when the fonts load (the SVG text uses the fallback metrics until the font is ready, then reflows once off screen).

---

## 5 · Ready to check in?

**Intent:** the close of the experience and the main conversion. The doors open; the registration card is waiting.

### Sequence (pinned 250 vh)
1. Full-bleed **hotel entrance at night**: tall double doors in bronze and glass, warm light behind the glass (Higgsfield H7, delivered as a 72-frame WebP sequence).
2. `{checkin.title}` "Ready to check in?" in `--t-display`, centred on the door seam.
3. Scrolling opens the doors (the frame sequence scrubs). Warm light floods out: the overlay brightness goes from 0 to 0.35 with a copper tint, and the grain intensifies slightly. If sound is on, `sfx/door` plays once at 30% open.
4. As the doors pass 70% open, the **registration card** rises into the opening (from `translateY(30%)`, 1.2 s `--ease-out`).

### The registration card (Webflow form `check-in`)
- A bone card, max 720 px wide, with a fine double rule border; header "artikel:" wordmark plus `{checkin.cardTitle}` "Guest registration" and a printed-style number `No. 2027-____` (decorative: random 4 digits per session).
- Fields (names match docs/08):

| # | Label | Name | Type | Required |
|---|---|---|---|---|
| 1 | Name | `name` | text | ✓ |
| 2 | Hotel or group | `property` | text | ✓ |
| 3 | Your role | `role` | text | |
| 4 | Email | `email` | email | ✓ |
| 5 | Telephone | `phone` | tel | |
| 6 | Purpose of stay | `services[]` | checkboxes: Story · Image · Sound · Stay · Not sure yet | |
| 7 | Arrival | `timing` | radio: Now · Next quarter · Just looking | |
| 8 | Special requests | `message` | textarea | |
| 9 | Consent | `consent_artikel` | unticked checkbox: `{form.consent}` | |

- Submit: **{checkin.submit} "Check in"** (primary button, full width).
- Success state: the card flips (3D rotateY 180°, 0.9 s) to a **key card**: dark, copper wordmark, `{checkin.success}`.
- Errors are inline under each field in copper-deep, in plain language.

### Mobile
No pinning: a static door image with the title, then a "Check in" button that opens the card as a full-screen sheet.

### Done when
- [ ] The form submits with JS off (Webflow-native in production).
- [ ] The key-card flip respects reduced motion (it becomes a crossfade).

---

## 6 · The practice (text index)

**Intent:** the plain, scannable, SEO-friendly version of the four chapters. It's also the target for the nav's "What we do".

- Bone background. `{practice.title}` "One practice. Four ways in."
- A four-column grid (one column on mobile): each column has the number, service name in `--t-h2`, the client's one-liner, and the deliverables list from the positioning deck. Each column links back up to its chapter (`#story` etc.).
- Below: `{practice.statement}` (positioning statement) in `--t-lead`.

---

## 7 · The Programme (exhibition preview)

- Background: the current exhibition's accent colour (from the CMS; Music = oxblood `#6E2B2B`) blended 60% into racing green. Text is bone.
- Left: label `{prog.label}` "The Programme"; `{prog.title}` "Our own exhibitions."; `{prog.body}`.
- Right: the **featured exhibition card**: a large portrait image (Pattie hero), "As told by *Pattie Boyd*", dates and venue, `{prog.cta1}` "See the exhibition" (internal) and `{prog.cta2}` "Book tickets" (Platinumlist, new tab).
- Under it, `{prog.archive}` lists archive items (Terry O'Neill: The Greats, 2005) from the CMS where `status = archive`.
- **Do not show unconfirmed 2027 shows.** They stay `draft` in the CMS until Marc confirms them.

---

## 8 · The Voice (podcast)

- Bone. Label `{voice.label}` "The Voice". Title `{voice.title}` "The Image of Hospitality".
- **Featured episode**: a 16:9 `lite-youtube` facade (thumbnail, a play button that's a copper disc), with the title, guest, date and duration next to it. Platform links: YouTube · Spotify · Apple Podcasts (icons and labels, new tab).
- **Episode rail**: horizontally scrollable cards (drag on desktop with `data-ak-cursor="drag"`, native scroll-snap on mobile). Each card is a thumbnail, `Ep. 07`, title, guest, duration. Clicking a card loads it into the featured player (no page jump) and updates the URL hash `#ep-07`.
- Small secondary links: `{voice.table}` The Dubai Hospitality Table · `{voice.books}` The books. [TBC URLs.]
- **Data:** the Episodes CMS collection. Every episode field is a placeholder until Q8 is answered. Never invent titles or guests.

---

## 9 · Said of us (endorsements)

- Replaces the client logo wall (agreed with artikel:).
- A large quote carousel: one quote at a time in `--t-h2` display italic, with name, role and organisation in `--t-label`. Previous/next text buttons and a progress hairline. Auto-advances every 9 s only while the section is in view, pauses on hover/focus, and doesn't auto-advance with reduced motion.
- Optional (only if Marc approves): a quiet text-only line of hotel names under it. No logos.
- **Data:** the Endorsements CMS collection. Placeholders until Q9 is answered.

---

## 10 · Footer

- Racing green. A large wordmark, then four columns:
  - **Visit:** artikel UAE, Level 41, Emirates Towers, Sheikh Zayed Road, Dubai, UAE
  - **Talk:** contact@artikeluae.com · +971 (0)4 319 9948
  - **Follow:** LinkedIn · Instagram [TBC URLs]
  - **Newsletter:** `{footer.news.title}` with an email field and **two separate, unticked** consents: "Send me news from artikel:" (and on the exhibition page, also "Send me offers from The H Dubai").
- Bottom row: © 2026 artikel: · Privacy · Terms · the hotel clock (repeated, small).
