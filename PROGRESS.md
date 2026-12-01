# PROGRESS

## Phase 8 · QA: done (30 Nov 2026), waiting for review

Run against the production build (`npm run build` + `vite preview`) in headless Chromium. Lighthouse 12, mobile preset (simulated mid-range phone on slow 4G).

| Page | Perf | A11y | Best pr. | LCP | CLS | TBT | JS (gzip, all scripts) |
|---|---|---|---|---|---|---|---|
| Home | 97 * | 100 | 100 | 2.5 s | 0.001 | 20 ms * | 64 KB |
| Exhibition | 97 | 100 | 100 | 2.4 s | 0.002 | 100 ms | 64 KB |
| About | 97 | 100 | 100 | 2.4 s | 0.001 | 10 ms | 56 KB |

\* Home measured with WebGL switched off. With WebGL on, the cloud browser draws the Story shader in software (no GPU), which shows up as about 3 s of blocking time and a score near 67. That cost is specific to software rendering; it needs checking on a real phone. INP can't be measured in a lab run; it needs a real device (Chrome DevTools or PageSpeed Insights on the preview URL).
Initial JS: `main` is 57 KB gzip including GSAP, ScrollTrigger and Lenis, well inside the 120 KB budget excluding GSAP. Every module is a lazy chunk (largest: print ring, 14 KB).

