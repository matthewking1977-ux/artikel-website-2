/**
 * 02 Image (docs/04 §2): one hotel day through a viewfinder. Two frames at a time: the current
 * hour (A) and the next (B). The next one arrives through a soft gradient wipe that travels from
 * the window side of the frame, while A's exposure lifts by up to +0.3 EV and the highlights bloom.
 * Inside the viewfinder brackets the picture is a touch sharper and brighter than outside.
 * Coordinates are device pixels, origin top-left.
 */
export const VS = /* glsl */ `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const FS = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;

uniform vec2 u_res;
uniform float u_dpr;
uniform sampler2D u_a;
uniform sampler2D u_b;
uniform vec2 u_aT, u_aS, u_bT, u_bS;  // cover placement (px) of each frame, overscan and pan included
uniform int u_haveA, u_haveB;
uniform float u_t;                     // wipe progress 0..1 (0 = only A)
uniform vec2 u_dir;                    // the light's direction of travel across the screen
uniform float u_dirOff;                // offset so the wipe coordinate runs 0..1 over the screen
uniform vec4 u_vf;                     // viewfinder: centre xy, half-size zw (px); z <= 0 = none
uniform float u_vfOn;                  // 0..1

const vec3 BLACK = vec3(5.0, 8.0, 7.0) / 255.0;

vec3 frameAt(sampler2D t, vec2 T, vec2 S, vec2 px, float lod) {
  return textureLod(t, clamp((px - T) / S, 0.0, 1.0), lod).rgb;
}
vec3 frameSharp(sampler2D t, vec2 T, vec2 S, vec2 px) {
  return texture(t, clamp((px - T) / S, 0.0, 1.0), -0.5).rgb;
}

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);

  // viewfinder mask: 1 inside the brackets (rounded, soft edge)
  float inside = 0.0;
  if (u_vf.z > 0.0) {
    vec2 q = abs(px - u_vf.xy) - u_vf.zw + 6.0 * u_dpr;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0 * u_dpr;
    inside = smoothstep(4.0 * u_dpr, -4.0 * u_dpr, d) * u_vfOn;
  }

  vec3 a = u_haveA == 1 ? frameSharp(u_a, u_aT, u_aS, px) : BLACK;
  vec3 col = a;
  float pulse = sin(3.14159265 * clamp(u_t, 0.0, 1.0));

  if (u_t > 0.0 && u_haveB == 1) {
    vec3 b = frameSharp(u_b, u_bT, u_bS, px);
    // the outgoing frame's exposure lifts as the light moves (+0.3 EV at the peak)
    a *= exp2(0.3 * pulse);
    float s = dot(px / u_res, u_dir) + u_dirOff;     // 0 at the window side, 1 at the far side
    float edge = mix(-0.35, 1.35, u_t);
    float m = smoothstep(edge + 0.28, edge - 0.28, s);
    col = mix(a, b, m);
    // a band of light rides the wipe edge
    float band = exp(-pow((s - edge) / 0.16, 2.0));
    col += col * band * 0.12 * pulse;
  }

  // gentle bloom on the highlights during the transition
  if (pulse > 0.01) {
    vec3 soft = u_haveA == 1 ? frameAt(u_a, u_aT, u_aS, px, 5.0) : BLACK;
    if (u_haveB == 1) {
      float s = dot(px / u_res, u_dir) + u_dirOff;
      float m = smoothstep(mix(-0.35, 1.35, u_t) + 0.28, mix(-0.35, 1.35, u_t) - 0.28, s);
      soft = mix(soft, frameAt(u_b, u_bT, u_bS, px, 5.0), m);
    }
    col += max(soft - 0.68, 0.0) * 0.5 * pulse;
  }

  // inside the brackets: 4% brighter, a light unsharp mask; outside: very slightly dimmer
  if (inside > 0.001 || u_vfOn > 0.0) {
    vec3 blur = u_haveA == 1 ? frameAt(u_a, u_aT, u_aS, px, 1.6) : col;
    if (u_t > 0.0 && u_haveB == 1) {
      float s = dot(px / u_res, u_dir) + u_dirOff;
      float m = smoothstep(mix(-0.35, 1.35, u_t) + 0.28, mix(-0.35, 1.35, u_t) - 0.28, s);
      blur = mix(blur, frameAt(u_b, u_bT, u_bS, px, 1.6), m);
    }
    vec3 sharp = col + (col - blur) * 0.45;
    col = mix(col * (1.0 - 0.04 * u_vfOn), sharp * 1.04, inside);
  }

  o = vec4(col, 1.0);
}`;
