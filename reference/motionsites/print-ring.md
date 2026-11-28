# MotionSites · Print Ring: reference for the exhibition prints

Source: https://motionsites.ai/?prompt=print-ring. The **full original prompt** (including its demo media, OMBRY branding and the "load photos" feature, which we don't use) is available from the MotionSites MCP (`get_prompt print-ring`) or the site. If you have a MotionSites membership, the ready-made HTML can be the starting point.

Below are the parts we keep: geometry, physics, interaction and timings, condensed from the original with all values intact. **Adaptations for artikel: are in `docs/05-exhibition.md` §6 and override anything here.** (In-page scroll-driven ring plus a full-screen print room; 30 CMS prints; brand colours and fonts; print panel fields; no LOAD PHOTOS; "GALLERY LIGHT" replaces DARK.)

Units: CSS px, seconds, radians. W, H = viewport. Smoothstep = t²(3−2t), t clamped 0..1. "Approach at rate r" = move 1 − e^(−r·dt) of the remaining distance each step.

## Prints and layout
- Each print hangs by its top edge from a dotted circular rail, seen almost level; about six face the viewer.
- Print sizes vary (the original had widths 197–392 and heights 333–438 at a 1440×900 frame, gaps 16–96). **For 30 prints:** heights cycle H0 × 1, .74, .88, .66, .82 (rounded to 4 px); widths follow each photo's aspect, clamped .68..1.5; gaps 32–48 px.
- **Tiers:** tall when W/H ≤ 1.05; otherwise short when H ≤ 520 or W ≤ 860; otherwise wide.
- **Scale S:** tall = min(0.46H/504, W/430); wide/short = min(W/1180, min(0.56H, max(560, 0.315W))/504). H0 = 504S. Detail unit U = max(S, 0.68).
- Rail position = the running sum of widths and gaps at each print's centre. Circumference = that total, at least 2π·420·S. R = circumference/2π.
- Lens: 30° vertical FOV; D = (H/2)/tan 15°, so one unit at the front = one pixel. Clip planes 20 and 16000.
- A point x along the rail at curvature k: X = sin(kx)/k, Z = R − 2sin²(kx/2)/k, normal (sin kx, 0, cos kx). For k < 1e−6: X = x, Z = R, normal (0,0,1). Y = 0 at the rail, negative downward. Closed ring k = 1/R.
- Ring position is continuous, in prints; convert via the neighbouring print centres, wrapping by the circumference.
- Render: antialias, depth test, opaque canvas, clockwise front faces. Draw order: page colour (no depth) → prints → rail.

## Camera (pitch p; steep = 1 − cos p)
- Target lift = −H0(0.546 − 0.322·steep). Vertical lens shift = 0.0714·H0·(1 − steep) px downward (the horizon sits slightly below the middle).
- Distance = max(R + D; [2R|sin p| + H0 cos p]/(0.92·2·tan 15°); and when W < H, 2R|sin p|/(0.92·2·tan 15°·W/H)).
- Eye at X = pan, Y = lift + sin p·distance, Z = cos p·distance.
- Pitch, lift and distance each follow a softened critically damped spring: the goal approaches the target at rate 5, then v += [ω²(goal − x) − 2ωv]dt; x += v·dt. ω: pitch 5, lift 3.2, distance 3, project zoom/height 3.5.

## Print mesh and shading
- 12 × 14 grid; u across, v from 0 (rail) to 1 (free edge). Looseness = v^1.7.
- Position along rail = centre + (u − 0.5)·width + sway·looseness, on the curve; pushed along the normal by flare·looseness; Y = −height·v + hemLift·v².
- Photos cover their print (crop, never stretch). **Bordered prints (all of ours):** inset 6.2% of width on the sides and the same px at the top; bottom inset 1.55× the top. Antialiased paper edge.
- Light: colour × (0.9 + 0.12·dot(normal, normalize(−0.45, 0.35, 0.82))).
- Back faces: the photo mirrored, mixed toward the page colour by 0.22 (dark page) … 0.70 (light page), plus (1 − g)·0.09 brightness, where g = smoothstep(0.35, 0.9, page green channel).
- Roll-up by s discards fragments with v > 1 − s; not drawn at s ≥ 0.993.
- Far side: F = smoothstep((|angle| − π/2)/(0.35π)); effective roll = max(own roll, veil·F).