**Fixed in this phase**
- Speed: the Stay print mask (365 KB) and the check-in door photo no longer download with the page; they wait until their section comes near (`.is-near`, set in `lazyModules`). About: the hero loop now uses smaller renditions and only the first image loads early (LCP 3.9 → 2.4 s). The italic display font is preloaded on About.
- Accessibility (WCAG AA): `[TBC]` markers now pass contrast on dark and light grounds; small labels on bone are a shade darker (`--muted` #5f5d55, 5:1); hour tracks and the contact sheet use `role="none"` list items inside their radio groups; the Sound dial's accessible name now matches its visible label.
- Layout: the exhibition page scrolled sideways by 12 px on phones (the print grid and contact sheet could not shrink). Fixed with `minmax(0, 1fr)` columns.

**Checked and passing**
- No sideways scroll at 375, 768, 1440 or 2560 on any page; no console errors.
- Reduced motion: every section reads as a composed static block (full-page screenshots at 375 and 1440).
- JS off: everything readable; the About email is selectable text.
- Keyboard: "Skip the experience" is the first stop on every page; every link, button and field is reachable, with visible focus (home 61 stops, exhibition 116, about 51).
- Sound: with `ak:sound` already on, scrolling the whole home page creates no audio context and plays nothing; the first click starts it; hiding the tab suspends it.

**Not covered here**
- Safari and Firefox: only Chromium is available in the cloud. Please check on an iPhone (Safari) and in Firefox on a Mac.
- Real-device frame rate and INP.

**Remaining [TBC]s** (all copy otherwise matches docs/07; 43 strings are marked [NEW] in `src/render/copy.ts` and await approval)
- Home: podcast episode titles, guests and thumbnails, featured episode (Q8); endorsements of Marc (Q9); exhibition card image (Q3); Platinumlist URL; podcast, Table and books URLs (Q8); social URLs (Q14); newsletter thank-you line.
- Exhibition: 30 print titles, years and stories plus the featured print and contact sheet (Q3); story images 1 to 5, rights (Q3); event images, CTA URLs; opening time and end of run (Q7); venue note (Q5); code redemption (Q6); The H package details, price and URL; Eid stay image; Exhibbit URL and embed; static map image; partner logos and URLs; presenter; shop button label; VIP and newsletter thank-you lines; social URLs (Q14).
- About: Marc's portrait and bio, team (Q10); Table and books URLs; social URLs (Q14); endorsements (Q9).

## Phase 7 · About & Contact: merged (30 Nov 2026)

Built on the Phase 0 page (docs/06); no pinned sections.
- **Hero:** night, the tagline and positioning statement over a 12 s crossfade loop of three Stay textures at 25% (static first texture under reduced motion).
- **Reveals:** text fades up and the leadership portrait unmasks the first time each enters the viewport (`src/ui/reveal.ts`, `[data-ak-reveal]`). The hidden state applies only with JS on and motion allowed, so the page is complete without JS and under reduced motion.
- **The team:** renders from `content/team.json` (docs/08 §7 fields: name, role, portrait, bio, order, linkedin) and is left out entirely while it's empty, as now. Needs Q10.
- **Contact:** the address is real, selectable text (mailto) with a Copy button (announces "Copied"); phone, address, social links; then the registration card, same component as home, without the doors.
- Tested at 375, 768, 1440 and 2560: no sideways scroll, every reveal fires, no console errors. Keyboard: every link, button and field is reachable in order, with visible focus.
- **Still open:** Marc's portrait and bio, team (Q10); podcast-adjacent links for the Table and the books (URLs TBC); social URLs (Q14); `contact.line` and `teamLabel` ("The team") await approval.

## Phase 5 · Check-in and the rest of the home page: merged (30 Nov 2026)

**Review changes (30 Nov, Matt):**
- Preloader removed. The page opens straight away; a small bar at the foot offers sound ("Turn it on. We'll keep it low." + Sound on + close). Answered once, remembered in `localStorage` `ak:sound-invite`.
- Check-in doors are now a real photograph (Unsplash, Daniel Romero, VitXrx5ajeQ, Unsplash licence; source in `assets-src/ref/checkin/`). The two leaves are cut from the same photo in CSS and swing open on their hinges; warm light spills over the threshold. The transom sign is dimmed. H7 (Higgsfield) is no longer needed for this section.
- Phones get the same pinned door sequence (100 vh of scroll) with the card inline; the pop-up sheet is gone.

What to look at (`npm run dev`, home page):
- **Preloader** (docs/04 §0, `src/modules/preloader`): first visit per session only (`sessionStorage 'ak:entered'`), never with reduced motion, without JS or for bots. Add `?preload` to the URL to see it again. Wordmark, a 120 px copper hairline that fills as fonts, the first hero image and the page load finish, the live clock ("Dubai · 09:44 · Morning"), then **Enter with sound** / **Enter in silence**, by 2.5 s at the latest. "With sound" turns sound on inside the click. The curtain rises (clip-path, 1.2 s). Focus stays on the two buttons while it's up.
- **Ready to check in?** (docs/04 §5, `src/modules/checkin`): on screens 768 px and wider the stage pins for 250 vh. The first 150 vh swing the doors open (`--open` 0 → 1), the warm light grows and a copper flood rises to 0.35; with sound on, the door sound plays once at 30 % open. From 70 % the registration card rises into the opening (translateY 30 % → 0, 1.2 s) and scrolls up over the open doors. The title fades as the doors finish opening.
  - **Phones:** no pinning. A still door, the title, and a **Check in** button that opens the card as a full-screen sheet (Close, Esc, focus returns; anything typed is kept).
  - **Reduced motion / no JS:** the static layout (doors ajar, card inline). The form is a normal POST form.
  - Key-card flip on submit is unchanged from Phase 0 (crossfade under reduced motion).
- **In-page links** (`anchors()` in `src/main.ts`): "Skip the experience", the nav's Check in and chapter links now land in the right place even though the pinned chapters only grow to full height as their modules start. The page jumps, then re-aligns until the target stops moving. Check in lands with the doors open and the card arriving, and focus moves to the section.
- **The Voice** (docs/04 §8, `src/modules/voice-rail`): the rail lists every episode, with a copper outline and dot on the one playing. Drag it with the mouse (a drag never opens a card); phones scroll natively with snap. Clicking a card loads it into the featured player without a page jump and sets `#ep-03`; opening the page with that hash selects it. The player is a YouTube facade (privacy-enhanced iframe only after a click); the play button stays disabled while the video IDs are [TBC].
- **Said of us**, **The practice**, **The Programme** (featured exhibition only, never drafts), footer and nav were built in Phase 0 and checked against docs/04 §6–§10.

Stubbed or waiting:
- **Doors are still the CSS placeholder.** When the Higgsfield H7 72-frame sequence lands (`public/assets/gen/h7-doors-*`), a canvas frame sequence replaces the two panels and reads the same `--open` value. The "grain intensifies slightly" detail isn't done yet; it would come with the frames.
- Episodes and endorsements are placeholders (Q8, Q9). Podcast platform, Table and books URLs are [TBC] (Q8).
- New strings needing approval: `pre.clock` "Dubai", `pre.enterSound`, `pre.enterQuiet` were already in copy.ts as [NEW]; no new strings in this phase.

## Phase 4 · Stay, "Every hotel has one": merged (30 Nov 2026)

### What to look at (`npm run dev` → /#stay, or the Vercel preview of the `phase-4` branch)

- **The fingerprint** (`scripts/fingerprint`, `npm run fingerprint`): procedural whorl, never traced. A ridge-phase field (elliptical distance from an off-centre core, aspect 0.78, arches below the core, low-frequency warp) → 81 iso-lines (d3-contour) clipped to the oval → 10 ridge endings and 4 forks → Chaikin ×2, RDP ε 0.4. Output: `src/modules/stay/fingerprint.svg.ts` plus a plain preview SVG (approved by Matt, 29 Nov).
- **Ridges are text.** Each ridge over 40 px carries one microtext line on a `<textPath>`, repeated and fitted with `textLength`; lines go round the whorl so neighbours carry different hours. Shorter ridges are strokes. 3.2 px text at 1440 × 900. The same 48 lines are in a visually hidden list.
- **Pinned 420 vh**, 70 vh per hour (was 100 vh; felt slow): textures crossfade over 1.8 s; a slow 24 s Ken Burns drift runs on large fine-pointer screens only; every hour's texture is decoded up front. The print takes each hour's explicit colour pair (no blend modes) with a soft glow (a radial gradient, not a filter) in the texture's average colour. On each hour change the print fades out, changes colour while invisible, and fades back in: opacity only, so the ~80 text paths never repaint mid-animation.
- **Performance pass (after review: "slow and jerky")**: removed the drop-shadow filter and the colour transition on the text (both repainted every frame), dropped the drift on phones and tablets, shortened the pin. Phone-size scroll in headless Chromium now holds 60 fps. The nav clock and music follow the hour; chips scroll to their hour.
- **Phones (after review: "I don't see how it works on mobile")**: the pinned stage now fits one screen (smaller headline; the print takes the height that's left), so the hours stay in view. A "Tap to look closely." badge with a magnifier icon sits on the print on touch screens; the zoom view shows "Pinch to zoom. Drag to move." until the first touch, and always shows the print in bone so it reads on the night backdrop. The bottom-corner hint is now desktop only.
  - New UI string `stay.pinchHint` ("Pinch to zoom. Drag to move.") is mine and needs approval (copy.ts, marked [NEW]).
- **Sharp zoom on phones** (Matt: text a little blurry): the zoom view shows the bitmap at once, then swaps in the real vector text (`public/assets/gen/print/print.svg`, 19 KB gzipped, written by `npm run print-bitmap`). Pinching is a cheap transform; 0.2 s after the fingers lift, the zoom is applied as real size so the text is redrawn sharp at that zoom. The tap badge is a little roomier (44 px tall, and it no longer clips on Safari).
- **Legibility shade fixed**: the textures were painting over the shade meant to keep the headline and hours legible (both at z-index −1). Textures now sit under it; desktop also shades the headline side. This resolves the pale-texture (midday) headline contrast note.
- **Second performance pass (after Matt's jank report)**: the cause was repainting the live SVG print (~20,000 glyphs on curved paths) on every colour change, plus a 4.5× DOM clone of it inside the loupe (~19 MP layer). Now:
  - `npm run print-bitmap` (scripts/print-bitmap, Playwright + the real Archivo font) bakes the print into white-on-transparent bitmaps: `public/assets/gen/print/print-1200.webp` (364 KB) for the page and `print-3200.webp` (3195×4096, capped for iOS Safari, 1.4 MB) for the loupe and phone sheet. Re-run it after `npm run fingerprint` or a microtext change.
  - The page shows the print as two flat-colour layers masked by the bitmap; an hour change tints the hidden layer and crossfades it in on top (opacity only, nothing repaints). Works with JS off (CSS mask). The words stay in the visually hidden list.
  - The desktop loupe is a 240 px canvas: each frame draws the matching piece of the hour texture and of the high-res bitmap, tinted with source-in. The high-res bitmap decodes in idle time, never on pointer-enter. The follow easing is frame-rate independent (same feel at 60 and 120 Hz); `.loupe` has `will-change: transform`.
  - The phone sheet shows the high-res bitmap instead of a clone.
  - Headless Chromium at DPR 2 (software rendering, so absolute numbers are pessimistic): worst frame on scroll/chip changes 67–83 ms vs 50 ms with the print hidden, down from the report's 442–826 ms.
- **The loupe** (shared `src/modules/loupe`, now with options; Stay uses its canvas paint mode): desktop glass lens 240 px, ×4.5, lerp 0.35, bone rim with a 0.6 px chromatic fringe, inner shadow, specular arc, the texture magnified ×1.6 behind; hides the cursor; shrinks away over 0.3 s. Keyboard: focus the print, L toggles, arrows move 24 px, Esc closes (checked). Phones: tap opens a full-screen sheet, pan and pinch ×1–×6, readable from ×3; Close button, Esc, focus returns. The exhibition contact sheet keeps its ×3 loupe.
- **Reduced motion:** no pinning; chips swap the hour instantly; print and loupe still work (checked).
- Lazy chunks: stay 1.8 KB, loupe 2.3 KB gzip. The fingerprint is inline SVG in the HTML (adds about 30 KB gzip to index.html), so there's no layout shift: the box is sized by aspect ratio before fonts load.

### Notes

- The microtext lines are `[NEW]` copy that still needs client approval (docs/07).
- On the palest textures (dawn linen, morning cotton) the bone headline and chips are low-contrast against the fabric; that styling is from Phase 0, so I've left it as is for your eye. A slightly stronger top-left shade would fix it.

---

## Phase 3 · Sound, "The plate": merged (29 Nov 2026)

### What to look at (`npm run dev` → /#sound, or the Vercel preview of the `phase-3` branch)

- **The live plate** (`src/modules/sound/plate.ts`): about 32k brass grains (8k on phones and low-core devices), simulated on the GPU with ping-pong float textures. Grains walk down the gradient of |f| for f = cos(nπx)cos(mπy) − cos(mπx)cos(nπy), with jitter in proportion to |f|, so they gather on the nodal lines.
- **Sound off:** each hour rests on its own mode (dawn 1,2 … night 6,7) and drifts to a neighbouring mode every 9 s. Picking a track, or the hour changing in Image, moves the plate.
- **Sound on:** an AnalyserNode (fftSize 2048) drives it. The spectral centroid moves the plate along a 12-mode scale centred on the hour's own mode (brighter passages climb, darker ones fall), RMS sets the jitter, and onsets (spectral-flux spikes) kick the grains, which resettle. The active track shows a live 24-bar spectrum.
- **The engine** (`src/stores/sound.ts`): nothing is created or played before a click or tap (checked: no AudioContext exists until the dial is pressed). On: the hour's track at 0.5, 2.5 s equal-power crossfades, follows the hour store, ducked −12 dB unless the Sound chapter is on screen, the tab hidden suspends it and visible resumes it (checked). A page loaded with sound on waits for the next gesture. Leaving the page by a link fades out over 1.2 s. Shutter and door one-shots only with sound on.
- **Dial and nav pill stay in sync** (checked both ways).
- **Music:** Matt's six Pixabay picks (`assets-src/audio`, credits in `assets-src/audio/CREDITS.md`), made into seamless loops at −16 LUFS by `npm run audio` → `public/audio/<hour>.opus` and `.m4a` (Safari).
- **Reduced motion:** the pre-rendered still plate per hour; sound still works (checked).
- Lazy chunk: sound 4.6 KB gzip. Initial JS 56.6 KB gzip.

### Notes and open items

- The track titles and moods on the page are from the copy deck and describe the intended commissioned music, not these placeholders (Q2).
- The record-player loop (Higgsfield H6) isn't in the pack, so there's no slot drawn yet: `[TBC: H6 record player loop]`.
- On phones the dial sits above the plate rather than overlapping its bottom edge as docs/04 suggests; a small layout change if wanted.
- Real-device frame rate and audio need checking on a Mac and an iPhone (the cloud browser has no speakers or GPU).

---

## Phase 2 · Image, "The viewfinder": merged (29 Nov 2026)

### What to look at (`npm run dev` → /#image, or the Vercel preview of the `phase-2` branch)

- **One pinned WebGL2 chapter** (`src/modules/image`), about 670 vh (640 on phones): six hours of the hotel day, one screen each, then the chapter word. Every frame is a pure function of scroll progress, so it reverses exactly.
- **Light wipes.** Between hours the next frame arrives as a soft wipe from its window side (`data-ak-light-dir`), while the outgoing frame lifts by up to +0.3 EV and the highlights bloom a little. Frames are 106% overscan, and the picture follows the viewfinder by up to 2% (parallax).
- **Viewfinder cursor** (`src/modules/cursor`): 3:2 brackets with an AF point that locks (scales and turns copper) after 350 ms at rest; inside the brackets the picture is slightly sharper and brighter. The readout below it shows the hour's time and exposure, e.g. `12:36  ISO 100  f/8  1/500`; the minutes tick on as you scroll through the hour.
- **Shutter.** A click (a tap on phones) gives a 60 ms blink, the shutter sound if sound is on, and drops the framed crop into "Your roll" (up to six, 3:2, 48 px tall, bottom right). With at least one shot, the end shows "Six frames. That's a morning's work for us."
- **The hotel day.** The nav clock changes as each wipe passes halfway (`setHour(h, 'image')`). The hour chips scroll to their hour (click, or arrow keys / Home / End).
- **Phones:** the viewfinder is fixed in the centre, the readout sits under the chips, and a tap takes the shot.
- **Fallbacks:** reduced motion, JS off and no WebGL2 keep the Phase 0 layout (large frame plus contact strip, chips switch hours). Checked.
- Lazy chunk: image 5.4 KB gzip.

### Notes

- Captions, readouts, chips and the chapter word are the section's own DOM text; the canvas only draws the photographs.
- The thumbnails in "Your roll" are drawn from the canvas and are `aria-hidden` (they repeat what is already on the page).
- As with Phase 1, I can't measure frame rate on real devices from the cloud. The shader is light (about 10 texture reads per pixel at most). Please check on your Mac and an iPhone.

---

## Phase 1 · Story, "Iris to iris": done (28 Nov 2026), waiting for review

Plan: the "artikel: Phase 1 plan" doc (two open questions there: the depth map route and which eye to use).

### What to look at (`npm run dev` → /, or the Vercel preview of the `phase-1` branch)

- **One pinned WebGL2 sequence** (`src/modules/story`), 500 vh on desktop, 420 vh on phones, driven by one scrubbed number. Every frame is a pure function of that number, so scrolling back up replays it exactly (checked: frames at the same scroll position going down and coming back up are pixel-identical).
- **Hero hold → push into the pupil.** The hero `<img>` stays the LCP; the canvas fades in over it on the same crop. The camera scales around the pupil while drifting it to the centre, then hands over to the macro eye with both pupils on the same circle (same centre and radius by construction). The macro shows from the pupil outwards; its pupil is masked to black.
- **Black.** 0.285 to 0.375 of the sequence is exactly #050807 on every pixel (read back from the canvas). "Every hotel is seen before it is stayed in." and `01 · Story` are DOM text.
- **Iris.** Nine shader-drawn blades, graphite with a copper rim light, rotate open onto the scene.
- **Four lens stops.** 135 / 85 / 50 / 24 mm crops; between stops two glass elements slide out past the edges (barrel distortion k 0.04, 1.5 px RGB fringe at the rim). At each stop the focus racks: stop 1 the door panel and its knob are sharp and the chair is soft; stop 3 the reverse; stop 4 (f/8) everything is sharp. Captions and the focal-length readout are the Story section's own DOM.
- **Settle.** Full-bleed dawn room, the chapter word **Story**, the definition and the services rise; the pin releases into Image.
- **Previews:** `?eye=golden` uses the amber close-up as the opening eye (matches the macro's colour); `?scene=btl` swaps in the blue-hour room.
- **Fallbacks:** reduced motion, JS off and no WebGL2 give the Phase 0 static layout unchanged (checked). WebGL context loss drops back to the static layout at the same place. A page reloaded mid-scroll keeps the static layout.
- The nav's Story link and the hero's Scroll link jump to the start of the dark beat.

### Notes and approximations

- **Depth of field uses fallback shapes, not a model depth map.** The cloud session can't reach Hugging Face, so `scripts/story-assets.mjs` draws near / mid / far regions for the two scenes (`public/assets/gen/story/*-depth.png`). `scripts/depth/depth.py` (Depth Anything V2 Small) is written and documented; run it where Hugging Face is reachable and point `data-ak-scene-depth` at its output.
- **Anchors.** I measured the pupils: macro centre 0.502, 0.3947, radius 0.0815 (docs said 0.501, 0.395, 0.08); the face pupil is mostly covered by a window reflection, so I set it from the visible edge at 0.385, 0.424, radius 0.018.
- **The eye colours differ** (blue-grey face, amber macro). The handover reveals the macro as a ring from the pupil outwards during the fastest part of the push. Your call in the plan doc.
- **Large textures:** face 3200 px and macro 4096 px (desktop) / 1920 and 2048 (phones) are made by `npm run story-assets` and uploaded in strips across frames.
- **Frame rate:** I can't measure real devices from the cloud. In the software renderer the depth-of-field frames cost about 3 to 4 times the eye frames; on a GPU that is about 35 texture reads per pixel (around 100 in the glass fringe), well within an M1's budget. Please check on your Mac and an iPhone.
- The readout shows focal length and aperture only; the brief's example adds a focus distance (`focus 0.6 m`) that the copy doesn't give: `[TBC: focus distance per stop, or drop it]`.
- The Higgsfield eye-idle loop (H1) isn't in the pack, so the hero is the still.
- Lazy chunk: story 6.8 KB gzip. Initial JS unchanged (55 KB gzip).

---

## Phase 6 · Exhibition page: done (28 Nov 2026), waiting for review

Plan: the "artikel: Phase 6 plan" doc (Matt's answers: generated images in the repo; the virtual-exhibition button shows disabled before it opens).

### What to look at (`npm run dev` → /exhibition.html, or the Vercel preview of the `phase-6` branch)

- **Darkroom hero** (`src/modules/darkroom`): the featured print develops from blank paper in 3.5 s (shadows, then midtones, then highlights, with a settling tray ripple) and the red safelight fades. Click a contact-sheet frame (or use the arrow keys) and it re-develops in 1.6 s; the copper grease-pencil box redraws round it. The develop ends **pixel-identical** to the source: in dev, `await __akDarkroomVerify()` in the console renders the last frame at full size and compares every pixel (result on the placeholder: 1280 × 1600, **0 differences**). The plain `<img>` paints first (LCP); a sheet of paper covers it only until the shader's first (paper) frame, and lifts by itself after 4 s if the module never runs.
- **Loupe** (`src/modules/loupe`): 240 px, ×3, over the contact strip, fine pointers only. It clones the strip into the lens, so frame numbers and the grease pencil magnify too. Ready for Stay in Phase 4.
- **Countdown and status** (`src/ui/status.ts`): the page refines the CMS status from the dates (upcoming → live at `opens-at` → archive after the run). Preview any state with `?status=upcoming|live|archive` and the virtual window with `?virtual=before|open|closed`. Archive: the hero reads "Shown at The H Dubai, 11 to 13 March 2027"; tickets, countdown, VIP, reserve and the virtual card hide; the ring stays as a record with no actions.
- **Print ring, in-page** (`src/modules/print-ring`): a 100 vh stage pinned for 200 vh; scroll turns the ring 1.25 turns. **There is no wheel listener on the page** (checked: an 800 px wheel scrolls the page 785 px). Click a front print, or "Enter the print room".
- **Print room**: full-screen overlay with the original behaviour: wheel (snaps to a print 0.16 s after the last event), drag (6 px threshold, momentum, tilt 0.28°/px), ←/→ glide, ↑/↓ tilt, Enter opens the front print, Esc closes the print then the room. Opening straightens the rail, rolls the others up nearest-first, and the panel rises at 1.5 s: No / title / year / edition / remaining / size / story, **Reserve this print** (or "Join the waiting list" at 0 remaining; opens the reserve sheet prefilled) and **See it in the virtual exhibition** (disabled "From 11 March" until it opens). Thumbnails (the open print + next 3) follow its corner; hover or click one for the ink-soak change. **Front view** and **Gallery light** (the theme drop; photographs never recolour). Focus is trapped in the dialog and returns to where it came from.
- **Keyboard and screen readers**: the 30 `[data-ak-print]` items stay in the DOM (visually hidden when the ring is on). Tabbing to one turns the ring to it and outlines the caption; its "Enter the print room" button opens that print.
- **Fallbacks**: reduced motion → no pin, Previous/Next buttons, everything jumps, no physics; no WebGL2 → the grid as before; JS off → the grid and a static hero. WebGL context loss rebuilds on restore.
- **Placeholder prints** (`scripts/placeholder-prints.mjs`, `npm run placeholders`): 30 abstract tonal fields at varied aspect ratios (no people, no text in the image), so the ring widths and the develop can be tested until Q3. Swap `printImage()` in `src/render/exhibition.ts` for the supplied files.

### Notes and approximations

- The reference gives the wheel spring as "stiffness 30" without units; I calibrated it to the reference's own check values (target 2 → 0.25 @0.2 s, 1.12 @0.5 s, 1.83 @1 s, 1.98 @1.5 s). Drag uses the same scaling.
- Gallery light: the canvas drop is exact (radius, wobble, 1.9 s ease); the room's UI text switches colour as the edge passes the controls rather than with a per-pixel `background-clip` gradient.
- Numbers of prints facing away are hidden (they floated over the front prints as DOM text).
- A faint 1.6 px edge on the paper mount keeps prints readable on the bone page in Gallery light.
- Initial JS is unchanged (55 KB gzip incl. GSAP/Lenis). Lazy: print ring 14 KB, darkroom 2.2 KB, loupe 0.9 KB gzip.

### New interface labels (need approval)

Front view · Gallery light (both named in docs/05) · Year · Edition · Remaining · Size (print panel) · "From 11 March" on the disabled virtual button · Previous / Next (reduced-motion ring).

### Still waiting on

Q3 (prints, titles, years, stories, featured print and contact sheet, rights) · Q4 (price stays off) · Q6 (RSVP codes) · Q7 (opening time, end of the run: the countdown "until" uses the last event day for now) · Exhibbit URL and whether it can be embedded.

---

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
| Doors: stock photo, leaves turned in CSS (H7 film not needed) | Phase 5 |
| ~~Exhibition hero shows a tone card, no develop shader; prints are a grid~~ | done in Phase 6 |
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
- Originals now live in `assets-src/ref` (moved out of `public/`, so they aren't deployed).

## Tweaks before Phase 9 (branch `tweaks`, 2026-12-01)

Matt's ten tweaks from his review of Phases 0–8.

1. **Sound invite.** On desktop it's now a small outlined note in the bottom-left corner. It disappears on the first scroll (40 px). If the visitor is already scrolling, it never appears.
2. **Lens readout.** On desktop the focal length and aperture are larger (28–44 px), boxed, and labelled "Focal length · aperture" (`copy.story.lensLabel`, [UI]).
3. **Iris.** The spiral shader is replaced with a nine-blade diaphragm. The aperture sides extend as straight seams (the pinwheel you see inside a real lens). Each blade has its own facet light, an edge highlight and a contact shadow, plus scene light spilling over the blades.
4. **Hero.** New hero photo: Volodymyr Lymariev (Unsplash ugqI4poLV-g). It's cropped so the amber eye matches the macro iris, with the pupil at 0.55 / 0.32. The previous blue-eyed hero and Matt's option B are kept in `assets-src/ref/alternates/`. Credits are in docs/09.
5. **Viewfinder.** It's now twice the size (a sixth of the stage, 240 × 160 at 1440), with a larger readout and AF point. Each shot keeps its hour, time and settings. At the end of the day the roll becomes a contact sheet, and the visitor can save it as a PNG ("Save your contact sheet", [UI], needs approval).
6. **The Voice.** Episodes 1–6 now have their YouTube IDs. They show YouTube's own thumbnails, and the play button works. The YouTube platform link goes to the channel. Titles, guests, dates and durations are still [TBC] (Q8).
7. **Golden hour print.** The ink is now champagne `#F6E8CC` at 0.92, so it reads on the brass texture.
8. **Fingerprint text.** There's one print per hour, each carrying only that hour's eight lines (`npm run print-bitmap` writes `<hour>-1200/3200.webp` and `<hour>.svg`). The page loads the current hour's mask and warms its neighbours. The loupe and the phone zoom follow the hour. Weight: about 365 KB per hour on the page, and about 1.4 MB per hour for the loupe, loaded only on use.
9. **Socials (Q14 answered).** The footer, the About contact block and the exhibition footer now link to YouTube, YouTube Community, Facebook, Instagram and LinkedIn.
10. **Said of us (Q9 still open).** Four **sample** quotes, written from Marc's public profile. Each is tagged "Sample quote" and credited only to a role, never to a real name or hotel. `sample: true` and `permission: false` in `content/endorsements.json`. They must be replaced with real endorsements before launch.

### Hero follow-up (2026-12-01)
- The hero face follows the hotel clock: the petal portrait (Sahand Hoseini) for dawn and morning, the amber eye (Volodymyr Lymariev) for midday and golden hour, and the black-and-white face (Jose A. Thompson) for dusk and night. `?face=amber|petal|bw|blue` forces one (`src/ui/hero-face.ts`).
- The macro iris is graded in the shader to match each face (`u_grade`, `u_gradeRing`; the values are in `data-ak-face-alts`).
- Static HTML and no-JS visitors get the amber face. JS swaps the image for the other hours, so the hero image is downloaded twice on those hours. Before launch, choose the face at the server/CDN (or in Webflow) instead.
- Episodes 1–6: titles, series and dates come from the YouTube pages. Durations are [TBC], and so is the date for episode 3.

## Client showcase (2026-12-01)

For the pitch to artikel:, each home-page chapter also runs on a page of its own, with no site nav or footer: `/showcase/` (index), `/showcase/story`, `/showcase/image`, `/showcase/sound`, `/showcase/stay`, `/showcase/checkin`. A thin bar links the pieces and an end card leads to the next one. The sections are the home page's own markup (`PIECES` in `src/render/home.ts`, rendered by `src/render/showcase.ts`), so nothing is duplicated. `?hour=dawn|morning|midday|golden|dusk|night` starts any page at that hour (`src/stores/hour.ts`). The bar's labels reuse the nav copy.
