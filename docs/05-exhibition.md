# 05 · Exhibition page (CMS template): *As told by Pattie Boyd*

**URL:** `/exhibitions/as-told-by-pattie-boyd` · **Template:** Exhibitions collection (docs/08). Every section reads from CMS fields, so the next show (around June 2027) is a new CMS item, not a new page.

**Theming:** `--ak-accent` is set from the exhibition's genre (Music → oxblood `#6E2B2B`). It's used for hairlines, the countdown band, hover fills and print-ring rails. The rest follows the site system (night / racing / bone).

**Source content:** the client's draft `reference/client/As-told-by-Pattie-Boyd-website-home-page.pdf`, adjusted for what was agreed afterwards (see "Changes from the client draft" at the end).

Section order:

| # | Section | Module |
|---|---|---|
| 1 | Hero: darkroom develop + contact sheet | `darkroom`, `loupe` |
| 2 | Countdown band | `countdown` |
| 3 | The story | none |
| 4 | Quote band | none |
| 5 | The week (events) | none |
| 6 | Prints: the print ring | `print-ring` |
| 7 | Virtual exhibition (Exhibbit) | none |
| 8 | Pattie's books and shop | none |
| 9 | Stay for Eid (The H Dubai) | none |
| 10 | VIP priority access | form |
| 11 | Partners | none |
| 12 | Newsletter (two consents) | form |
| 13 | Visit | none |
| 14 | The Programme (other exhibitions) | none |

---

## 1 · Hero: "Darkroom"

**Intent:** her photographs, her story. The hero image *develops* like a print in a tray, then the visitor can study the contact sheet with the photographer's loupe (the same loupe as Stay on the home page).

### Layout (desktop)
- Night background with a faint red safelight glow at the top edge (radial `rgb(140 20 10 / .12)`). It's gone once the image has developed.
- Left (5 cols): label `{ex.hero.label}` "11 to 13 March 2027 · The H Dubai"; H1 "As told by" / *"Pattie Boyd"* (italic line); `{ex.hero.sub}` italic lead; `{ex.hero.body}`; buttons **Book tickets** (Platinumlist, new tab) and **See the week** (anchor).
- Right (6 cols): the **featured print**, portrait 4:5, in a thin bone mount.
- Under the right column: a **contact-sheet strip**, 6 frames (CMS `heroGallery`, the first 6), small, black film edges with frame numbers in amber (`14A`, `15`, …), like a real contact sheet. The active frame has a copper grease-pencil box (an SVG hand-drawn rectangle).

### Interaction
- **Develop (on load, once):** the featured print starts as blank paper (bone) and develops over 3.5 s: a shader takes luminance from paper white towards the true image, shadows first then midtones then highlights (per-channel thresholds that ease in), with a faint "tray ripple" distortion that settles. The image pixels are never altered: the shader only animates the reveal and ends at the exact source image.
- **Contact sheet:** hovering a frame shows the loupe (240 px, ×3 magnification over the strip). Clicking a frame moves the grease-pencil box, and the featured print re-develops (1.6 s, faster) with that frame.
- **Mobile:** the print is full width; the contact strip scrolls horizontally underneath; tap to select; no loupe.
- **Reduced motion:** no develop (the image is shown straight away); the strip still switches images with a crossfade.

