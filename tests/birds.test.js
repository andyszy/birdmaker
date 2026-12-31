import { readdirSync, readFileSync } from 'node:fs'
import * as THREE from 'three'
import { expect, test } from 'vitest'
import { birdBy, birdOf, birdShape, catalogOf, CATALOG, checkBirds, createBird, createFlock, formsOf, groupsOf, SPECIES, WAYS } from '../dist/index.js'

const files = readdirSync('birds').map(file => ({ file, bird: JSON.parse(readFileSync(`birds/${file}`, 'utf8')) }))

test('every file is in order', () => expect(checkBirds(files)).toEqual([]))
test('a mistake is named in plain words', () => {
  const wrong = (bird, file = `${bird.id}.json`) => checkBirds([...files, { file, bird }]).join('\n')
  const good = { id: 'fieldfare', name: 'Fieldfare', scientific: 'Turdus pilaris', parent: 'turdidae', paint: { body: '#888888', beak: '#aa8833', legs: '#443322' }, size: birdBy('song-thrush').size, sizeFrom: 'AVONET' }
  expect(wrong(good)).toBe('')
  expect(wrong({ ...good, parent: 'thrushes' })).toMatch(/its parent "thrushes" isn't in the catalog/)
  expect(wrong({ ...good, parent: 'song-thrush' })).toMatch(/must be a family or an order/)
  expect(wrong({ ...good, scientific: 'Turdus merula' })).toMatch(/already belongs to blackbird/)
  expect(wrong({ ...good, paint: { body: 'red' } })).toMatch(/must look like #8a909a[^]*needs "beak"/)
  expect(wrong({ ...good, size: { wing: 3 } })).toMatch(/"size" needs "weight", in grams/)
  expect(wrong({ ...good, sizeFrom: undefined })).toMatch(/"sizeFrom" must be/)
  expect(wrong({ ...good, shape: { neck: 99, toString: 1 } })).toMatch(/"neck" in "shape" must be between[^]*"toString" isn't a shape/)
  expect(wrong(good, 'other.json')).toMatch(/match the file name/)
  expect(wrong(null, 'broken.json')).toMatch(/isn't valid JSON/)
  expect(wrong({ id: 'x', name: 'X', formOf: 'nobody', paint: good.paint })).toMatch(/"nobody" isn't/)
})
test('names from lists find their bird', () => {
  for (const [name, id] of [['Turdus merula', 'blackbird'], ['turdus merula mauritanicus', 'blackbird'], ['Streptopelia chinensis', 'spotted-dove'], ["anna's hummingbird", 'annas-hummingbird'], ['Anna’s Hummingbird', 'annas-hummingbird'], ['Turdus merula Linnaeus, 1758', 'blackbird'], ['Tūī', 'tui']]) {
    const b = birdOf(name)
    expect([b?.id, b?.like], name).toEqual([id, undefined])
  }
  expect(birdOf('Upupa epops')).toBeNull()
  expect(birdOf('')).toBeNull()
})
test('a bird that the catalog lacks borrows the look of a relative and says so', () => {
  const b = birdOf('Turdus pilaris')
  expect(b.name).toBe('Turdus pilaris')
  expect(b.like).toBe('song-thrush')
  expect(birdOf('Corvidae').like).toBe('american-crow')
})
test('birds have a family, an order and forms', () => {
  expect(groupsOf('mallard-hen').map(g => g.id)).toEqual(['anatidae', 'anseriformes'])
  expect(formsOf('mallard').map(f => f.id)).toEqual(['mallard', 'mallard-hen'])
  expect(formsOf('chicken').map(f => f.id).sort()).toEqual(['chick', 'hen', 'rooster'])
  for (const s of SPECIES) expect(groupsOf(s.id).length, s.id).toBe(2)
  for (const { bird } of files) if (bird.typical && !bird.size) expect(groupsOf(bird.typical)[0].id).toBe(bird.id)
})
test('each bird looks as it did when it came from OpenCities', () => {
  const then = JSON.parse(readFileSync('tests/opencities-looks.json', 'utf8')), sizes = ['beak', 'beakWidth', 'beakDepth', 'leg', 'wing', 'tip', 'inner', 'tail', 'weight']
  // Birds that were improved here. The American herring gull has its own measurements now, and had its European cousin's.
  const improved = ['american-herring-gull']
  for (const [id, { way, shape: { ring, ...shape }, paint, size }] of Object.entries(then).filter(([id]) => !improved.includes(id))) {
    expect(birdBy(id).look, id).toEqual({ ...shape, way, paint: { ...paint, ...(ring && { ring }) }, size: Object.fromEntries(sizes.map((k, i) => [k, size[i]])) })
  }
})
test('every bird has a sound shape of a real size', () => {
  for (const b of [...SPECIES, ...CATALOG.list.filter(b => b.formOf)]) for (const plain of [true, false]) {
    const { geometry, measures: m } = birdShape(birdBy(b.id).look, plain)
    expect(geometry.attributes.position.array.every(Number.isFinite), b.id).toBe(true)
    expect(m.tip > 0.04 && m.tip < 1.9 && m.tall > 0.03 && m.tall < 1.9, `${b.id}: ${m.tip} by ${m.tall}`).toBe(true)
    expect(WAYS[birdBy(b.id).look.way]).toBeTruthy()
  }
})
test('one bird stands on the ground, bends down to it, and beats its wings', () => {
  for (const name of ['pigeon', 'grey-heron', 'house-sparrow'].map(id => birdBy(id))) {
    const low = pose => { const b = createBird(name, { pose }); b.geometry.computeBoundingBox(); const { min, max } = b.geometry.boundingBox, p = b.geometry.attributes.position, at = b.geometry.attributes.aAt, front = [...Array(p.count).keys()].reduce((a, i) => (at.getW(i) && at.getY(i) > at.getY(a) ? i : a)); b.dispose(); return { min, max, bill: p.getY(front) } }
    expect(low('stand').min.y).toBeCloseTo(0, 5)
    expect(low('feed').bill).toBeLessThan(low('stand').bill / 3)
    expect(low('glide').max.x).toBeGreaterThan(low('stand').max.x * 2)
  }
  const bird = createBird('Columba livia', { pose: 'fly' }), mixer = new THREE.AnimationMixer(bird)
  mixer.clipAction(bird.animations[0]).play()
  mixer.update(bird.animations[0].duration / 4)
  expect(bird.morphTargetInfluences.some(v => v > 0.4)).toBe(true)
  expect(() => createBird('Nobody nemo')).toThrow(/no bird like/)
})
test('a flock draws each kind once and follows its birds', () => {
  const flock = createFlock(['mallard', 'mallard', 'Turdus merula'].map((bird, x) => ({ bird, x, pose: 'feed' })), { shadows: true }), camera = new THREE.PerspectiveCamera()
  flock.birds[0].x = 90
  flock.update(0.1, camera)
  const meshes = flock.object.children.filter(m => m.isInstancedMesh && m.instanceColor)
  expect(meshes.length).toBe(4)
  expect(meshes.reduce((n, m) => n + m.count, 0)).toBe(3)
  flock.birds.forEach(b => { b.pose = 'fly' })
  for (let i = 0; i < 9; i++) flock.update(0.1, camera)
  expect(meshes.every(m => m.geometry.attributes.aGo.array.every(Number.isFinite))).toBe(true)
  flock.dispose()
})
test('a page can draw a bird that is not in the catalog yet', () => {
  const mine = catalogOf([...CATALOG.list, { id: 'mine', name: 'Mine', scientific: 'Mea avis', parent: 'corvidae', paint: { body: '#ff0000', beak: '#000000', legs: '#000000' }, size: birdBy('jay').look.size, sizeFrom: 'AVONET' }])
  expect(mine.birdOf('Mea avis').look).toMatchObject({ way: 'crow', paint: { body: '#ff0000' } })
})
