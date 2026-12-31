import { birdOf, CATALOG, catalogOf, checkBirds, createBird, PARTS, plain, SHAPES, SIZES, SPECIES, TRAITS, WAYS } from '../dist/index.js'
import { photographer, sizeOf, stage } from './stage.js'

const REPO = 'https://github.com/andyszy/birdmaker', $ = id => document.getElementById(id), alert = document.querySelector('[role=alert]')
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const byName = (a, b) => a.name.localeCompare(b.name, 'en'), families = CATALOG.list.filter(b => b.typical && !b.size).sort(byName)
const clone = b => JSON.parse(JSON.stringify(b))

// `bird` is the entry on the screen, and `draft` the same with what somebody changed.
let bird, draft, changed = false, adding = false, pose = 'stand', many = false, view
let whole = 0, wholeSize

/** The catalog with the bird that somebody is drawing. */
const catalog = () => (changed || adding ? catalogOf([...CATALOG.list.filter(b => b.id !== draft.id), draft]) : CATALOG)
const lookOf = () => catalog().birdBy(draft.id).look
const speciesOf = b => (b.formOf ? CATALOG.byId.get(b.formOf) : b)

function show(look) {
  if (!view) return
  const c = catalog(), now = c.birdBy(draft.id), family = many ? c.formsOf(speciesOf(draft).id ?? draft.id) : [draft]
  const kinds = [draft, ...family.filter(f => f.id !== draft.id)]
  view.show({ looks: kinds.map(k => c.birdBy(k.id).look), share: kinds.map(k => k.share ?? 1), pose, many, sky: Boolean(WAYS[now.look.way].sky) }, look)
  $('png').disabled = $('glb').disabled = false
}
const cm = m => (m < 1 ? `${Math.round(m * 100)} cm` : `${m.toFixed(1)} m`)
function describe() {
  const look = lookOf(), { long, span } = sizeOf(look), of = speciesOf(draft), [family, order] = adding ? [CATALOG.byId.get(draft.parent)].flatMap(f => (f ? [f, CATALOG.byId.get(f.parent)] : [])) : CATALOG.groupsOf(bird.id)
  $('name').textContent = draft.name || 'Your bird'
  $('about').replaceChildren(make('i', { textContent: of.scientific ?? '' }), ` · ${family?.name}${order && order.name !== family?.name ? `, ${order.name.toLowerCase()}` : ''} · ${cm(long)} long, ${cm(span)} wingspan`, make('br'), `${WAYS[look.way].about}.`)
}

