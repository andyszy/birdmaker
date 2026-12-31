// The sky, the ground and the birds, and pictures of one bird with nothing behind it.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { birdShape, createFlock } from '../dist/index.js'

const HORIZON = '#cfe6ee'
export const small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700
const still = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2
const inAir = pose => pose === 'fly' || pose === 'glide'

/** Its height, length and wingspan in meters. */
export function sizeOf(look) {
  const { geometry, measures } = birdShape(look, true)
  geometry.dispose()
  return { tall: measures.tall, long: measures.long, span: measures.tip * 2 }
}

/** Birds for a flock: some on the ground and some in a wide circle over them. */
function gathering(looks, share, pose, sky) {
  const all = share.reduce((a, b) => a + b), { long, span, tall } = sizeOf(looks[0]), gap = Math.max(long * 1.15, 0.16), birds = []
  for (let i = 0; birds.length < 48; i++) {
    const n = Math.sin(i * 127.1 + 1) * 43758.5, f = n - Math.floor(n), g = (f * 57) % 1, h = (f * 311) % 1
    let at = ((i * 0.618) % 1) * all, k = 0
    while ((at -= share[k]) >= 0 && k < share.length - 1) k++
    const flies = inAir(pose) || sky || i % 3 === 0
    if (flies) {
      const r = span * (2.6 + 3.2 * f)
      birds.push({ bird: looks[k], pose: pose === 'glide' ? 'glide' : 'fly', ring: { r, at: g * TAU, y: tall * 2 + span * (0.9 + 1.5 * h), turn: (0.75 + 0.2 * f) / Math.sqrt(span * 5) } })
    } else {
      const a = i * 2.39996, r = gap * Math.sqrt(i + 0.6)
      birds.push({ bird: looks[k], pose: pose === 'stand' && i % 4 === 1 ? 'feed' : pose, x: Math.cos(a) * r + (g - 0.5) * gap * 0.5, z: Math.sin(a) * r + (h - 0.5) * gap * 0.5, yaw: f * TAU })
    }
  }
  return birds
}

