# 03 · Design system

The brand palette comes from the 2027 positioning deck (slide 12). Values marked **derived** are proposals for the dark, atmospheric site and need Marc's sign-off. The current artikeluae.com background is `#0D1410`, which is close to our `night`.

## 1. Colour

```css
:root {
  /* Brand (positioning deck) */
  --ak-racing:      #0F2E22;  /* primary */
  --ak-bone:        #F3EFE6;  /* ground */
  --ak-copper:      #B87333;  /* accent */
  --ak-ink:         #1C2420;  /* text on light */
  --ak-stone:       #8C8A80;  /* support */

  /* Derived (for sign-off) */
  --ak-night:       #0A120E;  /* page background, dark chapters */
  --ak-copper-lift: #D08A4C;  /* copper for small text on racing green (5.2:1) */
  --ak-copper-deep: #9A5B24;  /* copper for small text on bone (4.7:1) */
  --ak-stone-deep:  #6B6960;  /* support text on bone (4.8:1) */
  --ak-line-dark:   rgb(243 239 230 / .14);
  --ak-line-light:  rgb(28 36 32 / .14);

  /* Programme accents, one per exhibition genre (CMS-driven) */
  --ak-music:   #6E2B2B;  /* oxblood (Pattie Boyd) */
  --ak-fashion: #B98A86;  /* dusk rose */
  --ak-cinema:  #1F2A44;  /* midnight */
  --ak-art:     #4E3249;  /* plum */
  --ak-culture: #C9B48A;  /* sand */
}
```

### Contrast rules (checked)
| Text | Background | Ratio | Use |
|---|---|---|---|
| bone | night | 16.5 | body and display on dark |
| bone | racing | 12.8 | body and display on green |
| copper | night | 5.0 | labels, links, CTA fill (night text on copper is also 5.0) |
| copper | racing | 3.9 | **large text only (24 px+)**; use `copper-lift` for small text |
| stone | night | 5.5 | captions, meta |
| ink | bone | 13.8 | body on light |
| copper / stone | bone | 3.3 / 3.0 | **large text only**; use the `-deep` variants for small text |

### Surfaces
- **Dark chapters** (Story, Image, Sound, Stay, Check-in): `night`, with photography carrying the colour.
- **Racing-green bands**: quote bands, the countdown, the footer.
- **Bone sections** ("daylight"): The practice, The Programme, The Voice, About. The switch from night to bone after Check-in should feel like walking out into the morning.

### Atmosphere
- Film grain over everything: SVG `feTurbulence` noise at 3–4% opacity with `mix-blend-mode: overlay`, regenerated at 12 fps (not 60). Off when reduced motion is on.
- Vignettes on full-bleed images: `radial-gradient(ellipse at center, transparent 55%, rgb(10 18 14 / .55))`.

## 2. Typography

**Brand fonts are in the Drive `03_fonts` (desktop/web). Drop the web files into `/brand/fonts`.** Until they arrive, use the current site's pair as a stand-in:

```css
--ak-font-display: "<Brand Display>", "Playfair Display", Georgia, serif;   /* TODO Q1 */
--ak-font-text:    "<Brand Text>", "Inter", system-ui, sans-serif;          /* TODO Q1 */
```

The client's Pattie Boyd page draft uses a high-contrast serif with a true italic for display, and a small tracked grotesk for labels. Copy that pattern.

| Token | Size (fluid) | Line height | Notes |
|---|---|---|---|
| `--t-mega` | clamp(64px, 11vw, 200px) | 0.92 | chapter words: *Story*, *Image*, *Sound*, *Stay* |
| `--t-display` | clamp(44px, 6.4vw, 112px) | 0.98 | hero lines, "Every hotel has one." |
| `--t-h2` | clamp(32px, 3.6vw, 60px) | 1.04 | section heads |
| `--t-h3` | clamp(22px, 1.8vw, 30px) | 1.15 | card titles |
| `--t-lead` | clamp(18px, 1.35vw, 22px) | 1.5 | intro paragraphs, display italic allowed |
| `--t-body` | 16–17px | 1.6 | text font |
| `--t-label` | 11–12px | 1.2 | text font, uppercase, `letter-spacing: .18em` |
| `--t-micro` | 3–4 px (rendered) | — | fingerprint microtext, text font |

