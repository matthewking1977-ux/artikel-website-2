# 10 · Higgsfield asset prompts

**Rule of thumb:** use Higgsfield for **motion and atmosphere**: an eye that breathes, doors that open, a record that turns. Don't use it to fake hotel portfolio photography on a photography practice's site (brief risk 4), and **never to generate or alter Pattie Boyd's work, Pattie herself, or any real person**.

Every asset has a code-only fallback, so nothing here blocks the build. Generate in this priority order: **H7 → H6 → H1 → H4 → H2 → H8**, then the optional ones.

**Global constraints (add to every prompt):** no text, no logos, no brand marks (no Leica or other camera branding), no recognisable landmarks or real hotels, no watermark, photoreal, gentle natural film grain, colour palette leaning warm neutral / deep green / copper.

**Delivery:** save to `public/assets/gen/` with the file names below. Frame sequences: `npm run frames -- <video> <name> <count>` (ffmpeg → WebP, 1600 w and 900 w).

---

### H0 · Original eye, no real person (recommended)
**Why:** `story-01-eye-face` is an identifiable person from a free Unsplash image, which comes with **no model release**. For a commercial hero, an original generated eye removes that risk.
- **Text-to-image, 3:2, highest resolution:** "Editorial beauty macro photograph of a single human eye and the brow above it, three-quarter crop of the face, the eye in the upper-left third of the frame, iris a warm hazel with amber flecks, natural skin texture with fine pores, soft north-window light from the left, the background falling into deep shadow, shot on a 100mm macro lens at f/4, calm, timeless, quiet luxury, no makeup glamour."
- Then a **4:5 / 9:16 mobile variant** with the same eye placed in the upper third.
- Also generate the **macro iris** to pair with it: "Extreme macro of the same hazel-amber iris, filling the frame, pupil exactly centred, fine iris fibres sharp, two small soft catchlights, deep black pupil." Line up the two pupils as in docs/04.
- Files: `h0-eye-face-3x2.png`, `h0-eye-face-9x16.png`, `h0-eye-macro.png`

### H1 · Eye idle loop (hero, before the first scroll)
- **Image-to-video**, start frame = the chosen face still (H0 or `story-01`), 16:9 and 9:16, 5–6 s, and the end frame identical to the start frame (for a seamless loop).
- "Locked-off camera, no zoom, no camera movement. The eye is alive and calm: one slow natural blink around the 3-second mark, tiny involuntary eye movements, the pupil dilating very slightly as if the room light softens, a single lash catching the light. Skin and lashes stay sharp. Nothing else in the frame moves."
- Files: `h1-eye-idle-16x9.mp4`, `h1-eye-idle-9x16.mp4` (H.264, CRF 20, plus a WebM)

### H2 · Push into the pupil (optional richness for Story beat 2)
- **Image-to-video** from the macro iris. 16:9, 5 s.
- "A steady, continuous dolly straight into the exact centre of the pupil. As we travel, the iris fibres show real depth and parallax, like flying over a landscape; the pupil contracts slightly; no rotation, no cut; the last second is pure black."
- Export as a 90-frame sequence: `h2-pupil-push/`
- Fallback: code scales the still (docs/04). That works fine; this only adds parallax.

### H3 · Iris diaphragm reference (optional)
- **Text-to-image, 1:1:** "Front view of a closed camera lens iris diaphragm, nine curved matte graphite blades meeting at a tiny central point, a thin copper rim light around the outer housing, pure black background, studio macro product photograph."
- It's a **look reference** for the shader blades, not used directly. File: `h3-iris-ref.png`

### H4 · One room, six lights (Image section; concept-grade only)
**Step 1, base frame (text-to-image, 3:2):** "Editorial interior photograph of a luxury hotel suite overlooking the Arabian Gulf, shot from the doorway on a 35 mm lens at eye height: a low king bed with crisp white linen, pale travertine floor, walnut panelling, a single reading chair and brass floor lamp beside a floor-to-ceiling window with sheer linen curtains, calm sea and a distant low coastline beyond, no recognisable landmarks, no people. Quiet luxury, restrained styling, magazine hotel photography."

