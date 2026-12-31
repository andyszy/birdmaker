/*! Adapted from OpenCities (engine/explore/bird-paint.ts), MIT, (c) 2026 William Zhu and OpenCities contributors. The light and the soft shadows follow Jetpack City, revision 39b530f, MIT, (c) 2026 dannomayernotabot: https://github.com/dannomayernotabot/jetpack-city */
import * as THREE from "three";
import type { Look } from "./birds.js";
import type { Measures } from "./shape.js";

// The graphics card folds and beats the wings, turns the heads and bends birds down to eat. aGo.x is 1 with folded wings, 0 in the air and up to 2 for a bird that rests on its belly, y is how the wings beat or -1 for gliding, z is where the head turns, and w how far the head is down (above 0) or pushed forward (below 0).

/** How far a bird that rests comes down, of the height of its belly. */
export const LOW = 0.85;
/** The edges of feathers and pale spots, on `at`: a spot on the model, and 1 where there are feathers. They fade out before they are finer than the screen. */
export const MARKS = /* glsl */ `
  float dots(vec2 p) { vec2 c = floor(p), f = fract(p) - 0.5, o = fract(sin(vec2(dot(c, vec2(12.99, 78.23)), dot(c, vec2(39.35, 11.14)))) * 4375.5) - 0.5; return 1.0 - smoothstep(0.1, 0.26, length(f - o * 0.5)); }
  vec3 marked(vec3 k, vec4 at, float dist) {
    float close = 1.0 - smoothstep(5.0, 14.0, dist);
    if (close <= 0.0 || at.w < 0.5) return k;
    vec2 on = vec2(atan(at.x, at.z - 1.0) * 3.2, at.y);
    // Each feather's edge is a little darker, in rows like the tiles of a roof.
    vec2 q = on * vec2(1.5, 1.7); float row = floor(q.y); vec2 f = vec2(fract(q.x + mod(row, 2.0) * 0.5) - 0.5, fract(q.y));
    k *= 1.0 - close * ((uMarks.x * 0.45 + 0.03) * smoothstep(0.42, 0.72, length(f * vec2(1.0, 0.75))));
    return mix(k, vec3(0.86, 0.83, 0.76), close * uMarks.y * dots(on * 1.25));
  }`;
const FRAGMENT = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHaze; uniform float uStorm, uFar; uniform vec2 uMarks;
  varying vec3 vColor; varying vec3 vOut; varying float vDist; varying vec4 vAt;
  ${MARKS}
  void main() {
    vec3 n = normalize(gl_FrontFacing ? vOut : -vOut), k = vColor;
    k = marked(k, vAt, vDist);
    vec3 c = k * (uShade * (0.68 + 0.16 * n.y) + uBeam * 0.45 * max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75));
    gl_FragColor = vec4(mix(c, uHaze, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;
const HEAD = /* glsl */ `
  attribute vec3 aColor; attribute float aLimb; attribute vec4 aGo;
  varying vec3 vColor; varying vec3 vOut; varying float vDist; varying vec4 vAt;
  void swing(inout vec3 p, inout vec3 n, vec3 o, float a) { float s = sin(a), c = cos(a); p -= o; p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); p += o; }`;
const TAIL = /* glsl */ `
    vColor = aColor * instanceColor; vOut = mat3(instanceMatrix) * n;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;`;

export function birdPaint(look: Look, m: Measures, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, uBelly: { value: m.belly * LOW }, uWing: { value: new THREE.Vector4(m.shoulder, m.wrist, m.high, m.tip) }, uNeck: { value: new THREE.Vector4(m.neck[0], m.neck[1], m.hip[0], m.hip[1]) }, uBend: { value: new THREE.Vector2(...m.bend) }, uMarks: { value: new THREE.Vector2(look.grain ?? 0, look.spots ?? 0) } }, fragmentShader: FRAGMENT, vertexShader: /* glsl */ `
  attribute vec3 aOpen, aFan, aAt; attribute float aBend; uniform vec4 uWing, uNeck; uniform vec2 uBend; uniform float uBelly;
  ${HEAD}
  void main() {
    float fold = min(1.0, aGo.x); vec3 q = position, n = normal, o = aOpen, on = aFan;
    if (aLimb > 0.5 && aLimb < 1.5) {
      // A beat starts at the shoulder and the hand follows late, so the wing bends on its way up.
      float e = sign(o.x), beat = step(0.0, aGo.y), d = max(0.0, abs(o.x) - uWing.x), hand = max(0.0, abs(o.x) - uWing.y), a = d - hand;
      float u = mix(0.13, sin(aGo.y) * 0.72 + 0.14, beat), v = mix(-0.03, u * 0.35 + sin(aGo.y - 1.15) * 0.75, beat), up = o.y - uWing.z;
      float tuck = beat * max(0.0, cos(aGo.y)) * 0.35;
      o = vec3(e * (min(abs(o.x), uWing.x) + cos(u) * a + cos(v) * hand * (1.0 - tuck)), uWing.z + up + sin(u) * a + sin(v) * hand, o.z + tuck * hand * 0.45);
      float s = hand > 0.0 ? v : u; on = vec3(on.x * cos(s) - e * on.y * sin(s), on.y * cos(s), on.z);
    }
    vec3 p = mix(o, q, fold); n = normalize(mix(on, n, fold));
    if (aBend > 0.0) {
      // The neck turns and pushes forward little by little from the chest up.
      vec3 c = vec3(0.0, mix(0.0, uNeck.x, fold), mix(p.z, uNeck.y, fold));
      float s = sin(aGo.z * fold * aBend), k = cos(aGo.z * fold * aBend), z = p.z - c.z; p.xz = vec2(p.x * k + z * s, z * k - p.x * s + c.z); n.xz = vec2(n.x * k + n.z * s, n.z * k - n.x * s);
      p.z += min(0.0, aGo.w) * fold * aBend;
      swing(p, n, c, -max(0.0, aGo.w) * uBend.x * aBend * fold);
    }
    // It rests on its belly, and its feet stay where they are.
    if (aLimb > 3.5) p.y += max(0.0, aGo.x - 1.0) * uBelly;
    // Down to the ground: the body tips over its legs, and the neck reaches farther.
    if (aLimb < 3.5 && aGo.w > 0.0) swing(p, n, vec3(0.0, uNeck.z, uNeck.w), -aGo.w * uBend.y * fold);
    vAt = vec4(aAt, aLimb < 3.5 ? 1.0 : 0.0);${TAIL}
  }` });
}

