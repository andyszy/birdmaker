# Add or improve a bird

Every bird is one file in `birds/`. [Bird Maker](https://tactile.earth/birds/) writes it for you, or you can write it by hand.
You don't need to change any code. Keep one pull request to one bird, or to a few that belong together.

1. Copy the file of a close relative, or run `npm run new -- "Turdus pilaris" "Fieldfare" AVONET1_BirdLife.csv` with [AVONET's table](https://doi.org/10.6084/m9.figshare.16586228), which has the measurements of 11,000 species.
2. Change its colors and shape. Look at openly licensed photos, such as those on [Wikimedia Commons](https://commons.wikimedia.org/).
3. Run `npm test`. It says in plain words what to fix. GitHub runs it on your pull request too.
4. Look at the bird: `npm run maker`, then `npx vite preview maker`.

## The file

- `id` is short, in lowercase, and the same as the file's name. Never change one, because others link to it.
- `name` and `scientific` are its names today. `alsoCalled` lists older scientific names and other names that lists use.
- `parent` is its family, such as `corvidae`, and a family's `parent` is its order. If we lack the family, add its file too, with a `typical` bird that stands in for species we don't have.
- `way`, `shape`, `paint` and `size` say how it lives and looks. A bird takes `way` and `shape` from its family when it leaves them out. Each is taken whole, so a bird with a `shape` gets nothing from its family's.
- `sizeFrom` says where the measurements come from: `AVONET`, the address of a page, or `estimated from` and a relative.
- **A female, a young bird or another color** has a file of its own with `formOf`, such as `mallard-hen.json`. It takes everything else from its species. `share` says how common it is beside the others.

## Sources

Draw from openly licensed photos, field guides you may use, or birds you saw. Never copy or trace someone's artwork or 3D model.
By sending a bird, you agree to share it under the [MIT license](LICENSE).

## Colors in `paint`

Write them as `#8a909a`, as they look by daylight. `body`, `beak` and `legs` are needed. A part without a color takes the one beside it.

| Part | What it is |
| --- | --- |
| `body` | Body, and all without a color |
| `beak` | Beak |
| `legs` | Legs and feet |
| `head` | Head |
| `crown` | Top of the head |
| `nape` | Back of the neck |
| `throat` | Throat |
| `cheek` | Cheek |
| `brow` | Stripe over the eye |
| `mask` | Stripe through the eye |
| `collar` | Ring around the neck |
| `face` | An owl's face |
| `crest` | Crest |
| `bill` | Tip of the beak |
| `iris` | Eye |
| `ring` | Ring around the eye |
| `breast` | Breast |
| `belly` | Belly |
| `flank` | Sides |
| `vent` | Under the tail |
| `back` | Back |
| `rump` | Over the tail |
| `wing` | Wings |
| `coverts` | Front of the wing |
| `flight` | Back of the wing |
| `patch` | Patch on the open wing |
| `bar` | Bars across the wing |
| `tips` | Outer part of the wing |
| `tipSpot` | Spots at the wing tips |
| `tail` | Tail |
| `tailTip` | Tip of the tail |
| `tailEdge` | Sides of the tail |

## Shapes in `shape`

Leave out what is usual.

| Name | What it does | Least | Most | Usual |
| --- | --- | --- | --- | --- |
| `lean` | How upright it stands, in degrees | 0 | 70 | 0 |
| `head` | Size of the head | 0.4 | 2 | 1 |
| `wide` | Width of the body | 0.6 | 1.5 | 0.94 |
| `long` | Length of the body | 0.6 | 1.6 | 1.1 |
| `deep` | Depth of the body | 0.6 | 1.5 | 0.92 |
| `neck` | Length of the neck beyond a songbird's, in body sizes | 0 | 16 | 0 |
| `slender` | How thin a long neck is | 0 | 0.95 | 0.5 |
| `tibia` | Length of the thighs beyond a songbird's, in body sizes | 0 | 8 | 0 |
| `foot` | Size of the feet | 0.3 | 2 | 1 |
| `bill` | Length of the beak beside what it measures | 0.2 | 2 | 1 |
| `thick` | Thickness of the beak | 0.3 | 2 | 1 |
| `hook` | How far the beak bends down | -1 | 2 | 0 |
| `tail` | Length of the tail beside what it measures | 0.1 | 2 | 1 |
| `fork` | Above 0 a forked tail, below 0 a pointed one | -3 | 3 | 0 |
| `fan` | Width of the tail | 0.2 | 2 | 1 |
| `arch` | How high the tail stands | 0 | 3 | 0 |
| `droop` | How far a high tail bends back down | 0 | 8 | 0 |
| `arm` | Length of the inner wing | 0.5 | 2 | 1 |
| `chord` | Width of the wing | 0.4 | 2 | 1 |
| `folds` | Length of the folded wing | 0.2 | 1.5 | 1 |
| `tipsFrom` | Where on the wing its tips begin | 0.3 | 1 | 0.62 |
| `crest` | Height of the crest | 0 | 3 | 0 |
| `ears` | Height of an owl's ear tufts | 0 | 2 | 0 |
| `comb` | Size of a rooster's comb | 0 | 2 | 0 |
| `eye` | Size of the eyes | 0.5 | 2 | 1 |
| `broad` | Width of the head | 0.6 | 1.8 | 1 |
| `flat` | How far the face comes forward | 0.3 | 1.4 | 1 |
| `grain` | How clearly each feather shows | 0 | 1 | 0 |
| `spots` | Pale spots | 0 | 1 | 0 |
| `scale` | Size of the whole bird beside what it measures | 0.1 | 3 | 1 |

These are `true` or left out:

| Name | What it does |
| --- | --- |
| `owl` | The round face of an owl |
| `tucks` | Holds a long neck in an S |
| `spoon` | A beak that widens toward its tip, like a duck's |

## Measurements in `size`

In millimeters and grams, as AVONET takes them.

| Name | What it measures |
| --- | --- |
| `beak` | Beak from the skull to its tip |
| `beakWidth` | Width of the beak |
| `beakDepth` | Depth of the beak |
| `leg` | Lower leg |
| `wing` | Folded wing from the wrist to its tip |
| `tip` | How far the wing's tip reaches past its first secondary feather |
| `inner` | Folded wing from the wrist to the first secondary feather |
| `tail` | Tail |
| `weight` | Weight in grams |

## How it lives, in `way`

| Way | Birds that live so |
| --- | --- |
| `flock` | In flocks on pavement and roofs, like pigeons, sparrows and starlings |
| `pair` | Alone or in pairs, like many doves |
| `chicken` | Scratching on the ground, and running before they fly |
| `crow` | Walking on lawns and sitting on roofs, like crows and magpies |
| `song` | Singing in trees and hopping below them |
| `lawn` | Running over lawns, like robins and blackbirds |
| `parrot` | In loud flocks from tree to tree |
| `tern` | Hovering around trees, like the white tern |
| `gull` | Gliding between roofs, lamps and water |
| `water` | Swimming, like ducks and coots |
| `graze` | Grazing in flocks near water, like geese |
| `perch` | Drying off on posts, like cormorants and pelicans |
| `wader` | Standing still in shallow water, like herons |
| `nightwader` | Like a heron, but out at night |
| `ibis` | Probing lawns in small groups |
| `air` | Always in the air, like swifts and swallows |
| `soar` | Circling high up, like hawks and vultures |
| `owl` | Asleep by day and hunting at night |
