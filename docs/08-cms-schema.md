# 08 · CMS schema (Webflow) and prototype JSON

The prototype's `/content/*.json` files use **exactly these field slugs**, so the port is a CSV import. The artikel: team must be able to add a quarterly exhibition, its events and prints, podcast episodes and endorsements **without developer help**.

Webflow notes: a multi-image field holds at most 25 images, so the 30 prints are a separate collection (which also gives each print its own fields). Use Option fields for anything that drives logic. Keep the number of reference fields per collection low.

## 1. Exhibitions (`exhibitions`): template page `/exhibitions/[slug]`

| Field | Slug | Type | Notes |
|---|---|---|---|
| Name | `name` | Plain text | "As told by Pattie Boyd" |
| Slug | `slug` | Slug | `as-told-by-pattie-boyd` |
| Artist | `artist` | Plain text | "Pattie Boyd" |
| Title prefix | `title-prefix` | Plain text | "As told by" (could be "Omar Sharif, as told by his family" style later) |
| Subtitle | `subtitle` | Plain text | italic lead |
| Intro | `intro` | Plain text | hero body |
| Genre | `genre` | Option | Music · Fashion · Cinema · Art · Culture |
| Accent colour | `accent` | Color | defaults per genre (docs/03) |
| Status | `status` | Option | Draft · Upcoming · Now showing · Archive |
| Featured | `featured` | Switch | nav "The Programme" and the home preview use the featured item |
| Events start | `events-start` | Date | 2027-03-11 |
| Events end | `events-end` | Date | 2027-03-13 |
| Opens at | `opens-at` | Date/time | countdown target |
| Run ends | `run-ends` | Date | [TBC] |
| Venue | `venue` | Plain text | The H Dubai |
| Venue address | `venue-address` | Plain text | One Sheikh Zayed Road, Dubai |
| Hero image | `hero-image` | Image | featured print (4:5) |
| Contact sheet | `hero-gallery` | Multi-image (≤25) | the first 6 are used in the contact strip |
| Story title | `story-title` | Plain text | |
| Story body | `story-body` | Rich text | |
| Story images | `story-images` | Multi-image | 5 |
| Quote | `quote` | Plain text | |
| Tickets URL | `tickets-url` | Link | Platinumlist |
| VIP form on | `vip-enabled` | Switch | |
| Virtual URL | `virtual-url` | Link | Exhibbit |
| Virtual opens | `virtual-opens` | Date | 2027-03-11 |
| Virtual closes | `virtual-closes` | Date | |
| Artist shop URL | `shop-url` | Link | includes the tracking code |
| Stay title / body / URL / image | `stay-title`, `stay-body`, `stay-url`, `stay-image` | Text / Rich / Link / Image | Eid package (The H) |
| Archive caption | `archive-caption` | Plain text | e.g. "Shown at The H Dubai, March to June 2027" |
| Card image | `card-image` | Image | for the home preview and the programme list |
| SEO title / description / OG image | `seo-title`, `seo-description`, `og-image` | | |

## 2. Events (`events`)

| Field | Slug | Type |
|---|---|---|
| Name | `name` | Plain text |
| Exhibition | `exhibition` | Reference → Exhibitions |
| Order | `order` | Number |
| Date label | `date-label` | Plain text ("Thursday 11 March · 14:00") |
| Starts at | `starts-at` | Date/time (for structured data) |
| Description | `description` | Plain text |
| Image | `image` | Image (4:5) |
| CTA type | `cta-type` | Option: Platinumlist · RSVP · Hotel · None |
| CTA label | `cta-label` | Plain text |
| CTA URL | `cta-url` | Link |

## 3. Prints (`prints`)

| Field | Slug | Type |
|---|---|---|
| Title | `name` | Plain text |
| Exhibition | `exhibition` | Reference |
| Number | `number` | Number (1–30) |
| Year | `year` | Plain text ("1966", "c. 1969") |
| Image | `image` | Image (long edge ≥ 2400 px) |
| Story | `story` | Plain text (≤ 280 characters) |
| Edition size | `edition` | Number (default 10) |
| Remaining | `remaining` | Number (**updated by hand** by the artikel: team) |
| Size label | `size` | Plain text ("16 × 20 in, signed") |
| Price label | `price` | Plain text (optional; shown only if filled, Q4) |
| Reservable | `reservable` | Switch |
| Exhibbit deep link | `virtual-link` | Link (optional) |

## 4. Partners (`partners`)

| Field | Slug | Type |
|---|---|---|
| Name | `name` | Plain text |
| Logo (mono SVG) | `logo` | Image |
| URL | `url` | Link |
| Tier | `tier` | Option: Host · Title · Partner |
| Exhibitions | `exhibitions` | Multi-reference |

## 5. Podcast episodes (`episodes`)

| Field | Slug | Type |
|---|---|---|
| Title | `name` | Plain text |
| Number | `number` | Number |
| Guest | `guest` | Plain text |
| Guest role | `guest-role` | Plain text |
| Published | `published` | Date |
| Duration | `duration` | Plain text ("42 min") |
| YouTube ID | `youtube-id` | Plain text |
| Spotify URL / Apple URL | `spotify-url`, `apple-url` | Link |
| Thumbnail | `thumbnail` | Image (16:9) |
| Summary | `summary` | Plain text |
| Featured | `featured` | Switch |

## 6. Endorsements (`endorsements`)

| Field | Slug | Type |
|---|---|---|
| Quote | `quote` | Plain text |
| Name | `name` | Plain text |
| Role | `role` | Plain text |
| Organisation | `organisation` | Plain text |
| Order | `order` | Number |
| Show on home | `home` | Switch |
| Permission confirmed | `permission` | Switch (only items with this on are published) |

## 7. Team (`team`), optional

`name`, `role`, `portrait`, `bio`, `order`, `linkedin`.

## 8. Forms (Webflow native)

| Form | Name | Fields |
|---|---|---|
| Check in (home, about) | `check-in` | name*, property*, role, email*, phone, services[] (Story/Image/Sound/Stay/Not sure yet), timing (Now/Next quarter/Just looking), message, consent_artikel |
| Reserve a print | `print-reserve` | print_title (hidden), print_number (hidden), name*, email*, phone*, country, fulfilment (Collect at The H / Ship), message, consent_artikel, consent_theh |
| VIP priority access | `vip` | name*, email*, phone*, company, events[], guests, message, consent_artikel, consent_theh |
| Newsletter (footer) | `newsletter` | email*, consent_artikel |
| Newsletter (exhibition) | `newsletter-exhibition` | email*, consent_artikel, consent_theh |

All consent boxes are **unticked by default** and **separate** (UAE PDPL, Federal Decree-Law No. 45 of 2021). Add a privacy notice link next to every submit button. A cookie banner gates GA4 and the Meta pixel (analytics fire only after consent).

## 9. Not CMS (static in code)

- **Hours** (`content/hours.json`): six hours, their labels, Image frames and readouts, Sound tracks and plate modes, Stay textures, print colours and lines. It changes rarely, so it stays in code (and in Webflow as static elements with `data-ak-hour`).
- **Stay microtext** (`content/stay-microtext.json`).
