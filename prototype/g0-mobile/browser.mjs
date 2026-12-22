// Integration smoke test only. Emulated touch is not physical mobile evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build, serve } from './serve.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
test('benchmark uses real compiled contract, gzip and touch flow without approving physical evidence', async () => {
  const server = serve(build());
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true, args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width: 390, height: 900 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(origin + '/g0-mobile/index.html');
    await page.waitForFunction(() => !document.getElementById('tap').disabled);
    assert.equal(await page.locator('#tick').textContent(), '0');
    assert.equal(await page.locator('#population').textContent(), '1000');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.locator('#tap').click();
    assert.match(await page.locator('#status').textContent(), /Calentamiento: 0\/5/);
    for (let i = 0; i < 35; i++) {
      await page.locator('#tap').tap();
      if (i < 34) await page.waitForFunction(() => !document.getElementById('tap').disabled && document.getElementById('tick').textContent === '0');
      else await page.waitForFunction(() => document.getElementById('status').textContent.includes('completa'));
    }
    assert.equal(await page.locator('#score').textContent(), '4');
    await page.locator('#export').click();
    const r = JSON.parse(await page.locator('#report').inputValue());
    assert.equal(r.warmups, 5); assert.equal(r.taps.length, 30);
    assert.deepEqual(r.core.byTick.map(x => x.count), [40, 40, 40]);
    assert.equal(r.transfer.valid, true, JSON.stringify(r.transfer.errors));
    assert.equal(r.assessment.eligible, false); assert.equal(r.assessment.complete, false); assert.equal(r.assessment.gateApproved, false);
    assert.deepEqual(errors, []);
  } finally { try { await browser?.close(); } finally { await new Promise(resolve => server.close(resolve)); } }
});
