/**
 * The Chladni plate on the GPU (docs/04 §3). Grain positions live in a float texture
 * (256×128 = 32k grains on desktop, 128×64 = 8k on phones) and are updated by ping-pong
 * render passes. Each grain moves down the gradient of |f| for the square-plate mode
 *   f(x, y) = cos(nπx)·cos(mπy) − cos(mπx)·cos(nπy)
 * with jitter in proportion to |f|, so grains gather on the nodal lines. Two modes are blended
 * during a change; a "kick" scatters the grains, which then resettle.
 */
const QUAD = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() { v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const SIM = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_pos;
uniform vec2 u_a, u_b;      // modes (n, m)
uniform float u_mix;        // 0 = a, 1 = b
uniform float u_jitter;     // noise amplitude where |f| is large
uniform float u_kick;       // scatter impulse
uniform float u_seed;

const float PI = 3.14159265;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

vec3 fg(vec2 nm, vec2 p) {  // f and its gradient
  float n = nm.x * PI, m = nm.y * PI;
  float cnx = cos(n * p.x), cmy = cos(m * p.y), cmx = cos(m * p.x), cny = cos(n * p.y);
  float snx = sin(n * p.x), smy = sin(m * p.y), smx = sin(m * p.x), sny = sin(n * p.y);
  float f = cnx * cmy - cmx * cny;
  float dx = -n * snx * cmy + m * smx * cny;
  float dy = -m * cnx * smy + n * cmx * sny;
  return vec3(f, dx, dy);
}

void main() {
  vec4 s = texture(u_pos, v_uv);
  vec2 p = s.xy;
  vec3 a = fg(u_a, p), b = fg(u_b, p);
  vec3 F = mix(a, b, u_mix);
  float af = abs(F.x);
  vec2 g = sign(F.x) * F.yz;
  float gl = length(g) + 1e-4;
  // settle: step down the gradient of |f|, slower as the grain nears a line
  p -= g / gl * min(af, 0.25) * 0.02;
  // jitter where the plate vibrates (|f| large), almost none on the lines
  float r1 = hash(v_uv * 917.0 + u_seed), r2 = hash(v_uv * 433.0 + u_seed * 1.7);
  vec2 j = vec2(r1, r2) - 0.5;
  p += j * (u_jitter * (0.15 + af) + u_kick * 0.05);
  // the plate's edge
  p = clamp(p, 0.004, 0.996);
  o = vec4(p, s.zw);
}`;

const DRAW_VS = `#version 300 es
precision highp float;
uniform sampler2D u_pos;
uniform int u_w;
uniform float u_size;
out float v_shade;
void main() {
  ivec2 t = ivec2(gl_VertexID % u_w, gl_VertexID / u_w);
  vec4 s = texelFetch(u_pos, t, 0);
  v_shade = s.z;
  gl_Position = vec4(s.xy * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
  gl_PointSize = u_size * (0.8 + 0.5 * s.w);
}`;

const DRAW_FS = `#version 300 es
precision highp float;
in float v_shade;
out vec4 o;
uniform float u_alpha;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.2, length(d)) * u_alpha;
  vec3 brass = mix(vec3(0.62, 0.45, 0.25), vec3(0.93, 0.78, 0.52), v_shade);
  o = vec4(brass * a, a);
}`;

const BG_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y);
  float light = max(0.0, 1.0 - length((p - vec2(0.5, 0.32)) * vec2(1.0, 1.1)) * 1.45);
  vec3 c = vec3(0.075, 0.09, 0.083) + light * vec3(0.085, 0.088, 0.082);
  float edge = smoothstep(0.0, 0.025, min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y)));
  o = vec4(c * mix(0.7, 1.0, edge), 1.0);
}`;

function sh(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}
function prog(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'a_pos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  return p;
}

export type Mode = [number, number];

export interface Plate {
  /** Ask for a new mode; the grains travel to it over about 1.6 s. */
  setMode(m: Mode, kick?: number): void;
  mode(): Mode;
  setJitter(j: number): void;
  kick(k: number): void;
  /** Advance the simulation by dt seconds and draw. */
  frame(dt: number): void;
  resize(): void;
  destroy(): void;
}

