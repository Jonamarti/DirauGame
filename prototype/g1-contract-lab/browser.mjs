import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, step, save, load } from '../g1-contract/contract.js';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../',import.meta.url);
const source=JSON.parse(await readFile(new URL('./example.json',import.meta.url),'utf8'));
const initial=begin(JSON.stringify(source.scenario));
const saved=save(step(initial));
const allowed=new Set(['g1-contract-lab/playback.mjs','g1-contract-lab/index.html','g1-contract-lab/ui.mjs','g1-contract-lab/example.json','g1-contract-lab/lab.js','g1-contract/contract.js','g1-clock/clock.js','g1-state/snapshot.js','g1-rng/rng.js']);
async function run(width,fn){
  const server=createServer(async(req,res)=>{const name=new URL(req.url,'http://127.0.0.1').pathname.slice(1);if(!allowed.has(name)){res.writeHead(404);res.end();return;}try{const data=await readFile(new URL(name,root));res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.json')?'application/json':'text/javascript; charset=utf-8'});res.end(data);}catch{res.writeHead(404);res.end();}});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  let browser;const origin='http://127.0.0.1:'+server.address().port;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width,height:900},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.addInitScript(slot=>{
      if(!sessionStorage.getItem('seeded')){
        localStorage.setItem('game-slot',slot);
        localStorage.setItem('unrelated','untouched');
        sessionStorage.setItem('seeded','1');
      }
      window.writes=[];for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){window.writes.push(method);return original.apply(this,args);};}for(const method of ['open','deleteDatabase']){const original=IDBFactory.prototype[method];IDBFactory.prototype[method]=function(...args){window.writes.push('idb-'+method);return original.apply(this,args);};}},saved);
    await page.goto(origin+'/g1-contract-lab/index.html',{timeout:10000});await page.waitForFunction(()=>!document.getElementById('scenario').disabled,{},{timeout:10000});
    await fn(page);assert.deepEqual(errors,[]);
    const state=await page.evaluate(()=>({
      game:localStorage.getItem('game-slot'),other:localStorage.getItem('unrelated'),writes:window.writes
    }));
    assert.deepEqual(state,{game:saved,other:'untouched',writes:[]});
    assert.equal(save(step(load(state.game))),save(step(step(initial))));

  }finally{try{await browser?.close();}finally{await new Promise(resolve=>server.close(resolve));}}
}
const text=(p,id)=>p.locator('#'+id).textContent();
for(const width of [320,390])test('manual advance and checkpoint '+width+'px',()=>run(width,async p=>{
  assert.equal(await text(p,'tick'),'0 / 3');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  await p.locator('#checkpoint').tap();const initial=await p.locator('#exchange').inputValue();assert.equal(JSON.parse(initial).checkpoint.session.pending.length,5);
  await p.locator('#step').tap();assert.equal(await text(p,'score'),'4');assert.match(await text(p,'receipts'),/denied.*authority/);
  await p.locator('#step').tap();assert.equal(await text(p,'date'),'2026-02-07');assert.equal(await text(p,'draws'),'1');assert.match(await text(p,'closed'),/2026-01/);
  await p.locator('#restore').tap();assert.equal(await text(p,'tick'),'0 / 3');
  for(let i=0;i<3;i++)await p.locator('#step').tap();assert.equal(await text(p,'score'),'11');assert.equal(await text(p,'checked'),'18');assert.ok(await p.locator('#step').isDisabled());
  await p.locator('#report').tap();assert.equal(JSON.parse(await p.locator('#exchange').inputValue()).result.status,'passed');
  if(process.env.INSPECTOR_SCREENSHOT&&width===390)await p.screenshot({path:process.env.INSPECTOR_SCREENSHOT,fullPage:true});
  await p.locator('#exchange').fill('{');await p.locator('#restore').tap();assert.equal(await text(p,'score'),'11');assert.match(await text(p,'feedback'),/rechazado/);
  await p.locator('#reset').tap();assert.equal(await text(p,'tick'),'0 / 3');assert.equal(await p.locator('#exchange').inputValue(),'');
  assert.deepEqual(await p.evaluate(()=>({game:localStorage.getItem('game-slot'),writes:window.writes})),{game:saved,writes:[]});
}));
test('red and missing variants stop at tick one, keyboard and reload',()=>run(390,async p=>{
  await p.locator('#scenario').selectOption('red');await p.locator('#step').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('#result').getAttribute('data-status'),'assertion_failed');assert.equal(await text(p,'tick'),'1 / 3');
  await p.locator('#scenario').selectOption('missing');await p.locator('#step').tap();assert.equal(await p.locator('#result').getAttribute('data-status'),'not_exercised');assert.ok(await p.locator('#step').isDisabled());
  assert.deepEqual(await p.evaluate(()=>window.writes),[]);await p.reload();await p.waitForFunction(()=>!document.getElementById('scenario').disabled);assert.equal(await text(p,'tick'),'0 / 3');assert.equal(await p.locator('#scenario').inputValue(),'baseline');assert.equal(await p.evaluate(()=>localStorage.getItem('game-slot')),saved);
}));
test('playback pauses, changes speed and cancels outstanding steps at 320px',()=>run(320,async p=>{
  const start=new Date('2026-01-24T12:00:00Z');
  await p.clock.install({time:start});
  await p.clock.pauseAt(new Date(start.getTime()+1000));
  const click=id=>p.locator('#'+id).evaluate(button=>button.click());
  const tick=async n=>assert.equal(await text(p,'tick'),n+' / 3');
  await p.clock.runFor(2000);await tick(0);
  // Exercise the visibility handler with a controlled document property.
  await click('play');
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await text(p,'play'),'Iniciar');
  await p.clock.runFor(2000);await tick(0);
  await p.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.clock.runFor(2000);await tick(0);
  // Changing the fixture while running must cancel the old scheduled step.
  await click('play');
  await p.locator('#scenario').selectOption('red');
  await p.clock.runFor(2000);await tick(0);
  assert.equal(await text(p,'play'),'Iniciar');
  await p.locator('#scenario').selectOption('baseline');
  await click('play');
  assert.ok(await p.locator('#step').isDisabled());
  await p.clock.runFor(999);await tick(0);
  await p.clock.runFor(1);await tick(1);
  assert.equal(await text(p,'date'),'2026-01-31');
  await click('play');
  await p.clock.runFor(2000);await tick(1);
  await click('checkpoint');
  await click('play');
  await p.locator('#speed').selectOption('4');
  await p.clock.runFor(250);await tick(2);
  assert.match(await text(p,'closed'),/2026-01/);
  await click('restore');await p.clock.runFor(1000);await tick(1);
  await click('play');await click('reset');await p.clock.runFor(1000);await tick(0);
  await click('play');await p.clock.runFor(750);await tick(3);
  assert.ok(await p.locator('#play').isDisabled());
  assert.equal(await text(p,'score'),'11');
  assert.equal(await p.locator('#closed li').count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  await p.locator('#scenario').selectOption('red');
  await click('play');await p.clock.runFor(1000);await tick(1);
  assert.ok(await p.locator('#play').isDisabled());
  assert.equal(await p.locator('#result').getAttribute('data-status'),'assertion_failed');
}));
