// Starts the file of a new bird from AVONET's measurements:
// npm run new -- "Turdus pilaris" "Fieldfare" /path/to/AVONET1_BirdLife.csv
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { birdBy, birdOf, CATALOG, plain } from '../dist/index.js'

const [scientific, name, table] = process.argv.slice(2), stop = m => { console.error(m); process.exit(1) }
if (!table) stop('Say the scientific name, the common name and where AVONET\'s table is, saved as CSV: https://doi.org/10.6084/m9.figshare.16586228')
const id = plain(name).replaceAll(' ', '-'), file = `birds/${id}.json`
if (existsSync(file)) stop(`${file} is there already`)
const near = birdOf(scientific)
if (near && !near.like) stop(`We have ${scientific} already, in birds/${near.id}.json`)
const [head, ...rows] = readFileSync(table, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(l => l.split(',').map(c => c.replace(/^"|"$/g, '')))
const column = c => { const i = head.indexOf(c); return i < 0 ? stop(`The table has no column ${c}. Use AVONET1_BirdLife.csv`) : i }
const row = rows.find(r => r[column('Species1')] === scientific) ?? stop(`AVONET has no ${scientific}. It may use an older name`)
const COLUMNS = { beak: 'Beak.Length_Culmen', beakWidth: 'Beak.Width', beakDepth: 'Beak.Depth', leg: 'Tarsus.Length', wing: 'Wing.Length', tip: 'Kipps.Distance', inner: 'Secondary1', tail: 'Tail.Length', weight: 'Mass' }
const size = Object.fromEntries(Object.entries(COLUMNS).map(([k, c]) => [k, Number(row[column(c)])]))
const parent = row[column('Family1')].toLowerCase(), family = CATALOG.byId.get(parent)
if (!family) console.log(`We have no ${parent} yet. Add birds/${parent}.json too, as birds/corvidae.json shows, with ${row[column('Order1')].toLowerCase()} as its parent.`)
const { way, paint, size: _, ...shape } = near?.look ?? (family && birdBy(family.typical).look) ?? birdBy('house-sparrow').look
const flat = v => `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(', ')} }`
writeFileSync(file, `{
  "id": ${JSON.stringify(id)},
  "name": ${JSON.stringify(name)},
  "scientific": ${JSON.stringify(scientific)},
  "parent": ${JSON.stringify(parent)},
  "way": ${JSON.stringify(way)},
  "shape": ${flat(shape)},
  "paint": ${flat(paint)},
  "size": ${flat(size)},
  "sizeFrom": "AVONET"
}
`)
console.log(`${file} has its measurements. Its colors and shape are still ${near ? birdBy(near.like).name : family ? birdBy(family.typical).name : 'a sparrow'}'s, so change those next.`)
