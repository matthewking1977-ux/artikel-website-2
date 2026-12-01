/**
 * 01 Story, "Iris to iris" (docs/04 §1): the hero and the Story chapter as one pinned WebGL2
 * sequence. Hero hold → push into the pupil → black with the line → the iris opens → four lens
 * stops with focus racking → settle on the chapter word.
 *
 * Every frame is a pure function of one number, the scrubbed scroll progress, so scrolling back
 * plays everything in reverse with no stored state. The copy stays in the DOM (the hero and the
 * Story section are the static layouts, restyled as overlays while the sequence runs).
 * Without WebGL2, with reduced motion, or with JS off, the static layouts are the page.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { program, uniforms, loadImage, clamp, smoothstep } from '../../gl/util';
import { VS, FS } from './shader';

type Vec2 = [number, number];
interface Eye {
  tex: WebGLTexture | null;
  /** iris radius, in pupil radii (the close-up is matched to the face by the iris, not the pupil) */
  k: number;
  w: number;
  h: number;
  anchor: Vec2;
  r: number;
}
interface Stop {
  el: HTMLElement;
  cropScale: number;
  focus: number;
  coc: number;
}
export interface Frame {
  mode: 0 | 1 | 2;
  // eye
  faceT?: Vec2;
  faceS?: Vec2;
  macroT?: Vec2;
  macroS?: Vec2;
  C?: Vec2;
  R?: number;
  reveal?: number;
  mask?: number;
  // scene
  cs?: number;
  focus?: number;
  coc?: number;
  ring?: Vec2;
  ringShade?: number;
  ap?: number;
  rot?: number;
  blade?: number;
}

const U = [
  'u_res',
  'u_mode',
  'u_dpr',
  'u_face',
  'u_macro',
  'u_faceT',
  'u_faceS',
  'u_macroT',
  'u_macroS',
  'u_C',
  'u_R',
  'u_reveal',
  'u_mask',
  'u_haveMacro',
  'u_grade',
  'u_gradeRing',
  'u_scene',
  'u_depth',
  'u_sceneT',
  'u_sceneS',
  'u_focus',
  'u_coc',
  'u_texPx',
  'u_haveScene',
  'u_haveDepth',
  'u_ring',
  'u_ringShade',
  'u_ap',
  'u_rot',
  'u_blade',
];

// Beats (docs/04 §1)
const PUSH: Vec2 = [0.06, 0.3];
const DARK_END = 0.38;
const IRIS_OPEN: Vec2 = [0.4, 0.5];
const HOLDS: Vec2[] = [
  [0.5, 0.555],
  [0.605, 0.66],
  [0.71, 0.765],
  [0.815, 0.88],
];
const SETTLE = 0.88;
const FOCUS_BEFORE = 0.78; // the room, before the first rack
const CROP_ORIGIN: Vec2 = [0.46, 0.62]; // same as the static stills (story.css)

