import * as THREE from "three";
import { beatsOf, type BirdLike, lookFor, type Pose } from "./bird.js";
import type { Look } from "./birds.js";
import { birdPaint } from "./paint.js";
import { birdShape, type Measures } from "./shape.js";

/** One bird of a flock. Change any of these at any time, except its kind. */
export type Member = {
  readonly bird: BirdLike;
  x: number; y: number; z: number;
  /** Where it faces, in radians. At 0 it faces -z. */ yaw: number;
  /** How far it climbs and leans into a turn, in radians. */ pitch: number; bank: number;
  /** `stand` looks around by itself, and `feed` pecks at the ground now and then. */ pose: Pose;
};
type Row = { look: Look; measures: Measures; at: number[]; near: THREE.InstancedMesh; far: THREE.InstancedMesh };
type State = { fold: number; beat: number; down: number; seed: number; row: Row };

export type FlockOptions = {
  /** Within how many meters of the camera a bird has its full shape. 15 without it, and more for large birds. */ close?: number;
  /** Soft dark patches on the ground, `ground` meters up. */ shadows?: boolean; ground?: number;
};
/** A steady wander between -1 and 1. */
const wander = (t: number, seed: number) => Math.sin(t * 0.9 + seed * 17) * 0.6 + Math.sin(t * 0.37 + seed * 41) * 0.4;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Hundreds of birds at once, each kind drawn in one go. Move them yourself, and call `update` before you draw. They have a light of their own. */
export function createFlock(birds: readonly (Partial<Member> & { bird: BirdLike })[], { close = 15, shadows = false, ground = 0 }: FlockOptions = {}) {
  const object = new THREE.Group(), uniforms = {
    /** Which way the sun is, and the colors of its light and of the sky's. */
    uSun: { value: new THREE.Vector3(-0.62, 0.6, 0.5).normalize() }, uBeam: { value: new THREE.Vector3(1, 0.91, 0.76) }, uShade: { value: new THREE.Vector3(1, 1, 1) },
    /** How overcast it is, from 0 to 1. */ uStorm: { value: 0 },
    /** The haze that birds fade into, and how far away. */ uHaze: { value: new THREE.Vector3(0.81, 0.9, 0.93) }, uFar: { value: 100000 },
  };
  const members: Member[] = birds.map(({ bird, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, bank = 0, pose = "stand" }) => ({ bird, x, y, z, yaw, pitch, bank, pose }));
  const rows = new Map<string, Row>(), states: State[] = [], materials: THREE.Material[] = [], cast = new Map<BirdLike, string>();
  const kinds = members.map((m) => { let k = cast.get(m.bird); if (!k) cast.set(m.bird, (k = JSON.stringify(lookFor(m.bird)))); return k; });
  for (const kind of new Set(kinds)) {
    const look = JSON.parse(kind) as Look, at = kinds.flatMap((k, i) => (k === kind ? [i] : [])), full = birdShape(look), light = birdShape(look, true), paint = birdPaint(look, full.measures, uniforms);
    materials.push(paint);
    const many = (g: THREE.BufferGeometry) => {
      const mesh = new THREE.InstancedMesh(g.setAttribute("aGo", new THREE.InstancedBufferAttribute(new Float32Array(at.length * 4), 4)), paint, at.length);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(at.length * 3).fill(1), 3);
      mesh.frustumCulled = false;
      object.add(mesh);
      return mesh;
    };
    rows.set(kind, { look, measures: full.measures, at, near: many(full.geometry), far: many(light.geometry) });
  }
  members.forEach((m, i) => { const n = Math.sin(i * 127.1 + 3) * 43758.5; states.push({ fold: m.pose === "fly" || m.pose === "glide" ? 0 : 1, beat: i * 1.7, down: 0, seed: n - Math.floor(n), row: rows.get(kinds[i])! }); });
  const patches = shadows ? new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
    vertexShader: "attribute float aDark; varying vec2 vAt; varying float vDark; void main() { vAt = position.xz * 2.0; vDark = aDark; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vAt; varying float vDark; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vDark * (1.0 - smoothstep(0.25, 1.0, length(vAt)))); }" }), members.length) : null;
  if (patches) { patches.geometry.setAttribute("aDark", new THREE.InstancedBufferAttribute(new Float32Array(members.length), 1)); patches.frustumCulled = false; object.add(patches); }

  const spot = new THREE.Object3D(), flat = new THREE.Object3D(), eye = new THREE.Vector3();
  spot.rotation.order = "YXZ";
  let time = 0;
  return {
    object, uniforms, birds: members,
    /** Real sizes of a bird in this flock, in meters. */
    measuresOf: (i: number) => states[i].row.measures,
    /** Moves wings and heads on by `dt` seconds, and shows every bird where it is now. */
    update(dt: number, camera: THREE.Camera) {
      time += dt;
      object.worldToLocal(camera.getWorldPosition(eye));
      for (const { near, far } of rows.values()) near.count = far.count = 0;
      members.forEach((m, i) => {
        const s = states[i], { measures } = s.row, air = m.pose === "fly" || m.pose === "glide", go = air ? 0 : m.pose === "rest" ? 2 : 1;
        s.fold += Math.max(-dt * 4.5, Math.min(dt * 4.5, go - s.fold));
        s.beat = m.pose === "glide" ? -1 : (Math.max(0, s.beat) + dt * Math.PI * 2 * beatsOf(measures)) % (Math.PI * 2000);
        const turn = time + s.seed * 40, peck = m.pose === "feed" ? smooth(-0.35, 0.05, Math.sin(turn * 0.8)) * (0.86 + 0.14 * Math.sin(turn * 9)) : 0;
        s.down += (peck - s.down) * Math.min(1, dt * 9);
        spot.position.set(m.x, m.y - Math.max(0, s.fold - 1) * measures.belly * 0.85, m.z); spot.rotation.set(m.pitch, m.yaw, m.bank); spot.updateMatrix();
        const mesh = eye.distanceTo(spot.position) < close * (0.7 + measures.tip) ? s.row.near : s.row.far, n = mesh.count++;
        // A bird looks somewhere, waits, and looks elsewhere.
        const step = Math.floor(turn * 0.7), look = air || m.pose === "rest" ? 0 : (1 - s.down) * 0.85 * (wander(step * 2.1, s.seed) + (wander((step + 1) * 2.1, s.seed) - wander(step * 2.1, s.seed)) * smooth(0.8, 1, (turn * 0.7) % 1));
        mesh.setMatrixAt(n, spot.matrix);
        (mesh.geometry.getAttribute("aGo") as THREE.InstancedBufferAttribute).setXYZW(n, s.fold, s.beat, look, s.down);
        if (patches) {
          const high = Math.max(0, m.y - ground), size = air ? measures.tip * 1.5 : measures.long * 0.8;
          flat.position.set(m.x, ground + 0.004, m.z); flat.rotation.y = m.yaw; flat.scale.set(size * (air ? 1.2 : 0.7) + high * 0.05, 1, size + high * 0.05); flat.updateMatrix();
          patches.setMatrixAt(i, flat.matrix);
          (patches.geometry.getAttribute("aDark") as THREE.InstancedBufferAttribute).setX(i, 0.34 / (1 + high * 0.5));
        }
      });
      for (const { near, far } of rows.values()) for (const mesh of [near, far]) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; mesh.geometry.getAttribute("aGo").needsUpdate = true; }
      if (patches) { patches.instanceMatrix.needsUpdate = true; patches.geometry.getAttribute("aDark").needsUpdate = true; }
    },
    dispose() { for (const { near, far } of rows.values()) for (const m of [near, far]) { m.geometry.dispose(); m.dispose(); } for (const m of materials) m.dispose(); if (patches) { patches.geometry.dispose(); (patches.material as THREE.Material).dispose(); patches.dispose(); } },
  };
}
export type Flock = ReturnType<typeof createFlock>;
