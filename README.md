# birdmaker: 3D birds for the web

An open-source TypeScript library of birds for [three.js](https://threejs.org/), and a catalog that anyone can add to.
250 species in 65 families, each in one small file. Put one bird on the ground, or fly hundreds.

[Add a bird](#add-a-bird) · [Make a bird](#make-a-bird) · [Fly a flock](#fly-a-flock) · [Find a bird](#find-a-bird) · [Credits](CREDITS.md)

[![A heron, a mallard, an owl, a rooster, a cardinal and a myna, with a pigeon and a parakeet in the air](maker/public/birds.png)](https://tactile.earth/birds/)

[Try Bird Maker](https://tactile.earth/birds/) to look at a bird, change it, and
download a GLB model or a transparent PNG.

## Add a bird

**Without code:** open [Bird Maker](https://tactile.earth/birds/), choose a relative, press “Add a bird”
and change its colors and shape. “Suggest it on GitHub” opens a pull request with the finished file.

**By hand:** write `birds/<id>.json`, and run `npm test`. It says what to fix.

```json
{
  "id": "fieldfare",
  "name": "Fieldfare",
  "scientific": "Turdus pilaris",
  "parent": "turdidae",
  "shape": { "lean": 22, "spots": 0.1 },
  "paint": { "body": "#8d8f94", "back": "#6e4a35", "breast": "#c99a5b", "beak": "#d3a03a", "legs": "#3d322b" },
  "size": { "beak": 24, "beakWidth": 6, "beakDepth": 7, "leg": 33, "wing": 145, "tip": 45, "inner": 100, "tail": 107, "weight": 106 },
  "sizeFrom": "estimated from song-thrush"
}
```

[CONTRIBUTING.md](CONTRIBUTING.md) explains each field.

## Make a bird

Clone this repository and run `npm ci` and `npm run build`.

```js
import { createBird } from './dist/index.js'

const bird = createBird('Columba livia', { pose: 'stand' })
scene.add(bird)
```

It is a `THREE.Mesh` with a standard material, so your lights, shadows and fog work and
`GLTFExporter` can save it. It is in meters, faces -z, and has its feet at 0. In the air its chest is at 0.
Call `bird.dispose()` when you no longer need it.

| Option | What it does |
| --- | --- |
| `pose` | `stand`, `feed`, `rest`, `glide` or `fly` |
| `look` | How far it turns its head, in radians |
| `plain` | A lighter shape for birds that are far away |

With the pose `fly`, its wing beat is in `bird.animations`, for a `THREE.AnimationMixer`.

## Fly a flock

```js
import { createFlock } from './dist/index.js'

const flock = createFlock([{ bird: 'mallard', x: 2, pose: 'feed' }, { bird: 'Larus argentatus', y: 6, pose: 'glide' }], { shadows: true })
scene.add(flock.object)

// In your loop:
flock.birds[1].x += 9 * dt
flock.update(dt, camera)
```

You move the birds. The flock beats their wings, turns their heads, lets them peck, and folds
their wings when you change `pose`. Each kind is drawn in one go, simpler from farther away.
A flock has its own light: set the sun with `uSun`, `uBeam` and `uShade` in `flock.uniforms`.
It ignores three.js lights and fog.

## Find a bird

```js
import { birdOf, formsOf, groupsOf, WAYS } from './dist/index.js'

birdOf('Streptopelia chinensis')  // the spotted dove, by its older name
birdOf('Turdus pilaris')          // { like: 'song-thrush', … }: not here yet, so a relative stands in
birdOf('Upupa epops')             // null: no relative either
groupsOf('mallard')               // its family and its order
formsOf('mallard')                // the drake and the hen
WAYS[birdOf('mallard').look.way]  // how it lives: flock size, speed, shyness and where it lands
```

[catalog.json](https://tactile.earth/birds/catalog.json) has every bird with its look, for use without this library.

## Limits

- Every bird is one body stretched to the measurements of its kind, so these are illustrations, not anatomical models.
- Colors and shapes are estimates, by eye. Corrections are welcome.
- A GLB has no feather edges or spots, because the material draws them.

## Development

```sh
npm ci
npm test                # build, check the catalog and test
npm run maker           # build the Bird Maker in maker/dist
npm run preview         # build it, then try it in Chromium and save pictures in .pictures
```

The birds began in [OpenCities pull request 1550](https://github.com/william-wei-zhu/opencities/pull/1550).
`src/shape.ts`, `src/paint.ts` and `src/ways.ts` are adapted from it, and changes there have to be carried over by hand.

Code: [MIT](LICENSE). Measurements marked `AVONET`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [CREDITS.md](CREDITS.md).