/** The draft as its file will have it. */
const tidy = v => (Array.isArray(v) ? `[${v.map(x => JSON.stringify(x)).join(', ')}]` : typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(', ')} }` : JSON.stringify(v))
const fileOf = b => `{\n${Object.entries(b).filter(([, v]) => v !== undefined && !(typeof v === 'object' && !Object.keys(v).length)).map(([k, v]) => `  ${JSON.stringify(k)}: ${tidy(v)}`).join(',\n')}\n}\n`
function report() {
  const others = CATALOG.list.filter(b => adding || b.id !== draft.id).map(b => ({ file: `${b.id}.json`, bird: b }))
  const problems = checkBirds([...others, { file: `${draft.id}.json`, bird: JSON.parse(fileOf(draft)) }]).map(p => p.replace(/^birds\/[^:]*: /, ''))
  if (adding && CATALOG.byId.has(draft.id)) problems.unshift('We already have a bird with this name')
  if (adding && !$('newName').value.trim()) problems.splice(0, 9, 'Give your bird a name, a scientific name and a family')
  $('problems').replaceChildren(...[...new Set(problems)].map(p => make('li', { textContent: p })))
  $('file').textContent = fileOf(draft)
  $('send').disabled = problems.length > 0 || !(changed || adding)
  $('sent').textContent = ''
}
/** After a change of the draft. */
function redraw() { changed = true; describe(); show(false); report() }

const own = field => (draft[field] ??= clone(CATALOG.birdBy(bird.id).look[field] ?? {}))
function ownShape() {
  if (draft.shape) return draft.shape
  const { way, paint, size, ...shape } = lookOf()
  return (draft.shape = clone(shape))
}
/** The shapes that tell birds apart most. The others wait under "More shapes". */
const FIRST = ['lean', 'head', 'neck', 'long', 'bill', 'thick', 'hook', 'tail', 'fork', 'crest', 'ears', 'grain', 'spots']
function fields() {
  const look = lookOf()
  $('paint').replaceChildren(...Object.entries(PARTS).filter(([k]) => (k !== 'face' || look.owl) && (k !== 'crest' || look.crest)).map(([part, label]) => {
    const has = look.paint[part], input = make('input', { type: 'color', value: has ?? nearest(part, look.paint) }), row = make('div', { className: has ? '' : 'takes' }, make('label', {}, input, label))
    input.dataset.part = part
    input.oninput = () => { own('paint')[part] = input.value; if (row.className) { row.className = ''; row.append(clear()) } redraw() }
    const clear = () => make('button', { type: 'button', textContent: '×', title: 'Take the color beside it', ariaLabel: `No color of its own: ${label}`, onclick: () => { delete own('paint')[part]; redraw(); fields() } })
    if (has && !['body', 'beak', 'legs'].includes(part)) row.append(clear())
    return row
  }))
  const slider = ([k, [min, max, usual, label]]) => {
    const out = make('output', { textContent: look[k] ?? usual }), input = make('input', { type: 'range', min, max, step: k === 'lean' ? 1 : 0.01, value: look[k] ?? usual })
    input.dataset.shape = k
    input.oninput = () => { out.textContent = input.value; const s = ownShape(); if (+input.value === usual) delete s[k]; else s[k] = +input.value; redraw() }
    return make('label', {}, label, out, input)
  }, all = Object.entries(SHAPES).filter(([k]) => k !== 'scale' && (k !== 'ears' || look.owl))
  $('shape').replaceChildren(...all.filter(([k]) => FIRST.includes(k)).map(slider), ...Object.entries(TRAITS).map(([k, label]) => {
    const input = make('input', { type: 'checkbox', checked: Boolean(look[k]) })
    input.onchange = () => { const s = ownShape(); if (input.checked) s[k] = true; else delete s[k]; redraw(); fields() }
    return make('label', { className: 'check' }, input, label)
  }))
  $('moreShape').replaceChildren(...all.filter(([k]) => !FIRST.includes(k)).map(slider))
  sizes()
}
function sizes() {
  const { size } = lookOf(), form = Boolean(draft.formOf)
  $('measures').hidden = $('whole').parentElement.hidden = form
  $('size').replaceChildren(...Object.entries(SIZES).map(([k, label]) => {
    const input = make('input', { type: 'number', min: 0.1, step: 'any', value: size[k] })
    input.onchange = () => { if (!(+input.value > 0)) return; own('size')[k] = +input.value; wholeSize = clone(draft.size); whole = 0; $('whole').value = 0; percent(); redraw() }
    return make('label', {}, label, input)
  }))
  $('sizeFrom').value = draft.sizeFrom ?? ''
}
/** The color that a part takes from the one beside it. */
const BESIDE = { head: 'body', crown: 'head', nape: 'head', throat: 'head', cheek: 'head', brow: 'crown', mask: 'head', collar: 'breast', face: 'throat', crest: 'crown', bill: 'beak', iris: 'beak', ring: 'head', breast: 'body', belly: 'breast', flank: 'belly', vent: 'belly', back: 'wing', rump: 'back', wing: 'body', coverts: 'wing', flight: 'wing', patch: 'wing', bar: 'wing', tips: 'wing', tipSpot: 'tips', tail: 'wing', tailTip: 'tail', tailEdge: 'tail' }
const nearest = (part, paint) => paint[part] ?? (part === 'iris' ? '#0b0a0a' : nearest(BESIDE[part], paint))

const percent = () => { $('whole').previousElementSibling.textContent = `${Math.round(2 ** whole * 100)}%` }
$('whole').oninput = () => {
  whole = +$('whole').value
  draft.size = Object.fromEntries(Object.entries(wholeSize).map(([k, v]) => [k, +(v * 2 ** (whole * (k === 'weight' ? 3 : 1))).toPrecision(4)]))
  draft.sizeFrom = `estimated from ${bird.id}`
  percent(); sizes(); redraw()
}
$('sizeFrom').oninput = () => { draft.sizeFrom = $('sizeFrom').value.trim(); changed = true; report() }

function begin(next) {
  bird = next; adding = changed = false
  draft = clone(bird)
  whole = 0; $('whole').value = 0; percent()
  wholeSize = clone(lookOf().size)
  mode()
}
function mode() {
  for (const b of $('mode').children) b.setAttribute('aria-pressed', (b.value === 'new') === adding)
  $('who').hidden = !adding
  fields(); report()
}
function addNew(name = '') {
  // A new bird starts as a whole copy, so it stays the same when its relative changes.
  const { way, paint, size, ...shape } = lookOf(), of = speciesOf(bird), known = $('newName').value
  adding = true
  $('newName').value = name || known; $('newFamily').value = of.parent
  draft = { id: 'new-bird', name: '', scientific: '', parent: of.parent, way, shape: clone(shape), paint: clone(paint), size: clone(size), sizeFrom: `estimated from ${of.id}` }
  naming()
  mode(); describe()
}
function naming() {
  draft.name = $('newName').value.trim(); draft.scientific = $('newScientific').value.trim(); draft.parent = $('newFamily').value
  draft.id = plain(draft.name).replaceAll(' ', '-') || 'new-bird'
}
for (const id of ['newName', 'newScientific', 'newFamily']) $(id).oninput = () => { naming(); describe(); show(false); report() }
$('newFamily').append(...families.map(f => new Option(`${f.name} (${f.scientific})`, f.id)))
for (const b of $('mode').children) b.onclick = () => { if ((b.value === 'new') !== adding) { if (b.value === 'new') addNew(); else { begin(bird); describe(); show(false) } } }
$('reset').onclick = () => { begin(bird); describe(); show(false) }
$('draw').addEventListener('toggle', () => document.body.classList.toggle('drawing', $('draw').open))
const openDraw = () => { $('draw').open = true; $('draw').scrollIntoView({ behavior: 'smooth' }) }
$('add').onclick = e => { e.preventDefault(); addNew(); openDraw(); $('newName').focus({ preventScroll: true }) }
$('missing').onclick = e => { e.preventDefault(); addNew($('search').value.trim()); openDraw() }
const go = href => make('a', { href, target: '_blank', rel: 'noopener' }).click()
async function copy() { try { await navigator.clipboard.writeText(fileOf(draft)); return true } catch { return false } }
$('copy').onclick = async () => { $('sent').textContent = await copy() ? 'Copied.' : 'Your browser didn’t let us copy it. Select the file above instead.' }
$('send').onclick = async () => {
  if (adding) {
    // GitHub fills in a new file from its address, and offers a pull request to people who can't write to the repository.
    go(`${REPO}/new/main/birds?${new URLSearchParams({ filename: `${draft.id}.json`, value: fileOf(draft) })}`)
    $('sent').textContent = 'GitHub opened with your file. Press “Commit changes” there to send it.'
  } else {
    const copied = await copy()
    go(`${REPO}/edit/main/birds/${draft.id}.json`)
    $('sent').textContent = `GitHub opened this bird’s file. ${copied ? 'Yours is copied, so' : 'Copy yours from above, then'} paste it over everything there and press “Commit changes”.`
  }
}

function select(id, move = 'fresh') {
  const entry = CATALOG.byId.get(id), first = CATALOG.formsOf(id)[0] ?? entry
  $('newName').value = $('newScientific').value = ''
  begin(entry.paint ? entry : first)
  const forms = CATALOG.formsOf(speciesOf(bird).id)
  $('kinds').hidden = forms.length < 2
  $('form').replaceChildren(...forms.map(f => new Option(f.name, f.id)))
  $('form').value = bird.id
  const box = document.querySelector(`#birds input[value="${speciesOf(bird).id}"]`)
  if (box) box.checked = true
  // The catalog's own address, also while somebody looks at the hen of a kind.
  history.replaceState(null, '', `#${id}`)
  describe(); show(move)
}
$('form').onchange = () => select($('form').value, false)
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1)), b = CATALOG.byId.get(id)
  return b?.typical && !b.size ? b.typical : b && (b.size || b.formOf) ? id : 'mallard'
}
addEventListener('hashchange', () => { select(fromHash()); scrollTo({ top: 0, behavior: 'smooth' }) })
const press = (group, value) => { for (const b of $(group).children) b.setAttribute('aria-pressed', b.value === value) }
for (const b of $('pose').children) b.onclick = () => { pose = b.value; press('pose', pose); show(true) }
for (const b of $('amount').children) b.onclick = () => { many = b.value === 'flock'; press('amount', b.value); show(true) }

