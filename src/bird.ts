import * as THREE from "three";
import { birdOf, type Found, type Look } from "./birds.js";
import { LOW, MARKS } from "./paint.js";
import { birdShape, type Measures } from "./shape.js";

/** A name, or a look of your own. */
export type BirdLike = string | Look | Found;
export function lookFor(bird: BirdLike): Look {
  if (typeof bird !== "string") return "look" in bird ? bird.look : bird;
  const found = birdOf(bird);
  if (!found) throw new Error(`The catalog has no bird like "${bird}"`);
  return found.look;
}

export const POSES = ["stand", "feed", "rest", "glide", "fly"] as const;
export type Pose = (typeof POSES)[number];
/** How many times a second it beats its wings. Large birds beat slowly. */
export const beatsOf = (m: Measures) => Math.min(11, 2.2 * m.tip ** -0.85) * 0.9;

type Go = { fold: number; beat: number; look: number; down: number };
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The same movement as paint.ts, for one bird that stays as it is. Keep them in step. */
function posed(g: THREE.BufferGeometry, m: Measures, { fold, beat, look, down }: Go): THREE.BufferAttribute {
  const rest = g.getAttribute("position"), open = g.getAttribute("aOpen"), limb = g.getAttribute("aLimb"), bend = g.getAttribute("aBend"), out = new Float32Array(rest.count * 3), k = Math.min(1, fold);
  const flaps = beat >= 0 ? 1 : 0, lift = mix(0.13, Math.sin(beat) * 0.72 + 0.14, flaps), late = mix(-0.03, lift * 0.35 + Math.sin(beat - 1.15) * 0.75, flaps), tuck = flaps * Math.max(0, Math.cos(beat)) * 0.35;
  for (let i = 0; i < rest.count; i++) {
    let x = open.getX(i), y = open.getY(i), z = open.getZ(i);
    const part = limb.getX(i), b = bend.getX(i);
    if (part === 1) {
      const e = Math.sign(x), a = Math.max(0, Math.abs(x) - m.shoulder), hand = Math.max(0, Math.abs(x) - m.wrist), arm = a - hand;
      y += Math.sin(lift) * arm + Math.sin(late) * hand; z += tuck * hand * 0.45;
      x = e * (Math.min(Math.abs(x), m.shoulder) + Math.cos(lift) * arm + Math.cos(late) * hand * (1 - tuck));
    }
    x = mix(x, rest.getX(i), k); y = mix(y, rest.getY(i), k); z = mix(z, rest.getZ(i), k);
    const swing = (oy: number, oz: number, a: number) => { const s = Math.sin(a), c = Math.cos(a), u = y - oy, v = z - oz; y = oy + c * u - s * v; z = oz + s * u + c * v; };
    if (b > 0) {
      const cy = mix(0, m.neck[0], k), cz = mix(z, m.neck[1], k), s = Math.sin(look * k * b), c = Math.cos(look * k * b), v = z - cz;
      z = v * c - x * s + cz; x = x * c + v * s;
      swing(cy, cz, -down * m.bend[0] * b * k);
    }
    if (part === 4) y += Math.max(0, fold - 1) * m.belly * LOW; else if (down > 0) swing(m.hip[0], m.hip[1], -down * m.bend[1] * k);
    out.set([x, y, z], i * 3);
  }
  return new THREE.BufferAttribute(out, 3);
}
const GO: Record<Pose, Go> = { stand: { fold: 1, beat: 0, look: 0, down: 0 }, feed: { fold: 1, beat: 0, look: 0, down: 1 }, rest: { fold: 2, beat: 0, look: 0, down: 0 }, glide: { fold: 0, beat: -1, look: 0, down: 0 }, fly: { fold: 0, beat: 0, look: 0, down: 0 } };

export type BirdOptions = {
  pose?: Pose;
  /** How far it turns its head, in radians. Above 0 is to its left. */ look?: number;
  /** A lighter shape for birds that are far away. */ plain?: boolean;
};

/** One bird with ordinary three.js materials, in meters. It faces -z. Its feet are at 0, and in the air its chest is.
 * A flying bird's wing beat is in `animations`, for a `THREE.AnimationMixer` and for GLB files. */
export function createBird(bird: BirdLike, { pose = "stand", look = 0, plain = false }: BirdOptions = {}) {
  const paint = lookFor(bird), { geometry: g, measures } = birdShape(paint, plain), go = { ...GO[pose], look };
  const geometry = new THREE.BufferGeometry().setIndex(g.index), beats = 8, clips: THREE.AnimationClip[] = [];
  const frame = (beat: number) => { const h = new THREE.BufferGeometry().setIndex(g.index).setAttribute("position", posed(g, measures, { ...go, beat })); h.computeVertexNormals(); return h; };
  const first = frame(go.beat);
  geometry.setAttribute("position", first.getAttribute("position")).setAttribute("normal", first.getAttribute("normal"));
  const c = new THREE.Color(), from = g.getAttribute("aColor"), colors = new Float32Array(from.count * 3);
  for (let i = 0; i < from.count; i++) c.setRGB(from.getX(i), from.getY(i), from.getZ(i), THREE.SRGBColorSpace).toArray(colors, i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  if (pose === "fly") {
    const frames = Array.from({ length: beats - 1 }, (_, i) => frame(((i + 1) / beats) * Math.PI * 2)), less = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, b: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => new THREE.Float32BufferAttribute(Array.from(a.array, (v, i) => v - b.array[i]), 3);
    geometry.morphTargetsRelative = true;
    for (const k of ["position", "normal"] as const) geometry.morphAttributes[k] = frames.map((f) => less(f.getAttribute(k), first.getAttribute(k)));
    const secs = 1 / beatsOf(measures);
    clips.push(new THREE.AnimationClip("fly", secs, [new THREE.NumberKeyframeTrack(".morphTargetInfluences", Array.from({ length: beats + 1 }, (_, i) => (i / beats) * secs), Array.from({ length: beats + 1 }, (_, i) => frames.map((_, j) => (j + 1 === i ? 1 : 0))).flat())]));
  }
  // Feathers and spots are drawn by the material, so a GLB file doesn't have them.
  geometry.setAttribute("aAt", new THREE.BufferAttribute(Float32Array.from({ length: from.count * 4 }, (_, i) => { const v = i >> 2, k = i & 3; return k === 3 ? (g.getAttribute("aLimb").getX(v) < 3.5 ? 1 : 0) : g.getAttribute("aAt").array[v * 3 + k]; }), 4));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  material.onBeforeCompile = (s) => {
    s.uniforms.uMarks = { value: new THREE.Vector2(paint.grain ?? 0, paint.spots ?? 0) };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aAt; varying vec4 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = aAt;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform vec2 uMarks; varying vec4 vAt;\n${MARKS}`).replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = marked(diffuseColor.rgb, vAt, length(vViewPosition));");
  };
  g.dispose();
  return Object.assign(new THREE.Mesh(geometry, material), { measures, animations: clips, dispose() { geometry.dispose(); material.dispose(); } });
}