**Step 2, relight (image edit with the base as reference; keep composition, furniture and camera identical; change only the light):**

| Hour | Lighting prompt |
|---|---|
| Dawn | "Blue-grey pre-dawn light, the first pale pink glow on the horizon, lamps off, very low contrast, cool shadows." |
| Morning | "Bright fresh morning sun entering from the left, crisp shadows of the window frame across the bed, clean whites." |
| Midday | "High overhead midday light, sea a vivid turquoise, the room bright and cool, minimal shadows, curtains half drawn." |
| Golden hour | "Low warm golden sun from the right, long amber light shafts across the floor and bed, glowing linen, rich warm shadows." |
| Dusk | "Blue hour: deep blue sky, the brass floor lamp switched on giving a warm pool of light, the window reflecting the lamp." |
| Night | "Night, dark sea with distant lights on the horizon, bedside and floor lamps on, warm low light, the turndown done with the bed corner folded." |

- Files: `h4-room-dawn.png` … `h4-room-night.png` (≥ 3000 px wide)
- ⚠ If artikel: has its own hotel photography, use that instead (docs/01 risk 4).

### H5 · Light-passing transitions (optional)
- **Image-to-video with start and end frames** (consecutive H4 hours), 5 s, locked camera: "Time passes in the room: the sunlight moves slowly across the floor and walls and changes colour; nothing else moves." The code wipe is the fallback.

### H6 · Record player, slow motion (Sound)
- **Text-to-video, 1:1, 8 s, seamless loop:** "Extreme macro in slow motion of a turntable stylus riding the groove of a spinning black vinyl record, a walnut plinth and polished aluminium tonearm, warm tungsten side light raking across the grooves, dust motes drifting through the beam, very shallow depth of field, locked-off camera, black surroundings. No label text, no brand names."
- Files: `h6-record-1x1.mp4` and a WebM; poster `h6-record-poster.jpg`

### H7 · The hotel doors (Check-in)
**Step 1, start frame (text-to-image, 16:9, plus a 9:16 variant):** "Symmetrical, eye-level, locked-off photograph of a grand hotel entrance at night: tall double doors of bronze-framed glass with long vertical brass handles, set into pale travertine walls, the doors closed, warm amber light glowing softly from the lobby through lightly frosted glass, polished stone threshold reflecting the glow, the night outside a deep green-black. No people, no signage, no logos."

**Step 2, image-to-video, 6 s:** "The camera stays perfectly still. The two doors swing slowly and smoothly open inward, away from the camera, revealing a soft wash of warm golden light that spills out across the threshold toward the viewer. No one comes through. The motion is slow, weighty and silent, like heavy doors on good hinges."
- Export a 72-frame sequence: `h7-doors-16x9/`, `h7-doors-9x16/`. Also `h7-doors-closed.jpg` (static fallback).

### H8 · Chladni plate (fallback/poster for Sound)
- **Text-to-video, 1:1, 10 s:** "Top-down macro of a square dark graphite metal plate covered in fine golden sand, the plate vibrating so the sand dances and gathers into crisp symmetrical geometric nodal patterns, each pattern dissolving and re-forming into a more complex figure, single soft top light, black surroundings, hypnotic and precise."
- Used only when WebGL is unavailable, and as the reduced-motion still (take one frame). File: `h8-plate-1x1.mp4`

### H9 · Texture drifts (optional, Stay)
- **Image-to-video** from each `stay-0x` texture, 6 s, loop: "Macro, almost imperceptible movement: the fabric breathes/ripples very slightly in a soft draught (for linen, cotton, silk, suede); for marble and brass, a slow raking light moves across the surface." CSS Ken Burns is the default; use these only if they look clearly better.

### H10 · Placeholder ambiences (optional)
- If you use Higgsfield audio for the prototype's six tracks, name them `PLACEHOLDER-<hour>.opus` and **confirm the commercial terms before launch**. The final tracks are a licensing decision (Q2).