export function createPlate(canvas: HTMLCanvasElement, grains: 'full' | 'lite', start: Mode): Plate | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const f32 = gl.getExtension('EXT_color_buffer_float');
  if (!f32) return null;
  const W = grains === 'full' ? 256 : 128;
  const H = grains === 'full' ? 128 : 64;

  let sim: WebGLProgram, draw: WebGLProgram, bg: WebGLProgram;
  try {
    sim = prog(gl, QUAD, SIM);
    draw = prog(gl, DRAW_VS, DRAW_FS);
    bg = prog(gl, QUAD, BG_FS);
  } catch (err) {
    console.error('[ak] plate shader', err);
    return null;
  }
  const loc = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const empty = gl.createVertexArray();

  // initial grains: scattered, each with its own shade and size
  const init = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    init[i * 4] = Math.random();
    init[i * 4 + 1] = Math.random();
    init[i * 4 + 2] = Math.random();
    init[i * 4 + 3] = Math.random();
  }
  const mk = () => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, init);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb };
  };
  const ping = [mk(), mk()];
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) return null;
  let cur = 0;

  let A: Mode = start,
    B: Mode = start,
    mixT = 1;
  let jitter = 0.002;
  let kickV = 1.2; // the first settle
  let seed = 0;
  let px = 1;

  const uSim = {
    pos: loc(sim, 'u_pos'),
    a: loc(sim, 'u_a'),
    b: loc(sim, 'u_b'),
    mix: loc(sim, 'u_mix'),
    jit: loc(sim, 'u_jitter'),
    kick: loc(sim, 'u_kick'),
    seed: loc(sim, 'u_seed'),
  };
  const uDraw = {
    pos: loc(draw, 'u_pos'),
    w: loc(draw, 'u_w'),
    size: loc(draw, 'u_size'),
    alpha: loc(draw, 'u_alpha'),
  };

  const step = () => {
    const src = ping[cur],
      dst = ping[1 - cur];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.useProgram(sim);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.t);
    gl.uniform1i(uSim.pos, 0);
    gl.uniform2f(uSim.a, A[0], A[1]);
    gl.uniform2f(uSim.b, B[0], B[1]);
    const e = mixT * mixT * (3 - 2 * mixT);
    gl.uniform1f(uSim.mix, e);
    gl.uniform1f(uSim.jit, jitter);
    gl.uniform1f(uSim.kick, kickV);
    gl.uniform1f(uSim.seed, (seed = (seed + 0.6180339) % 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    cur = 1 - cur;
  };

  const render = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(bg);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(draw);
    gl.bindVertexArray(empty);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ping[cur].t);
    gl.uniform1i(uDraw.pos, 0);
    gl.uniform1i(uDraw.w, W);
    const size = Math.max(1, (canvas.width / 900) * (grains === 'full' ? 2.1 : 3.2));
    gl.uniform1f(uDraw.size, size);
    gl.uniform1f(uDraw.alpha, grains === 'full' ? 0.85 : 0.95);
    gl.drawArrays(gl.POINTS, 0, W * H);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    px = Math.min(window.devicePixelRatio || 1, 2);
    const s = Math.max(2, Math.round(r.width * px));
    if (canvas.width !== s) {
      canvas.width = s;
      canvas.height = s;
    }
  };
  resize();

  let acc = 0;
  const STEP = 1 / 60;
  return {
    setMode(m, k = 0.35) {
      if (m[0] === B[0] && m[1] === B[1]) return;
      if (mixT >= 0.5) A = B; // if interrupted early, the grains are still mostly on A
      B = m;
      mixT = 0;
      kickV = Math.max(kickV, k);
    },
    mode: () => B,
    setJitter(j) {
      jitter = j;
    },
    kick(k) {
      kickV = Math.max(kickV, k);
    },
    frame(dt) {
      if (gl.isContextLost()) return;
      acc = Math.min(acc + dt, STEP * 3);
      while (acc >= STEP) {
        acc -= STEP;
        mixT = Math.min(1, mixT + STEP / 1.6);
        kickV *= 0.9;
        step();
      }
      render();
    },
    resize,
    destroy() {
      for (const p of ping) {
        gl.deleteTexture(p.t);
        gl.deleteFramebuffer(p.fb);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
