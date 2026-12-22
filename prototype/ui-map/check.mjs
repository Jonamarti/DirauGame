import test from 'node:test';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=new URL('./index.html',import.meta.url).href;
for(const width of [320,390])test('touch and layout at '+width,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await c.newPage(),errors=[],external=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await p.goto(url);
  assert.equal(await p.getByRole('radio').count(),5);
  assert.equal(await p.locator('svg .province').count(),5);
  assert.equal(await p.getByRole('heading',{name:'Alto',exact:true}).count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const sizes=await p.locator('.choices label').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));assert.ok(sizes.every(h=>h>=44));
  await p.locator('label').filter({hasText:'Costa'}).tap();assert.equal(await p.locator('#details').textContent(),'Costa');
  assert.equal(await p.locator('#population').textContent(),'19.200 personas');
  assert.equal(await p.locator('.province.selected').getAttribute('data-province'),'costa');
  await p.locator('[data-province=bosque]').tap();assert.equal(await p.locator('#details').textContent(),'Bosque');
  assert.ok(await p.getByRole('radio',{name:'Bosque'}).isChecked());
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await b.close()}
});
test('native keyboard, visible group focus, text and contrast',async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:320,height:760}});await p.goto(url);
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'game-tab');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'layer');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.value),'alto');
  assert.equal(await p.locator('label').filter({hasText:'Alto'}).evaluate(x=>getComputedStyle(x).outlineWidth),'3px');
  await p.keyboard.press('ArrowRight');assert.ok(await p.getByRole('radio',{name:'Bosque'}).isChecked());
  assert.equal(await p.locator('#details').textContent(),'Bosque');
  assert.equal(await p.locator('#details').getAttribute('aria-live'),'polite');
  const ratio=(a,b)=>{const L=x=>x.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0); return (Math.max(L(a),L(b))+.05)/(Math.min(L(a),L(b))+.05)};
  for(const [a,b] of [[[20,47,48],[255,255,255]],[[54,80,79],[255,255,255]],[[19,44,48],[164,199,162]],[[16,37,42],[231,242,239]]])assert.ok(ratio(a,b)>=4.5);
 }finally{await b.close()}
});
test('accessible tabs, deterministic comparison and no change to the game',async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:320,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await c.addInitScript(()=>{
   for(const key of ['localStorage','sessionStorage','indexedDB'])Object.defineProperty(window,key,{get(){throw Error('Storage access: '+key)}});
  });
  await p.goto(url);
  const game=p.getByRole('tab',{name:'Juego'}),lab=p.getByRole('tab',{name:'Laboratorio'});
  assert.equal(await game.getAttribute('aria-selected'),'true');
  await p.getByRole('radio',{name:'Costa'}).tap();
  await game.focus();await p.keyboard.press('ArrowRight');
  assert.equal(await lab.getAttribute('aria-selected'),'true');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'lab-tab');
  assert.equal(await p.getByRole('radio').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  const button=p.getByRole('button',{name:'Comparar'}), summary=p.locator('#comparison'), trace=p.locator('#trace');
  await button.tap();
  assert.match(await summary.textContent(),/Turno 3.*120.*128/);
  const first=await trace.textContent();
  assert.equal(await trace.locator('li').count(),5);
  await button.tap();
  assert.equal(await trace.textContent(),first);
  await p.getByLabel('Variante').selectOption('control');
  assert.match(await summary.textContent(),/Pulsa Comparar/);
  await button.tap();
  assert.match(await summary.textContent(),/Sin divergencias/);
  await lab.focus();await p.keyboard.press('Home');
  assert.equal(await game.getAttribute('aria-selected'),'true');
  assert.equal(await p.locator('#details').textContent(),'Costa');
  assert.ok(await p.getByRole('radio',{name:'Costa'}).isChecked());
  await lab.tap();assert.equal(await lab.getAttribute('aria-selected'),'true');
  await p.reload();assert.equal(await game.getAttribute('aria-selected'),'true');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
test('provincial survey and constrained iron deliveries',async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try {
    const p=await b.newPage({viewport:{width:390,height:840},hasTouch:true});
    await p.goto(url);
    const labels=p.locator('.map-label text');
    assert.deepEqual(await labels.allTextContents(),['Alto 51%','Bosque 49%','Ría 50%','Valle 66%','Costa 52%']);
    await p.locator('#layer').selectOption('4');
    assert.deepEqual(await labels.allTextContents(),['Alto 20%','Bosque 18%','Ría 19%','Valle 7%','Costa 18%']);
    await p.locator('[data-province=ria]').tap();
    assert.equal(await p.locator('#west').getAttribute('href'),'#port');
    assert.equal(await p.locator('#east').getAttribute('href'),'#works');
    assert.match(await p.locator('#zones').textContent(),/Puerto.*65 %.*Industria.*40 %/);
    const check=async (tons,reason)=>{
      assert.equal(await p.locator('#freight').textContent(),tons+' t entregadas · '+(100-tons)+' t pendientes');
      assert.match(await p.locator('#limit').textContent(),reason);
    };
    await check(10,/Flota/);
    const slider=p.locator('#trucks');
    await slider.press('Home'); await check(0,/Flota/);
    await slider.press('End'); await check(60,/Centro/);
    await p.locator('#hub').check(); await check(80,/Puerto/);
    await p.locator('#dock').check(); await check(100,/completo/);
    await p.locator('#reset-haul').tap(); await check(10,/Flota/);
    await slider.fill('6'); await check(60,/Centro y Flota/);
    assert.equal(await p.locator('#details').textContent(),'Ría');
  } finally { await b.close(); }
});
