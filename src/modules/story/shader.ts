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
uniform vec4 u_grade;      // macro grade to match the face: saturation, then a tint (rgb)
uniform float u_gradeRing; // keep the macro's own colour inside this many pupil radii (0 = none)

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

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// A real iris diaphragm: nine flat, matt-black blades. Each blade's inner edge is one side of
// the aperture, and that edge carries on past the corner as a straight seam where it lies over
// the next blade (the pinwheel you see looking into a lens). Each blade is tilted a little, so
// the light from the scene catches every blade differently; exposed edges catch a thin line of
// light, and each edge casts a soft shadow on the blade beneath.
const int NB = 9;
float bladeEdge(vec2 d, int k, float a, float tanH) {
  float phi = float(k) * 6.2831853 / float(NB) - u_rot;
  vec2 n = vec2(cos(phi), sin(phi));
  vec2 t = vec2(-n.y, n.x);
  float tg = dot(d, t) / (a * tanH);
  // curved blades: the side bows outward a touch between its corners
  float bow = 0.012 * a * (1.0 - clamp(tg * tg, 0.0, 3.0));
  return dot(d, n) - a - bow;
}

vec3 irisOver(vec2 px, vec3 under) {
  if (u_ap < 0.0) return under;
  vec2 d = px - u_res * 0.5;
  const float H = 3.14159265 / float(NB);
  float tanH = tan(H);
  float a = max(u_ap * cos(H), 0.0); // apothem of the aperture
  float e[NB];
  float emax = -1e9;
  for (int k = 0; k < NB; k++) {
    e[k] = bladeEdge(d, k, a, tanH);
    emax = max(emax, e[k]);
  }
  float open = smoothstep(u_dpr, -u_dpr, emax);
  if (open >= 1.0) return under;
  // the blade on top: the last of the run of blades that cover this point
  int top = 0;
  for (int k = 0; k < NB; k++) {
    if (e[k] > 0.0 && e[(k + 1) % NB] <= 0.0) top = k;
  }
  float own = e[top] / u_dpr;                     // distance inside its own exposed edge
  float under1 = -e[(top + 1) % NB] / u_dpr;      // distance from the blade lying on it
  float phi = float(top) * 6.2831853 / float(NB) - u_rot;
  float minRes = min(u_res.x, u_res.y);
  float r = length(d);
  // facet light: each blade tilts toward the light differently
  float facet = 0.5 + 0.5 * cos(phi - 2.2 + u_rot * 0.6);
  vec3 base = mix(vec3(0.016, 0.018, 0.018), vec3(0.13, 0.125, 0.115), facet * facet * facet);
  // satin sheen sweeping across each blade, and fine grain
  vec2 t = vec2(-sin(phi), cos(phi));
  float along = dot(d, t) / minRes;
  base *= 0.7 + 0.6 * smoothstep(-0.5, 0.7, along);
  base += (hash12(floor(px / max(u_dpr, 1.0))) - 0.5) * 0.008;
  // the blade above casts a soft shadow next to the seam
  base *= 1.0 - 0.65 * exp(-under1 / 7.0);
  // the exposed edge catches light; near the opening that light is the scene's own colour
  float near = exp(-max(r - u_ap, 0.0) / (0.06 * minRes));
  vec3 lightCol = mix(vec3(0.62, 0.58, 0.52), under * 1.6 + 0.08, near);
  base += lightCol * exp(-own / 1.1) * (0.06 + 0.24 * facet) * (0.35 + 0.65 * near);
  // warm light spilling over the blades from the opening
  base += under * 0.22 * exp(-max(r - u_ap, 0.0) / (0.025 * minRes)) * step(0.5, u_ap);
  // the lens barrel darkens towards the edges of the frame
  base *= 1.0 - 0.45 * smoothstep(0.35, 0.95, r / (0.5 * length(u_res)));
  vec3 blade = mix(BLACK, base, u_blade);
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
      float soft = max(u_reveal * 0.07, 3.0 * u_dpr); // a soft limbus where the two irises meet
      float rv = smoothstep(u_reveal + soft, u_reveal - soft, dist);
      vec3 m = texture(u_macro, clamp((px - u_macroT) / u_macroS, 0.0, 1.0), -0.5).rgb;
      // grade the close-up towards the face's own iris
      float lum = dot(m, vec3(0.2126, 0.7152, 0.0722));
      vec3 graded = mix(vec3(lum), m, u_grade.x) * u_grade.yzw;
      float keep = u_gradeRing > 0.0 ? smoothstep(u_R * u_gradeRing * 1.25, u_R * u_gradeRing * 0.85, dist) : 0.0;
      m = mix(graded, m, keep);
      m = mix(m, BLACK, pupil);
      col = mix(col, m, rv);
    }
    o = vec4(col, 1.0);
    return;
  }
  vec3 col = u_ring.x > 0.0 || u_ring.y > 0.0 ? throughGlass(px) : sceneDof(px);
  o = vec4(irisOver(px, col), 1.0);
}`;
