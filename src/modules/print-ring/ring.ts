/**
 * Print ring engine: layout, camera, paper physics and a raw WebGL2 renderer.
 * Geometry, physics and timings follow reference/motionsites/print-ring.md value for value;
 * the artikel: adaptations (docs/05 §6) live in ./index.ts (in-page scroll mode, print room).
 * Units: CSS px, seconds, radians.
 */
import { bezier, clamp, loadImage, program, smoothstep, texture, uniforms } from '../../gl/util';

export type PrintData = {
  n: number;
  title: string;
  year: string;
  edition: number;
  remaining: number;
  size: string;
  story: string;
  src: string;
  thumb: string;
  w: number;
  h: number;
  el: HTMLElement;
};

export type Tier = 'tall' | 'short' | 'wide';
type Tween = { from: number; to: number; start: number; dur: number; ease: (t: number) => number };

const TAU = Math.PI * 2;
const TAN15 = Math.tan((15 * Math.PI) / 180);
const HEIGHTS = [1, 0.74, 0.88, 0.66, 0.82];

const EASE_OPEN = bezier(0.25, 1, 0.5, 1);
const EASE_CLOSE = bezier(0.65, 0.04, 0.4, 1);
const EASE_ROLL = bezier(0.86, 0, 0.07, 1);
const EASE_GLIDE = bezier(0.45, 0, 0.12, 1);
const EASE_SOAK = bezier(0.22, 0.24, 0.6, 0.84);
const EASE_DROP = EASE_CLOSE;

/** Calibrated so a wheel target of 2 gives 0.25 @0.2 s, 1.12 @0.5 s, 1.83 @1 s (reference check). */
const OMEGA_WHEEL = 6.2;
const OMEGA_DRAG = 13.4;

export const THEMES = {
  night: { page: [10, 18, 14], ink: [243, 239, 230], muted: [140, 138, 128] },
  light: { page: [243, 239, 230], ink: [28, 36, 32], muted: [107, 105, 96] },
} as const;
export type ThemeName = keyof typeof THEMES;
const PAPER = [243 / 255, 239 / 255, 230 / 255];

const rgb = (c: readonly number[]) => c.map((v) => v / 255);

// ---------- shaders ----------
const PRINT_VS = `#version 300 es
in vec2 a_uv;
uniform mat4 u_vp;
uniform float u_k, u_R, u_rel, u_w, u_h, u_sway, u_flare, u_hem;
out vec2 v_uv;
out vec3 v_n;
void main() {
  float v = a_uv.y;
  float loose = pow(v, 1.7);
  float along = u_rel + (a_uv.x - 0.5) * u_w + u_sway * loose;
  vec3 p; vec3 n;
  if (u_k < 1e-6) { p = vec3(along, 0.0, u_R); n = vec3(0.0, 0.0, 1.0); }
  else {
    float th = u_k * along;
    float s = sin(th * 0.5);
    p = vec3(sin(th) / u_k, 0.0, u_R - 2.0 * s * s / u_k);
    n = vec3(sin(th), 0.0, cos(th));
  }
  p += n * u_flare * loose;
  p.y = -u_h * v + u_hem * v * v;
  v_uv = a_uv;
  v_n = n;
  gl_Position = u_vp * vec4(p, 1.0);
}`;

const PRINT_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_n;
uniform sampler2D u_tex, u_tex2;
uniform float u_w, u_h, u_roll, u_ia, u_ia2, u_backMix, u_backLift;
uniform vec3 u_page, u_paper;
// ink soak: x = e, y = elapsed, z = time; u_soakO = origin in print-height units
uniform vec3 u_soak;
uniform vec2 u_soakO;
uniform float u_soakR0, u_soakR1, u_blurPx;
out vec4 o;

vec2 coverUv(vec2 q, float pa, float ia) {
  // q in 0..1 over the photo window of aspect pa; image aspect ia; crop, never stretch
  if (ia > pa) q.x = 0.5 + (q.x - 0.5) * pa / ia;
  else q.y = 0.5 + (q.y - 0.5) * ia / pa;
  return q;
}

