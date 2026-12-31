// Says what is wrong with the files in birds/.
import { readdirSync, readFileSync } from 'node:fs'
import { checkBirds, SPECIES } from '../dist/index.js'

const bad = checkBirds(readdirSync('birds').sort().map(file => ({ file, bird: JSON.parse(readFileSync(`birds/${file}`, 'utf8')) })))
for (const line of bad) console.error(line)
console.log(bad.length ? `${bad.length} to fix` : `${SPECIES.length} species, all in order`)
process.exitCode = bad.length ? 1 : 0