export function stage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.01, 3000), controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, enablePan: false, maxPolarAngle: 1.555, minPolarAngle: 0.3 })
  // Two fingers zoom on a phone, and one scrolls the page or turns the bird. A wheel scrolls the page.
  controls.enableZoom = small
  canvas.style.touchAction = 'pan-y'
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { low: { value: new THREE.Color(HORIZON) }, high: { value: new THREE.Color('#6fb0df') } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 low, high; varying vec3 vWay; void main() { gl_FragColor = vec4(mix(low, high, pow(clamp(normalize(vWay).y * 2.6, 0.0, 1.0), 0.75)), 1.0);\n#include <colorspace_fragment>\n}',
  }))
  sky.renderOrder = -1
  sky.frustumCulled = false
  scene.fog = new THREE.Fog(HORIZON, 4, 40)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b9b7a6' }))
  scene.add(sky, ground)

  let flock, rings = [], time = 0, last = 0, seen = true, dirty = true, framed
  function size() {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(() => { size(); if (framed) frame(framed) }).observe(canvas)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting }).observe(canvas)
  function frame({ high, wide, middle }) {
    framed = { high, wide, middle }
    const half = Math.tan(camera.fov * Math.PI / 360), away = Math.max(high * 0.86 / half, wide * 0.6 / half / camera.aspect) + wide * 0.35
    const way = camera.position.clone().sub(controls.target)
    if (way.lengthSq() < 1e-6 || !flock.framed) way.set(-0.95, 0.13, -0.62)
    controls.target.set(0, middle, 0)
    camera.position.copy(way.normalize().multiplyScalar(away)).add(controls.target)
    camera.near = away / 100; camera.far = 5000; camera.updateProjectionMatrix()
    controls.minDistance = away * 0.3; controls.maxDistance = away * 4
    scene.fog.near = away * 2.5; scene.fog.far = away * 40
    flock.framed = true
    controls.update()
    dirty = true
  }
  function draw(now) {
    requestAnimationFrame(draw)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!seen || document.hidden || !flock) return
    if (controls.update()) dirty = true
    if (still.matches && !dirty) return
    dirty = false
    move(still.matches ? 0 : dt)
    sky.position.copy(camera.position)
    renderer.render(scene, camera)
  }
  function move(dt) {
    time += dt
    rings.forEach((ring, i) => {
      if (!ring) return
      const b = flock.birds[i], a = ring.at + time * ring.turn
      b.x = Math.cos(a) * ring.r; b.z = Math.sin(a) * ring.r; b.y = ring.y + Math.sin(a * 2 + i) * ring.r * 0.05
      b.yaw = -a - Math.PI; b.bank = -0.28
    })
    flock.update(dt, camera)
  }
  size()
  requestAnimationFrame(draw)
  return {
    renderer, camera,
    /** Where the camera looks from. */
    side: () => camera.position.clone().sub(controls.target).toArray(),
    /** Shows one bird, or a flock of its kinds. `look` moves the camera to fit them. */
    show({ looks, share = looks.map(() => 1), pose, many, sky }, look) {
      const { tall, long, span } = sizeOf(looks[0]), air = inAir(pose), birds = many ? gathering(looks, share, pose, sky) : [{ bird: looks[0], pose, y: air ? span * 0.45 : 0, yaw: 0 }]
      const next = createFlock(birds, { shadows: true, close: many ? span * 9 : 1000 })
      next.framed = flock?.framed && !(look === 'fresh')
      if (flock) { scene.remove(flock.object); flock.dispose() }
      flock = next
      rings = birds.map(b => b.ring)
      scene.add(flock.object)
      move(0)
      // A bird starts in its pose instead of moving into it.
      if (air || pose === 'rest' || pose === 'feed' && still.matches) for (let i = 0; i < 20; i++) flock.update(0.1, camera)
      if (look) frame(many ? { high: span * 4.2 + tall * 2, wide: span * 8, middle: span * 1.25 } : air ? { high: Math.max(span * 0.5, tall), wide: span, middle: span * 0.45 } : { high: tall, wide: long, middle: tall * 0.44 })
      dirty = true
    },
  }
}

/** Takes pictures of single birds. Drawn larger and made smaller, for soft edges. */
export function photographer() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setClearColor(0, 0)
  return function photo(look, pose, width, side = [-0.95, 0.24, -0.62]) {
    const flock = createFlock([{ bird: look, pose }], { close: 1e6 }), scene = new THREE.Scene().add(flock.object), camera = new THREE.PerspectiveCamera(12, 1, 0.1, 9000)
    const m = flock.measuresOf(0), reach = Math.max(m.tall, m.long, inAir(pose) ? m.tip * 2 : 0), eye = new THREE.Vector3(...side).normalize()
    const look2 = new THREE.Vector3(0, inAir(pose) ? 0 : m.tall / 2, 0)
    for (let i = 0; i < 12; i++) flock.update(pose === 'feed' ? 0.02 : 0.1, camera)
    camera.position.copy(eye).multiplyScalar(reach * 0.62 / Math.tan(6 * Math.PI / 180)).add(look2)
    camera.lookAt(look2)
    camera.near = reach; camera.far = reach * 30; camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    flock.uniforms.uSun.value.set(-0.6, 0.65, -0.35).normalize()
    renderer.setSize(width * 2, width * 2, false)
    renderer.render(scene, camera)
    flock.dispose()
    // Cut away the empty edges, then fit what is left.
    const big = document.createElement('canvas'), pen = big.getContext('2d', { willReadFrequently: true }), w = width * 2
    big.width = big.height = w
    pen.drawImage(renderer.domElement, 0, 0)
    const { data } = pen.getImageData(0, 0, w, w)
    let x0 = w, x1 = 0, y0 = w, y1 = 0
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    const out = document.createElement('canvas'), brush = out.getContext('2d'), bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = (width * 0.96) / Math.max(bw, bh)
    out.width = out.height = width
    brush.imageSmoothingQuality = 'high'
    brush.drawImage(big, x0, y0, bw, bh, (width - bw * k) / 2, (width - bh * k) / 2, bw * k, bh * k)
    return out
  }
}
