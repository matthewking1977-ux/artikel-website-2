# 09 · Asset manifest

All reference images are sorted, renamed and resized into `public/assets/ref/` (2560 px long edge; the eye macro is kept at 4879 px for the deep zoom). Run `npm run images` to make the AVIF/WebP/JPEG sets.

## 1. What's used where

| Section | File | Role | Notes |
|---|---|---|---|
| Story | `story/story-01-eye-face.jpg` | Hero still and opening frame (LCP) | Pupil anchor **x 0.55, y 0.32, r 0.0179** |
| Story | `story/story-02-eye-macro.jpg` | Deep zoom into the pupil | Pupil anchor **x 0.501, y 0.395**, radius ≈ 0.08 × width; tiny highlights inside the pupil must be masked to black |
| Story | `story/story-03-lens-ring.jpg` | **Look reference** for lens-element rendering (glass torus, chromatic edges) | Not shown directly |
| Story | `story/story-04-lens-elements.jpg` | **Look reference** for stacked glass elements | Not shown directly |
| Story | `story/story-06-scene-dawn.jpg` | Scene behind the lens (the previous Image dawn room, kept for the Story because its depth map is drawn for it) | Depth map `public/assets/gen/depth/dawn.png` |
| Story | `story/story-05-behind-the-lens.jpg` | Alternate scene with stronger depth layering (blue hour) | Try both |
| Image | `image/image-01-dawn.jpg` … `image-06-night.jpg` | Six hours (Matt's picks, 2026-12-01) | Six different places. Production should be **one room relit** (Higgsfield H4) or **artikel:'s own photography** (brief risk 4) |
| Image | `image-03-midday.jpg`, `image-04-golden-hour.jpg`, `image-06-night.jpg` | Pool garden from above; Dubai skyline at sunset; Downtown Dubai at night | The exteriors |
| Sound | none in the references | Plate is real-time WebGL; record player is Higgsfield H6 | |
| Stay | `stay/stay-01…06-*.jpg` | Six textures | Matched to the client's hour/texture table |
| Exhibition | none yet | Pattie's 30 prints and 40 images | **Supplied by Pattie's team (Q3)** |

**Alternates** (`public/assets/ref/alternates/`): extra eyes, rooms and textures for A/B testing. `stay-alt-night-oxblood-silk.jpg` picks up the Music accent (oxblood) and might be lovely for Night during the Pattie run. `stay-alt-dusk-sand.jpg` is desert sand, a quiet Dubai cue.

**On hold** (`public/assets/ref/_hold-licence-check/`): the 7 Getty Images uploads. Don't use them until the licence is confirmed. Three are CGI renders, which are off-brand for a photography practice anyway.

**Missing from the upload:** the metadata lists `getty-images-YF8Wg57S93c` (gold texture), but the file isn't in the project. Not needed: `stay-04-golden-brass` covers it.

## 2. Assets still needed

| # | Asset | From | Blocking |
|---|---|---|---|
| 1 | Brand fonts (web) and logo SVGs, guidelines | Drive `artikel_brand_pack` → `/brand` | Phase 0 |
| 2 | Pattie: 30 print images, titles, years, stories; featured hero print; 6 contact-sheet frames; 5 story images; rights confirmed | artikel: / Pattie's team | Exhibition page |
| 3 | Six hour tracks (90–120 s loops) and the licence | artikel: (their Sound service) | Sound (placeholder until then) |
| 4 | Higgsfield outputs H1–H8 | Matt (docs/10) | Each section has a static fallback |
| 5 | Podcast: episode list, YouTube IDs, platform URLs | artikel: | The Voice |
| 6 | Endorsements with permission | artikel: | Said of us |
| 7 | Marc portrait and bio; team | artikel: | About |
| 8 | Event images (4), The H Eid package image and URL, partner logos | artikel: / The H | Exhibition page |
| 9 | Platinumlist URLs, Exhibbit URL, Pattie's shop URL with tracking code | artikel: | Exhibition page |
| 10 | Placeholder audio for the prototype | Use silent or royalty-free placeholders, **clearly named `PLACEHOLDER-*.opus`** | No |

## 3. Credits (Unsplash)

Attribution isn't required by the Unsplash licence, but keep this list for the record and for any credits page.

| Pack file | Original | Photographer | Source | Licence |
|---|---|---|---|---|
| `_hold-licence-check/getty-cgi-bedroom-night.jpg` | `getty-images-GWE-3aQzrAY-unsplash.jpg` | Getty Images | https://unsplash.com/photos/GWE-3aQzrAY | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-cgi-bedroom-white.jpg` | `getty-images-cVlDzPD_Gi8-unsplash.jpg` | Getty Images | https://unsplash.com/photos/cVlDzPD_Gi8 | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-cgi-hotel-room.jpg` | `getty-images-gTA4bkiD2Xw-unsplash.jpg` | Getty Images | https://unsplash.com/photos/gTA4bkiD2Xw | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-couple-phone.jpg` | `getty-images-32Vf-EFIoQo-unsplash.jpg` | Getty Images | https://unsplash.com/photos/32Vf-EFIoQo | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-lakehouse-evening.jpg` | `getty-images-Nxx_WAyQP4Y-unsplash.jpg` | Getty Images | https://unsplash.com/photos/Nxx_WAyQP4Y | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-man-at-window.jpg` | `getty-images-A42z2duR_Ds-unsplash.jpg` | Getty Images | https://unsplash.com/photos/A42z2duR_Ds | ⚠ Likely Unsplash+ (paid). Hold. |
| `_hold-licence-check/getty-woman-on-bed.jpg` | `getty-images-gyyhat95KD4-unsplash.jpg` | Getty Images | https://unsplash.com/photos/gyyhat95KD4 | ⚠ Likely Unsplash+ (paid). Hold. |
| `alternates/image-alt-golden-bed.jpg` | `joyful-gHQE6M78Ydk-unsplash.jpg` | Joyful | https://unsplash.com/photos/gHQE6M78Ydk | Unsplash licence (free) |
| `alternates/image-alt-golden-room.jpg` | `sasha-kaunas-kg06gupFNZc-unsplash.jpg` | Sasha Kaunas | https://unsplash.com/photos/kg06gupFNZc | Unsplash licence (free) |
| `alternates/image-alt-morning-mist.jpg` | `fujiphilm-kqMsmG4D_a4-unsplash.jpg` | Fujiphilm | https://unsplash.com/photos/kqMsmG4D_a4 | Unsplash licence (free) |
| `alternates/stay-alt-dawn-linen-stripes.jpg` | `liz-vo-pl3sj3DigxM-unsplash.jpg` | Liz Vo | https://unsplash.com/photos/pl3sj3DigxM | Unsplash licence (free) |
| `alternates/stay-alt-dusk-black-leather.jpg` | `yinrong-liu-WusUsHLHcH4-unsplash.jpg` | Yinrong Liu | https://unsplash.com/photos/WusUsHLHcH4 | Unsplash licence (free) |
| `alternates/stay-alt-dusk-sand.jpg` | `behnam-norouzi-C576_77x7SI-unsplash.jpg` | Behnam Norouzi | https://unsplash.com/photos/C576_77x7SI | Unsplash licence (free) |
| `alternates/stay-alt-golden-wood.jpg` | `susan-wilkinson-_kiuG6cw-GQ-unsplash.jpg` | Susan Wilkinson | https://unsplash.com/photos/_kiuG6cw-GQ | Unsplash licence (free) |
| `alternates/stay-alt-midday-dark-marble.jpg` | `viktoriia-ananeva-Tcfcgx9qVNU-unsplash.jpg` | Viktoriia Ananeva | https://unsplash.com/photos/Tcfcgx9qVNU | Unsplash licence (free) |
| `alternates/stay-alt-midday-marble-veined.jpg` | `nigel-hoare-xcQwVxazJHI-unsplash.jpg` | Nigel Hoare | https://unsplash.com/photos/xcQwVxazJHI | Unsplash licence (free) |
| `alternates/stay-alt-morning-cream-linen.jpg` | `kateryna-hliznitsova-2NDtPNiLcD0-unsplash.jpg` | Kateryna Hliznitsova | https://unsplash.com/photos/2NDtPNiLcD0 | Unsplash licence (free) |
| `alternates/stay-alt-night-black-satin.jpg` | `laura-chouette-eeYQGtMaHE4-unsplash.jpg` | Laura Chouette | https://unsplash.com/photos/eeYQGtMaHE4 | Unsplash licence (free) |
| `alternates/stay-alt-night-crumpled.jpg` | `cat-han-W_5Eakb1598-unsplash.jpg` | Cat Han | https://unsplash.com/photos/W_5Eakb1598 | Unsplash licence (free) |
| `alternates/stay-alt-night-oxblood-silk.jpg` | `virginia-marinova-mXbiIL2tofM-unsplash.jpg` | Virginia Marinova | https://unsplash.com/photos/mXbiIL2tofM | Unsplash licence (free) |
| `alternates/stay-alt-night-velvet.jpg` | `julissa-santana-XZr4rpFl_xg-unsplash.jpg` | Julissa Santana | https://unsplash.com/photos/XZr4rpFl_xg | Unsplash licence (free) |
| `alternates/story-alt-behind-lens-suite.jpg` | `zyanya-citlalli-oZVzoUb1Y0E-unsplash.jpg` | Zyanya Citlalli | https://unsplash.com/photos/oZVzoUb1Y0E | Unsplash licence (free) |
| `alternates/story-alt-eye-golden.jpg` | `venti-views-b8INVgmLEZY-unsplash.jpg` | Venti Views | https://unsplash.com/photos/b8INVgmLEZY | Unsplash licence (free) |
| `alternates/story-alt-eye-side.jpg` | `umesh-soni-EGNQODiDM5Q-unsplash.jpg` | Umesh Soni | https://unsplash.com/photos/EGNQODiDM5Q | Unsplash licence (free) |
| `image/image-01-dawn.jpg` | `erik-mclean-jbwrqHBZPUY-unsplash.jpg` | Erik Mclean | https://unsplash.com/photos/jbwrqHBZPUY | Unsplash licence (free) |
| `alternates/image-prev-01-dawn.jpg` | `rocky-xiong-E2kp67ToWoY-unsplash.jpg` | Rocky Xiong | https://unsplash.com/photos/E2kp67ToWoY | Unsplash licence (free) |
| `story/story-06-scene-dawn.jpg` | `rocky-xiong-E2kp67ToWoY-unsplash.jpg` | Rocky Xiong | https://unsplash.com/photos/E2kp67ToWoY | Unsplash licence (free) |
| `image/image-02-morning.jpg` | `miguel-dominguez-CXBepxJHhr0-unsplash.jpg` | Miguel Dominguez | https://unsplash.com/photos/CXBepxJHhr0 | Unsplash licence (free) |
| `alternates/image-prev-02-morning.jpg` | `olexandr-ignatov-w72a24brINI-unsplash.jpg` | Olexandr Ignatov | https://unsplash.com/photos/w72a24brINI | Unsplash licence (free) |
| `image/image-03-midday.jpg` | `chuttersnap-B-lo8NXmDTQ-unsplash.jpg` | CHUTTERSNAP | https://unsplash.com/photos/B-lo8NXmDTQ | Unsplash licence (free) |
| `alternates/image-prev-03-midday.jpg` | `zetong-li-rbFxv8GUEt4-unsplash.jpg` | Zetong Li | https://unsplash.com/photos/rbFxv8GUEt4 | Unsplash licence (free) |
| `image/image-04-golden-hour.jpg` | `nejc-soklic-2sTdng2g7mM-unsplash.jpg` | Nejc Soklič | https://unsplash.com/photos/2sTdng2g7mM | Unsplash licence (free) |
| `alternates/image-alt-golden-towers.jpg` | `simon-infanger-kbzE9BrHZf0-unsplash.jpg` | Simon Infanger | https://unsplash.com/photos/kbzE9BrHZf0 | Unsplash licence (free) |
| `alternates/image-prev-04-golden-hour.jpg` | `jamie-pilgrim-YVjBHGx4mZs-unsplash.jpg` | Jamie Pilgrim | https://unsplash.com/photos/YVjBHGx4mZs | Unsplash licence (free) |
| `image/image-05-dusk.jpg` | `leo-okuyama-_IoSzDdxvIo-unsplash.jpg` | Leo Okuyama | https://unsplash.com/photos/_IoSzDdxvIo | Unsplash licence (free) |
| `alternates/image-prev-05-dusk.jpg` | `andraes-arteaga-7FweK4uGEX4-unsplash.jpg` | Andraes Arteaga | https://unsplash.com/photos/7FweK4uGEX4 | Unsplash licence (free) |
| `image/image-06-night.jpg` | `ravi-kumar-lEtNRV6N4K4-unsplash.jpg` | Ravi Kumar | https://unsplash.com/photos/lEtNRV6N4K4 | Unsplash licence (free) |
| `alternates/image-prev-06-night.jpg` | `vincent-yap-gl5a7zrkE-I-unsplash.jpg` | Vincent Yap | https://unsplash.com/photos/gl5a7zrkE-I | Unsplash licence (free) |
| `stay/stay-01-dawn-linen.jpg` | `sincerely-media-9nhxEa3PK30-unsplash.jpg` | Sincerely Media | https://unsplash.com/photos/9nhxEa3PK30 | Unsplash licence (free) |
| `stay/stay-02-morning-cotton.jpg` | `karolina-grabowska-vZke0fzGOOQ-unsplash.jpg` | Karolina Grabowska | https://unsplash.com/photos/vZke0fzGOOQ | Unsplash licence (free) |
| `stay/stay-03-midday-marble.jpg` | `augustine-wong-li0iC0rjvvg-unsplash.jpg` | Augustine Wong | https://unsplash.com/photos/li0iC0rjvvg | Unsplash licence (free) |
| `stay/stay-04-golden-brass.jpg` | `colin-watts-Hjp111tSqKc-unsplash.jpg` | Colin Watts | https://unsplash.com/photos/Hjp111tSqKc | Unsplash licence (free) |
| `stay/stay-05-dusk-suede.jpg` | `noah-kroes-9Iju1D_znUw-unsplash.jpg` | Noah Kroes | https://unsplash.com/photos/9Iju1D_znUw | Unsplash licence (free) |
| `stay/stay-06-night-silk.jpg` | `virginia-marinova-bMI4LiEDN0U-unsplash.jpg` | Virginia Marinova | https://unsplash.com/photos/bMI4LiEDN0U | Unsplash licence (free) |
| `story/story-01-eye-face.jpg` | `volodymyr-lymariev-ugqI4poLV-g-unsplash.jpg` (cropped 1095,1009 → 5295,3809) | Volodymyr Lymariev | https://unsplash.com/photos/ugqI4poLV-g | Unsplash licence (free). Amber eye to match the macro (Matt, 2026-12-01) |
| `alternates/story-alt-eye-face-blue.jpg` | `amanda-dalbjorn-fvInY-Gh7sc-unsplash.jpg` | Amanda Dalbjorn | https://unsplash.com/photos/fvInY-Gh7sc | Unsplash licence (free). Previous hero |
| `alternates/story-alt-face-bw.jpg` | `jose-a-thompson-VeeZz9sUaic-unsplash.jpg` | Jose A. Thompson | https://unsplash.com/photos/VeeZz9sUaic | Unsplash licence (free). Hero option, ?face=bw |
| `alternates/story-alt-face-petal.jpg` | `sahand-hoseini-RnCLtXEouJE-unsplash.jpg` (cropped to 3:2) | Sahand Hoseini | https://unsplash.com/photos/RnCLtXEouJE | Unsplash licence (free). Hero option, ?face=petal |
| `alternates/story-alt-eye-face-shutter-light.jpg` | `a-g-_7llTamuXV8-unsplash.jpg` | A. G. | https://unsplash.com/photos/_7llTamuXV8 | Unsplash licence (free) |
| `story/story-02-eye-macro.jpg` | `colin-lloyd-suj3od1uMv8-unsplash.jpg` | Colin Lloyd | https://unsplash.com/photos/suj3od1uMv8 | Unsplash licence (free) |
| `story/story-03-lens-ring.jpg` | `ant-rozetsky-Jzf8cyxg76g-unsplash.jpg` | Ant Rozetsky | https://unsplash.com/photos/Jzf8cyxg76g | Unsplash licence (free) |
| `story/story-04-lens-elements.jpg` | `kamran-abdullayev-GS4p_l2_aow-unsplash.jpg` | Kamran Abdullayev | https://unsplash.com/photos/GS4p_l2_aow | Unsplash licence (free) |
| `story/story-05-behind-the-lens.jpg` | `erik-mclean-jbwrqHBZPUY-unsplash.jpg` | Erik Mclean | https://unsplash.com/photos/jbwrqHBZPUY | Unsplash licence (free) |