const ease = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
const easeIn = (t: number) => Math.pow(clamp(t, 0, 1), 2.2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const win = (p: number, a: number, b: number, c: number, d: number) =>
  smoothstep((p - a) / (b - a)) * (1 - smoothstep((p - c) / (d - c)));

const parse = (s: string | undefined): number[] => (s ?? '').trim().split(/\s+/).map(Number);

export function init(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return () => {};
  // Don't take over a page the visitor has already scrolled into (a reload mid-page).
  if (window.scrollY > window.innerHeight * 0.5) return () => {};
  const stage = root.querySelector<HTMLElement>('.seq__stage');
  const heroImg = root.querySelector<HTMLImageElement>('.hero__img img');
  const stopEls = Array.from(root.querySelectorAll<HTMLElement>('.stop'));
  if (!stage || !heroImg || stopEls.length !== 4) return () => {};
  const stageEl: HTMLElement = stage;

  const canvas = document.createElement('canvas');
  canvas.className = 'seq__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return () => {};

  const q = new URLSearchParams(location.search);
  const ds = root.dataset;
  const golden = q.get('eye') === 'golden';
  const altScene = q.get('scene') === 'btl';
  const phone = () => window.innerWidth < 768;

  let prog: WebGLProgram;
  try {
    prog = program(gl, VS, FS);
  } catch (err) {
    console.error('[ak] story shader', err);
    return () => {};
  }
  const u = uniforms(gl, prog, U);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  // ---- textures ----
  // sat, tint r g b, keep-ring (src/ui/hero-face.ts sets it per face)
  const g = parse(ds.akMacroGrade);
  const grade = g.length === 5 && !g.some(isNaN) ? g : [1, 1, 1, 1, 0];
  const faceAnchor = parse(golden ? ds.akGoldenAnchor : ds.akFaceAnchor);
  const macroAnchor = parse(ds.akMacroAnchor);
  const face: Eye = {
    tex: null,
    w: 0,
    h: 0,
    anchor: [faceAnchor[0], faceAnchor[1]],
    r: faceAnchor[2],
    k: faceAnchor[3] || 3.2,
  };
  const macro: Eye = {
    tex: null,
    w: 0,
    h: 0,
    anchor: [macroAnchor[0], macroAnchor[1]],
    r: macroAnchor[2],
    k: macroAnchor[3] || 3.45,
  };
  const scene = { tex: null as WebGLTexture | null, w: 0, h: 0, depth: null as WebGLTexture | null };
  let alive = true;
  const jobs: Array<() => boolean> = []; // strip uploads, one step per frame

  const newTex = (mip: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  const pixelStore = () => {
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };
  /** Upload in one go (small images). */
  const uploadNow = (img: TexImageSource, w: number, h: number) => {
    const t = newTex(true);
    pixelStore();
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  /** Upload a large image in strips across frames, so nothing holds up a frame (infinity-zoom notes). */
  const uploadStrips = (img: HTMLImageElement, done: (t: WebGLTexture) => void) => {
    const w = img.naturalWidth,
      h = img.naturalHeight;
    const t = newTex(true);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    const rows = Math.max(64, Math.floor((1 << 22) / w)); // ~16 MB of RGBA per step at most
    let y = 0;
    let pending: Promise<ImageBitmap> | null = null;
    let ready: ImageBitmap | null = null;
    jobs.push(() => {
      if (!alive) return true;
      if (ready) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        pixelStore();
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, ready.height, gl.RGBA, gl.UNSIGNED_BYTE, ready);
        y += ready.height;
        ready.close();
        ready = null;
        pending = null;
        if (y >= h) {
          gl.generateMipmap(gl.TEXTURE_2D);
          done(t);
          return true;
        }
      }
      if (!pending) {
        const hh = Math.min(rows, h - y);
        pending = createImageBitmap(img, 0, y, w, hh, {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'none',
        });
        pending.then((b) => (ready = b)).catch(() => (y = h));
      }
      return false;
    });
    kick();
  };

  const swapTex = (eye: { tex: WebGLTexture | null }, t: WebGLTexture) => {
    if (eye.tex) gl.deleteTexture(eye.tex);
    eye.tex = t;
  };

  // The face starts from the hero <img> itself (already decoded: it's the LCP), then upgrades.
  // (a fresh Image of currentSrc, so naturalWidth is the file's pixels, not the srcset-corrected size)
  const faceFirst = golden
    ? loadImage(ds.akGolden!)
    : heroImg.decode().then(() => loadImage(heroImg.currentSrc || heroImg.src));
  const ready = faceFirst.then((img) => {
    if (!alive) return;
    face.w = img.naturalWidth;
    face.h = img.naturalHeight;
    swapTex(face, uploadNow(img, face.w, face.h));
  });
  ready
    .then(() => {
      start();
      // Upgrades and the rest load after first paint.
      const macroSrc = phone() ? ds.akMacroSmall! : ds.akMacro!;
      const later: Promise<unknown>[] = [];
      later.push(
        loadImage(ds.akMacroSmall!).then((img) => {
          if (!alive || macro.tex) return;
          macro.w = img.naturalWidth;
          macro.h = img.naturalHeight;
          swapTex(macro, uploadNow(img, macro.w, macro.h));
          draw();
          if (macroSrc !== ds.akMacroSmall)
            loadImage(macroSrc).then((big) =>
              uploadStrips(big, (t) => {
                macro.w = big.naturalWidth;
                macro.h = big.naturalHeight;
                swapTex(macro, t);
                draw();
              }),
            );
        }),
      );
      later.push(
        loadImage(altScene ? ds.akSceneAlt! : ds.akScene!).then((img) => {
          if (!alive) return;
          scene.w = img.naturalWidth;
          scene.h = img.naturalHeight;
          uploadStrips(img, (t) => {
            if (scene.tex) gl.deleteTexture(scene.tex);
            scene.tex = t;
            draw();
          });
        }),
      );
      later.push(
        loadImage(altScene ? ds.akSceneAltDepth! : ds.akSceneDepth!).then((img) => {
          if (!alive) return;
          const t = newTex(false);
          pixelStore();
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
          scene.depth = t;
          draw();
        }),
      );
      if (!golden)
        later.push(
          loadImage(phone() ? ds.akFaceSmall! : ds.akFace!).then((img) =>
            uploadStrips(img, (t) => {
              face.w = img.naturalWidth;
              face.h = img.naturalHeight;
              swapTex(face, t);
              draw();
            }),
          ),
        );
      return Promise.allSettled(later);
    })
    .catch((err) => console.error('[ak] story', err));

  // ---- stops (read from the DOM) ----
  const stops: Stop[] = stopEls.map((el) => {
    const crop = Number(el.dataset.akCrop) || 1;
    const f = Number(el.dataset.akAperture) || 2;
    return {
      el,
      cropScale: 1 / Math.sqrt(crop),
      focus: Number(el.dataset.akFocus) || 0.5,
      // f/1.4 → full blur; stopped down to f/8 everything is sharp (docs/04 lens table)
      coc: f >= 4 ? 0 : 1.4 / f,
    };
  });

  // ---- size ----
  let W = 1,
    H = 1,
    dpr = 1;
  const resize = () => {
    const cssW = stage.clientWidth || window.innerWidth;
    const cssH = stage.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, phone() ? 1.5 : 2);
    while (dpr > 1 && cssW * cssH * dpr * dpr > 9.5e6) dpr -= 0.25;
    W = Math.round(cssW * dpr);
    H = Math.round(cssH * dpr);
    canvas.width = W;
    canvas.height = H;
  };

  /** Cover-fit an image of w×h into the canvas, positioned like CSS object-position (ox, oy). */
  const cover = (w: number, h: number, ox: number, oy: number) => {
    const k = Math.max(W / w, H / h);
    const S: Vec2 = [w * k, h * k];
    const T: Vec2 = [(W - S[0]) * ox, (H - S[1]) * oy];
    return { S, T };
  };

  // ---- the frame, as a function of progress only ----
  const frame = (p: number): Frame => {
    const halfDiag = Math.hypot(W, H) / 2;
    const minWH = Math.min(W, H);
    if (p < PUSH[1]) {
      // face cover matches the hero <img> object-position (hero.css)
      // match the hero's object-position
      const fp = parse(phone() ? ds.akFacePosPhone : ds.akFacePos);
      const pos: Vec2 = golden
        ? [0.5, 0.42]
        : fp.length === 2 && !fp.some(isNaN)
          ? [fp[0], fp[1]]
          : [0.5, 0.5];
      const fw = face.w || heroImg.naturalWidth || 1600;
      const fh = face.h || heroImg.naturalHeight || 1066;
      const fc = cover(fw, fh, pos[0], pos[1]);
      const A0: Vec2 = [fc.T[0] + face.anchor[0] * fc.S[0], fc.T[1] + face.anchor[1] * fc.S[1]];
      const R0 = face.r * fc.S[0];
      const e = clamp((p - PUSH[0]) / (PUSH[1] - PUSH[0]), 0, 1);
      const ez = 0.5 - 0.5 * Math.cos(Math.PI * e);
      const Rend = halfDiag * 1.08;
      const R = Math.exp(mix(Math.log(R0), Math.log(Rend), ez));
      const c = smoothstep(ez * 1.3);
      const C: Vec2 = [mix(A0[0], W / 2, c), mix(A0[1], H / 2, c)];
      const sF = R / R0;
      const faceS: Vec2 = [fc.S[0] * sF, fc.S[1] * sF];
      const faceT: Vec2 = [C[0] - face.anchor[0] * faceS[0], C[1] - face.anchor[1] * faceS[1]];
      let macroT: Vec2 = [0, 0],
        macroS: Vec2 = [1, 1],
        reveal = -1,
        mask = 0;
      if (macro.w) {
        const mc = cover(macro.w, macro.h, 0.5, 0.5);
        // scale the close-up so its iris lands exactly on the face's iris
        const sM = (R * face.k) / (macro.r * macro.k * mc.S[0]);
        macroS = [mc.S[0] * sM, mc.S[1] * sM];
        macroT = [C[0] - macro.anchor[0] * macroS[0], C[1] - macro.anchor[1] * macroS[1]];
        // the handover runs while the pupil grows from 16% to 34% of the short side
        const h = clamp(
          (Math.log(R) - Math.log(minWH * 0.16)) / (Math.log(minWH * 0.34) - Math.log(minWH * 0.16)),
          0,
          1,
        );
        // the close-up grows out from the pupil but never past the face's own iris
        if (h > 0) reveal = Math.min(R * (1 + 6 * Math.pow(h, 1.6)), R * face.k * 0.98);
        mask = smoothstep(h / 0.4);
      }
      // the last stretch is all pupil: make it exactly black
      if (R > halfDiag * 1.06 && mask >= 1) return { mode: 1 };
      return { mode: 0, faceT, faceS, macroT, macroS, C, R, reveal, mask };
    }
    if (p < IRIS_OPEN[0] - 0.02) return { mode: 1 };

    // the scene behind the lens
    let cs = stops[0].cropScale,
      focus = FOCUS_BEFORE,
      coc = stops[0].coc,
      ring: Vec2 = [0, 0],
      ringShade = 0;
    const s = stops;
    if (p >= SETTLE) {
      cs = 1;
      coc = 0;
      focus = s[3].focus;
    } else {
      for (let k = 0; k < 4; k++) {
        const [h0, h1] = HOLDS[k];
        const prevFocus = k === 0 ? FOCUS_BEFORE : s[k - 1].focus;
        if (p < h0 && k === 0) break;
        if (p >= h0 && p < h1) {
          cs = s[k].cropScale;
          coc = s[k].coc;
          focus = mix(prevFocus, s[k].focus, ease((p - h0) / ((h1 - h0) * 0.7)));
          break;
        }
        const next = HOLDS[k + 1];
        if (next && p >= h1 && p < next[0]) {
          const t = (p - h1) / (next[0] - h1);
          cs = mix(s[k].cropScale, s[k + 1].cropScale, ease(t));
          coc = mix(s[k].coc, s[k + 1].coc, t);
          focus = s[k].focus;
          const r0 = mix(0.12, 1.3, easeIn(t / 0.8));
          const r1 = mix(0.12, 1.3, easeIn((t - 0.22) / 0.78));
          ring = [t < 0.999 ? r0 * halfDiag : 0, t > 0.22 && t < 0.999 ? r1 * halfDiag : 0];
          ringShade = Math.sin(Math.PI * clamp(t, 0, 1));
          break;
        }
      }
    }
    const blade = smoothstep((p - DARK_END) / 0.025);
    const ao = (p - IRIS_OPEN[0]) / (IRIS_OPEN[1] - IRIS_OPEN[0]);
    const ap = p >= IRIS_OPEN[1] ? -1 : ao <= 0 ? 0 : ease(ao) * halfDiag * 1.1;
    const rot = -0.9 * ease(ao) + 0.15;
    const scale = minWH / (900 * dpr); // blur sized to the viewport, not to the device
    return {
      mode: 2,
      cs,
      focus,
      coc: coc * 16 * dpr * Math.max(0.6, scale),
      ring,
      ringShade,
      ap,
      rot,
      blade,
    };
  };

  // ---- draw ----
  let progress = 0;
  const draw = () => {
    if (!alive || gl.isContextLost()) return;
    const f = frame(progress);
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(u.u_res, W, H);
    gl.uniform1i(u.u_mode, f.mode);
    gl.uniform1f(u.u_dpr, dpr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, face.tex);
    gl.uniform1i(u.u_face, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, macro.tex);
    gl.uniform1i(u.u_macro, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, scene.tex);
    gl.uniform1i(u.u_scene, 2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, scene.depth);
    gl.uniform1i(u.u_depth, 3);
    if (f.mode === 0) {
      gl.uniform2f(u.u_faceT, ...f.faceT!);
      gl.uniform2f(u.u_faceS, ...f.faceS!);
      gl.uniform2f(u.u_macroT, ...f.macroT!);
      gl.uniform2f(u.u_macroS, ...f.macroS!);
      gl.uniform2f(u.u_C, ...f.C!);
      gl.uniform1f(u.u_R, f.R!);
      gl.uniform1f(u.u_reveal, f.reveal!);
      gl.uniform1f(u.u_mask, f.mask!);
      gl.uniform1i(u.u_haveMacro, macro.tex ? 1 : 0);
      gl.uniform4f(u.u_grade, grade[0], grade[1], grade[2], grade[3]);
      gl.uniform1f(u.u_gradeRing, grade[4]);
    } else if (f.mode === 2) {
      const sw = scene.w || 1,
        sh = scene.h || 1;
      const sc = cover(sw, sh, 0.5, 0.5);
      const O: Vec2 = [sc.T[0] + CROP_ORIGIN[0] * sc.S[0], sc.T[1] + CROP_ORIGIN[1] * sc.S[1]];
      const S: Vec2 = [sc.S[0] * f.cs!, sc.S[1] * f.cs!];
      const T: Vec2 = [O[0] - (O[0] - sc.T[0]) * f.cs!, O[1] - (O[1] - sc.T[1]) * f.cs!];
      gl.uniform2f(u.u_sceneT, ...T);
      gl.uniform2f(u.u_sceneS, ...S);
      gl.uniform1f(u.u_focus, f.focus!);
      gl.uniform1f(u.u_coc, f.coc!);
      gl.uniform1f(u.u_texPx, sw / S[0]);
      gl.uniform1i(u.u_haveScene, scene.tex ? 1 : 0);
      gl.uniform1i(u.u_haveDepth, scene.depth ? 1 : 0);
      gl.uniform2f(u.u_ring, ...f.ring!);
      gl.uniform1f(u.u_ringShade, f.ringShade!);
      gl.uniform1f(u.u_ap, f.ap!);
      gl.uniform1f(u.u_rot, f.rot!);
      gl.uniform1f(u.u_blade, f.blade!);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---- the DOM overlays, also a function of progress ----
  const heroContent = root.querySelector<HTMLElement>('.hero__content');
  const heroScroll = root.querySelector<HTMLElement>('.hero__scroll');
  const darkLine = root.querySelector<HTMLElement>('.story__dark-line');
  const mark = root.querySelector<HTMLElement>('.story__dark .chapter-mark');
  const word = root.querySelector<HTMLElement>('.chapter-word');
  const shade = document.createElement('div');
  shade.className = 'seq__shade';
  shade.setAttribute('aria-hidden', 'true');
  const set = (el: HTMLElement | null, a: number, y = 0) => {
    if (!el) return;
    el.style.opacity = a.toFixed(3);
    el.style.transform = y ? `translate3d(0, ${y.toFixed(1)}px, 0)` : '';
    el.style.visibility = a <= 0.001 ? 'hidden' : 'visible';
  };
  const overlays = (p: number) => {
    const heroA = 1 - smoothstep((p - PUSH[0]) / 0.05);
    set(heroContent, heroA, -(1 - heroA) * 48);
    set(heroScroll, heroA);
    set(darkLine, win(p, 0.3, 0.315, 0.36, 0.378));
    set(mark, smoothstep((p - 0.31) / 0.02));
    stops.forEach((s, k) => {
      const [h0, h1] = HOLDS[k];
      const end = k === 3 ? SETTLE + 0.012 : h1 + 0.035;
      const a = win(p, h0 - 0.015, h0 + 0.012, end - 0.02, end);
      set(s.el, a, (1 - smoothstep((p - h0 + 0.015) / 0.027)) * 24);
    });
    const w = smoothstep((p - (SETTLE + 0.005)) / 0.05);
    set(word, w, (1 - w) * 64);
    shade.style.opacity = Math.max(heroA, smoothstep((p - 0.45) / 0.05)).toFixed(3);
  };

  // ---- loop (only runs while something is uploading or the scrub is settling) ----
  let raf = 0;
  const tick = () => {
    raf = 0;
    let busy = false;
    if (jobs.length) {
      if (jobs[0]()) jobs.shift();
      busy = jobs.length > 0;
    }
    if (busy) raf = requestAnimationFrame(tick);
  };
  function kick() {
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // ---- go ----
  let st: ScrollTrigger | null = null;
  let tween: gsap.core.Tween | null = null;
  const proxy = { p: 0 };
  const onNavClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href="#story"]');
    if (!a || !st) return;
    e.preventDefault();
    e.stopPropagation();
    const y = st.start + (st.end - st.start) * (PUSH[1] + 0.012);
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } | null }).__lenis;
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y });
  };

  function start() {
    if (!alive) return;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('is-seq');
    stageEl.prepend(canvas);
    stageEl.append(shade);
    resize();
    tween = gsap.to(proxy, {
      p: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        progress = proxy.p;
        draw();
        overlays(progress);
      },
    });
    st = tween.scrollTrigger ?? null;
    progress = proxy.p;
    draw();
    overlays(progress);
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
    document.addEventListener('click', onNavClick, true);
    ScrollTrigger.refresh();
  }

  const onResize = () => {
    if (!root.classList.contains('is-seq')) return;
    resize();
    draw();
  };
  window.addEventListener('resize', onResize);

  const onLost = (e: Event) => {
    e.preventDefault();
    // Fall back to the static layout where the visitor is, without a jump.
    const p = progress;
    teardown();
    const target = p < PUSH[0] ? 0 : (document.getElementById(p < 0.45 ? 'story' : 'image')?.offsetTop ?? 0);
    window.scrollTo({ top: target });
    ScrollTrigger.refresh();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__akStory = {
      frame,
      render: (p: number) => {
        progress = p;
        draw();
        overlays(p);
      },
      read: (x: number, y: number, w = 1, h = 1) => {
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      },
      size: () => ({ W, H, dpr }),
      loaded: () => ({
        face: face.w,
        macro: macro.w,
        scene: !!scene.tex,
        depth: !!scene.depth,
        jobs: jobs.length,
      }),
      st: () => st && { start: st.start, end: st.end },
    };
  }

  function teardown() {
    alive = false;
    cancelAnimationFrame(raf);
    tween?.scrollTrigger?.kill();
    tween?.kill();
    tween = null;
    st = null;
    document.removeEventListener('click', onNavClick, true);
    window.removeEventListener('resize', onResize);
    canvas.remove();
    shade.remove();
    root.classList.remove('is-seq');
    for (const el of [heroContent, heroScroll, darkLine, mark, word, ...stops.map((s) => s.el)]) {
      if (!el) continue;
      el.style.opacity = '';
      el.style.transform = '';
      el.style.visibility = '';
    }
  }

  return () => {
    teardown();
    for (const t of [face.tex, macro.tex, scene.tex, scene.depth]) if (t) gl.deleteTexture(t);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
