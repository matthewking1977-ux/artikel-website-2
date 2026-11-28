# 00 · Prompts to paste into Claude Code, phase by phase

Open the pack folder in Claude Code (`cd artikel-claude-code-pack && claude`). `CLAUDE.md` loads automatically. Paste one phase at a time, review, then move on. For the big modules (Story, Sound, Stay, Print ring), start in **plan mode** (Shift+Tab) so you can approve the approach first.

**Recommended order:** 0 → 6 → 1 → 2 → 3 → 4 → 5 → 7 → 8 → 9. The exhibition page (6) comes second because ticket sales open in mid-January.

Tip: if the MotionSites, Higgsfield and Webflow MCP servers are added to Claude Code (`claude mcp add …`), it can pull prompts, generate assets and build in Webflow directly.

---

## Phase 0 · Scaffold, design system, static pages (no motion)

```
Read CLAUDE.md and docs/01 to docs/03, docs/07 and docs/08.

Set up the project exactly as docs/02 §3 describes: Vite multi-page (index, exhibition, about), TypeScript, Lenis, GSAP (ScrollTrigger, SplitText, CustomEase), ESLint and Prettier, and the npm scripts in CLAUDE.md. Write scripts/images.mjs with sharp (AVIF/WebP/JPEG at 640/1280/1920/2560 widths, plus a 24px LQIP) and run it on public/assets/ref.

Build src/styles/tokens.css from docs/03 (fonts from /brand if present, otherwise the fallbacks in docs/03, with a TODO for Q1). Build the render layer (src/render/) that turns /content/*.json into the DOM structures and data attributes the modules will need.

Then build ALL THREE PAGES as complete, beautiful STATIC pages, with no scroll animation yet: every section from docs/04, docs/05 and docs/06, in the right order, with real copy from docs/07 and the reduced-motion layouts described for each section. The pinned chapters (Story, Image, Sound, Stay, Check-in) should use their reduced-motion layout for now. Nav, footer, forms (stubbed submit), hotel clock (live, Asia/Dubai) and the hour store (src/stores/hour.ts) should all work.

Stop when it runs locally. List what to look at, and create PROGRESS.md.
```

## Phase 1 · Story: "Iris to iris"

```
Read docs/04 §1 and reference/motionsites/infinity-zoom.md (technique only).
Plan first, then build src/modules/story as one pinned WebGL2 sequence: hero hold → push into the pupil (use the anchors in docs/09) → black with the line → iris diaphragm opens → four lens stops with focus racking → settle into the Story chapter mark.

Start with scripts/depth to make a depth map for image-01-dawn (Depth Anything V2 Small via Python transformers, CPU is fine). If that fails, fall back to the 3-mask approach in docs/04.

Keep the static hero as the LCP and swap to the canvas after load. Meet every "Done when" item, test scrubbing backwards, and test 375px and 1440px. Update PROGRESS.md.
```

## Phase 2 · Image: "The viewfinder"

```
Read docs/04 §2 and content/hours.json. Build src/modules/image and src/modules/cursor (the viewfinder state): six hours pinned at 100vh each, the WebGL light-wipe transition from each frame's lightDir, the viewfinder cursor with AF lock, a shutter that drops into "Your roll", hour chips, and the mobile centred viewfinder. It must call setHour() so the nav clock follows. Meet every "Done when" item. Update PROGRESS.md.
```

## Phase 3 · Sound: "The plate"

```
Read docs/04 §3. Build src/stores/sound.ts (Web Audio engine: gesture unlock, localStorage ak:sound, 2.5s equal-power crossfades, ducking, visibility suspend) and src/modules/sound: the GPU Chladni particle plate (ping-pong textures; resting modes per hour; when sound is on, the spectral centroid, RMS and onsets drive the plate), the brass dial, the track list with a live mini spectrum, and the nav sound pill in sync.
Use placeholder audio in /public/audio named PLACEHOLDER-<hour> (generate soft sine/noise beds with ffmpeg if nothing is supplied). Never autoplay. Meet every "Done when" item. Update PROGRESS.md.
```

## Phase 4 · Stay: "Every hotel has one"

```
Read docs/04 §4 and content/stay-microtext.json. First write scripts/fingerprint (procedural whorl → 70–90 ridge paths with minutiae → smoothed SVG with path lengths). Show me the fingerprint as a plain stroked SVG before going further.
Then build src/modules/stay (pinned six hours, texture crossfade with Ken Burns, print colour tween using the explicit colour pairs) and src/modules/loupe (shared: desktop lens ×4.5 with glass styling, keyboard control, mobile full-screen pinch-zoom sheet). Ridges carry the microtext via textPath. Add the visually hidden microtext list. Meet every "Done when" item. Update PROGRESS.md.
```

## Phase 5 · Check-in and the rest of the home page

```
Read docs/04 §5–§10. Build src/modules/checkin (pinned door frame-sequence scrub; if the Higgsfield frames in public/assets/gen/h7-doors-* are missing, build it with a placeholder sequence: two dark panels sliding apart over a warm gradient). Build the registration card and the key-card flip, the endorsement carousel, src/modules/voice-rail (lite-youtube featured player plus a draggable episode rail with placeholders) and the Programme preview from exhibitions.json (featured item only; never show drafts). Then add the preloader (docs/04 §0) and the nav behaviour (transparent over dark chapters, bone after Check-in, clock, sound pill, Check in button). Update PROGRESS.md.
```

## Phase 6 · Exhibition page

```
Read docs/05 in full and reference/motionsites/print-ring.md.
Build src/modules/darkroom (develop shader that ends pixel-identical to the source, plus the contact strip reusing src/modules/loupe), src/modules/countdown, and src/modules/print-ring, adapting print-ring exactly as the "What we change" table says: in-page scroll-driven section with no wheel hijack, plus a full-screen "print room" overlay with the original wheel/drag/tilt behaviour; 30 prints read from [data-ak-print] DOM items; the print panel; reserve side-sheet form. Use neutral placeholder prints until Q3 is answered (tone-only cards, never stand-in photos of people).
Then the rest of the page sections, all driven by exhibitions.json, events.json, prints.json and partners.json, including the archive state when status = Archive. Update PROGRESS.md.
```

## Phase 7 · About & Contact

```
Read docs/06. Build /about with the shared components (carousel, registration card). No pinned sections. Update PROGRESS.md.
```

## Phase 8 · QA and preview deploy

```
Do a full QA pass against CLAUDE.md and docs/02 §5–6:
- Lighthouse (mobile) for each page: report LCP, CLS, INP and the JS weight; fix whatever is over budget.
- Reduced motion on: every section must still read beautifully.
- Keyboard-only run-through of all three pages.
- Sound: confirm it never plays before a gesture; check the hidden-tab behaviour.
- 375, 768, 1440 and 2560 widths; Safari, Chrome and Firefox.
- Check copy against docs/07 (no invented strings) and list every remaining [TBC].
Then deploy a Vercel preview and give me the URL plus a short QA report in PROGRESS.md.
```

## Phase 9 · Webflow port

```
Read docs/02 §7 and docs/08. Using the Webflow MCP: create the CMS collections exactly as docs/08, import the content JSON, create the Variables from tokens.css, and rebuild the three pages (the exhibition page as the Exhibitions template) using the same class names and data attributes. Build the production JS bundle with GSAP marked external, host it on Vercel, and add it to the Webflow footer custom code. Turn on GSAP in Site settings. Recreate the forms with the field names in docs/08. Then run the Phase 8 QA again on the Webflow staging domain.
```