### Done when
- [ ] The develop ends on a pixel-identical image (compare a canvas readback against the source image).
- [ ] The first paint is the static `<img>` (that's the LCP), and the shader takes over without a flash.

---

## 2 · Countdown band
- An accent-tinted band. Before opening: `{ex.count.before}` "The exhibition opens in" with `DD days · HH hours · MM minutes` (tabular numerals; seconds are intentionally omitted, it's calmer). The target time is the CMS `opensAt` (2027-03-11T19:00+04:00 [TBC: exact opening time]).
- During the run: `{ex.count.during}` "Now showing at The H Dubai until [endDate]".
- After it closes: the band hides and the page shows the "archive" state (§14).

## 3 · The story
- Bone background. Left: label "The story", H2 `{ex.story.title}` "The woman at the heart of it all." Right: `{ex.story.body}` (2 paragraphs).
- Below: a strip of 5 images (CMS `storyImages`) at different heights, with captions if supplied. Each reveals with the image-reveal motion token.
- ⚠ The client's draft uses a Vogue cover and photos of Pattie with others. **Rights for each image must be cleared by artikel: / Pattie's team** (Q3).

## 4 · Quote band
- Racing green. Centred italic display: `{ex.quote}` "Music history, fashion history and cultural legacy, in one room." with `{ex.quote.sub}` "The H Dubai · One Sheikh Zayed Road" in `--t-label`.

## 5 · The week
- Bone. Label "The week", H2 `{ex.week.title}` "Three days. One story.", side note `{ex.week.note}`.
- Four **event cards** from the Events collection, sorted by `order`: image 4:5, `THURSDAY 11 MARCH · 14:00`, title, description, CTA text link. CTA types:
  - `platinumlist` → "Book on Platinumlist →" (new tab, with UTM `?utm_source=artikeluae&utm_medium=website&utm_campaign=astoldby-pattie`)
  - `rsvp` → "RSVP with your code →" ([TBC: how codes are redeemed, Q6])
  - `hotel` → "Book with the hotel →"
- Hover: the image scales 1.04; the accent hairline above the card draws in from the left.

## 6 · Prints: the print ring

**Intent:** thirty photographs, ten of each. A gallery of prints hanging on a ring, adapted from the MotionSites **print-ring** design (`reference/motionsites/print-ring.md`).

### What we keep from print-ring
WebGL2 ring of prints hanging from a dotted rail; paper physics (sway, flare, hem lift); click → the rail straightens, the neighbours roll up, the chosen print slides left and grows, and the details rise on the right; thumbnails and the "ink-soak" photo change; keyboard controls; reduced-motion rules; responsive tiers. Follow its maths and timings closely; they're tuned.

### What we change

| print-ring original | artikel: version |
|---|---|
| Full-page, non-scrolling, wheel turns the ring | **In-page section** (100 vh, pinned for 200 vh): scroll progress turns the ring about 1.25 turns, then releases. **No wheel hijack.** A button `{ex.prints.enter}` "Enter the print room" opens a **full-screen overlay** where the original wheel/drag/tilt behaviour applies; `Esc` or "Leave the print room" closes it. |
| 14 prints from Higgsfield sheets | **30 prints from the Prints CMS collection** (`data-ak-print` items in the DOM: image, title, year, story, edition, remaining). Load individual images, not sheets. |
| OMBRY wordmark, DARK / FRONT VIEW / LOAD PHOTOS controls | No wordmark (the site nav is there). Controls: `FRONT VIEW` and `GALLERY LIGHT` (the theme drop, swapping between night and bone). **Remove LOAD PHOTOS.** |
| Roboto / Arvo, lilac palette | Brand fonts; page = night (or bone in gallery light); ink = bone; muted = stone; rail dots = `--ak-accent` at 60%; paper border on all prints (bone, like mounted prints). |
| Project panel: SERIES / MOOD / SHOT / WORK + 3 note lines | Print panel: `NO 07 / 30`, **title**, `YEAR`, `EDITION` "Edition of 10", `REMAINING` "4 of 10 remain" (or "Edition sold out"), `SIZE` "16 × 20 in, signed" [TBC], then the print's story (CMS, max ~3 lines), then two actions: **Reserve this print** (opens the reserve form, prefilled) and **See it in the virtual exhibition** (Exhibbit deep link, live from 11 March). |
| "RETURN TO PRINTS" | "Back to the ring" |

- Caption, bottom-right: `07 / 30  ·  Title`.
- Remaining count: a **manual CMS number** that the artikel: team updates (sales happen at The H). If `remaining = 0` the Reserve button becomes "Join the waiting list".
- Price display is **off by default** ([TBC Q4]; the old brief said AED 7,350 + VAT, so confirm before showing).

### Reserve a print (Webflow form `print-reserve`)
A side sheet. Hidden fields `print_title` and `print_number`. Fields: name*, email*, phone*, country, "Collect at The H or ship?" (radio), message, consents (artikel: and The H, separate and unticked). Submit: "Reserve". Success copy: `{ex.prints.reserved}`.

### Headline copy around the ring
Label "Prints"; H2 `{ex.prints.title}` "Thirty photographs. Ten of each."; `{ex.prints.body}`.

### Done when
- [ ] The page scrolls normally past the ring with the wheel. The ring only takes the wheel inside the print room overlay.
- [ ] 30 prints load progressively (thumbs first), with no jank while scrolling.
- [ ] Every print is reachable by keyboard; Enter opens it, Esc closes it.

## 7 · Virtual exhibition (Exhibbit)
- Before 11 March: a teaser card, `{ex.virtual.before}`, with the date, and a "Remind me" link to the newsletter anchor.
- From the CMS `virtualOpensAt` until `virtualClosesAt`: a large card with a poster image and **"Walk the exhibition"** (opens the Exhibbit URL in a new tab; embed it only if Exhibbit allows iframes and it performs well on mobile [TBC]).

## 8 · Pattie's books and shop
- `{ex.shop.title}`, one line, and a button to Pattie's online shop **with the tracking code** (CMS `artistShopUrl`, which includes the code). New tab.

## 9 · Stay for Eid
- Racing green, with an image left (CMS `stayImage`; the client draft used a Dubai night aerial). H2 `{ex.stay.title}` "Make a weekend of it at The H Dubai."; `{ex.stay.body}`; button "Book your stay" → The H's package URL [TBC]. The package is fulfilled by The H, not on this site.

## 10 · VIP priority access (Webflow form `vip`)
- A short bone panel: `{ex.vip.title}`, `{ex.vip.body}`, and a form with name*, email*, phone*, company, "Which events?" (checkboxes from the Events collection), guests (1–6), message. Submissions go to contact@artikeluae.com [TBC whether Marc wants a different inbox].

## 11 · Partners
- "With thanks to our partners". The H Dubai first, then partner logos from the Partners collection (monochrome bone SVGs, 32 px tall, links in a new tab). Hidden if empty.

## 12 · Newsletter
- `{ex.news.title}` "Be the first to hear." `{ex.news.body}`. Email field, and **two separate unticked checkboxes**: "Send me news from artikel:" and "Send me offers from The H Dubai". Never one box for both.

## 13 · Visit
- The H Dubai, One Sheikh Zayed Road, Dubai · 11 to 13 March 2027 · "Getting here, parking and accessibility" (link or accordion [TBC content]) · FAQs · Terms · Privacy.
- An embedded map only as a static image linking to Google Maps (no heavy map JS).

## 14 · The Programme
- "More from the Programme": cards for other exhibitions where `status` is `upcoming` (only when confirmed) or `archive`. The first archive item is Terry O'Neill: The Greats (2005) [TBC: image and one-line description].
- **After this exhibition closes**, the same template shows an **archive state**: the hero says "Shown at The H Dubai, 11 March – [end] 2027", ticket/RSVP/VIP/reserve elements hide (driven by `status = archive`), the print ring stays as a record, and the virtual exhibition card hides.

---

## Changes from the client draft (what we deliberately changed)

| Client draft (PDF) | This build | Why |
|---|---|---|
| "Walk through the virtual exhibition … and buy from any print" | **Reserve** a print; the sale happens at The H | Agreed scope: prints sold at the exhibition through The H, with a reserve option on the website |
| "Watch live" section | Removed | Live stream taken out of scope (handled by the social team) |
| Brunch "at InterContinental Residences Business Bay" | Kept as the PDF says, **flagged** | Earlier documents said Kimpton (Q5) |
| `[Partner logo]` placeholders | CMS-driven, hidden when empty | So the team can add partners themselves |
| Static hero image | Darkroom develop + contact sheet + loupe | Engaging, and true to the photographer's craft |
