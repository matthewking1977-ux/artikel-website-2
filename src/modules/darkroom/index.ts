/**
 * Darkroom hero (docs/05 §1).
 * The featured print develops like a print in a tray: shadows first, then midtones, then
 * highlights, with a faint tray ripple that settles. It's a shader over the untouched image:
 * at the end it outputs the source texels unchanged, then hands back to the plain <img>.
 * The contact strip below picks the print (radiogroup); a new frame re-develops in 1.6 s.
 * Reduced motion or no WebGL2: no develop, frames crossfade.
 */
import { bezier, loadImage, program, texture, uniforms } from '../../gl/util';

const VS = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

// u_t: develop progress 0..1 (eased). At u_t >= 1 the source texel is returned as is.
const FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_src;
uniform float u_t;
uniform float u_time;
uniform vec3 u_paper;
out vec4 o;
const float W = 0.9;
void main() {
  if (u_t >= 1.0) { o = texture(u_src, v_uv); return; }
  float k = 1.0 - u_t;
  vec2 rip = vec2(
    sin(v_uv.y * 19.0 + u_time * 2.1) + 0.5 * sin(v_uv.x * 7.0 - u_time * 1.3),
    cos(v_uv.x * 15.0 - u_time * 1.7) + 0.5 * cos(v_uv.y * 9.0 + u_time * 0.9)
  ) * 0.0032 * k * k;
  vec3 s = texture(u_src, clamp(v_uv + rip, 0.0, 1.0)).rgb;
  // Darker values come up first: each channel's own threshold eases in.
  vec3 a = smoothstep(0.0, 1.0, u_t * (1.0 + W) - s * W);
  o = vec4(mix(u_paper, s, a), 1.0);
}`;

const PAPER = [243 / 255, 239 / 255, 230 / 255]; // --ak-bone
const EASE = bezier(0.33, 0, 0.2, 1);

type GL = {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  u: Record<string, WebGLUniformLocation | null>;
  tex: WebGLTexture | null;
  lost: boolean;
};

function setupGL(canvas: HTMLCanvasElement): GL | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const p = program(gl, VS, FS);
  gl.useProgram(p);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(p, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = uniforms(gl, p, ['u_src', 'u_t', 'u_time', 'u_paper']);
  gl.uniform1i(u.u_src, 0);
  gl.uniform3fv(u.u_paper, PAPER);
  return { gl, canvas, u, tex: null, lost: false };
}

function draw(g: GL, t: number, time: number): void {
  const { gl } = g;
  gl.viewport(0, 0, g.canvas.width, g.canvas.height);
  gl.uniform1f(g.u.u_t, t);
  gl.uniform1f(g.u.u_time, time);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * Dev check (docs/05 §1 "Done when"): render the final frame at the image's own size and
 * compare every pixel with the source. Returns the number of differing channel values.
 */
async function verify(src: string): Promise<{ width: number; height: number; diff: number }> {
  const img = await loadImage(src);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = setupGL(c);
  if (!g) throw new Error('No WebGL2');
  g.tex = texture(g.gl, img);
  draw(g, 1, 0);
  const px = new Uint8Array(w * h * 4);
  g.gl.readPixels(0, 0, w, h, g.gl.RGBA, g.gl.UNSIGNED_BYTE, px);
  const ref = document.createElement('canvas');
  ref.width = w;
  ref.height = h;
  const ctx = ref.getContext('2d', { colorSpace: 'srgb' });
  if (!ctx) throw new Error('No 2D context');
  ctx.drawImage(img, 0, 0);
  const want = ctx.getImageData(0, 0, w, h).data;
  let diff = 0;
  for (let y = 0; y < h; y++) {
    const gy = h - 1 - y; // readPixels is bottom-up
    for (let x = 0; x < w * 4; x++) if (px[gy * w * 4 + x] !== want[y * w * 4 + x]) diff++;
  }
  return { width: w, height: h, diff };
}

export function init(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const print = root.querySelector<HTMLElement>('.mount__print');
  const img = root.querySelector<HTMLImageElement>('.mount__img');
  const strip = root.querySelector<HTMLElement>('.contact');
  if (!print || !img) return () => {};
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.contact__btn'));

  if (import.meta.env.DEV)
    (window as unknown as Record<string, unknown>).__akDarkroomVerify = () =>
      verify(img.currentSrc || img.src);

  let g: GL | null = null;
  let raf = 0;
  let busy = false;
  const cleanups: Array<() => void> = [];

  const size = () => {
    if (!g) return;
    const r = print.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    g.canvas.width = Math.max(1, Math.round(r.width * dpr));
    g.canvas.height = Math.max(1, Math.round(r.height * dpr));
  };

  const finish = () => {
    root.classList.add('is-developed');
    g?.canvas.remove();
  };

  /** Develop `source` over `dur` seconds, then hand back to the <img>. */
  const develop = async (source: HTMLImageElement, dur: number): Promise<void> => {
    if (!g || g.lost) return;
    const { gl } = g;
    if (g.tex) gl.deleteTexture(g.tex);
    g.tex = texture(gl, source);
    if (!g.canvas.isConnected) print.append(g.canvas);
    size();
    draw(g, 0, 0); // paper, before the overlay lifts: no flash
    await new Promise<void>((resolve) => {
      const t0 = performance.now();
      const frame = (now: number) => {
        if (!g || g.lost) return resolve();
        const p = Math.min(1, (now - t0) / (dur * 1000));
        draw(g, p >= 1 ? 1 : EASE(p), (now - t0) / 1000);
        if (p < 1) raf = requestAnimationFrame(frame);
        else resolve();
      };
      raf = requestAnimationFrame(frame);
    });
    // The <img> already shows this source; drop the canvas on the next frame.
    requestAnimationFrame(finish);
  };

  const crossfade = async (src: string, w: number, h: number) => {
    img.classList.add('is-fading');
    img.style.opacity = '0';
    await Promise.all([loadImage(src), new Promise((r) => setTimeout(r, reduced ? 150 : 300))]);
    print.style.setProperty('--ratio', `${w}/${h}`);
    img.src = src;
    img.width = w;
    img.height = h;
    img.style.opacity = '1';
  };

  const select = async (btn: HTMLButtonElement, focus = false) => {
    if (busy || btn.getAttribute('aria-checked') === 'true') {
      if (focus) btn.focus();
      return;
    }
    busy = true;
    buttons.forEach((b) => {
      const on = b === btn;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      b.closest('li')?.toggleAttribute('data-active', on);
    });
    if (focus) btn.focus();
    const grease = root.querySelector<SVGElement>('.grease');
    const li = btn.closest('li');
    if (grease && li) {
      li.append(grease);
      grease.classList.remove('is-drawing');
      void grease.getBoundingClientRect();
      if (!reduced) grease.classList.add('is-drawing');
    }
    const src = btn.dataset.akSrc ?? '';
    const w = Number(btn.dataset.akW);
    const h = Number(btn.dataset.akH);
    try {
      if (g && !g.lost && !reduced) {
        const next = await loadImage(src);
        print.style.setProperty('--ratio', `${w}/${h}`);
        img.src = src;
        img.width = w;
        img.height = h;
        await develop(next, 1.6);
      } else {
        await crossfade(src, w, h);
      }
    } finally {
      busy = false;
    }
  };

  buttons.forEach((b, i) => {
    const onClick = () => void select(b);
    const onKey = (e: KeyboardEvent) => {
      const d =
        e.key === 'ArrowRight' || e.key === 'ArrowDown'
          ? 1
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
            ? -1
            : 0;
      if (!d) return;
      e.preventDefault();
      void select(buttons[(i + d + buttons.length) % buttons.length], true);
    };
    b.addEventListener('click', onClick);
    b.addEventListener('keydown', onKey);
    cleanups.push(() => {
      b.removeEventListener('click', onClick);
      b.removeEventListener('keydown', onKey);
    });
  });

  // First develop: once, on load.
  if (!reduced) {
    const canvas = document.createElement('canvas');
    canvas.className = 'mount__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    try {
      g = setupGL(canvas);
    } catch (err) {
      console.warn('[ak] darkroom: WebGL2 unavailable', err);
      g = null;
    }
    if (g) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (g) g.lost = true;
        cancelAnimationFrame(raf);
        finish();
      });
      const ro = new ResizeObserver(() => {
        size();
        if (g && g.tex && canvas.isConnected) draw(g, 1, 0);
      });
      ro.observe(print);
      cleanups.push(() => ro.disconnect());
      busy = true;
      const start = async () => {
        try {
          if (!img.complete) await img.decode().catch(() => {});
          await develop(img, 3.5);
        } finally {
          busy = false;
        }
      };
      void start();
    } else {
      finish();
    }
  } else {
    finish();
  }
  strip?.classList.add('is-ready');

  return () => {
    cancelAnimationFrame(raf);
    cleanups.forEach((f) => f());
    finish();
  };
}