- Display headlines use **one italic phrase** for emphasis (as in the Pattie draft: "As told by *Pattie Boyd*"). Never more than one per line.
- The chapter number pattern is `01 · Story`, set in `--t-label`.
- Tabular numerals for the clock, countdown and edition counts (`font-variant-numeric: tabular-nums`).

## 3. Layout

- 12-column grid; gutter 24 px (desktop), 16 px (mobile); page margin `clamp(20px, 4vw, 64px)`.
- Max text measure 62ch. Display copy may run wider.
- Vertical rhythm: section padding `clamp(96px, 14vh, 200px)`.
- Breakpoints: 480 / 768 / 1024 / 1440 / 1920.

## 4. Motion tokens

```css
--ease-out:    cubic-bezier(.16, 1, .3, 1);     /* reveals, rises */
--ease-inout:  cubic-bezier(.65, .04, .4, 1);   /* camera moves, crossfades */
--ease-snap:   cubic-bezier(.45, 0, .12, 1);    /* stepped moves (ring, hour chips) */
--dur-1: .45s;  --dur-2: .9s;  --dur-3: 1.4s;  --dur-hour: 1.8s;
```

- Text reveals: lines rise from `translateY(105%)` inside an overflow mask, 0.9 s `--ease-out`, staggered 0.06 s per line (SplitText by lines).
- Image reveals: `clip-path: inset(100% 0 0 0)` → `inset(0)`, 1.4 s `--ease-inout`, with a scale from 1.08 to 1 on the inner image.
- **No bounces, no elastic, no spin.** Nothing moves without a reason.
- Hour changes always take `--dur-hour` (1.8 s): light changes slowly.

## 5. Cursor

A custom cursor on fine-pointer devices only (`(hover: hover) and (pointer: fine)`). The native cursor stays available to assistive tech.

| State | Look |
|---|---|
| default | 6 px bone dot, follows with lerp 0.2; grows to 36 px ring on links |
| `viewfinder` | 3:2 corner brackets (120×80), centre AF square, readout strip under it (docs/04 §Image) |
| `loupe` | hidden; the loupe module draws its own lens |
| `drag` | 64 px ring with "Drag" label |
| `open` | 64 px copper disc with "Open" label |

## 6. Components

| Component | Spec |
|---|---|
| **Wordmark** | `artikel:` SVG from `/brand/logo`. Never retyped in a font unless the SVG is missing. |
| **Nav** | Fixed, 72 px tall, transparent over dark chapters, bone background after Check-in. Left: wordmark. Centre: `Story · Image · Sound · Stay` anchors with the active one underlined in copper. Right: hotel clock (`06:12 · Dawn`), sound pill, **Check in** button (copper outline). Mobile: wordmark, clock, menu; full-screen racing-green menu. |
| **Sound pill** | 2 animated bars when on (driven by the analyser) and a flat line when off. Label "Sound on" / "Sound off". `aria-pressed`. |
| **Button, primary** | Copper fill, night text, 14 px label caps, 48 px tall, 0 radius. Hover: fill wipes to bone from the left (0.45 s). |
| **Button, secondary** | 1 px bone line, bone text. Hover: fill wipes. |
| **Text link** | Label caps with `→`; underline grows from the left on hover. |
| **Chapter mark** | `01 · Story` label, then the chapter word in `--t-mega`, then the client's one-line definition in `--t-lead` italic. |
| **Hour chips** | Six text buttons in a row, `Dawn · Morning · Midday · Golden hour · Dusk · Night`; the active one has a copper underline and a small sun-position glyph. Radio-group semantics. |
| **Card (event / episode)** | Image 4:5 (events) or 16:9 (episodes); label line; h3; 2-line body; text link. Hover: image scales to 1.04 over 1.4 s. |
| **Registration card (form)** | Bone card on night with a fine double border (like a printed hotel card), a numbered field list, underlined inputs, labels in `--t-label`. Detail in docs/04 §Check-in. |