## Rail, marker, numbers
- Dots between neighbouring centres: round(distance/(16U)), at least 1, one exactly over each centre; 10-sided, 6.6U across, 12.5U above the rail; shear at top by tanh(r)·0.9·0.6·size where r = ripple value from |angle|/π × 0.5 s ago. Dot colour mixes to page by veil·F.
- Marker: fixed front-centre 16U square in ink, 1.5 units in front of the rail, page-coloured centre 2.5 units in front, inset 3.5U; it never turns.
- Numbers ("01"–"30"): anchored at the print's leading edge + 8U, 30U above, drawn 8 px above the projected point; front = ink, others muted. Opacity = [0.28 + 0.72·smoothstep((cos(angle·(1−flat)) + 0.2)/0.7)] × (1 − roll) × (1 − hidden). Hide numbers that are off screen or that touch UI.

## Turning (inside the print room overlay)
- Two simulation steps per frame; frame time clamped 1/240..1/30.
- **Wheel:** max(|dX|, |dY|) (lines ×33, pages ×H) ÷ px distance to the next print → added to the target. Goal approaches at rate 5; position follows on a critically damped spring, stiffness 30. 0.16 s after the last wheel event, round the target to a whole print. (Check: target 2 → 0.25 @0.2 s, 1.12 @0.5 s, 1.83 @1 s, 1.98 @1.5 s, at rest by 2.5 s.)
- **Drag:** starts after 6 px; target = start − dx/(distance to next); stiffness 140; tilt = start + 0.28°/px of downward drag, clamped −78°..84°. On release: if speed > 0.4 prints/s, carry 0.3 s of velocity, round, and go one further if that would stop < 0.14×speed ahead; else round to nearest.
- **Arrows:** ←/→ glide one print, cubic-bezier(.45,0,.12,1), 1.5 s (+0.2 s per extra print, max 2.2 s). ↑/↓ tilt ±12°. FRONT VIEW → tilt 0.
- **In-page mode (our addition):** scroll progress through the pinned section maps linearly to ring position (about 1.25 turns), fed into the same spring with stiffness 30; no wheel listener.

## Paper physics (per step)
- From the ring's rail position X (px): acceleration = second difference/dt², clamped ±30000; spin = velocity/R.
- Per print, w = 2π·√(H0/height): sway v += [0.85·acc − w²·sway − 2·0.34·w·v]dt (clamp ±0.6h); flare v += [spin²·R − w²·flare − 2·0.7·w·v]dt (clamp 0..0.8h). Drawn sway = 0.2h·tanh(sway/0.2h); drawn flare = 0.34h·tanh(flare/0.34h); hem lift = (sway² + flare²)/(2h)·0.7.
- Rail ripple: one spring, w = 2π·2.4, damping 0.3, driven by 0.1·acceleration; keep 256 steps of history. Reset history on resize.

## Opening a print
- Click a front-facing print (cos(angle) ≥ 0.15, hit-tested on its curved outline), or Enter/Space for the front one. The ring turns it to the front the shorter way while:
  - P → 1 over 2.4 s, cubic-bezier(.25,1,.5,1). flat = P², curvature = (1 − flat)/R (the ring straightens).
  - Blend by P: pitch → 0, lens shift → 0, distance → R + D/zoom, lift → (top − H/2)/zoom, pan → (W/2 − centreX)/zoom.
  - Wide: zoom = max(1, min(0.72H/height, 0.42W/width)), centreX = 0.27W, top = H/2 − zoom·(height/2 + 8U).
  - Others roll up: 1.75 s each, cubic-bezier(.86,0,.07,1), nearest first, 0.06 s apart by rank (rank capped at 8).
  - Veil goal = smoothstep(elapsed/1.7), two cascaded approaches (rate 9 rising, 2.4 falling).
  - At 1.5 s the panel text rises from translateY(105%): 1 s, cubic-bezier(.22,1,.36,1), +0.055 s per line.
  - Thumbnails (the opened print + next 3) clip in from inset(0 0 100% 0): 1.1 s, same curve, delayed 0.3 s + 0.07 s each; the row follows the print's bottom-left corner (16 px below in wide, 8 px otherwise).