// The cards, order by order and family by family.
const cards = []
let photo
const watch = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) if (isIntersecting) { watch.unobserve(target); waiting.push(target) } take() }, { rootMargin: '300px' }), waiting = []
let taking = false
/** One picture at a time, and only those that come into view. */
async function take() {
  if (taking || !photo) return
  taking = true
  for (let label; (label = waiting.shift()); ) {
    label.querySelector('canvas').replaceWith(photo(CATALOG.birdBy(label.dataset.id).look, 'stand', 150))
    await new Promise(go => setTimeout(go, 0))
  }
  taking = false
  document.body.dataset.ready = 'yes'
}
for (const f of [...families].sort((a, b) => a.parent.localeCompare(b.parent) || byName(a, b))) {
  const kids = SPECIES.filter(b => b.parent === f.id).sort(byName)
  if (!kids.length) continue
  const inside = kids.map(b => {
    const input = make('input', { type: 'radio', name: 'bird', value: b.id }), label = make('label', {}, input, make('span', {}, make('canvas', { width: 1, height: 1 }), make('b', { textContent: b.name }), make('small', { textContent: f.name })))
    label.dataset.id = b.id
    input.onchange = () => select(b.id)
    $('birds').append(label)
    watch.observe(label)
    return { b, label, words: [b, ...CATALOG.formsOf(b.id)].flatMap(x => [x.name, x.scientific ?? '', ...(x.alsoCalled ?? [])]).concat(f.name, f.scientific, CATALOG.byId.get(f.parent).name).map(n => ` ${plain(n)}`).join('') }
  })
  cards.push({ f, inside })
}
$('group').append(...cards.map(({ f }) => f).sort(byName).map(f => new Option(f.name, f.id)))
$('count').textContent = `${SPECIES.length} species, ${cards.length} families`
function filter() {
  const words = plain($('search').value), group = $('group').value
  let shown = 0
  const hits = cards.map(({ inside }) => inside.map(({ words: w }) => !words || words.split(' ').every(x => w.includes(` ${x}`))))
  // A species that we lack finds the relative that stands in for it.
  const kin = words && !hits.flat().some(Boolean) ? birdOf($('search').value)?.like : undefined
  cards.forEach(({ f, inside }, i) => {
    inside.forEach(({ b, label }, j) => { const hit = (!group || f.id === group) && (hits[i][j] || b.id === kin); label.hidden = !hit; if (hit) shown++ })
  })
  $('empty').hidden = shown > 0 && !kin
  $('empty').firstChild.textContent = kin && shown ? 'We don’t have that bird yet, but here is a relative. ' : 'We don’t have that bird yet. '
}
$('search').oninput = $('group').oninput = filter

function save(blob, kind) {
  const a = make('a', { href: URL.createObjectURL(blob), download: `${draft.id}.${kind}` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 9000)
}
async function busy(button, work) {
  button.disabled = true
  alert.textContent = ''
  try { await work() } catch (error) { console.error(error); alert.textContent = 'Could not save this bird. Try again.' }
  button.disabled = false
}
$('png').onclick = () => busy($('png'), async () => save(await new Promise(done => photo(lookOf(), pose, 1600, view.side()).toBlob(done, 'image/png')), 'png'))
$('glb').onclick = () => busy($('glb'), async () => {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), model = createBird(lookOf(), { pose })
  model.name = draft.name
  const file = await new GLTFExporter().parseAsync(model, { binary: true, animations: model.animations })
  model.dispose()
  save(new Blob([file], { type: 'model/gltf-binary' }), 'glb')
})

select(fromHash())
try {
  view = stage($('view'))
  photo = window.photo = photographer()
  window.lookOf = id => CATALOG.birdBy(id).look
  show('fresh')
  take()
} catch (error) {
  console.error(error)
  alert.textContent = 'This page needs WebGL 2, and your browser could not start it.'
}