void main() {
  if (v_uv.y > 1.0 - u_roll) discard;
  vec2 px = v_uv * vec2(u_w, u_h);
  float b = 0.062 * u_w;
  vec2 lo = vec2(b, b);
  vec2 hi = vec2(u_w - b, u_h - 1.55 * b);
  float aa = max(fwidth(px.x), fwidth(px.y)) * 0.75;
  float inside = smoothstep(lo.x - aa, lo.x + aa, px.x) * smoothstep(-hi.x - aa, -hi.x + aa, -px.x)
               * smoothstep(lo.y - aa, lo.y + aa, px.y) * smoothstep(-hi.y - aa, -hi.y + aa, -px.y);
  vec2 q = (px - lo) / (hi - lo);
  bool front = gl_FrontFacing;
  if (!front) q.x = 1.0 - q.x;
  float pa = (hi.x - lo.x) / (hi.y - lo.y);
  vec3 photo = texture(u_tex, coverUv(clamp(q, 0.0, 1.0), pa, u_ia)).rgb;
  if (u_soak.x >= 0.0 && front) {
    // Ink-soak photo change (reference: "Ink-soak photo change")
    vec2 ph = px / u_h;                       // print-height units from the top-left
    vec2 dv = ph - u_soakO;
    float dist = length(dv);
    float th = atan(dv.y, dv.x);
    float e = u_soak.x;
    float front_ = mix(u_soakR0, u_soakR1, e);
    float wave = 0.03 * (1.0 - 0.7 * e);
    float d = dist - front_ - wave * sin(3.0 * th + 0.7 * u_soak.z);
    float wet = d > 0.0 ? 1.0 - smoothstep(0.0, 0.5, d) : 1.0 - smoothstep(0.0, 0.34, -d);
    wet = wet * wet * smoothstep(0.0, 1.0, u_soak.y / 0.14);
    vec2 push = (dist > 1e-4 ? dv / dist : vec2(0.0)) * wet * 0.02;
    vec2 q2 = clamp(q - push * u_h / (hi - lo), 0.0, 1.0);
    float spread = 1.0 + (exp2(3.7 * wet) - 1.0) * u_blurPx;
    vec3 a = vec3(0.0), c = vec3(0.0);
    for (int i = 0; i < 10; i++) {
      float r = sqrt((float(i) + 0.5) / 10.0) * 0.62 * (spread - 1.0);
      float ang = float(i) * 2.39996;
      vec2 off = vec2(cos(ang), sin(ang)) * r / (hi - lo);
      a += texture(u_tex, coverUv(clamp(q2 + off, 0.0, 1.0), pa, u_ia)).rgb;
      c += texture(u_tex2, coverUv(clamp(q2 + off, 0.0, 1.0), pa, u_ia2)).rgb;
    }
    float oldShare = smoothstep(-0.26, 0.26, d);
    photo = mix(c, a, oldShare) / 10.0;
  }
  // a faint edge so the mount still reads on a bone page (gallery light)
  float edge = min(min(px.x, u_w - px.x), min(px.y, u_h - px.y));
  vec3 paper = mix(u_paper * 0.93, u_paper, smoothstep(0.0, 1.6, edge));
  vec3 col = mix(paper, photo, inside);
  if (!front) col = mix(col, u_page, u_backMix) + u_backLift;
  vec3 n = front ? v_n : -v_n;
  col *= 0.9 + 0.12 * dot(n, normalize(vec3(-0.45, 0.35, 0.82)));
  o = vec4(col, 1.0);
}`;

const DOT_VS = `#version 300 es
in vec2 a_corner;      // -1..1 quad
in vec3 a_inst;        // rel along rail, shear, fade
uniform mat4 u_vp;
uniform float u_k, u_R, u_size, u_y;
out vec2 v_c;
out float v_fade;
void main() {
  float along = a_inst.x;
  vec3 p; vec3 t;
  if (u_k < 1e-6) { p = vec3(along, 0.0, u_R); t = vec3(1.0, 0.0, 0.0); }
  else {
    float th = u_k * along;
    float s = sin(th * 0.5);
    p = vec3(sin(th) / u_k, 0.0, u_R - 2.0 * s * s / u_k);
    t = vec3(cos(th), 0.0, -sin(th));
  }
  float yy = a_corner.y * 0.5 * u_size;
  float shear = a_inst.y * (a_corner.y * 0.5 + 0.5);
  p += t * (a_corner.x * 0.5 * u_size + shear);
  p.y = u_y + yy;
  v_c = a_corner;
  v_fade = a_inst.z;
  gl_Position = u_vp * vec4(p, 1.0);
}`;

const DOT_FS = `#version 300 es
precision highp float;
in vec2 v_c;
in float v_fade;
uniform vec3 u_col, u_page;
out vec4 o;
void main() {
  // 10-sided dot
  float a = atan(v_c.y, v_c.x);
  float seg = 6.2831853 / 10.0;
  float r = cos(seg * 0.5) / cos(mod(a, seg) - seg * 0.5);
  float d = length(v_c) / r;
  float aa = fwidth(d) * 1.2;
  float m = 1.0 - smoothstep(1.0 - aa, 1.0, d);
  if (m <= 0.01) discard;
  o = vec4(mix(u_page, mix(u_col, u_page, v_fade), m), 1.0);
}`;

const FLAT_VS = `#version 300 es
in vec2 a_corner;
uniform mat4 u_vp;
uniform vec3 u_c;
uniform float u_half;
uniform int u_screen;
void main() {
  if (u_screen == 1) { gl_Position = vec4(a_corner, 0.0, 1.0); return; }
  gl_Position = u_vp * vec4(u_c + vec3(a_corner * u_half, 0.0), 1.0);
}`;

const FLAT_FS = `#version 300 es
precision highp float;
precision highp int;
uniform vec3 u_col;
uniform vec4 u_drop; // centre x, y (device px, y up), radius, time
uniform int u_screen;
out vec4 o;
void main() {
  if (u_screen == 1) {
    vec2 d = gl_FragCoord.xy - u_drop.xy;
    float th = atan(d.y, d.x);
    float r = u_drop.z;
    float edge = length(d) - r;
    float m = 1.0 - smoothstep(-1.0, 1.0, edge);
    if (m <= 0.0) discard;
    o = vec4(u_col, m);
    return;
  }
  o = vec4(u_col, 1.0);
}`;

// ---------- maths ----------
type M4 = Float32Array;
function persp(fovy: number, aspect: number, near: number, far: number, shiftNdcY: number): M4 {
  const f = 1 / Math.tan(fovy / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  // lens shift: translate in NDC (clip.y += shift * clip.w)
  m[9] = shiftNdcY;
  return m;
}
function lookAt(e: number[], t: number[]): M4 {
  let zx = e[0] - t[0],
    zy = e[1] - t[1],
    zz = e[2] - t[2];
  let l = Math.hypot(zx, zy, zz);
  zx /= l;
  zy /= l;
  zz /= l;
  // up = (0,1,0)
  let xx = zz,
    xy = 0,
    xz = -zx; // up × z
  l = Math.hypot(xx, xy, xz) || 1;
  xx /= l;
  xy /= l;
  xz /= l;
  const yx = zy * xz - zz * xy,
    yy = zz * xx - zx * xz,
    yz = zx * xy - zy * xx;
  const m = new Float32Array(16);
  m[0] = xx;
  m[4] = xy;
  m[8] = xz;
  m[1] = yx;
  m[5] = yy;
  m[9] = yz;
  m[2] = zx;
  m[6] = zy;
  m[10] = zz;
  m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
  m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
  m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
  m[15] = 1;
  return m;
}
function mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Softened critically damped spring (reference "Camera"). */
class Spring {
  x: number;
  v = 0;
  goal: number;
  target: number;
  constructor(
    x: number,
    public omega: number,
    public rate = 5,
  ) {
    this.x = this.goal = this.target = x;
  }
  step(dt: number) {
    this.goal += (this.target - this.goal) * (1 - Math.exp(-this.rate * dt));
    const w = this.omega;
    this.v += (w * w * (this.goal - this.x) - 2 * w * this.v) * dt;
    this.x += this.v * dt;
  }
  jump(v: number) {
    this.x = this.goal = this.target = v;
    this.v = 0;
  }
  get busy() {
    return Math.abs(this.v) > 1e-4 || Math.abs(this.target - this.x) > 1e-4;
  }
}

function tweenValue(t: Tween | null, now: number): number | null {
  if (!t) return null;
  const p = t.dur <= 0 ? 1 : clamp((now - t.start) / t.dur, 0, 1);
  return t.from + (t.to - t.from) * t.ease(p);
}

// ---------- engine ----------
export type FrameInfo = {
  front: number; // round(position) mod N
  numbers: Array<{ x: number; y: number; o: number; front: boolean }>;
  openCorner: { x: number; y: number } | null; // bottom-left of the open print (screen px)
  openRect: { x: number; y: number; w: number; h: number } | null;
  P: number;
};

export class Ring {
  readonly N: number;
  private gl: WebGL2RenderingContext;
  private W = 1;
  private H = 1;
  private dpr = 1;
  tier: Tier = 'wide';
  S = 1;
  H0 = 504;
  U = 1;
  private D = 1;
  private R = 1;
  private C = 1;
  private widths: number[] = [];
  private heights: number[] = [];
  private centres: number[] = [];
  private dots: number[] = [];

  // turning
  pos: Spring;
  private glide: Tween | null = null;
  private roundAt = 0;
  // camera
  private pitch = new Spring(0, 5);
  private lift = new Spring(0, 3.2);
  private dist = new Spring(0, 3);
  private openH = new Spring(0, 3.5);
  private openW = new Spring(0, 3.5);
  tiltDeg = 0;
  // physics
  private railHist = [0, 0, 0];
  private sway: Float32Array;
  private swayV: Float32Array;
  private flare: Float32Array;
  private flareV: Float32Array;
  private ripple = 0;
  private rippleV = 0;
  private rippleHist = new Float32Array(256);
  private rippleIdx = 0;
  private subDt = 1 / 120;
  // open / close
  openIdx = -1;
  private openStart = 0;
  private Ptween: Tween | null = null;
  private P = 0;
  private rolls: Array<Tween | null>;
  private veil = 0;
  private veilFast = 0;
  private closing = false;
  private panDrag = 0;
  textTop = 0;
  thumbH = 64;
  // theme
  theme: ThemeName = 'night';
  private drop: { start: number; cx: number; cy: number; from: ThemeName; to: ThemeName } | null = null;
  // soak
  private soak: { start: number; ox: number; oy: number; r0: number; r1: number; next: number } | null = null;
  // textures
  private tex: Array<WebGLTexture | null>;
  private aspect: number[];
  private loadedFull = new Set<number>();
  // GL
  private progPrint!: WebGLProgram;
  private progDot!: WebGLProgram;
  private progFlat!: WebGLProgram;
  private uP!: Record<string, WebGLUniformLocation | null>;
  private uD!: Record<string, WebGLUniformLocation | null>;
  private uF!: Record<string, WebGLUniformLocation | null>;
  private vaoPrint!: WebGLVertexArrayObject;
  private vaoDot!: WebGLVertexArrayObject;
  private vaoFlat!: WebGLVertexArrayObject;
  private dotBuf!: WebGLBuffer;
  private dotData = new Float32Array(0);
  private indexCount = 0;
  private vp: M4 = new Float32Array(16);
  private t = 0;
  reduced: boolean;
  lost = false;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly prints: PrintData[],
    opts: { reduced: boolean },
  ) {
    this.N = prints.length;
    this.reduced = opts.reduced;
    this.pos = new Spring(0, OMEGA_WHEEL, 5);
    this.sway = new Float32Array(this.N);
    this.swayV = new Float32Array(this.N);
    this.flare = new Float32Array(this.N);
    this.flareV = new Float32Array(this.N);
    this.rolls = new Array(this.N).fill(null);
    this.tex = new Array(this.N).fill(null);
    this.aspect = prints.map((p) => p.w / p.h);
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      depth: true,
      premultipliedAlpha: false,
    });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    this.build();
  }

  // ----- GL resources -----
  build(): void {
    const gl = this.gl;
    this.progPrint = program(gl, PRINT_VS, PRINT_FS);
    this.progDot = program(gl, DOT_VS, DOT_FS);
    this.progFlat = program(gl, FLAT_VS, FLAT_FS);
    this.uP = uniforms(gl, this.progPrint, [
      'u_vp',
      'u_k',
      'u_R',
      'u_rel',
      'u_w',
      'u_h',
      'u_sway',
      'u_flare',
      'u_hem',
      'u_tex',
      'u_tex2',
      'u_roll',
      'u_ia',
      'u_ia2',
      'u_backMix',
      'u_backLift',
      'u_page',
      'u_paper',
      'u_soak',
      'u_soakO',
      'u_soakR0',
      'u_soakR1',
      'u_blurPx',
    ]);
    this.uD = uniforms(gl, this.progDot, ['u_vp', 'u_k', 'u_R', 'u_size', 'u_y', 'u_col', 'u_page']);
    this.uF = uniforms(gl, this.progFlat, ['u_vp', 'u_c', 'u_half', 'u_screen', 'u_col', 'u_drop']);

    // print grid 12 × 14 cells
    const cu = 12,
      cv = 14;
    const verts: number[] = [];
    for (let j = 0; j <= cv; j++) for (let i = 0; i <= cu; i++) verts.push(i / cu, j / cv);
    const idx: number[] = [];
    for (let j = 0; j < cv; j++)
      for (let i = 0; i < cu; i++) {
        const a = j * (cu + 1) + i,
          b = a + 1,
          c = a + cu + 1,
          d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    this.indexCount = idx.length;
    this.vaoPrint = gl.createVertexArray()!;
    gl.bindVertexArray(this.vaoPrint);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const la = gl.getAttribLocation(this.progPrint, 'a_uv');
    gl.enableVertexAttribArray(la);
    gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.vaoDot = gl.createVertexArray()!;
    gl.bindVertexArray(this.vaoDot);
    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const lc = gl.getAttribLocation(this.progDot, 'a_corner');
    gl.enableVertexAttribArray(lc);
    gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
    this.dotBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf);
    const li = gl.getAttribLocation(this.progDot, 'a_inst');
    gl.enableVertexAttribArray(li);
    gl.vertexAttribPointer(li, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(li, 1);

    this.vaoFlat = gl.createVertexArray()!;
    gl.bindVertexArray(this.vaoFlat);
    const fb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fb);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const lf = gl.getAttribLocation(this.progFlat, 'a_corner');
    gl.enableVertexAttribArray(lf);
    gl.vertexAttribPointer(lf, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // placeholder 1×1 textures until thumbnails arrive
    this.tex = this.tex.map(() => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([60, 58, 54, 255]),
      );
      return t;
    });
    this.loadedFull.clear();
  }

  /** Thumbnails first (in ring order from the front), then full sizes on demand. */
  async loadThumbs(): Promise<void> {
    const order = Array.from({ length: this.N }, (_, i) => i).sort(
      (a, b) => Math.abs(this.wrapIdx(a - this.pos.x)) - Math.abs(this.wrapIdx(b - this.pos.x)),
    );
    for (const i of order) {
      try {
        const im = await loadImage(this.prints[i].thumb);
        if (this.lost) return;
        if (this.loadedFull.has(i)) continue;
        this.setTex(i, im);
      } catch {
        /* keep the tone */
      }
    }
  }
  async loadFull(i: number): Promise<void> {
    if (this.loadedFull.has(i)) return;
    const im = await loadImage(this.prints[i].src);
    if (this.lost) return;
    this.loadedFull.add(i);
    this.setTex(i, im);
  }
  private setTex(i: number, im: HTMLImageElement) {
    const old = this.tex[i];
    this.tex[i] = texture(this.gl, im, true);
    if (old) this.gl.deleteTexture(old);
    this.aspect[i] = im.naturalWidth / im.naturalHeight;
    this.onTexture?.();
  }
  /** Called when a texture arrives, so an idle loop redraws. */
  onTexture: (() => void) | null = null;

  // ----- layout -----
  resize(W: number, H: number): void {
    this.W = W;
    this.H = H;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.tier = W / H <= 1.05 ? 'tall' : H <= 520 || W <= 860 ? 'short' : 'wide';
    this.S =
      this.tier === 'tall'
        ? Math.min((0.46 * H) / 504, W / 430)
        : Math.min(W / 1180, Math.min(0.56 * H, Math.max(560, 0.315 * W)) / 504);
    this.H0 = 504 * this.S;
    this.U = Math.max(this.S, 0.68);
    this.D = H / 2 / TAN15;
    const r4 = (v: number) => Math.round(v / 4) * 4;
    this.heights = this.prints.map((_, i) => r4(this.H0 * HEIGHTS[i % HEIGHTS.length]));
    this.widths = this.prints.map((p, i) => this.heights[i] * clamp(p.w / p.h, 0.68, 1.5));
    const gaps = this.prints.map((_, i) => (32 + ((i * 7) % 5) * 4) * this.S);
    let total = this.widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    const minC = TAU * 420 * this.S;
    if (total < minC) {
      const extra = (minC - total) / this.N;
      for (let i = 0; i < this.N; i++) gaps[i] += extra;
      total = minC;
    }
    this.C = total;
    this.R = total / TAU;
    this.centres = [];
    let x = this.widths[0] / 2;
    for (let i = 0; i < this.N; i++) {
      this.centres.push(x);
      x += this.widths[i] / 2 + gaps[i] + this.widths[(i + 1) % this.N] / 2;
    }
    // rail dots: one over each centre, about every 16U between
    this.dots = [];
    for (let i = 0; i < this.N; i++) {
      const a = this.centres[i];
      const b = i + 1 < this.N ? this.centres[i + 1] : this.centres[0] + this.C;
      const n = Math.max(1, Math.round((b - a) / (16 * this.U)));
      for (let j = 0; j < n; j++) this.dots.push(a + ((b - a) * j) / n);
    }
    this.dotData = new Float32Array(this.dots.length * 3);
    this.rippleHist.fill(0);
    this.ripple = this.rippleV = 0;
    this.railHist.fill(this.railX(this.pos.x));
    this.thumbH = this.tier === 'wide' ? 64 * this.U : 52 * this.U;
    if (!this.pitch.busy && !this.dist.busy) this.settleCamera();
  }

  private settleCamera() {
    this.pitch.jump((this.tiltDeg * Math.PI) / 180);
    this.lift.jump(this.liftTarget(this.pitch.x));
    this.dist.jump(this.distTarget(this.pitch.x));
  }

  // ring position (prints) → rail offset (px), unwrapped
  railX(pos: number): number {
    const i = Math.floor(pos);
    const f = pos - i;
    const k = mod(i, this.N);
    const base = Math.floor(i / this.N) * this.C;
    const a = this.centres[k];
    const b = k + 1 < this.N ? this.centres[k + 1] : this.centres[0] + this.C;
    return base + a + f * (b - a);
  }
  private wrapIdx(d: number): number {
    return mod(d + this.N / 2, this.N) - this.N / 2;
  }
  private relOf(along: number, offset: number): number {
    return mod(along - offset + this.C / 2, this.C) - this.C / 2;
  }
  /** px of rail between the front print and the next one (wheel/drag scale). */
  spacing(): number {
    const k = mod(Math.round(this.pos.x), this.N);
    const b = k + 1 < this.N ? this.centres[k + 1] : this.centres[0] + this.C;
    return b - this.centres[k];
  }
  get front(): number {
    return mod(Math.round(this.pos.x), this.N);
  }
  get isOpen(): boolean {
    return this.openIdx >= 0 && !this.closing;
  }
  get busyOpen(): boolean {
    return this.openIdx >= 0;
  }

  private liftTarget(p: number): number {
    const steep = 1 - Math.cos(p);
    return -this.H0 * (0.546 - 0.322 * steep);
  }
  private distTarget(p: number): number {
    const s = Math.abs(Math.sin(p));
    let d = Math.max(this.R + this.D, (2 * this.R * s + this.H0 * Math.cos(p)) / (0.92 * 2 * TAN15));
    if (this.W < this.H) d = Math.max(d, (2 * this.R * s) / (0.92 * 2 * TAN15 * (this.W / this.H)));
    return d;
  }

  // ----- input -----
  /** In-page mode: scroll progress → ring position (spring, stiffness 30). */
  setTarget(p: number): void {
    this.glide = null;
    this.pos.omega = OMEGA_WHEEL;
    if (this.reduced) this.pos.jump(p);
    else this.pos.target = p;
  }
  wheel(dPx: number, now: number): void {
    this.glide = null;
    this.pos.omega = OMEGA_WHEEL;
    this.pos.target += dPx / this.spacing();
    this.roundAt = now + 0.16;
    if (this.reduced) this.pos.jump(Math.round(this.pos.target));
  }
  dragTo(target: number): void {
    this.glide = null;
    this.pos.omega = OMEGA_DRAG;
    this.pos.target = target;
    if (this.reduced) this.pos.jump(target);
  }
  release(): void {
    const speed = this.pos.v;
    this.pos.omega = OMEGA_WHEEL;
    let t: number;
    if (Math.abs(speed) > 0.4) {
      const carry = this.pos.x + speed * 0.3;
      t = Math.round(carry);
      const stopAhead = (t - this.pos.x) * Math.sign(speed);
      if (stopAhead < 0.14 * Math.abs(speed)) t += Math.sign(speed);
    } else t = Math.round(this.pos.x);
    if (this.reduced) this.pos.jump(t);
    else this.pos.target = t;
  }
  step1(dir: number, now: number): void {
    const from = this.pos.x;
    const to = Math.round(this.glide ? this.glide.to : from) + dir;
    const n = Math.abs(to - from);
    const dur = this.reduced ? 0.01 : Math.min(2.2, 1.5 + 0.2 * Math.max(0, n - 1));
    this.glide = { from, to, start: now, dur, ease: EASE_GLIDE };
  }
  goTo(i: number, now: number, dur = 1.5): void {
    const from = this.pos.x;
    const to = from + this.wrapIdx(i - from);
    this.glide = { from, to: Math.round(to), start: now, dur: this.reduced ? 0.01 : dur, ease: EASE_GLIDE };
  }
  tilt(deg: number): void {
    this.tiltDeg = clamp(deg, -78, 84);
  }
  setTextTop(px: number): void {
    this.textTop = px;
  }
  setPanDrag(px: number): void {
    this.panDrag = px;
  }
  get panDragPx(): number {
    return this.panDrag;
  }

  open(i: number, now: number): void {
    if (this.openIdx >= 0 && !this.closing) return;
    this.closing = false;
    this.openIdx = i;
    this.openStart = now;
    this.panDrag = 0;
    this.soak = null;
    const from = this.pos.x;
    const to = Math.round(from + this.wrapIdx(i - from));
    this.glide = { from, to, start: now, dur: this.reduced ? 0.01 : 2.4, ease: EASE_OPEN };
    this.Ptween = { from: this.P, to: 1, start: now, dur: this.reduced ? 0.01 : 2.4, ease: EASE_OPEN };
    this.openH.jump(this.heights[i]);
    this.openW.jump(this.widths[i]);
    this.tiltDeg = 0;
    // others roll up, nearest first, 0.06 s apart by rank (rank capped at 8)
    const order = this.prints
      .map((_, j) => j)
      .filter((j) => j !== i)
      .sort((a, b) => Math.abs(this.wrapIdx(a - i)) - Math.abs(this.wrapIdx(b - i)));
    this.rolls[i] = null;
    order.forEach((j, rank) => {
      const cur = tweenValue(this.rolls[j], now) ?? 0;
      this.rolls[j] = {
        from: cur,
        to: 1,
        start: now + 0.06 * Math.min(rank, 8),
        dur: this.reduced ? 0.01 : 1.75,
        ease: EASE_ROLL,
      };
    });
    void this.loadFull(i).catch(() => {});
  }

  close(now: number): void {
    if (this.openIdx < 0 || this.closing) return;
    this.closing = true;
    const r = this.reduced;
    this.Ptween = { from: this.P, to: 0, start: now + (r ? 0 : 0.15), dur: r ? 0.01 : 2.8, ease: EASE_CLOSE };
    const i = this.openIdx;
    const order = this.prints
      .map((_, j) => j)
      .filter((j) => j !== i)
      .sort((a, b) => Math.abs(this.wrapIdx(a - i)) - Math.abs(this.wrapIdx(b - i)));
    order.forEach((j, rank) => {
      const cur = tweenValue(this.rolls[j], now) ?? 1;
      this.rolls[j] = {
        from: cur,
        to: 0,
        start: now + (r ? 0 : 0.4 + 0.07 * rank),
        dur: r ? 0.01 : 2,
        ease: EASE_ROLL,
      };
    });
    this.tiltDeg = 0;
    this.panDrag = 0;
  }

  /** Change the open print to `next` with the ink-soak, from the thumbnail at (ox, oy) in print-height units. */
  soakTo(next: number, ox: number, oy: number, now: number): boolean {
    if (!this.isOpen || this.soak || next === this.openIdx) return false;
    const h = this.openH.x;
    const w = this.openW.x;
    const corners = [
      [0, 0],
      [w / h, 0],
      [0, 1],
      [w / h, 1],
    ].map(([x, y]) => Math.hypot(x - ox, y - oy));
    const near = Math.min(...corners.map(() => Math.hypot(clamp(ox, 0, w / h) - ox, clamp(oy, 0, 1) - oy)));
    const far = Math.max(...corners);
    this.soak = { start: now, ox, oy, r0: near - 0.5 * 0.56 - 0.03, r1: far + 0.34 + 0.04, next };
    void this.loadFull(next).catch(() => {});
    if (this.reduced) this.finishSoak();
    return true;
  }
  private finishSoak() {
    if (!this.soak) return;
    const next = this.soak.next;
    this.soak = null;
    this.openIdx = next;
    this.pos.jump(Math.round(this.pos.x + this.wrapIdx(next - this.pos.x)));
    this.glide = null;
    this.openH.target = this.heights[next];
    this.openW.target = this.widths[next];
    if (this.reduced) {
      this.openH.jump(this.heights[next]);
      this.openW.jump(this.widths[next]);
    }
    this.rolls[next] = null;
    for (let j = 0; j < this.N; j++)
      if (j !== next) this.rolls[j] = { from: 1, to: 1, start: 0, dur: 0, ease: (t) => t };
  }
  get soaking(): boolean {
    return this.soak !== null;
  }

  themeDrop(to: ThemeName, cx: number, cy: number, now: number): void {
    if (to === this.theme && !this.drop) return;
    this.drop = { start: now, cx, cy, from: this.theme, to };
    if (this.reduced) {
      this.theme = to;
      this.drop = null;
    }
  }
  dropRadius(now: number): { r: number; to: ThemeName; from: ThemeName; cx: number; cy: number } | null {
    if (!this.drop) return null;
    const e = EASE_DROP(clamp((now - this.drop.start) / 1.9, 0, 1));
    const { cx, cy } = this.drop;
    const far = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(this.W - cx, cy),
      Math.hypot(cx, this.H - cy),
      Math.hypot(this.W - cx, this.H - cy),
    );
    return { r: e * (1.12 * far + 8), to: this.drop.to, from: this.drop.from, cx, cy };
  }

  // ----- simulation -----
  update(now: number, frameDt: number): void {
    this.t = now;
    const dt = clamp(frameDt, 1 / 240, 1 / 30) / 2;
    this.subDt = dt;
    for (let s = 0; s < 2; s++) this.sim(now, dt);
    if (this.soak && now - this.soak.start >= 2) this.finishSoak();
    if (this.drop && now - this.drop.start >= 1.9) {
      this.theme = this.drop.to;
      this.drop = null;
    }
    if (this.closing && this.Ptween && now >= this.Ptween.start + this.Ptween.dur && this.P <= 1e-4) {
      this.closing = false;
      this.openIdx = -1;
      this.Ptween = null;
    }
  }

  private sim(now: number, dt: number): void {
    // position
    if (this.glide) {
      const v = tweenValue(this.glide, now) as number;
      this.pos.v = (v - this.pos.x) / dt;
      this.pos.x = this.pos.goal = this.pos.target = v;
      if (now >= this.glide.start + this.glide.dur) {
        this.pos.v = 0;
        this.glide = null;
      }
    } else {
      if (this.roundAt && now >= this.roundAt) {
        this.pos.target = Math.round(this.pos.target);
        this.roundAt = 0;
      }
      if (this.reduced) this.pos.jump(this.pos.target);
      else this.pos.step(dt);
    }
    this.P = tweenValue(this.Ptween, now) ?? this.P;

    // camera springs
    const p = (this.tiltDeg * Math.PI) / 180;
    this.pitch.target = p;
    if (this.reduced) this.pitch.jump(p);
    else this.pitch.step(dt);
    this.lift.target = this.liftTarget(this.pitch.x);
    this.dist.target = this.distTarget(this.pitch.x);
    if (this.reduced) {
      this.lift.jump(this.lift.target);
      this.dist.jump(this.dist.target);
      this.openH.jump(this.openH.target);
      this.openW.jump(this.openW.target);
    } else {
      this.lift.step(dt);
      this.dist.step(dt);
      this.openH.step(dt);
      this.openW.step(dt);
    }
    // veil
    if (this.openIdx >= 0 && !this.closing) {
      const goal = smoothstep((now - this.openStart) / 1.7);
      const r1 = goal > this.veilFast ? 9 : 2.4;
      this.veilFast += (goal - this.veilFast) * (1 - Math.exp(-r1 * dt));
      const r2 = this.veilFast > this.veil ? 9 : 2.4;
      this.veil += (this.veilFast - this.veil) * (1 - Math.exp(-r2 * dt));
    } else {
      const goal = clamp(14 * this.P * this.P, 0, 1);
      const r1 = goal > this.veilFast ? 9 : 2.4;
      this.veilFast += (goal - this.veilFast) * (1 - Math.exp(-r1 * dt));
      this.veil += (this.veilFast - this.veil) * (1 - Math.exp(-(this.veilFast > this.veil ? 9 : 2.4) * dt));
    }
    if (this.reduced)
      this.veil = this.veilFast = this.openIdx >= 0 && !this.closing ? 1 : clamp(14 * this.P * this.P, 0, 1);

    // paper physics
    const X = this.railX(this.pos.x);
    const [x0, x1] = this.railHist;
    const acc = clamp((X - 2 * x1 + x0) / (dt * dt), -30000, 30000);
    const vel = (X - x1) / dt;
    this.railHist = [x1, X, 0];
    if (this.reduced) return;
    const spin = vel / this.R;
    for (let i = 0; i < this.N; i++) {
      const h = this.heights[i];
      const w = TAU * Math.sqrt(this.H0 / h);
      this.swayV[i] += (0.85 * acc - w * w * this.sway[i] - 2 * 0.34 * w * this.swayV[i]) * dt;
      this.sway[i] = clamp(this.sway[i] + this.swayV[i] * dt, -0.6 * h, 0.6 * h);
      this.flareV[i] += (spin * spin * this.R - w * w * this.flare[i] - 2 * 0.7 * w * this.flareV[i]) * dt;
      this.flare[i] = clamp(this.flare[i] + this.flareV[i] * dt, 0, 0.8 * h);
    }
    const wr = TAU * 2.4;
    this.rippleV += (0.1 * acc - wr * wr * this.ripple - 2 * 0.3 * wr * this.rippleV) * dt;
    this.ripple += this.rippleV * dt;
    this.rippleIdx = (this.rippleIdx + 1) % 256;
    this.rippleHist[this.rippleIdx] = this.ripple;
  }

  /** True while anything is still moving (the loop can idle otherwise). */
  get busy(): boolean {
    if (this.glide || this.drop || this.soak || this.roundAt) return true;
    if (this.Ptween && this.t < this.Ptween.start + this.Ptween.dur + 0.1) return true;
    if (this.pos.busy || this.pitch.busy || this.lift.busy || this.dist.busy || this.openH.busy) return true;
    if (this.rolls.some((r) => r && this.t < r.start + r.dur + 0.05)) return true;
    if (Math.abs(this.veil - this.veilFast) > 1e-3) return true;
    for (let i = 0; i < this.N; i++)
      if (Math.abs(this.swayV[i]) > 0.05 || Math.abs(this.flare[i]) > 0.05) return true;
    return Math.abs(this.rippleV) > 0.05;
  }

  // ----- render -----
  private camera() {
    const P = this.P;
    const steep = 1 - Math.cos(this.pitch.x);
    let shift = 0.0714 * this.H0 * (1 - steep);
    let dist = this.dist.x;
    let lift = this.lift.x;
    let pitch = this.pitch.x;
    let pan = 0;
    let k = 1 / this.R;
    let zoom = 1;
    let top = 0;
    let centreX = this.W / 2;
    if (this.openIdx >= 0) {
      const flat = P * P;
      k = (1 - flat) / this.R;
      const o = this.openLayout();
      zoom = o.zoom;
      top = o.top;
      centreX = o.centreX;
      pitch = pitch * (1 - P);
      shift = shift * (1 - P);
      dist = dist + (this.R + this.D / zoom - dist) * P;
      lift = lift + ((top - this.H / 2) / zoom - lift) * P;
      // the open print sits at rel 0; the camera pans so it lands at centreX (+ any drag)
      pan = ((this.W / 2 - centreX - this.panDrag) / zoom) * P;
    }
    const eye = [pan, lift + Math.sin(pitch) * dist, Math.cos(pitch) * dist];
    const view = lookAt(eye, [pan, lift, 0]);
    const proj = persp((30 * Math.PI) / 180, this.W / this.H, 20, 16000, (2 * shift) / this.H);
    this.vp = mul(proj, view);
    return { k, zoom, top, centreX };
  }

  /** Where the open print goes, per tier (reference "Opening a print"). */
  openLayout(): { zoom: number; top: number; centreX: number } {
    const { W, H, U } = this;
    const h = this.openH.x || this.H0;
    const w = this.openW.x || this.H0;
    if (this.tier === 'wide') {
      const zoom = Math.max(1, Math.min((0.72 * H) / h, (0.42 * W) / w));
      return { zoom, centreX: 0.27 * W, top: H / 2 - zoom * (h / 2 + 8 * U) };
    }
    if (this.tier === 'short') {
      const room = H - 72 - (this.thumbH + 8) - 10;
      const zoom = Math.min(room / h, (0.39 * W) / w);
      return { zoom, centreX: 0.235 * W, top: 72 + Math.max(0, (room - zoom * h) / 2) };
    }
    const head = W <= 560 ? 108 : 100;
    const textTop = this.textTop || H * 0.62;
    const room = Math.max(40, textTop - 16 - (this.thumbH + 8) - head);
    const zoom = Math.min(room / h, (0.78 * W) / w);
    return { zoom, centreX: W / 2, top: head };
  }

  private project(x: number, y: number, z: number): { x: number; y: number; w: number } {
    const m = this.vp;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    return { x: ((cx / cw) * 0.5 + 0.5) * this.W, y: (0.5 - (cy / cw) * 0.5) * this.H, w: cw };
  }
  private curve(along: number, k: number): [number, number, number] {
    if (k < 1e-6) return [along, 0, this.R];
    const th = k * along;
    const s = Math.sin(th / 2);
    return [Math.sin(th) / k, 0, this.R - (2 * s * s) / k];
  }

  /** Per-print draw state (also used for hit tests). */
  private printState(i: number, offset: number, k: number) {
    const open = i === this.openIdx;
    let rel = this.relOf(this.centres[i], offset);
    if (open) rel = 0 + rel * (1 - this.P);
    const w = open ? this.openW.x : this.widths[i];
    const h = open ? this.openH.x : this.heights[i];
    const th = k * rel;
    const F = smoothstep((Math.abs(th) - Math.PI / 2) / (0.35 * Math.PI));
    const own = open ? 0 : (tweenValue(this.rolls[i], this.t) ?? 0);
    const roll = Math.max(own, this.veil * F);
    const hh = 0.2 * h;
    const sway = this.reduced ? 0 : hh * Math.tanh(this.sway[i] / hh);
    const fh = 0.34 * h;
    const flare = this.reduced ? 0 : fh * Math.tanh(this.flare[i] / fh);
    const hem = ((sway * sway + flare * flare) / (2 * h)) * 0.7;
    return { rel, w, h, th, roll, sway, flare, hem, F };
  }

  render(): FrameInfo {
    const gl = this.gl;
    const now = this.t;
    const { k } = this.camera();
    const offset = this.railX(this.pos.x);
    const theme = THEMES[this.theme];
    const drop = this.dropRadius(now);
    const pageNow = theme.page;
    const pageTo = drop ? THEMES[drop.to].page : pageNow;
    // during a drop, prints use a blend for their back faces (the drop itself is drawn exactly)
    const dropE = drop ? clamp(drop.r / (1.12 * Math.hypot(this.W, this.H) + 8), 0, 1) : 0;
    const page = rgb(pageNow.map((c, j) => c + (pageTo[j] - c) * dropE));
    const g = smoothstep((page[1] - 0.35) / (0.9 - 0.35));
    const backMix = 0.22 + (0.7 - 0.22) * g;
    const backLift = (1 - g) * 0.09;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const bg = rgb(pageNow);
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // theme drop: the new page colour inside the radius
    if (drop) {
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.progFlat);
      gl.bindVertexArray(this.vaoFlat);
      gl.uniform1i(this.uF.u_screen, 1);
      gl.uniform3fv(this.uF.u_col, rgb(THEMES[drop.to].page));
      const wob = 1 + 0.05 * (1 - dropE) * Math.sin(1.4 * now);
      gl.uniform4f(
        this.uF.u_drop,
        drop.cx * this.dpr,
        (this.H - drop.cy) * this.dpr,
        drop.r * wob * this.dpr,
        now,
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    }

    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CW);

    // prints
    gl.useProgram(this.progPrint);
    gl.bindVertexArray(this.vaoPrint);
    gl.uniformMatrix4fv(this.uP.u_vp, false, this.vp);
    gl.uniform1f(this.uP.u_k, k);
    gl.uniform1f(this.uP.u_R, this.R);
    gl.uniform3fv(this.uP.u_page, page);
    gl.uniform3fv(this.uP.u_paper, PAPER);
    gl.uniform1f(this.uP.u_backMix, backMix);
    gl.uniform1f(this.uP.u_backLift, backLift);
    gl.uniform1i(this.uP.u_tex, 0);
    gl.uniform1i(this.uP.u_tex2, 1);
    const numbers: FrameInfo['numbers'] = [];
    let openCorner: FrameInfo['openCorner'] = null;
    let openRect: FrameInfo['openRect'] = null;
    const flat = this.P * this.P;
    for (let i = 0; i < this.N; i++) {
      const s = this.printState(i, offset, k);
      // number label (DOM), anchored at the leading edge + 8U, 30U above the rail
      const lead = this.curve(s.rel - s.w / 2 + 8 * this.U, k);
      const pr = this.project(lead[0], 30 * this.U, lead[2]);
      const op =
        (0.28 + 0.72 * smoothstep((Math.cos(s.th * (1 - flat)) + 0.2) / 0.7)) *
        (1 - s.roll) *
        (1 - (this.openIdx >= 0 ? this.P : 0));
      // numbers of prints facing away would float over the front ones: hide them
      const facing = Math.cos(s.th * (1 - flat)) > -0.05;
      numbers.push({
        x: pr.x,
        y: pr.y - 8,
        o: pr.w > 0 && facing ? op : 0,
        front: i === this.front && this.openIdx < 0,
      });
      if (s.roll >= 0.993) continue;
      gl.uniform1f(this.uP.u_rel, s.rel);
      gl.uniform1f(this.uP.u_w, s.w);
      gl.uniform1f(this.uP.u_h, s.h);
      gl.uniform1f(this.uP.u_sway, s.sway);
      gl.uniform1f(this.uP.u_flare, s.flare);
      gl.uniform1f(this.uP.u_hem, s.hem);
      gl.uniform1f(this.uP.u_roll, s.roll);
      gl.uniform1f(this.uP.u_ia, this.aspect[i]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
      if (i === this.openIdx && this.soak) {
        const sk = this.soak;
        const el = now - sk.start;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.tex[sk.next]);
        gl.uniform1f(this.uP.u_ia2, this.aspect[sk.next]);
        gl.uniform3f(this.uP.u_soak, EASE_SOAK(clamp(el / 2, 0, 1)), el, now);
        gl.uniform2f(this.uP.u_soakO, sk.ox, sk.oy);
        gl.uniform1f(this.uP.u_soakR0, sk.r0);
        gl.uniform1f(this.uP.u_soakR1, sk.r1);
        const onscreenH = s.h * this.openLayout().zoom;
        gl.uniform1f(this.uP.u_blurPx, onscreenH / 600);
      } else {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
        gl.uniform3f(this.uP.u_soak, -1, 0, 0);
      }
      gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
      if (i === this.openIdx) {
        const a = this.curve(s.rel - s.w / 2, k);
        const b = this.curve(s.rel + s.w / 2, k);
        const tl = this.project(a[0], 0, a[2]);
        const br = this.project(b[0], -s.h, b[2]);
        openCorner = { x: tl.x, y: br.y };
        openRect = { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
      }
    }

    // rail dots
    const U = this.U;
    const size = 6.6 * U;
    const ink = rgb(THEMES[this.theme].ink);
    const accent = this.accent;
    const dotCol = accent.map((c, j) => c * 0.6 + page[j] * 0.4);
    const stepsPerSec = 1 / this.subDt;
    for (let d = 0; d < this.dots.length; d++) {
      const rel = this.relOf(this.dots[d], offset);
      const th = k * rel;
      const F = smoothstep((Math.abs(th) - Math.PI / 2) / (0.35 * Math.PI));
      const delaySteps = Math.min(255, Math.round((Math.abs(th) / Math.PI) * 0.5 * stepsPerSec));
      const r = this.rippleHist[mod(this.rippleIdx - delaySteps, 256)];
      this.dotData[d * 3] = rel;
      this.dotData[d * 3 + 1] = this.reduced ? 0 : Math.tanh(r * 0.01) * 0.9 * 0.6 * size;
      this.dotData[d * 3 + 2] = Math.max(this.veil * F, this.openIdx >= 0 ? this.P : 0);
    }
    gl.useProgram(this.progDot);
    gl.bindVertexArray(this.vaoDot);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.dotData, gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(this.uD.u_vp, false, this.vp);
    gl.uniform1f(this.uD.u_k, k);
    gl.uniform1f(this.uD.u_R, this.R);
    gl.uniform1f(this.uD.u_size, size);
    gl.uniform1f(this.uD.u_y, 12.5 * U);
    gl.uniform3fv(this.uD.u_col, dotCol);
    gl.uniform3fv(this.uD.u_page, page);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dots.length);

    // marker: fixed front-centre square that never turns
    if (this.P < 0.999) {
      gl.useProgram(this.progFlat);
      gl.bindVertexArray(this.vaoFlat);
      gl.uniform1i(this.uF.u_screen, 0);
      gl.uniformMatrix4fv(this.uF.u_vp, false, this.vp);
      const fade = 1 - this.P;
      gl.uniform3fv(
        this.uF.u_col,
        ink.map((c, j) => c * fade + page[j] * (1 - fade)),
      );
      gl.uniform3f(this.uF.u_c, 0, 12.5 * U, this.R + 1.5);
      gl.uniform1f(this.uF.u_half, 8 * U);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.uniform3fv(this.uF.u_col, page);
      gl.uniform3f(this.uF.u_c, 0, 12.5 * U, this.R + 2.5);
      gl.uniform1f(this.uF.u_half, 8 * U - 3.5 * U);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
    return { front: this.front, numbers, openCorner, openRect, P: this.P };
  }

  accent = [110 / 255, 43 / 255, 43 / 255];

  /** Front-facing print under a screen point (cos(angle) ≥ 0.15, curved outline). */
  hit(x: number, y: number): number {
    const k = this.openIdx >= 0 ? (1 - this.P * this.P) / this.R : 1 / this.R;
    const offset = this.railX(this.pos.x);
    let best = -1;
    let bestZ = -Infinity;
    for (let i = 0; i < this.N; i++) {
      const s = this.printState(i, offset, k);
      if (Math.cos(s.th) < 0.15 || s.roll > 0.9) continue;
      const poly: Array<{ x: number; y: number }> = [];
      const n = 7;
      for (let j = 0; j <= n; j++) {
        const c = this.curve(s.rel + (j / n - 0.5) * s.w, k);
        poly.push(this.project(c[0], 0, c[2]));
      }
      const vb = 1 - s.roll;
      for (let j = n; j >= 0; j--) {
        const c = this.curve(s.rel + (j / n - 0.5) * s.w + s.sway * Math.pow(vb, 1.7), k);
        poly.push(this.project(c[0], -s.h * vb + s.hem * vb * vb, c[2]));
      }
      let inside = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        const pa = poly[a],
          pb = poly[b];
        if (pa.y > y !== pb.y > y && x < ((pb.x - pa.x) * (y - pa.y)) / (pb.y - pa.y) + pa.x)
          inside = !inside;
      }
      const z = Math.cos(s.th);
      if (inside && z > bestZ) {
        bestZ = z;
        best = i;
      }
    }
    return best;
  }

  /** Print-height units of a screen point inside the open print (for the soak origin). */
  toPrintUnits(
    sx: number,
    sy: number,
    rect: { x: number; y: number; w: number; h: number },
  ): { x: number; y: number } {
    const h = rect.h || 1;
    return { x: (sx - rect.x) / h, y: (sy - rect.y) / h };
  }

  get viewW(): number {
    return this.W;
  }
  get viewH(): number {
    return this.H;
  }
}
