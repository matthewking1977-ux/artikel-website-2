# MotionSites · Infinity Zoom: technique notes for the Story module

Source: https://motionsites.ai/?prompt=infinity-zoom (free design). **We use the rendering technique only**, not its content, brand or images. The full prompt and ready-made code are available through the MotionSites MCP (`get_prompt infinity-zoom`) or the site.

## The technique (paraphrased from the design's spec)

- **One position number, T, counted in pictures.** Write T = k + f. Picture k is drawn centred and enlarged by 2^f; picture k+1 sits in its exact middle at half that size; picture k+2 at a quarter. Three pictures take part at any moment.
- **Each picture's middle half *is* the next picture**, so there are no cuts: at f = 1 the inner picture covers the screen exactly as k ticks over.
- **Single WebGL2 pass:** every screen pixel samples from whichever picture shows there; only inside a soft edge (3% of the side, closing to nothing as f goes 0.72 → 1) are two blended. The cost doesn't grow with the stack depth.
- **Sharpness management:** small versions preload; larger versions load nearest-first around the current position and fade in over 0.45 s; mip level is chosen from on-screen size with a −0.5 bias; large textures are uploaded in strips across frames so nothing ever holds up a frame. Pictures drawn larger than their file get a gentle local-contrast "firm-up" capped by their neighbours.
- **DPR** capped at 2, lowered in quarter steps when the canvas would exceed ~9.5 MP.

## How we use it in Story (docs/04 §1)

Our zoom has only **two real images** (face → macro iris), so we don't need the nested-image chain. What we take:
1. The **single-pass sampling** of two aligned images with a soft-edged blend at the handover (face → macro), anchored on the pupil.
2. The **mip-bias and strip-upload** rules, so the 4879 px macro never stalls a frame.
3. The **firm-up** filter when the macro is shown larger than its pixels.

Optional upgrade: if Higgsfield H0/H3 produce a nested chain (iris → closed aperture → lens interior → room), the full infinity-zoom approach makes the whole Story sequence one continuous nested dive.
