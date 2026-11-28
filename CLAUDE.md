# artikel: website — project rules for Claude Code

You are building the first draft of the new **artikel:** website (artikeluae.com). artikel: is a brand storytelling practice for luxury hospitality, based in Dubai. Tagline: **"Hospitality, told as an art form."**

Read these before writing any code, in this order:
1. `docs/01-brief.md`: what we're building, and why
2. `docs/02-architecture.md`: stack, folder layout, the module contract, the Webflow port
3. `docs/03-design-system.md`: tokens, type, motion, components
4. The spec for the page you're working on: `docs/04-home.md`, `docs/05-exhibition.md`, `docs/06-about-contact.md`
5. `docs/07-content.md`: every word on the site. **Never write your own marketing copy.** If a string is missing, use the `[TBC: …]` placeholder pattern.

Supporting docs: `docs/08-cms-schema.md`, `docs/09-assets.md`, `docs/10-higgsfield.md`, `docs/11-open-questions.md`, `reference/`.

## Non-negotiables

- **Brand name.** It's always lowercase with a colon: `artikel:`. Never "Artikel" or "ARTIKEL" in visible copy (the `<title>` is `artikel:`).
- **Static first, motion second.** Every section has to work and look finished with JavaScript off and with `prefers-reduced-motion: reduce`. Motion is a layer on top of a complete page, never a replacement for one.
- **All copy is real DOM text.** No copy baked into images, canvas or video. The fingerprint microtext is the one exception, and it's also mirrored in a visually hidden list.
- **DOM is the source of truth.** Interactive modules read their content from the DOM (data attributes and child elements), not from JSON. In the prototype a small render step turns `/content/*.json` into DOM. In Webflow the CMS does that job. This rule is what makes the Webflow port possible.
- **No invented facts.** No invented stats, clients, quotes, prices, dates, episode titles or guest names. Use placeholders marked `[TBC: what's needed]`.
- **Never alter or AI-generate an artist's photographs.** Pattie Boyd's images are shown as supplied. Effects like the "darkroom develop" happen in a shader on top of the untouched image.
- **No real fingerprints.** The Stay fingerprint is generated procedurally (`scripts/fingerprint`). Never trace a real person's print.
- **Audio never autoplays.** Sound starts only after a user gesture. The setting is stored in `localStorage` as `ak:sound`. The default is off.
- **No hijacked wheel scrolling** in normal page flow. Scroll-driven sequences use pinned sections (GSAP ScrollTrigger and Lenis). Wheel-to-rotate only happens inside the full-screen Print Room overlay, which the user opens on purpose.
- **Keep accounts and brands separate.** This repo is artikel: only. Don't reference any other client, agency or brand.

## Stack (summary; full detail in docs/02)

- Vite, multi-page (`index.html`, `exhibition.html`, `about.html`), vanilla TypeScript, no framework
- GSAP 3 with ScrollTrigger, SplitText and CustomEase (all free); Lenis for smooth scroll
- WebGL2. Use raw WebGL2 or OGL for shaders. **No Three.js** unless a module really needs it.
- Native Web Audio API (no Howler)
- Images: `sharp` build script produces AVIF, WebP and JPEG at 640/1280/1920/2560 widths
- Deploys: Vercel preview per branch

## Commands

```bash
npm run dev          # local dev
npm run build        # production build to /dist
npm run images       # regenerate responsive images from /assets-src/ref
npm run fingerprint  # regenerate the Stay fingerprint SVG paths
npm run lint && npm run typecheck
```

## How to work

- Work in the phases in `docs/00-kickoff-prompts.md`. Finish a phase, show it working (start the dev server and list what to look at), then stop and wait for review.
- At the end of each phase, update `PROGRESS.md`: what's done, what's stubbed, and what's waiting on an open question (reference its number in `docs/11-open-questions.md`).
- Each interactive module lives in `src/modules/<name>/` and exports `init(root: HTMLElement): () => void` (a destroy function). It finds its root with `[data-ak-module="<name>"]`.
- Performance budget: on a mid-range phone over 4G, LCP under 2.5 s and CLS under 0.05. Initial JS under 120 KB gzipped, not counting GSAP. Lazy-init every module with IntersectionObserver.
- Test at 375×812, 768×1024, 1440×900 and 2560×1440. Test with reduced motion on and with sound on and off.
- Accessibility: WCAG 2.2 AA contrast, visible focus states, every control reachable by keyboard, and a "Skip the experience" link that jumps past the four chapters.
- British English throughout ("colour", "centre", "programme").
