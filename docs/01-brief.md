# 01 · Brief: artikel: website, first draft

Prepared by Matthew King · 28 November 2026 · Version 1 (for the Claude Code build)

---

## Read this first: risks and decisions

These come before the creative because they change what gets built.

1. **Timeline versus ambition.** The full site is due **before 30 December 2026**, about 4.5 weeks away. The home page has five bespoke, scroll-driven pieces (eye-to-lens, viewfinder, sound plate, fingerprint loupe, hotel doors), and the exhibition page adds the print ring. That's a lot for four weeks with review rounds. **Mitigation:** build static-first (every section looks finished before any motion is added), give each chapter **one** signature move, and ship the exhibition page first because ticket sales start mid-January.
2. **Direction drift.** In November the agreed direction was *"less cutting-edge animation/scroll, more impactful and detail-oriented."* This outline brings back a lot of scroll choreography. The answer is to judge every effect by whether it **reveals detail** (focus, the loupe, the viewfinder) or just moves things around. Cut anything that only moves things around.
3. **Image rights.** All 41 reference images are Unsplash downloads. The 7 from the Getty Images account are very likely **Unsplash+ images, which need a paid licence**, and 3 of them are CGI renders. They sit in `public/assets/ref/_hold-licence-check/` and aren't used. The other 34 are under the free Unsplash licence. Fine for the concept, but see the next point.
4. **A photography practice built on stock and AI imagery.** artikel:'s Image service promises *"Pictures that make a promise the hotel can keep."* If the home page's hotel images turn out to be stock or AI-generated, that undercuts the claim. **Recommendation:** for launch, swap the Image section frames for artikel:'s own hotel photography where they have it. Higgsfield is for motion and atmosphere (doors, sound plate, eye loop), not for fake hotel portfolio work. This is a decision for Marc (open question Q11).
5. **Sound licensing.** artikel: sells music styling *and licensing guidance*, so its own site has to be licensed correctly. We need a source for the six hour-by-hour tracks (Q2). The prototype uses clearly labelled placeholder audio.
6. **Things that changed since the client PDF.** Prints are **reserved** online and sold at The H, not bought online. The live stream is out of scope. Endorsements of Marc replace the client logo wall. Only Pattie is announced from the 2027 programme. The brunch venue differs between documents (Q5).
7. **Brand assets.** The brand Drive (`artikel_brand_pack`: 01_style_guide, 02_logo, 03_fonts) shows up empty through the Drive connector. Download the fonts and logo by hand into `/brand` before Phase 0 (Q1).

---

## 1. Who artikel: is (from the 2027 positioning, by Marc Cox)

- **Statement:** artikel: is a brand storytelling practice for luxury hospitality. We tell a hotel's story through image, word and sound, and we stay to see that it's kept.
- **Thesis:** every hotel image is a promise, and it is settled at check-in.
- **Market:** luxury hotels only. **Buyers:** GMs, owners and brand directors, at independents and groups.
- **Four services:** Story · Image · Sound · Stay.
- **Around the services:** *The Programme* (artikel:'s own photography exhibitions: the proof it can stage an experience people travel to) and *The Voice* (The Dubai Hospitality Table, The Image of Hospitality Podcast, the books).
- **Exhibition naming:** "As told by …". The artist always comes first. The site says *told as an art form*; the walls say *as told by*.

## 2. What the site has to do

| For | It must |
|---|---|
| Hotel GMs, owners, brand directors | Understand the practice in one visit, feel the craft, and start a conversation ("check in") |
| Exhibition audiences | Find the current show, book tickets (Platinumlist), request VIP access, reserve a print, plan the visit |
| artikel: team | Add a new exhibition each quarter, plus events, prints, podcast episodes and endorsements, **without Matt** (Webflow CMS) |

## 3. Sitemap (3 pages agreed in scope)

The positioning deck proposed six pages. The agreed scope is three, and the other three are folded in as sections.

| Page | URL | Holds |
|---|---|---|
| Home | `/` | Hero · **Story · Image · Sound · Stay** · Ready to check in? · The practice (text index) · The Programme preview · The Voice (podcast) · Said of us · Footer |
| Exhibition (CMS template) | `/exhibitions/[slug]` (first: `/exhibitions/as-told-by-pattie-boyd`) | Everything for the current show, plus the programme archive at the foot. The nav item "The Programme" links to the featured exhibition. |
| About & Contact | `/about` | Statement, leadership, the practice, the Programme and the Voice in brief, said of us, contact and the registration-card form |

## 4. The experience idea (what we added to the outline)

### 4.1 One hotel day, one clock
Image, Sound and Stay **all** run from dawn to night. Built separately, that repeats three times. Built together, it becomes the site's spine: **one shared `hour` state** (Dawn · Morning · Midday · Golden hour · Dusk · Night) drives:
- a small **hotel clock** in the nav (`06:12 · Dawn`)
- the Image frame, the Sound track and the Stay texture
- and if sound is on, the track crossfades as the visitor scrolls through the hours.

**On first load the site uses the real hour in Dubai** (Asia/Dubai). A GM in London at 9 am sees Dubai at noon. *The site keeps hotel time.*

### 4.2 Iris to iris (Story)
The eye's **iris** and the lens's **iris diaphragm** share a name. That's the bridge: we push into the pupil until the screen is black, and the black becomes a closed **aperture** whose blades open onto the hotel. Then we pull back through the lens elements, racking focus at each focal length. Story is about how a hotel is *seen* before it's *stayed in*.

### 4.3 The loupe is the inspector (Stay)
Stay is *unannounced mystery stays*. The magnifier over the fingerprint isn't just a gimmick: it's the inspector's loupe. From across the room it's a fingerprint; up close, it's the hotel's own words. That **is** the Stay service.

### 4.4 Checking in (CTA)
The contact form is a **hotel registration card**. The submit button says "Check in". The doors open onto it.

### 4.5 One loupe, used twice
The Stay loupe module comes back on the exhibition page, over Pattie's contact sheet. It's the same object across the site and the photographer's tool.

## 5. Experience principles (use these to settle disputes)

1. **Detail over spectacle.** Each motion reveals something: focus, texture, words, light.
2. **One signature move per chapter.** Everything else is quiet: fades, rises, nothing bouncy.
3. **Dark, warm, lit from within.** Racing-green black, bone and copper. Lamplight, not neon.
4. **Hotel manners.** Never shout, never autoplay, never trap the scroll. Always offer the quiet way through ("Skip the experience", reduced motion, sound off).
5. **Works on a phone in a lobby.** Most exhibition traffic will be mobile.

## 6. Out of scope for the first draft

Live stream · online print checkout · ticketing/payments (Platinumlist handles them) · Arabic (confirmed not needed) · the merchandise shop · a member area · a single CRM database (Webflow forms email contact@artikeluae.com; a CRM hook is phase 2).

## 7. Tooling roles

| Tool | Role |
|---|---|
| **Claude Code** | Builds the prototype (this repo), writes all module code, image pipeline, fingerprint generator, Webflow port |
| **Webflow** | Production host and CMS (Exhibitions, Events, Prints, Partners, Episodes, Endorsements), forms, SEO. GSAP is enabled in Site settings. |
| **Higgsfield** | Motion assets: eye idle loop, hotel doors, sound-plate and record-player loops, optional relit hotel frames. Prompts in `docs/10-higgsfield.md`. |
| **MotionSites** | Technique references: `print-ring` (exhibition prints), `infinity-zoom` (nested zoom for Story). Saved in `reference/motionsites/`. |
| **Uberdesigner** | ⚠ Couldn't identify this tool. Send the link and we'll fold its prompts in (Q12). |