- While open: a horizontal drag slides the print along the straight rail, edges kept 24 px inside.
- Outside wide: short → room = H − 72 − (thumbH + 8) − 10; zoom = min(room/height, 0.39W/width); centreX = 0.235W. Tall → head = 108 (≤ 560 px wide) else 100; room = max(40, textTop − 16 − (thumbH + 8) − head); zoom = min(room/height, 0.78W/width); centreX = W/2.

## Ink-soak photo change (thumbnails)
- Hover counts after 0.06 s; click counts at once; one change at a time; 2 s, e on cubic-bezier(.22,.24,.6,.84), soaking outward from the chosen thumbnail's centre.
- In print-height units from the print's top-left: front radius runs from (nearest − 0.5·0.56 − 0.03) to (farthest + 0.34 + 0.04) by e. d = distance − front − wave·sin(3θ + 0.7t), wave = 0.03(1 − 0.7e). Wetness = [1 − smoothstep(|d| over 0..0.5 ahead / 0..0.34 behind)]² × smoothstep(elapsed/0.14). Push both photos outward by wetness·0.02h. Blur spread = 1 + (2^(3.7·wetness) − 1)·(onscreen height/600); 10 golden-angle taps (2.39996 rad), radius √((i+.5)/10)·0.62·(spread−1) px. Old-photo share = smoothstep(d, −0.26, 0.26).

## Closing
- Triggers: back button, Esc, click on the stage, ←/→, Enter/Space, or the first wheel event (which only closes; then ignore the wheel for 0.9 s, +0.25 s while events keep coming).
- Words and thumbnails leave in .28 s, cubic-bezier(.4,0,1,1). P → 0 after 0.15 s over 2.8 s, cubic-bezier(.65,.04,.4,1). Prints unroll after 0.4 s, 2 s each, 0.07 s apart by rank. Veil goal = clamp(14·flat). Tilt → 0. Focus returns to the canvas.

## Theme drop ("GALLERY LIGHT" for us)
- Starts at the button centre; 1.9 s, cubic-bezier(.65,.04,.4,1). Radius = e·(1.12·distance to farthest corner + 8) × (1 + 0.05(1−e)·sin(3θ + 1.4t)); 2 px antialiased edge; the shader reads the new theme inside the radius. Text changes exactly at the edge via a background-clip:text radial gradient during the drop. The photographs never recolour.

## Caption
- Counter and title follow round(position); the title rises from translateY(105%) over 0.9 s, cubic-bezier(.16,1,.3,1), with no animation on first paint.

## Reduced motion and robustness
- Reduced motion: positions, tilt and zoom jump to their goals; sway, flare, ripple and the title rise are off; timed moves take 0.01 s.
- WebGL context loss: preventDefault, rebuild on restore. Esc always closes. Panels and thumbnails are `inert` while closed. If WebGL2 fails, show the prints as an accessible grid (our fallback) rather than a message.

## Acceptance (adapted)
- At 1440×900 the ring is ~1140 wide with the front print centred under the marker and about six prints readable across the front.
- Left alone it stays still. Scrolling the page past it never gets stuck.
- Open/close has no visible seam; thumbnails soak with no hard edge.
- Works from 320×568 to 2560×1440, portrait and landscape; no text under 11 px; no target under 24 px.
