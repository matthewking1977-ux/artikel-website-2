/**
 * The Story sequence in one fragment shader (docs/04 §1). Every pixel picks what it shows from
 * the frame state the module computes from scroll progress alone:
 *   mode 0  the eye: face and macro, aligned on the pupil, revealed from the pupil outwards,
 *           with a black pupil mask that grows until the screen is #050807
 *   mode 1  black
 *   mode 2  the scene behind the lens with depth of field, glass elements and the iris blades
 * Coordinates are device pixels, origin top-left.
 */
export const VS = /* glsl */ `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const FS = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
out vec4 o;

uniform vec2 u_res;
uniform int u_mode;
uniform float u_dpr;

// eye
uniform sampler2D u_face;
uniform sampler2D u_macro;
uniform vec2 u_faceT, u_faceS, u_macroT, u_macroS;
uniform vec2 u_C;          // pupil centre on screen
uniform float u_R;         // pupil radius on screen
uniform float u_reveal;    // radius inside which the macro shows (-1 = none)
uniform float u_mask;      // pupil mask strength 0..1
uniform int u_haveMacro;

// scene
uniform sampler2D u_scene;
uniform sampler2D u_depth;
uniform vec2 u_sceneT, u_sceneS;
uniform float u_focus;     // 0 near .. 1 far
uniform float u_coc;       // max circle of confusion, device px
uniform float u_texPx;     // scene texels per screen pixel
uniform int u_haveScene, u_haveDepth;

// glass elements and iris
uniform vec2 u_ring;       // radii of two glass elements (0 = none)
uniform float u_ringShade;
uniform float u_ap;        // iris aperture radius (device px); < 0 = no iris
uniform float u_rot;
uniform float u_blade;     // blade light 0..1

const vec3 BLACK = vec3(5.0, 8.0, 7.0) / 255.0;
const vec3 COPPER = vec3(0.74, 0.48, 0.32);

const vec2 DISC[16] = vec2[16](
  vec2(-0.9465, -0.1484), vec2(-0.7431, 0.5353), vec2(-0.5863, -0.5935), vec2(-0.3530, 0.0592),
  vec2(-0.2172, 0.8992), vec2(-0.1530, -0.8794), vec2(0.0136, -0.3462), vec2(0.0548, 0.4352),
  vec2(0.2860, 0.0120), vec2(0.3218, -0.6788), vec2(0.4058, 0.8302), vec2(0.5394, -0.2654),
  vec2(0.6264, 0.3852), vec2(0.7512, -0.6280), vec2(0.8930, 0.1036), vec2(0.4012, 0.4122)
);

vec3 sceneRaw(vec2 px, float lod) {
  vec2 uv = (px - u_sceneT) / u_sceneS;
  return textureLod(u_scene, clamp(uv, 0.0, 1.0), lod).rgb;
}

vec3 sceneDof(vec2 px) {
  if (u_haveScene == 0) return BLACK;
  vec2 uv = (px - u_sceneT) / u_sceneS;
  float d = u_haveDepth == 1 ? texture(u_depth, clamp(uv, 0.0, 1.0)).r : 0.6;
  float coc = abs(d - u_focus) * u_coc;
  if (coc < 0.6) return texture(u_scene, clamp(uv, 0.0, 1.0), -0.5).rgb;
  float lod = log2(max(1.0, coc * u_texPx / 5.0));
  vec3 acc = sceneRaw(px, lod);
  float w = 1.0;
  for (int i = 0; i < 16; i++) {
    vec2 q = px + DISC[i] * coc;
    // a sharp neighbour in front shouldn't smear into the blur: weight taps by their own blur
    vec2 uq = (q - u_sceneT) / u_sceneS;
    float dq = u_haveDepth == 1 ? texture(u_depth, clamp(uq, 0.0, 1.0)).r : d;
    float cq = abs(dq - u_focus) * u_coc;
    float wq = clamp(cq / coc + 0.35, 0.0, 1.0);
    acc += sceneRaw(q, lod) * wq;
    w += wq;
  }
  return acc / w;
}

// Pull back through glass: inside an element the view has slight barrel distortion and a
// chromatic fringe at the rim; outside it, the barrel is a little darker.
vec3 throughGlass(vec2 px) {
  vec2 c = u_res * 0.5;
  vec2 p = px;
  float fringe = 0.0;
  float rim = 0.0;
  float shade = 1.0;
  vec2 dir = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    float G = k == 0 ? u_ring.x : u_ring.y;
    if (G <= 0.0) continue;
    vec2 d = p - c;
    float l = length(d) / G;
    if (l < 1.0) {
      p = c + d * (1.0 + 0.04 * l * l);
      float f = smoothstep(0.72, 1.0, l);
      fringe = max(fringe, f);
      dir = l > 0.0 ? d / (l * G) : vec2(0.0);
      float edge = (1.0 - l) * G / u_dpr;
      rim += exp(-edge * edge / 30.0) * 0.16 + exp(-edge / 3.0) * 0.08;
    } else {
      float edge = (l - 1.0) * G / u_dpr;
      rim += exp(-edge * edge / 12.0) * 0.05;
      shade *= 1.0 - u_ringShade * 0.42;
    }
  }
  vec3 col;
  if (fringe > 0.01) {
    vec2 off = dir * 1.5 * u_dpr * fringe;
    col = vec3(sceneDof(p + off).r, sceneDof(p).g, sceneDof(p - off).b);
  } else {
    col = sceneDof(p);
  }
  return col * shade + vec3(0.95, 0.93, 0.88) * rim * u_ringShade;
}

vec3 irisOver(vec2 px, vec3 under) {
  if (u_ap < 0.0) return under;
  vec2 d = px - u_res * 0.5;
  float r = length(d);
  float th = atan(d.y, d.x);
  const float SECTOR = 6.2831853 / 9.0;
  float ph = mod(th + u_rot, SECTOR) - SECTOR * 0.5;
  // nine blades: a nonagon whose edges bow slightly, like curved blades
  float bow = 1.0 + 0.06 * (1.0 - pow(abs(ph) / (SECTOR * 0.5), 2.0));
  float rEdge = u_ap * cos(SECTOR * 0.5) / cos(ph) * bow;
  float open = smoothstep(rEdge + u_dpr, rEdge - u_dpr, r);
  if (open >= 1.0) return under;
  float minRes = min(u_res.x, u_res.y);
  float psi = th + u_rot - 1.35 * log(1.0 + r / (0.22 * minRes));
  float f = fract(psi / SECTOR);
  vec3 blade = mix(vec3(0.030, 0.034, 0.032), vec3(0.085, 0.090, 0.087), f);
  float seam = smoothstep(0.0, 0.025, f) * smoothstep(1.0, 0.975, f);
  blade *= mix(0.45, 1.0, seam);
  float out_ = max(r - rEdge, 0.0) / u_dpr;
  blade += COPPER * (exp(-out_ / 7.0) * 0.38 + exp(-out_ / 40.0) * 0.06) * step(0.5, u_ap);
  blade += COPPER * 0.05 * (1.0 - seam);
  blade = mix(BLACK, blade, u_blade);
  return mix(blade, under, open);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  if (u_mode == 1) { o = vec4(BLACK, 1.0); return; }
  if (u_mode == 0) {
    float dist = length(px - u_C);
    vec3 col = texture(u_face, clamp((px - u_faceT) / u_faceS, 0.0, 1.0), -0.5).rgb;
    // the pupil mask: full strength wherever the macro shows (its pupil has specular dots),
    // and growing over the face pupil as the handover runs
    float pupil = smoothstep(u_R * 1.012, u_R * 0.96, dist);
    col = mix(col, BLACK, pupil * u_mask);
    if (u_haveMacro == 1 && u_reveal > 0.0) {
      float soft = max(u_reveal * 0.18, 4.0 * u_dpr);
      float rv = smoothstep(u_reveal + soft, u_reveal - soft, dist);
      vec3 m = texture(u_macro, clamp((px - u_macroT) / u_macroS, 0.0, 1.0), -0.5).rgb;
      m = mix(m, BLACK, pupil);
      col = mix(col, m, rv);
    }
    o = vec4(col, 1.0);
    return;
  }
  vec3 col = u_ring.x > 0.0 || u_ring.y > 0.0 ? throughGlass(px) : sceneDof(px);
  o = vec4(irisOver(px, col), 1.0);
}`;
