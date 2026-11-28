# artikel: website: Claude Code build pack

Everything Claude Code needs to build the first draft of the new artikeluae.com: home (Story · Image · Sound · Stay), the exhibition page (*As told by Pattie Boyd*, as a CMS template) and About & Contact. It's built as a prototype first, then ported to Webflow.

## Before you start (about 30 minutes)

1. **Brand assets.** Download the Drive `artikel_brand_pack` (fonts, logo, style guide) into `/brand`. The connector couldn't read inside the folders. (Q1)
2. **Open questions.** Skim `docs/11-open-questions.md` and send Marc the client-side ones (Q2–Q11, Q13–Q15) today. None of them block the build start.
3. **Higgsfield.** Kick off H7 (doors), H6 (record) and H0/H1 (eye) from `docs/10-higgsfield.md` while Claude Code does Phase 0. Drop the outputs into `public/assets/gen/`.
4. **Claude Code.** `cd artikel-claude-code-pack && claude`, then paste Phase 0 from `docs/00-kickoff-prompts.md`.

## What's in here

| Path | What |
|---|---|
| `CLAUDE.md` | Standing rules Claude Code reads every session |
| `docs/00-kickoff-prompts.md` | The prompts to paste, phase by phase (0–9) |
| `docs/01-brief.md` | Enhanced brief: **risks first**, then the experience idea |
| `docs/02-architecture.md` | Stack, the module contract, performance, accessibility, the Webflow port |
| `docs/03-design-system.md` | Colour (contrast-checked), type, motion, components |
| `docs/04-home.md` | Home page, section by section, with "done when" checklists |
| `docs/05-exhibition.md` | Exhibition template, including the print-ring adaptation |
| `docs/06-about-contact.md` | About & Contact |
| `docs/07-content.md` | Every word on the site, tagged by source; [NEW] copy needs approval |
| `docs/08-cms-schema.md` | Webflow collections and forms |
| `docs/09-assets.md` | Asset map, what's still needed, image credits |
| `docs/10-higgsfield.md` | Generation prompts H0–H10 |
| `docs/11-open-questions.md` | Q1–Q17 with owners and defaults |
| `content/*.json` | Mock CMS data (same field names as Webflow) |
| `public/assets/ref/` | The 41 reference images, renamed and sorted by section (7 on hold for licence) |
| `reference/` | MotionSites technique notes (print-ring, infinity-zoom), the client's Pattie PDF, notes on the current site |

## Timeline (to 30 December)

| Week | Phases |
|---|---|
| w/c 30 Nov | 0 (static site) · 6 (exhibition page): ticket sales start mid-January, so this goes first |
| w/c 7 Dec | 1 (Story) · 2 (Image) |
| w/c 14 Dec | 3 (Sound) · 4 (Stay) · 5 (Check-in and the rest of home) |
| w/c 21 Dec | 7 (About) · 8 (QA and preview) · 9 (Webflow port) |
| by 30 Dec | Handover |
