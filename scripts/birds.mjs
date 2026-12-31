// Packs birds/*.json into src/catalog.ts, so the library works in a browser. Tests check them.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const birds = readdirSync('birds').filter(f => f.endsWith('.json')).sort().map(file => {
  try { return JSON.parse(readFileSync(`birds/${file}`, 'utf8')) }
  catch { console.error(`birds/${file}: isn't valid JSON. Look for a missing quote or an extra comma`); process.exit(1) }
})
writeFileSync('src/catalog.ts', `// Made by scripts/birds.mjs from birds/. Don't edit it here.
import type { Bird } from "./birds.js";

export const LIST: Bird[] = [
${birds.map(b => `  ${JSON.stringify(b)},`).join('\n')}
];
`)
console.log(`${birds.length} entries`)
