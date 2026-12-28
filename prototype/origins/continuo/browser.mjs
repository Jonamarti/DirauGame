import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildPreview } from '../../../ci/preview.mjs'
import { SAVE_KEY } from './game.mjs'
import { generate } from './terrain.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' }

test('Mundo continuo · selección, fundación y recarga del paquete en Chromium', async t => {
  const output = await mkdtemp(join(tmpdir(), 'origins-continuo-'))
  t.after(() => rm(output, { recursive: true, force: true }))
  await buildPreview({ output, unit: 'success', browser: 'success', sha: 'e'.repeat(40) })
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      const file = path.match(/^\/(preview\/(?:continuo\/|v4\/)?[a-z0-9-]+\.(mjs|css|html))$/)
      if (!file) throw new Error('Ruta desconocida')
      const data = await readFile(join(output, file[1]))
      res.setHeader('content-type', `${types[file[2]]}; charset=utf-8`)
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
    args: ['--no-sandbox'],
  })
  t.after(() => browser.close())

  for (const width of [320, 1280]) {
    await t.test(`paquete a ${width} px`, async t => {
      const touch = width === 320
      const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: touch })
      t.after(() => page.close())
      page.setDefaultTimeout(8000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/preview/')) {
          errors.push(`${response.status()} ${response.url()}`)
        }
      })
      await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`)
      await page.locator('#region option[value="24"]').waitFor({ state: 'attached' })
      assert.equal(await page.locator('#region option').count(), 26)
      assert.equal(await page.getByRole('heading', { name: 'Mundo continuo', exact: true }).count(), 1)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.equal(await page.getByRole('link', { name: /Volver a Orígenes/ }).getAttribute('href'), '../v4/index.html')

      const seed = await page.locator('#seed').inputValue()
      assert.ok(seed)
      const map = page.locator('#map')
      await page.getByRole('button', { name: 'Vista general' }).click()
      const zoom = page.getByRole('button', { name: 'Acercar', exact: true })
      await zoom.click()
      await zoom.click()
      await map.scrollIntoViewIfNeeded()
      const size = await map.boundingBox()
      const world = generate(seed)
      const selected = world.cells.find(cell => cell.viable && cell.score >= 70 && !cell.river &&
        cell.x > 74 && cell.x < 125 && cell.y > 54 && cell.y < 86)
      assert.ok(selected)
      const scale = Math.min(size.width / world.width, size.height / world.height) * 0.95 * 1.35 ** 2
      const x = size.x + size.width / 2 + (selected.x + 0.5 - world.width / 2) * scale
      const y = size.y + size.height / 2 + (selected.y + 0.5 - world.height / 2) * scale
      if (touch) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      assert.equal(await page.locator('#coord-x').inputValue(), String(selected.x + 1))
      assert.equal(await page.locator('#coord-y').inputValue(), String(selected.y + 1))

      const camp = `Pruebas ${width}`
      const campButton = page.locator('#camps').getByRole('button', { name: camp, exact: true })
      await page.locator('#camp-name').fill(camp)
      await page.getByRole('button', { name: 'Fundar campamento' }).click()
      await campButton.waitFor()
      assert.equal(await campButton.getAttribute('data-camp-id'), String(selected.id))
      await page.getByRole('button', { name: /Avanzar turno/ }).click()
      const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
      assert.equal(stored.camps.length, 1)
      assert.equal(stored.camps[0].id, selected.id)
      assert.equal(stored.camps[0].name, camp)
      assert.equal(stored.turn, 2)

      await page.reload()
      await campButton.waitFor()
      assert.equal(await campButton.getAttribute('data-camp-id'), String(selected.id))
      assert.match(await page.locator('#turn-label').innerText(), /2/)
      assert.equal(await page.locator('#seed').inputValue(), seed)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.deepEqual(errors, [])
    })
  }
})
