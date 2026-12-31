// Adds the birds to the built page, for people and search engines without JavaScript, and writes catalog.json.
import { readFile, writeFile } from 'node:fs/promises'
import { birdBy, CATALOG, formsOf, SPECIES } from '../dist/index.js'

const base = 'https://tactile.earth/birds/', groups = CATALOG.list.filter(b => !b.size && !b.formOf)
const entry = b => ({ ...b, url: `${base}#${b.id}` })
await writeFile('maker/dist/catalog.json', JSON.stringify({
  orders: groups.filter(g => !g.typical).map(({ id, name, scientific }) => ({ id, name, scientific })),
  families: groups.filter(g => g.typical).map(({ id, name, scientific, parent, typical }) => ({ id, name, scientific, order: parent, typical })),
  birds: SPECIES.map(b => ({ ...entry({ id: b.id, name: b.name, scientific: b.scientific, alsoCalled: b.alsoCalled, family: b.parent }), look: birdBy(b.id).look, sizeFrom: b.sizeFrom, forms: formsOf(b.id).filter(f => f.id !== b.id).map(f => entry({ id: f.id, name: f.name, share: f.share, look: birdBy(f.id).look })) })),
}, null, 1) + '\n')
const file = 'maker/dist/index.html', html = await readFile(file, 'utf8'), names = [...SPECIES].sort((a, b) => a.name.localeCompare(b.name, 'en'))
await writeFile(file, html.replace('<div id="birds"></div>', `<div id="birds"></div><noscript><ul>${names.map(b => `<li>${b.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}, ${b.scientific}</li>`).join('')}</ul></noscript>`).replaceAll('"250 birds in 3D', `"${SPECIES.length} birds in 3D`))
