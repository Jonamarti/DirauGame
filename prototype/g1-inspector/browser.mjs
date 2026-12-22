import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = new URL('../', import.meta.url);
const paths = new Set(['g1-inspector/index.html', 'g1-inspector/ui.mjs', 'g1-lab/example.json', 'g1-lab/lab.js', 'g0-headless/kernel.js']);
const mime = name => name.endsWith('.html') ? 'text/html' : name.endsWith('.json') ? 'application/json' : 'text/javascript';
async function browserRun(width, fn) {
  const server = createServer(async (req, res) => {
    const name = new URL(req.url, 'http://127.0.0.1').pathname.slice(1);
    if (!paths.has(name)) { res.writeHead(404); res.end(); return; }
    try { res.writeHead(200, {'Content-Type': mime(name) + '; charset=utf-8'}); res.end(await readFile(new URL(name, root))); }
    catch { res.destroy(); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true, args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => {
      if (!localStorage.getItem('game-slot')) localStorage.setItem('game-slot', 'keep game state');
      if (!localStorage.getItem('other-app')) localStorage.setItem('other-app', 'keep other app');
      if (!sessionStorage.getItem('other-tab')) sessionStorage.setItem('other-tab', 'keep session');
      window.storageCalls = [];
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function(...args) { window.storageCalls.push(method); return original.apply(this, args); };
      }
      for (const method of ['open', 'deleteDatabase']) {
        const original = IDBFactory.prototype[method];
        IDBFactory.prototype[method] = function(...args) { window.storageCalls.push('idb-' + method); return original.apply(this, args); };
      }
    });
    await page.goto(origin + '/g1-inspector/index.html');
    await page.waitForFunction(() => !document.getElementById('scenario').disabled);
    await fn(page);
    assert.deepEqual(errors, []);
  } finally { try { await browser?.close(); } finally { await new Promise(resolve => server.close(resolve)); } }
}
const text = (page, id) => page.locator('#' + id).textContent();
for (const width of [320, 390]) test(`Chromium ${width}px: manual ticks, reset, no overflow`, async () => {
  await browserRun(width, async page => {
    assert.equal(await text(page, 'tick'), '0 / 3'); assert.equal(await text(page, 'score'), '0');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.locator('#step').tap(); assert.equal(await text(page, 'tick'), '1 / 3'); assert.equal(await text(page, 'score'), '5');
    assert.match(await text(page, 'commands'), /bad.*rejected/); assert.equal(await text(page, 'event-count'), '1');
    await page.locator('#step').tap(); assert.equal(await text(page, 'tick'), '2 / 3'); assert.equal(await text(page, 'score'), '5');
    await page.locator('#step').tap(); assert.equal(await text(page, 'score'), '12'); assert.equal(await text(page, 'checked'), '7');
    assert.equal(await page.locator('#result').getAttribute('data-status'), 'passed'); assert.equal(await page.locator('#step').isDisabled(), true);
    if (process.env.INSPECTOR_SCREENSHOT && width === 390) await page.screenshot({path: process.env.INSPECTOR_SCREENSHOT, fullPage: true});
    await page.locator('#reset').tap(); assert.equal(await text(page, 'tick'), '0 / 3'); assert.equal(await text(page, 'rng'), '42');
    assert.equal(await page.locator('#step').isEnabled(), true); assert.equal(await text(page, 'event-count'), '0');
  });
});
test('variants stop on their actual failure and reset independently', async () => {
  await browserRun(390, async page => {
    await page.locator('#scenario').selectOption('red'); await page.locator('#step').click();
    assert.equal(await page.locator('#result').getAttribute('data-status'), 'assertion_failed');
    assert.match(await text(page, 'result'), /esperado 6, observado 5/); assert.equal(await text(page, 'tick'), '1 / 3');
    assert.equal(await page.locator('#step').isDisabled(), true);
    await page.locator('#scenario').selectOption('missing'); assert.equal(await text(page, 'tick'), '0 / 3');
    await page.locator('#step').click(); assert.equal(await page.locator('#result').getAttribute('data-status'), 'not_exercised');
    await page.locator('#scenario').selectOption('baseline'); await page.locator('#step').focus(); await page.keyboard.press('Enter');
    assert.equal(await text(page, 'tick'), '1 / 3'); assert.equal(await page.locator('#result').getAttribute('data-status'), 'running');
  });
});
test('same origin storage survives scenario changes, reset and reload without writes', async () => {
  await browserRun(320, async page => {
    await page.locator('#scenario').selectOption('red'); await page.locator('#step').click(); await page.locator('#reset').click();
    const state = () => page.evaluate(() => ({ game: localStorage.getItem('game-slot'), other: localStorage.getItem('other-app'), session: sessionStorage.getItem('other-tab'), calls: window.storageCalls }));
    const expected = {game:'keep game state',other:'keep other app',session:'keep session',calls:[]}; assert.deepEqual(await state(), expected);
    await page.reload(); await page.waitForFunction(() => !document.getElementById('scenario').disabled);
    assert.deepEqual(await state(), expected); assert.equal(await page.locator('#scenario').inputValue(), 'baseline');
    assert.equal(await text(page, 'tick'), '0 / 3');
  });
});
