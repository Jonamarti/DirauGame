import { start, elapse } from './calendar.mjs'
import { planFoundation } from './missions.mjs'
import { research, build, saveGame, enableShifts, foundCamp, setLabor, enableKnowledgeObservations } from './game.mjs'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildPreview } from '../../../ci/preview.mjs'
import { dateLabel } from './civil.mjs'
import {CROP_PROFILE,WILD_PROFILE,selectLabProfile,labSaveKey} from './lab-profile.mjs'
import { SAVE_KEY } from './game.mjs'
import { visibility } from './visibility.mjs'
import { territory } from './territory.mjs'
import { neighbors } from './politics.mjs'
import { generate } from './terrain.mjs'
import {enableRegionalCamp,selectRegionalGroup,ACORN_BATCH} from './regional-food.mjs'
import {UNIT} from './shifts.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const readState = (page,key=SAVE_KEY) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key)
async function completeMission(page,key=SAVE_KEY) {
  assert.ok((await readState(page,key)).missions.length)
  for (let i=0; i<10 && (await readState(page,key)).missions.length; i++) await page.click('#next-milestone')
  assert.equal((await readState(page,key)).missions.length,0)
}
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript', json:'application/json' }

test('Mundo continuo · selección, fundación y recarga del paquete en Chromium', async t => {
  const output = await mkdtemp(join(tmpdir(), 'origins-continuo-'))
  t.after(() => rm(output, { recursive: true, force: true }))
  await buildPreview({ output, unit: 'success', browser: 'success', sha: 'e'.repeat(40) })
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      const file = path.match(/^\/(preview\/(?:continuo\/|v4\/)?[A-Za-z0-9-]+\.(mjs|css|html|json))$/)
      if (!file) throw new Error('Ruta desconocida')
      const data = await readFile(join(process.env.DIRAU_PACKAGE || output, file[1]))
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
  const atlas = generate('dirau-115')
  const found = (game, id) => {
    const next = planFoundation(game, atlas, id)
    return elapse(next, atlas, next.missions[0].complete - next.hour)
  }
  await t.test('Fundición · reservar insumos, recargar y fabricar equipo de bronce', async t => {
    const mine = 4546
    let game = enableShifts(foundCamp(start(atlas.seed),atlas,mine),mine)
    game.tech = ['tools','fire','kilns','copperwork','bronze']
    Object.assign(game.camps[0],{buildings:['workshop'],buildingCells:[mine]})
    game.camps[0].stock.charcoal = 8
    game = setLabor(elapse(game,atlas,48),mine,{mode:'industry'})
    const page = await browser.newPage({viewport:{width:360,height:800},hasTouch:true})
    t.after(() => page.close())
    page.setDefaultTimeout(5000)
    await page.addInitScript(([key,data]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key,data)
    },[SAVE_KEY,saveGame(game)])
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`)
    await page.click('#tab-economy')
    await page.click('#economy-labor summary')
    await page.selectOption('#economy-labor-product','copper')
    await page.click('#economy-labor-craft')
    const batch = (await readState(page)).camps[0]
    assert.equal(batch.stock.ore,game.camps[0].stock.ore-2)
    assert.equal(batch.stock.charcoal,game.camps[0].stock.charcoal-1)
    await page.reload()
    await page.click('#next-milestone')
    assert.equal((await readState(page)).camps[0].stock.copper,batch.stock.copper+1)
    for (const [product, amount] of [['tin',1], ['bronze',4], ['bronzeGear',1]]) {
      await page.click('#tab-economy')
      await page.click('#economy-labor summary')
      await page.selectOption('#economy-labor-product',product)
      assert.doesNotMatch(await page.innerText('#economy-labor-output'),/NaN|undefined/)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),360)
      await page.click('#economy-labor-craft')
      assert.equal((await readState(page)).camps[0].craft?.product,product)
      await page.reload()
      await page.click('#next-milestone')
      assert.equal((await readState(page)).camps[0].stock[product],amount)
    }
    assert.equal((await readState(page)).camps[0].stock.bronze,3)
  })
  const vega = 5157
  let fixture = found(elapse(found(start(atlas.seed), vega), atlas, 48), 4546)
  fixture = elapse(research(fixture, atlas, vega, 'tools', 1), atlas, 48)
  fixture = elapse(build(fixture, atlas, vega, 'woodshed', 1), atlas, 48)
  for (const width of [320, 360, 390, 1280, 375]) {
    await t.test(`taller, salida y retorno a ${width} px`, async t => {
      const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width < 600 })
      t.after(() => page.close())
      page.setDefaultTimeout(5000)
      await page.addInitScript(([key, data]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, data)
      }, [SAVE_KEY, saveGame(fixture)])
      await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`)
      await page.click('#tab-economy')
      await page.click('#economy-labor summary')
      await page.selectOption('#economy-labor-mode', 'industry')
      await page.click('#economy-labor-apply')
      const product = width === 375 ? 'charcoal' : 'boards'
      await page.selectOption('#economy-labor-product', product)
      const craft = page.locator('#economy-labor-craft')
      await craft.click()
      assert.ok((await readState(page)).camps[0].craft)
      await craft.click()
      assert.equal((await readState(page)).camps[0].stock.wood, fixture.camps[0].stock.wood)
      await craft.click()
      await page.selectOption('#economy-labor-mode', 'manual')
      await page.focus('#economy-labor-porters')
      await page.evaluate(() => document.querySelector('#hour-step').click())
      assert.equal(await page.evaluate(() => document.activeElement.id), 'economy-labor-porters')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      await page.reload()
      await page.click('#next-milestone')
      assert.equal((await readState(page)).camps[0].stock[product], product === 'boards' ? 1 : 3)
      await page.click('#tab-economy')
      await page.click(`[data-ledger-good=${product}]`)
      assert.doesNotMatch(await page.innerText('#balances'), /NaN|undefined/)
      await page.selectOption('#route-good', product)
      await page.fill('#route-amount', '1')
      await page.click('.route-submit')
      const hours = 24 - (await readState(page)).hour % 24
      for (let h=0; h<hours; h++) await page.click('#hour-step')
      assert.equal((await readState(page)).shipments[0].people, 1)
      await page.click('[data-route-id]')
      await page.reload()
      await page.click('#next-milestone')
      assert.equal((await readState(page)).camps[1].stock[product], 1)
      assert.equal((await readState(page)).returns[0].people, 1)
      await page.click('#next-milestone')
      assert.deepEqual((await readState(page)).returns, [])
    })
  }

  for (const width of [320, 360, 390, 1280]) {
    await t.test(`paquete a ${width} px`, async t => {
      const touch = width < 600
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
      assert.deepEqual(errors, [])
      assert.equal(await page.getByRole('heading', { name: 'Mundo continuo', exact: true }).count(), 1)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.equal(await page.getByRole('link', { name: /Volver a Orígenes/, includeHidden: true }).getAttribute('href'), '../v4/index.html')

      assert.equal(await page.locator('[role="tabpanel"]:visible').count(), 1)
      assert.ok(await page.locator('#clock').evaluate(el => el.offsetHeight <= 44 && el.scrollWidth <= el.clientWidth))
      assert.equal(await page.locator('#tabs [aria-selected="true"]').innerText(), 'Mapa')
      assert.match(await page.innerText('#welcome'), /primer asentamiento.*50 personas/s)
      await page.selectOption('#opening-profile','')
      assert.match(await page.innerText('#welcome'), /primer asentamiento.*40 personas/s)
      assert.equal(await page.isVisible('#camp-people'), false)
      assert.match(await page.innerText('#locate-origin'), /Ver mi tribu/)
      assert.equal(await page.inputValue('#layer'), 'score')
      assert.match(await page.innerText('#site'), /Parcelas/)
      if (process.env.DIRAU_SHOTS) await page.screenshot({path:'/tmp/dirau-'+width+'.png'})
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
      assert.equal((await readState(page)).camps.length, 0)
      await page.click('#hour-step')
      assert.equal((await readState(page)).hour,1)
      await page.reload()
      assert.match(await page.innerText('#agenda'), /En camino/)
      await page.click('#next-milestone')
      assert.match(await page.innerText('#arrival'), /ha llegado/)
      assert.match(await page.innerText('#agenda'), /Fundación en 36 h/)
      await page.click('#next-milestone')
      assert.match(await page.innerText('#agenda'), /Construyendo el campamento · 24 h/)
      await completeMission(page)
      assert.match(await page.innerText('#arrival'), /Se ha fundado/)
      const founded = await readState(page)
      assert.equal(founded.pace, 2)
      assert.equal(founded.camps[0].population, 40)
      assert.equal(founded.camps[0].capacity, 48)
      assert.equal(await page.locator('#zone-info').getAttribute('data-zone'), '2')
      assert.equal(await page.locator('#show-zones').isChecked(), true)
      await page.click('#tab-economy')
      assert.equal(await page.locator('#map').isVisible(), false)
      await campButton.waitFor()
      assert.match(await page.innerText('[data-family-summary]'), /20 mujeres sin hijos/)
      assert.match(await page.innerText('#camps'), /200 nacimientos al año por cada mil mujeres/)
      const households = page.locator('.household-summary')
      assert.match(await households.innerText(), /10 hogares estimados · Dependientes menores de 16 años · 0 · 0 mayores/)
      assert.match(await households.innerText(), /4 oficios activos · 25 %/)
      assert.equal(await households.locator('meter').evaluateAll(nodes => nodes.reduce((sum,n) => sum+n.value,0)),40)
      assert.equal(await campButton.getAttribute('data-camp-id'), String(selected.id))
      await page.click('#economy-labor summary')
      await page.selectOption('#economy-labor-mode', 'manual')
      await page.fill('#economy-labor-farmers', '41')
      assert.ok(await page.isDisabled('#economy-labor-apply'))
      assert.equal((await readState(page)).camps[0].labor, undefined)
      await page.selectOption('#economy-labor-mode', 'food')
      assert.ok((await page.innerText('#economy-labor-preview')).length > 0)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      await page.click('#economy-labor-apply')
      assert.equal((await readState(page)).camps[0].labor.mode, 'food')
      assert.match(await households.innerText(), /4 oficios activos · 38 %/)
      await page.click('#economy-labor-shifts-activate')
      assert.ok(await page.isDisabled('#economy-labor-shifts-activate'))
      await page.getByRole('button', { name: /Avanzar un día/ }).click()
      const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
      assert.equal(stored.camps.length, 1)
      assert.equal(stored.camps[0].id, selected.id)
      assert.equal(stored.camps[0].name, camp)
      assert.equal(stored.hour, founded.hour + 24)
      assert.ok(stored.camps[0].shift)
      await page.click('#economy-work-report summary')
      assert.equal(await page.locator('[data-work-career]').count(), 9)
      assert.match(await page.innerText('#economy-work-season'), /Invierno|Primavera|Verano|Otoño/)
      assert.match(await page.innerText('#economy-work-limits'), /reserva natural/)
      await page.selectOption('#economy-labor-mode', 'wood')
      await page.click('#economy-work-preview summary')
      assert.ok(await page.locator('[data-work-proposal="loggers"]').isVisible())
      assert.equal((await readState(page)).camps[0].labor.mode, 'food')
      assert.match(await households.innerText(), /4 oficios activos · 38 %/)
      assert.equal(await page.innerText('#economy-labor-shifts-hours'), (stored.hour % 24) + ' de 24 h')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)

      await page.reload()
      await campButton.waitFor()
      assert.match(await page.innerText('[data-family-summary]'), /20 mujeres sin hijos/)
      assert.match(await page.innerText('#camps'), /200 nacimientos al año por cada mil mujeres/)
      assert.equal((await readState(page)).camps[0].labor.mode, 'food')
      assert.match(await households.innerText(), /4 oficios activos · 38 %/)
      assert.equal(await campButton.getAttribute('data-camp-id'), String(selected.id))
      assert.equal(await page.locator('#turn-label').textContent(),dateLabel(stored.hour))
      assert.equal(await page.locator('#seed').inputValue(), seed)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      await campButton.click()
      await map.waitFor()
      const claims = territory(stored, world, neighbors(stored, world))
      const sight = visibility(stored, world)
      const influence = claims.zones.findIndex((zone,id) => zone === 1 && claims.owners[id] === selected.id && sight[id])
      assert.ok(influence >= 0)
      if (touch) await page.click('#map-extra summary')
      await page.fill('#coord-x', String(world.cells[influence].x + 1))
      await page.fill('#coord-y', String(world.cells[influence].y + 1))
      await page.click('#coordinates-form button')
      assert.match(await page.locator('#zone-info').textContent(), /Sin control civil|Sin visión actual/)
      await page.uncheck('#show-zones')
      await page.check('#show-zones')
      await page.locator('#tab-territory').press('ArrowRight')
      assert.equal(await page.locator('#tab-economy').getAttribute('aria-selected'), 'true')
      await page.locator('#tab-economy').press('End')
      assert.equal(await page.locator('#journal').isVisible(), true)
      assert.equal(await page.locator('[role="tabpanel"]:visible').count(), 1)
      assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY), stored)
      await page.click('#tab-territory')
      const target = world.cells.find(cell => !sight[cell.id] && cell.region >= 0 &&
        Math.hypot(cell.x-selected.x,cell.y-selected.y) < 24)
      assert.ok(target)
      await page.fill('#coord-x', String(target.x + 1))
      await page.fill('#coord-y', String(target.y + 1))
      await page.click('#coordinates-form button')
      assert.match(await page.innerText('#site'), /Sin explorar/)
      assert.equal(await page.isVisible('#site-extra'),false)
      assert.equal(await page.inputValue('#scout-radius'), '7')
      const standard = await page.innerText('#scout-cost')
      await page.selectOption('#scout-radius', '12')
      assert.notEqual(await page.innerText('#scout-cost'), standard)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      await page.click('#scout')
      assert.equal((await readState(page)).missions[0].radius, 12)
      await page.reload()
      assert.match(await page.innerText('#agenda'), /Radio 12/)
      await completeMission(page)
      await page.reload()
      assert.ok((await readState(page)).seen.includes(target.id))
      assert.deepEqual(errors, [])
    })
  }

  await t.test('perfil nuevo de 50 · fundación, recarga y observación', async t => {
    const page=await browser.newPage({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>page.close());
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.equal(await page.inputValue('#opening-profile'),'50-v1');
    assert.match(await page.innerText('#welcome'),/50 personas/);
    await page.click('#map-extra summary');
    await page.fill('#coord-x','82');
    await page.fill('#coord-y','9');
    await page.click('#coordinates-form button');
    await page.click('#found-camp');
    assert.equal((await readState(page)).missions[0].people,50);
    await page.reload();
    await completeMission(page);
    const g=await readState(page);
    assert.equal(g.openingProfile,'50-v1');
    assert.equal(g.camps[0].population,50);
    assert.equal(g.camps[0].capacity,64);
    assert.equal(g.camps[0].children.length,6);
    await page.reload();
    assert.deepEqual(await readState(page),g);
    await page.click('#tab-economy');
    await page.click('#economy-labor summary');
    await page.click('#economy-labor-shifts-activate');
    if((await readState(page)).camps[0].shiftsPending)await page.click('#turn');
    await page.click('#plan-heading');
    await page.click('#plan-discovery-enable');
    await page.selectOption('#economy-labor-mode','food');
    await page.click('#economy-labor-apply');
    await page.click('#turn');
    await page.click('#turn');
    assert.ok((await readState(page)).camps[0].knowledgeObservation.state.ideas.includes('plantGrowth'));
    await page.selectOption('#plan-idea-people','2');
    await page.click('[data-idea="plantGrowth"]');
    const before=await readState(page);
    assert.equal(before.study.kind,'idea');
    assert.equal(before.study.due-before.hour,4);
    await page.reload();
    await page.click('#next-milestone');
    const after=await readState(page);
    assert.equal(after.study,null);
    assert.deepEqual(after.camps[0].knowledgeObservation.state.known,['plantGrowth']);
    await page.click('#tab-economy');
    if(!await page.locator('#research-plan').evaluate(el=>el.open))await page.click('#plan-heading');
    assert.match(await page.innerText('#plan-crop-conditions'),/Primavera 110 %/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  });

  await t.test('dos asentamientos refuerzan el corredor de Valle', async t => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    t.after(() => page.close())
    page.setDefaultTimeout(8000)
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`)
    const visit = async (x, y) => {
      await page.fill('#coord-x', String(x))
      await page.fill('#coord-y', String(y))
      await page.click('#coordinates-form button')
    }
    await page.selectOption('#opening-profile','')
    await visit(88, 63)
    await page.click('#found-camp')
    await completeMission(page)
    await visit(85, 55)
    assert.match(await page.innerText('#zone-info'), /Sin control civil/)
    await page.click('#turn')
    await page.click('#turn')
    await visit(80, 54)
    assert.equal(await page.inputValue('#camp-people'), '10')
    await page.selectOption('#camp-people','12')
    await page.click('#found-camp')
    assert.equal((await readState(page)).missions[0].people,12)
    await page.reload()
    await completeMission(page)
    assert.equal((await readState(page)).camps[1].population,12)
    await visit(85, 55)
    assert.match(await page.innerText('#zone-info'), /Control de .*Refuerzo entre asentamientos/)
  })

  await t.test('campaña · investigación, vivienda, comercio, guerra, paz y archivo', async t => {
    const page = await browser.newPage({ viewport: { width: 390, height: 830 }, hasTouch: true })
    t.after(() => page.close())
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const snapshot = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
    const click = selector => page.locator(selector).click()
    const housing = page.locator('[data-option="housing"]')
    async function waitForHousingSupplies() {
      for (let day = 0; day < 8 && !await housing.isEnabled(); day++) await click('#turn')
      assert.ok(await housing.isEnabled(), await page.innerText('#construction'))
    }
    await page.addInitScript(() => {
      const { fillText } = CanvasRenderingContext2D.prototype
      CanvasRenderingContext2D.prototype.fillText = function (text, ...coordinates) {
        if (this.canvas.id === 'map' && text === 'Combate') this.canvas.dataset.battleDrawn = 'true'
        return fillText.call(this, text, ...coordinates)
      }
    })
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`)
    await page.selectOption('#opening-profile','')
    await click('#map-extra summary')
    await page.fill('#coord-x', '158')
    await page.fill('#coord-y', '26')
    await click('#coordinates-form button')
    await page.fill('#camp-name', 'Vega')
    await click('#found-camp')
    await completeMission(page)
    await click('#tab-economy')
    await click('[data-ledger-good="wood"]')
    assert.match(await page.innerText('#economy-detail'),/Madera/)
    assert.match(await page.innerText('#economy-detail'), /Vega.*\+6/s)
    await click('#tab-construction')
    assert.equal(await page.locator('[data-option="field"]').count(), 0)
    await click('#tab-science')
    assert.equal(await page.locator('[data-study-picker] option').count(), 35)
    await page.selectOption('[data-study-picker]', 'bronzeForge')
    assert.equal(await page.getAttribute('[data-tech-node="bronzeForge"]', 'aria-pressed'), 'true')
    assert.ok(await page.isVisible('[data-tech-node="bronzeMould"]'))
    assert.ok(await page.isVisible('[data-tech-node="bronzeTools"]'))
    assert.match(await page.innerText('.tech-detail'), /Experiencia local · 0 jornadas de investigación/)
    await click('[data-tech-node="bronzeTools"]')
    assert.equal(await page.inputValue('[data-study-picker]'), 'bronzeTools')
    assert.ok(await page.isVisible('[data-tech-node="iron"]'))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),390)
    await page.selectOption('[data-study-picker]', 'tools')
    await click('[data-option="tools"]')
    await click('#turn')
    await page.reload()
    assert.equal((await snapshot()).study.remaining, 89)
    await page.selectOption('#pace','skip-days')
    assert.equal((await snapshot()).study.remaining, 59)
    await click('#next-milestone')
    assert.deepEqual((await snapshot()).tech, ['tools'])
    assert.match(await page.innerText('#arrival'), /Descubrimiento · Herramientas/)
    assert.match(await page.innerText('.tech-detail'), /Experiencia local · 90 jornadas de investigación/)
    await click('#tab-construction')
    await waitForHousingSupplies()
    const home = (await snapshot()).camps[0].id
    const parcel = await page.locator('[data-development-site="housing"] option').evaluateAll(
      (options, center) => options.find(o => o.value && Number(o.value) !== center)?.value, home)
    assert.ok(parcel)
    await page.selectOption('[data-development-site="housing"]', parcel)
    await housing.click()
    const started = (await snapshot()).camps[0]
    assert.equal(started.construction.remaining, 2)
    assert.equal(started.construction.cellId, Number(parcel))
    assert.equal(started.capacity, 48)
    await click('#turn')
    await page.reload()
    const unfinished = (await snapshot()).camps[0]
    assert.equal(unfinished.construction.remaining, 1)
    assert.equal(unfinished.capacity, 48)
    assert.equal(unfinished.population, 40)
    await click('#next-milestone')
    const finished = (await snapshot()).camps[0]
    assert.equal(finished.capacity, 64)
    assert.match(await page.innerText('#arrival'), /Obra terminada/)
    assert.ok(finished.buildings.includes('housing'))
    assert.equal(finished.buildingCells[0], Number(parcel))
    assert.equal(finished.population, 41)
    assert.equal(finished.children.length, 1)
    await click('#turn')
    assert.equal((await snapshot()).camps[0].population, 41)
    await click('#tab-economy')
    assert.match(await page.innerText('#camps'), /Próximo nacimiento/)
    assert.match(await page.innerText('.household-summary'), /11 hogares estimados · Dependientes menores de 16 años · 1/)
    assert.match(await page.innerText('[data-family-summary]'), /19 mujeres sin hijos · 1 mujer con 1 hijo/)
    await click('[data-moderation]')
    assert.equal((await snapshot()).camps[0].familyModeration,true)
    await click('[data-aid]')
    assert.equal((await snapshot()).camps[0].familyAid,true)
    await click('#tab-construction')
    await waitForHousingSupplies()
    await housing.click()
    await click('#next-milestone')
    await page.reload()
    assert.equal((await snapshot()).camps[0].capacity, 80)
    assert.match(await page.innerText('#construction'), /Suelo compartido/)
    await click(`.districts button[data-district="${parcel}"]`)
    assert.ok(await page.isVisible('#map'))
    if (process.env.DIRAU_SHOTS) await page.screenshot({path:'/tmp/dirau-district.png'})
    assert.equal(await page.isVisible('#opening-profile'),false)
    await click('#map-extra summary')
    await page.fill('#coord-x', '158')
    await page.fill('#coord-y', '28')
    await click('#coordinates-form button')
    assert.match(await page.innerText('#zone-info'), /Control de /)
    assert.doesNotMatch(await page.innerText('#zone-info'), /Vega/)
    await click('#tab-relations')
    await page.selectOption('#neighbor', '5557')
    await click('[data-action="explore"]')
    await completeMission(page)
    await click('[data-action="trade"]')
    await completeMission(page)
    assert.equal((await snapshot()).politics[5557].trust, 1)
    await click('#turn')
    await click('#tab-war')
    await page.selectOption('#watch','2')
    assert.equal((await snapshot()).camps[0].watch,2)
    await page.selectOption('#watch','0')
    const neutral = await snapshot()
    assert.ok(await page.locator('[data-action="attack"]').isEnabled())
    assert.ok(neutral.camps[0].aidHistory.includes('1'))
    await click('[data-action="declare"]')
    await click('#approve button[value="cancel"]')
    assert.deepEqual(await snapshot(), neutral)
    await click('[data-action="attack"]')
    assert.match(await page.innerText('#approve-info'),/iniciará una guerra/)
    await click('#approve button[value="yes"]')
    assert.equal((await snapshot()).politics[5557].stance, 'neutral')
    assert.match(await page.innerText('#agenda'), /Llegada en \d+ h/)
    assert.equal(await page.locator('[data-retreat]').count(), 0)
    await click('#next-milestone')
    const entered = await snapshot()
    assert.equal(entered.missions[0].stage, 'battle')
    assert.equal(entered.missions[0].battle.round, 0)
    assert.equal(entered.politics[5557].stance, 'war')
    assert.match(await page.innerText('#agenda'), /Próxima ronda en 6 h/)
    assert.match(await page.innerText('#agenda'), /Fuerza propia.*Guardia rival/s)
    assert.match(await page.innerText('#arrival'), /Comienza el combate/)
    await click('[data-raid]')
    assert.ok(await page.isVisible('#map'))
    await page.locator('#map[data-battle-drawn="true"]').waitFor()
    await page.reload()
    assert.deepEqual(await snapshot(), entered)
    assert.ok(await page.locator('[data-retreat]').isVisible())
    await click('#hour-step')
    assert.match(await page.innerText('#agenda'), /Próxima ronda en 5 h/)
    assert.equal((await snapshot()).missions[0].battle.round, 0)
    await click('[data-charge]')
    assert.match(await page.innerText('#approve-info'), /moral/)
    await click('#approve button[value="yes"]')
    assert.equal((await snapshot()).missions[0].battle.chargeRound, 1)
    assert.equal(await page.locator('[data-charge]').count(), 0)
    await click('#next-milestone')
    assert.match(await page.innerText('#agenda'), /Rondas completadas 1/)
    await click('#tab-war')
    await completeMission(page)
    assert.match(await page.innerText('#arrival'), /incursión/)
    await page.locator('#contact .notice strong').filter({ hasText: 'En guerra' }).waitFor()
    assert.equal((await snapshot()).politics[5557].stance, 'war')
    if (await page.locator('[data-action="defend"]').isDisabled()) {
      assert.match(await page.innerText('#contact'),/movilización este día/)
      await click('#turn')
    }
    await click('[data-action="defend"]')
    await completeMission(page)
    await click('[data-action="peace"]')
    await completeMission(page)
    const peaceful = await snapshot()
    assert.equal(peaceful.politics[5557].stance, 'truce')
    await click('#manage')
    const [download] = await Promise.all([page.waitForEvent('download'), click('#download')])
    await click('#settings button[value="close"]')
    await click('#turn')
    await click('#manage')
    await page.setInputFiles('#snapshot', await download.path())
    await click('#approve button[value="yes"]')
    assert.deepEqual(await snapshot(), peaceful)
    await click('#manage')
    await page.setInputFiles('#snapshot', {
      name: 'combate.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(entered)),
    })
    await click('#approve button[value="yes"]')
    await click('[data-retreat]')
    const withdrawn = await snapshot()
    assert.equal(withdrawn.hour, entered.hour)
    assert.equal(withdrawn.missions[0].stage, 'return')
    assert.equal(withdrawn.missions[0].people, entered.missions[0].people)
    assert.equal(withdrawn.politics[5557].stance, 'war')
    assert.match(withdrawn.politics[5557].lastRaid.message, /se retiró por orden/)
    assert.match(await page.innerText('#agenda'), /Regreso en \d+ h/)
    assert.equal(await page.locator('[data-retreat]').count(), 0)
    await completeMission(page)
    assert.deepEqual((await snapshot()).politics[5557].lastRaid, withdrawn.politics[5557].lastRaid)
    const equipped = structuredClone(neutral)
    equipped.tech.push('copperwork')
    equipped.camps[0].stock.copper = 1
    await click('#manage')
    await page.setInputFiles('#snapshot', {
      name:'equipo.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(equipped)),
    })
    await click('#approve button[value="yes"]')
    await click('#tab-war')
    await page.selectOption('#neighbor', '5557')
    await click('[data-copper-kit]')
    assert.match(await page.innerText('#approve-info'), /1 cobre/)
    await click('#approve button[value="yes"]')
    assert.equal((await snapshot()).camps[0].stock.copper, 0)
    assert.equal((await snapshot()).missions[0].cargo.copper, 1)
    await click('#next-milestone')
    assert.equal((await snapshot()).missions[0].battle.preparation, 2)
    await click('#tab-economy')
    await click('#plan-heading')
    await page.selectOption('#plan-sector','military')
    await click('#plan-save')
    assert.equal((await snapshot()).researchPlan.sector,'military')
    await page.reload()
    assert.equal((await snapshot()).researchPlan.sector,'military')
    await click('#tab-economy')
    await click('#plan-heading')
    await click('#plan-stop')
    assert.equal((await snapshot()).researchPlan,undefined)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    assert.deepEqual(errors, [])
  })
  await t.test('dos pestañas compartidas no pueden sobrescribir un turno nuevo', async t => {
    const context = await browser.newContext({ viewport: { width: 390, height: 830 }, hasTouch: true });
    t.after(() => context.close());
    const a=await context.newPage(), b=await context.newPage();
    const url=`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`;
    await a.goto(url);
    await a.locator('#region option[value="24"]').waitFor({state:'attached'});
    await a.locator('#camp-name').fill('Vega de prueba');
    await a.locator('#found-camp').click();
    await completeMission(a);
    const base=await readState(a);
    const read=page=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
    assert.equal(JSON.parse(await read(a)).turn,base.turn);
    await b.goto(url);
    await b.locator('#region option[value="24"]').waitFor({state:'attached'});
    await b.bringToFront();
    await a.bringToFront();
    await a.locator('#turn').click();
    await a.locator('#turn').click();
    const newer=await read(a);
    assert.equal(JSON.parse(newer).turn,base.turn+2);
    await b.bringToFront();
    await b.locator('#turn').click();
    assert.equal(await read(b),newer,'Una pestaña desactualizada no debe reemplazar los bytes nuevos');
    assert.match(await b.locator('#save-status').innerText(),/otra pestaña|recarga/i);
    assert.equal(await b.locator('#turn-label').textContent(),dateLabel(base.hour+0));
    await b.locator('#manage').click();
    const [download]=await Promise.all([b.waitForEvent('download'),b.locator('#download').click()]);
    const oldExport=await readFile(await download.path(),'utf8');
    assert.equal(JSON.parse(oldExport).turn,base.turn,'La pestaña bloqueada conserva su copia para exportar');
    await b.setInputFiles('#snapshot', await download.path());
    await b.locator('#approve button[value="yes"]').click();
    assert.equal(await read(b),newer,'Importar en una pestaña obsoleta no debe pisar el guardado');
    await a.close();
    await b.reload();
    await b.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.equal(await b.locator('#turn-label').textContent(),dateLabel(base.hour+48));
    await b.locator('#turn').click();
    assert.equal(JSON.parse(await read(b)).turn,base.turn+3);
    await b.locator('#manage').click();
    await b.setInputFiles('#snapshot',await download.path());
    await b.locator('#approve button[value="yes"]').click();
    assert.equal(await read(b),oldExport,'La importación confirmada por el propietario puede retroceder de turno');
    const c=await context.newPage();
    await c.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
    await c.goto(url);
    await c.locator('#region option[value="24"]').waitFor({state:'attached'});
    await c.locator('#turn').click();
    assert.equal(await read(c),oldExport,'Sin bloqueo nativo: no se escribe el guardado');
    assert.match(await c.locator('#save-status').innerText(),/no disponible/);
    await c.locator('#manage').click();
    const [fallback]=await Promise.all([c.waitForEvent('download'),c.locator('#download').click()]);
    assert.equal(await readFile(await fallback.path(),'utf8'),oldExport);
  });

  await t.test('recupera expedición anterior a la actualización desde el mismo guardado local', async t => {
    const old = JSON.parse(await readFile(new URL('./legacy-foundation.fixture.json', import.meta.url), 'utf8')).snapshots[1];
    const bytes=JSON.stringify(old);
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());
    const page=await context.newPage();
    await page.addInitScript(({key,bytes})=>{
      if(localStorage.getItem(key)===null) localStorage.setItem(key,bytes);
    },{key:SAVE_KEY,bytes});
    const url=`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`;
    await page.goto(url);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    await page.locator('#save-status').getByText('Guardado en este navegador').waitFor({state:'attached'});
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),bytes);
    assert.equal(await page.locator('#turn-label').textContent(),dateLabel(old.hour));
    assert.match(await page.innerText('#agenda'),/En camino/);
    await page.click('#next-milestone');
    const landed=await readState(page);
    assert.equal(landed.missions[0].stage,'survey');
    assert.deepEqual(landed.missions[0].path,old.missions[0].path);
    await page.reload();
    await page.locator('#save-status').getByText('Guardado en este navegador').waitFor({state:'attached'});
    assert.deepEqual(await readState(page),landed);
    await completeMission(page);
    const finished=await readState(page);
    assert.equal(finished.camps[0].id,old.missions[0].to);
    assert.equal(finished.camps[0].population,24);
  });


  await t.test('laboratorio: dos perfiles y campaña normal conservan guardados independientes',async t=>{
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());
    const url=`http://127.0.0.1:${server.address().port}/preview/continuo/index.html`;
    const normal=await context.newPage();await normal.goto(url);
    await normal.locator('#region option[value="24"]').waitFor({state:'attached'});
    await normal.locator('#found-camp').click();await completeMission(normal);
    const bytes=await normal.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
    const lab=await context.newPage();await lab.goto(url+'?lab=soil-05');
    await lab.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.match(await lab.innerText('#lab-mode'),/5 %/);
    const labKey=SAVE_KEY+':lab:soil-05';
    await lab.locator('#found-camp').click();await completeMission(lab,labKey);
    const raw=await lab.evaluate(key=>localStorage.getItem(key),labKey);
    assert.equal(JSON.parse(raw).labProfile,'soil-05');
    const next=await context.newPage();await next.goto(url+'?lab=soil-20');
    await next.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.match(await next.innerText('#lab-mode'),/20 %/);
    await next.locator('#found-camp').click();await completeMission(next,SAVE_KEY+':lab:soil-20');
    assert.equal(JSON.parse(await next.evaluate(key=>localStorage.getItem(key),SAVE_KEY+':lab:soil-20')).labProfile,'soil-20');
    assert.equal(await next.evaluate(key=>localStorage.getItem(key),SAVE_KEY),bytes);
    assert.equal(await next.evaluate(key=>localStorage.getItem(key),labKey),raw);
    await lab.reload(); await lab.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.equal(await lab.evaluate(key=>localStorage.getItem(key),labKey),raw);
  });

  await t.test('laboratorio de cultivos: parcela física, siembra, persistencia y perfil aislado',async t=>{
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());
    const id=1681;
    let seed=selectLabProfile(start(atlas.seed,0,2,'50-v1'),CROP_PROFILE);
    seed=found(seed,id);seed=enableShifts(seed,id);
    if(seed.camps[0].shiftsPending)seed=elapse(seed,atlas,24-seed.hour%24);
    seed={...seed,tech:['tools','sowing'],camps:[{...seed.camps[0],stock:{...seed.camps[0].stock,food:10000,wood:1000}}]};
    seed=build(seed,atlas,id,'field',2);
    while(seed.camps[0].construction)seed=elapse(seed,atlas,24);
    while(seed.hour<59*24)seed=elapse(seed,atlas,Math.min(59*24-seed.hour,24*365));
    const key=labSaveKey(SAVE_KEY,CROP_PROFILE),bytes=saveGame(seed);
    const page=await context.newPage();
    await page.addInitScript(({key,bytes})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,bytes);},{key,bytes});
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html?lab=crop-01`);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.match(await page.innerText('#lab-mode'),/Cultivo y cosecha/);
    await page.getByRole('tab',{name:'Economía'}).click();
    await page.locator('[data-crop-enable]').click();
    const prepared=await readState(page,key);
    assert.equal(prepared.camps[0].cropTrial.seeds,2);
    await page.locator('[data-crop-sow]').click();
    const planted=await readState(page,key);
    assert.equal(planted.camps[0].cropTrial.phase,'sowing');
    assert.equal(planted.camps[0].cropTrial.seeds,0);
    assert.equal(planted.camps[0].stock.food,prepared.camps[0].stock.food);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
    await page.reload();await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.deepEqual(await readState(page,key),planted);
  });

  await t.test('laboratorio silvestre: fuente seleccionada, hábitat y guardados separados',async t=>{
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());
    const id=1681;
    let seed=selectLabProfile(start(atlas.seed,0,2,'50-v1'),WILD_PROFILE);
    seed=found(seed,id);seed=enableShifts(seed,id);
    if(seed.camps[0].shiftsPending)seed=elapse(seed,atlas,24-seed.hour%24);
    const key=labSaveKey(SAVE_KEY,WILD_PROFILE),bytes=saveGame(seed);
    const page=await context.newPage();
    await page.addInitScript(({key,bytes})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,bytes);},{key,bytes});
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html?lab=wild-01`);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.match(await page.innerText('#lab-mode'),/Fuentes silvestres/);
    await page.getByRole('tab',{name:'Economía'}).click();
    assert.equal(await page.locator('[data-wild-source="fish"]').isDisabled(),true);
    await page.locator('[data-wild-source="game"]').click();
    const chosen=await readState(page,key);
    assert.equal(chosen.camps[0].wildSource,'game');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),labSaveKey(SAVE_KEY,CROP_PROFILE)),null);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
    await page.reload();await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.deepEqual(await readState(page,key),chosen);
  });


  await t.test('laboratorio regional en el mismo panel: estuario, interior y recarga',async t=>{
    const id=4560, key=labSaveKey(SAVE_KEY,WILD_PROFILE);
    let seed=found(selectLabProfile(start(atlas.seed,0,2,'50-v1'),WILD_PROFILE),id);
    seed={...seed,camps:[{...seed.camps[0],stock:{...seed.camps[0].stock,food:10000,wood:1000}}]};
    seed=setLabor(seed,id,{mode:'food'});
    seed=elapse(seed,atlas,24*(31+28+31)-seed.hour);
    for(const variant of ['coast','inland']){
      const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
      t.after(()=>context.close());
      const page=await context.newPage(); const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await page.addInitScript(({key,bytes})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,bytes);},{key,bytes:saveGame(seed)});
      await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html?lab=wild-01`);
      await page.locator('#region option[value="24"]').waitFor({state:'attached'});
      await page.getByRole('tab',{name:'Economía'}).click();
      await page.locator(`[data-regional-scenario="${variant}"]`).click();
      assert.match(await page.innerText('#wild-camps'),/Catálogo regional/);
      assert.equal(await page.locator('[data-regional-group="estuaryOyster"]').count(),variant==='coast'?1:0);
      await page.click('#economy-labor summary');
      await page.click('#economy-labor-shifts-activate');
      if((await readState(page,key)).camps[0].shiftsPending)await page.click('#turn');
      const selected=variant==='coast'?'estuaryOyster':'genericFish';
      await page.locator(`[data-regional-group="${selected}"]`).click();
      const saved=await readState(page,key);
      assert.equal(saved.camps[0].regionalConfig.group,selected);
      await page.click('#turn');
      const closed=await readState(page,key);
      assert.ok(closed.ledger.some(r=>r.kind==='production'&&r.regionalGroups?.[selected]>0));
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
      await page.reload();await page.locator('#region option[value="24"]').waitFor({state:'attached'});
      assert.deepEqual(await readState(page,key),closed);
      assert.deepEqual(errors,[]);
      await context.close();
    }
  });

  await t.test('laboratorio regional sin conocimiento: exploración y recarga',async t=>{
    const id=4560,key=labSaveKey(SAVE_KEY,WILD_PROFILE);
    let seed=found(selectLabProfile(start(atlas.seed,0,2,'50-v1'),WILD_PROFILE),id);
    seed={...seed,camps:[{...seed.camps[0],stock:{...seed.camps[0].stock,food:10000,wood:1000}}]};
    seed=setLabor(seed,id,{mode:'food'});
    seed=elapse(seed,atlas,24*(31+28+31)-seed.hour);
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(({key,bytes})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,bytes);},{key,bytes:saveGame(seed)});
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html?lab=wild-01`);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    await page.getByRole('tab',{name:'Economía'}).click();
    await page.locator('[data-regional-scenario="coast-unknown"]').click();
    assert.equal(await page.locator('[data-regional-group]').count(),0);
    await page.click('#economy-labor summary');
    await page.click('#economy-labor-shifts-activate');
    if((await readState(page,key)).camps[0].shiftsPending)await page.click('#turn');
    await page.locator('[data-regional-survey]').click();
    await page.click('#turn');
    const state=await readState(page,key);
    assert.deepEqual(state.camps[0].regionalConfig.known,['estuaryOyster']);
    assert.equal(state.camps[0].regionalConfig.group,null);
    assert.equal(await page.locator('[data-regional-group="estuaryOyster"]').count(),1);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
    await page.reload();await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.deepEqual(await readState(page,key),state);
    assert.deepEqual(errors,[]);
  });

  await t.test('laboratorio regional: estudio y tratamiento de bellotas en el panel existente',async t=>{
    const id=4560,cell=atlas.cells[id],key=labSaveKey(SAVE_KEY,WILD_PROFILE);
    let seed=found(selectLabProfile(start(atlas.seed,0,2,'50-v1'),WILD_PROFILE),id);
    seed=enableRegionalCamp(seed,cell,['hazelPatch','pomePatch','oakPatch','estuaryBedAccess'],['acorn']);
    seed=enableShifts(seed,id);if(seed.camps[0].shiftsPending)seed=elapse(seed,atlas,24-seed.hour%24);
    seed={...seed,tech:['tools'],camps:[{...seed.camps[0],stock:{...seed.camps[0].stock,food:10000,wood:1000}}]};
    seed=setLabor(seed,id,{mode:'manual',gatherers:8,farmers:36,loggers:0,miners:0});
    const fall=24*(31+28+31+30+31+30+31+31);
    while(seed.hour<fall)seed=elapse(seed,atlas,Math.min(fall-seed.hour,24*90));
    seed=enableKnowledgeObservations(seed,id);seed=selectRegionalGroup(seed,cell,'acorn');
    seed=elapse(seed,atlas,24);
    assert.ok(seed.camps[0].regionalTrial.pendingAcorns>=ACORN_BATCH.raw);
    assert.ok(seed.camps[0].knowledgeObservation.state.ideas.includes('acornProcessing'));
    const context=await browser.newContext({viewport:{width:390,height:830},hasTouch:true});
    t.after(()=>context.close());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(({key,bytes})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,bytes);},{key,bytes:saveGame(seed)});
    await page.goto(`http://127.0.0.1:${server.address().port}/preview/continuo/index.html?lab=wild-01`);
    await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    await page.click('#tab-economy');
    assert.equal(await page.locator('[data-regional-process]').count(),0);
    if(!await page.locator('#research-plan').evaluate(el=>el.open))await page.click('#plan-heading');
    await page.selectOption('#plan-idea-people','2');
    await page.click('[data-idea="acornProcessing"]');
    const study=await readState(page,key);assert.equal(study.study.key,'acornProcessing');
    await page.click('#next-milestone');
    const learned=await readState(page,key);assert.equal(learned.study,null);
    assert.ok(learned.camps[0].knowledgeObservation.state.known.includes('acornProcessing'));
    const button=page.locator('[data-regional-process]');await button.click();
    const reserved=await readState(page,key);assert.equal(reserved.camps[0].regionalTrial.pendingAcorns,learned.camps[0].regionalTrial.pendingAcorns-ACORN_BATCH.raw);
    assert.equal(reserved.camps[0].stock.food,learned.camps[0].stock.food);
    assert.equal(await button.isDisabled(),true);
    assert.equal(await page.locator('[data-regional-group="acorn"]').isDisabled(),true);
    await page.reload();await page.locator('#region option[value="24"]').waitFor({state:'attached'});
    assert.deepEqual(await readState(page,key),reserved);
    await page.click('#tab-economy');
    for(let i=0;i<8&&(await readState(page,key)).camps[0].regionalTrial.processing.active;i++)await page.click('#hour-step');
    const advanced=await readState(page,key);
    assert.equal(advanced.camps[0].regionalTrial.processing.active,null);
    assert.equal(advanced.camps[0].regionalTrial.processing.output,UNIT);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY),null);
    assert.deepEqual(errors,[]);
  });

})
