// Tries the built Bird Maker in Chromium and saves pictures in .pictures. With --card it also draws maker/public/birds.png.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { checkBirds, SPECIES } from '../dist/index.js'

await mkdir('.pictures', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const errors = []
async function open(hash, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true, /* Without movement the view is drawn once, which saves most of the time. */ reducedMotion: 'reduce' }), page = await context.newPage()
  page.on('pageerror', e => errors.push(e))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  // Serve the built files to this browser only, and keep what it would open on GitHub.
  await context.route('**/*', route => {
    const { hostname, pathname } = new URL(route.request().url())
    if (hostname !== 'localhost') return route.fulfill({ contentType: 'text/html', body: 'elsewhere' })
    return /^\/birds\/(assets\/)?[\w.-]+$/.test(pathname) ? route.fulfill({ path: pathname.replace('/birds/', 'maker/dist/') }) : route.abort()
  })
  await page.goto(`http://localhost/birds/index.html#${hash}`)
  await page.waitForSelector('#png:not([disabled])', { timeout: 60000 })
  return page
}
const press = (page, selector) => page.evaluate(s => document.querySelector(s).click(), selector)
const put = (page, selector, value) => page.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }, [selector, value])
const shown = page => page.$$eval('#birds label:not([hidden]) input', all => all.map(i => i.value))
try {
  await Promise.all([
    (async () => {
      const page = await open('mallard-hen')
      assert.equal(await page.inputValue('#form'), 'mallard-hen')
      assert.equal((await shown(page)).length, SPECIES.length)
      for (const [words, found] of [['Columba livia', ['pigeon']], ['tui', ['tui']], ['Turdus pilaris', 1], ['zzzz', []]]) {
        await page.fill('#search', words)
        const got = await shown(page)
        if (typeof found === 'number') assert.equal(got.length, found, words); else assert.deepEqual(got, found, words)
      }
      await page.fill('#search', '')
      await page.selectOption('#group', 'columbidae')
      assert.ok((await shown(page)).includes('zebra-dove') && !(await shown(page)).includes('mallard'))
      await page.selectOption('#group', '')
      for (const [kind, magic] of [['png', [0x89, 0x50, 0x4e, 0x47]], ['glb', [0x67, 0x6c, 0x54, 0x46]]]) {
        await press(page, '#pose [value=fly]')
        const [file] = await Promise.all([page.waitForEvent('download'), press(page, `#${kind}`)])
        await file.saveAs(`.pictures/bird.${kind}`)
        assert.deepEqual([...(await readFile(`.pictures/bird.${kind}`)).subarray(0, 4)], magic, kind)
        assert.equal(file.suggestedFilename(), `mallard-hen.${kind}`)
      }
      const glb = await readFile('.pictures/bird.glb'), model = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
      assert.deepEqual([model.animations.length, model.animations[0].name], [1, 'fly'])
      await page.waitForSelector('body[data-ready]', { timeout: 90000 })
      await page.screenshot({ path: '.pictures/page.png' })
      await page.locator('fieldset').scrollIntoViewIfNeeded()
      await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(6000)
      await page.screenshot({ path: '.pictures/birds.png' })
      if (process.argv.includes('--card')) {
        const url = await page.evaluate(all => {
          const c = document.createElement('canvas'), brush = c.getContext('2d')
          c.width = 1200; c.height = 630
          brush.fillStyle = '#faf6ee'; brush.fillRect(0, 0, 1200, 630)
          for (const [id, size, x, foot, pose = 'stand', side] of all) {
            const p = window.photo(window.lookOf(id), pose, 700, side), { data } = p.getContext('2d').getImageData(0, 0, 700, 700)
            let low = 700
            while (low-- && !data.subarray(low * 2800, low * 2800 + 2800).some((v, i) => i % 4 === 3 && v > 60));
            const k = size / 700
            brush.imageSmoothingQuality = 'high'
            brush.drawImage(p, x - size / 2, foot - low * k, size, size)
          }
          return c.toDataURL()
        }, [['great-blue-heron', 490, 240, 590], ['mallard', 265, 440, 590], ['great-horned-owl', 300, 620, 590], ['rooster', 300, 830, 590], ['cardinal', 150, 1000, 590], ['common-myna', 160, 1115, 590], ['ring-necked-parakeet', 340, 975, 305, 'glide', [-0.8, 0.9, -0.5]], ['pigeon', 270, 620, 245, 'glide', [-0.8, 0.9, -0.5]]])
        await writeFile('maker/public/birds.png', Buffer.from(url.split(',')[1], 'base64'))
      }
    })(),
    // Somebody draws a new bird and sends it.
    (async () => {
      const page = await open('song-thrush')
      await press(page, '#add')
      assert.equal(await page.isDisabled('#send'), true)
      await page.fill('#newName', 'Fieldfare'); await page.fill('#newScientific', 'Turdus pilaris')
      await put(page, '#paint [data-part=head]', '#8a929c')
      await put(page, '#whole', '0.1')
      const bird = JSON.parse(await page.textContent('#file'))
      assert.deepEqual([bird.id, bird.parent, bird.paint.head, bird.sizeFrom], ['fieldfare', 'turdidae', '#8a929c', 'estimated from song-thrush'])
      assert.deepEqual(await page.$$eval('#problems li', all => all.map(l => l.textContent)), [])
      assert.equal(checkBirds([{ file: 'fieldfare.json', bird }]).filter(p => !/parent/.test(p)).length, 0)
      const [tab] = await Promise.all([page.context().waitForEvent('page'), press(page, '#send')])
      const url = new URL(tab.url())
      assert.equal(url.pathname, '/andyszy/birdmaker/new/main/birds')
      assert.deepEqual(JSON.parse(url.searchParams.get('value')), bird)
      await page.locator('#draw h3').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(1200)
      await page.screenshot({ path: '.pictures/new.png', fullPage: false })
      await page.locator('#draw').screenshot({ path: '.pictures/draw.png' })
      // A name we have is refused.
      await page.fill('#newName', 'Mallard')
      assert.equal(await page.isDisabled('#send'), true)
      // Changing one that exists opens its own file.
      await press(page, '#reset')
      assert.equal(await page.isDisabled('#send'), true)
      await put(page, '#shape [data-shape=lean]', '40')
      const file = JSON.parse(await page.textContent('#file'))
      assert.deepEqual([file.id, file.shape.lean], ['song-thrush', 40])
    })(),
    (async () => {
      const page = await open('pigeon')
      await press(page, '#amount [value=flock]')
      await page.waitForTimeout(3000)
      await page.locator('.sky').screenshot({ path: '.pictures/flock.png', timeout: 60000 })
    })(),
    (async () => {
      const page = await open('great-horned-owl', { width: 380, height: 760 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 380)
      await page.screenshot({ path: '.pictures/phone.png', timeout: 60000 })
      await press(page, '#add'); await page.waitForTimeout(1500)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 380)
      await page.screenshot({ path: '.pictures/phone-new.png', timeout: 60000 })
    })(),
  ])
  assert.deepEqual(errors, [])
  console.log('The Bird Maker works. Pictures are in .pictures.')
} finally { await browser.close() }
