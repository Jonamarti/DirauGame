import test from 'node:test';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPreview,catalog} from '../../ci/preview.mjs';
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
  await p.locator('#game-tab').tap();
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
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'version');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'overview-tab');
  await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'game-tab');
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
  const game=p.getByRole('tab',{name:'Estado'}),lab=p.getByRole('tab',{name:'Laboratorio'});
  await game.tap();
  assert.equal(await game.getAttribute('aria-selected'),'true');
  await p.getByRole('radio',{name:'Costa'}).tap();
  await game.focus();await p.keyboard.press('ArrowRight');
  assert.equal(await lab.getAttribute('aria-selected'),'true');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'lab-tab');
  assert.equal(await p.getByRole('radio').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  await p.locator('summary').tap();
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
  await lab.focus();await p.keyboard.press('ArrowLeft');
  assert.equal(await game.getAttribute('aria-selected'),'true');
  assert.equal(await p.locator('#details').textContent(),'Costa');
  assert.ok(await p.getByRole('radio',{name:'Costa'}).isChecked());
  await lab.tap();assert.equal(await lab.getAttribute('aria-selected'),'true');
  await p.reload();assert.equal(await p.locator('#overview-tab').getAttribute('aria-selected'),'true');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
test('provincial survey and constrained iron deliveries',async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try {
    const p=await b.newPage({viewport:{width:390,height:840},hasTouch:true});
    await p.goto(url);
    await p.locator('#game-tab').tap();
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

test('summary, interest groups and map share the same provincial data',async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try {
    const p=await b.newPage({viewport:{width:320,height:780}});
    await p.goto(url);
    assert.equal(await p.locator('#total').textContent(),'78.600');
    assert.equal(await p.locator('#mandate').textContent(),'54 %');
    assert.equal(await p.locator('#coverage').textContent(),'72,9 %');
    assert.match(await p.locator('#split').textContent(),/16,2 %.*29,8 %/);
    await p.locator('#interests button').filter({hasText:'Industria'}).click();
    assert.match(await p.locator('.group:focus').textContent(),/16.360 residentes/);
    await p.getByRole('button',{name:'Ría · Industria'}).click();
    assert.equal(await p.locator('#details').textContent(),'Ría');
    await p.locator('#world-tab').click();
    await p.locator('#world-state path').first().click();
    assert.ok(await p.getByRole('radio',{name:'Ría'}).isChecked());
    await p.locator('#overview-tab').click();
    await p.locator('#ranking button').first().click();
    assert.equal(await p.locator('#details').textContent(),'Valle');
    for(const tab of await p.getByRole('tab').all()){
      await tab.click();
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    }
    const totals=await p.evaluate(()=>interests.map(([,arts])=>{
      const group=zones.filter(z=>arts.includes(z.art));
      return [aggregate(group).people,aggregate(group).gov];
    }));
    assert.equal(totals.reduce((sum,[people])=>sum+people,0),78600);
    assert.equal(totals.reduce((sum,[people,gov])=>sum+people*gov,0),4242700);
  } finally {await b.close()}
});

test('Pages package exercises every registered version and resets retired links',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-version-browser-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  const settings={output,unit:'success',browser:'success',sha:'a'.repeat(40)};
  await buildPreview(settings);
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const entries=[{id:'principal'},...await catalog()];
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780}});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    assert.equal(await p.locator('#version option').count(),entries.length);
    await p.locator('#lab-tab').click();
    const compare=p.locator('#simulate-pair');
    await compare.click();
    const wealth=p.locator('#trial-values tr').first().locator('td');
    assert.deepEqual(await wealth.allTextContents(),['24.389','-31.444']);
    assert.equal(await p.locator('#trial-chart polyline').count(),2);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#trial-rules').selectOption('1');
    assert.ok(await p.locator('#trial-result').isHidden());
    await compare.click();
    assert.deepEqual(await wealth.allTextContents(),['4059','116.196']);
    await p.locator('#trial-country').selectOption('autonomy');
    await p.locator('#trial-rules').selectOption('2');
    await p.locator('#plan-a').selectOption('base');
    await p.locator('#plan-b').selectOption('zero');
    await compare.click();
    assert.deepEqual(await p.locator('#trial-values tr').nth(5).locator('td').allTextContents(),['0','31']);
    assert.match(await p.locator('#gauges').textContent(),/Caja1500 u/);
    await p.locator('#run-all').click();
    const results=await p.locator('#runs').textContent();
    assert.equal(await p.locator('#runs article').count(),entries.length);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    for(const {id,hub=60,port=80} of entries){
      const card=p.locator('[data-version="'+id+'"]');
      const expected=[Math.min(10,hub,port),Math.min(hub,port),port,100];
      assert.deepEqual(await card.locator('li').evaluateAll(nodes=>nodes.map(n=>parseInt(n.textContent))),expected);
      const first=expected.findIndex((v,i)=>v!==[10,60,80,100][i]);
      if(first>=0)assert.match(await card.textContent(),new RegExp('semana '+(first+1)));
      await card.getByRole('button').click();
      assert.equal(await p.locator('#version').inputValue(),id);
      assert.equal(await p.locator('#trucks').inputValue(),'1');
      for(const dock of [false,true])for(const center of [false,true])for(let n=0;n<=10;n++){
        const [delivered,pending]=await p.evaluate(([n,center,dock])=>{
          byId('trucks').value=n;
          byId('hub').checked=center&&!byId('hub').disabled;
          byId('dock').checked=dock&&!byId('dock').disabled;
          byId('trucks').dispatchEvent(new Event('input',{bubbles:true}));
          return byId('freight').textContent.match(/\d+/g).map(Number);
        },[n,center,dock]);
        assert.equal(delivered,Math.min(n*10,center?100:hub,dock?100:port));
        assert.equal(delivered+pending,100);
      }
      await p.locator('#trucks').fill(id==='principal'?'4':'7');
      await p.locator('#lab-tab').click();
    }
    await p.locator('#version').selectOption('principal');
    await p.locator('#run-all').click();
    assert.equal(await p.locator('#runs').textContent(),results);
    assert.equal(await p.locator('#trucks').inputValue(),'4');
    assert.equal(await p.locator('#supply').textContent(),'40 de 100 t');
    const last=entries.at(-1).id;
    await p.goto(packaged+'?version='+last);
    assert.equal(await p.locator('#version').inputValue(),last);
    // Keep the behavioral regression even after the public trials are retired.
    const directory=pathToFileURL(output+'/');
    for(const entry of [{id:'a',label:'A',hub:90},{id:'b',label:'B',port:100}]){
      await writeFile(join(output,entry.id+'.json'),JSON.stringify(entry));
    }
    await buildPreview({...settings,directory});
    await p.goto(packaged+'?version=a');
    await p.locator('#lab-tab').click();
    await p.locator('#run-all').click();
    assert.deepEqual(await p.locator('#runs strong').allTextContents(),['250 de 400 t','270 de 400 t','270 de 400 t']);
    assert.deepEqual(await p.locator('#runs article p').allTextContents(),
      ['Referencia','Primera diferencia en la semana 2','Primera diferencia en la semana 3']);
    for(const file of ['a.json','b.json'])await rm(join(output,file));
    await buildPreview({...settings,directory});
    await p.goto(packaged+'?version=b');
    assert.equal(await p.locator('#version option').count(),1);
    assert.equal(await p.locator('#version').inputValue(),'principal');
    assert.match(await p.locator('#version-note').textContent(),/retirada/);
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
});

test('cabinet in Pages: proposals, purchase, atlas, budget, save, autonomy and diplomacy',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-cabinet-browser-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'b'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('dialog',d=>d.accept());
    await p.goto(packaged);await p.locator('#open-old').click();
    const tab=id=>p.locator('.desks [data-desk="'+id+'"]').click();
    assert.equal(await p.locator('#circuit [data-node]').count(),9);
    for(const id of ['money','capital','foreign','ledger','files','society']){
      await tab(id);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    }
    await p.locator('[data-node=industry]').press('Enter');
    await p.locator('#suggestion button').click();
    assert.match(await p.locator('#causes').textContent(),/\+6/);
    await p.locator('#month').click();
    await p.locator('#game-tab').click();
    await p.locator('[data-province=ria]').click();
    assert.match(await p.locator('#zones').textContent(),/Industria.*43 %/);
    await p.locator('#cabinet-tab').click();
    await tab('money');
    const rate=p.locator('#tax-form form').first();
    await rate.locator('input').fill('25');
    await rate.locator('button').click();
    await tab('capital');
    await p.locator('#goods form button').first().click();
    await p.locator('#market form button').first().click();
    await p.locator('#sectors select').first().selectOption('0');
    await p.locator('#sectors button').first().click();
    await p.locator('#month').click();
    assert.match(await p.locator('#gauges').textContent(),/50 t/);
    await tab('ledger');
    assert.equal(await p.locator('#period option').count(),2);
    await tab('files');
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#save-game').click()]);
    const original=await p.locator('#gauges').textContent();
    await p.locator('#load-game').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await p.locator('#notice.error').waitFor();
    assert.equal(await p.locator('#gauges').textContent(),original);
    await p.locator('#game-rules').selectOption('4');
    await p.locator('#setting').selectOption('autonomy');
    await p.locator('#restart').click();
    await tab('money');
    assert.match(await p.locator('#care-forecast').textContent(),/Educación65 → 65/);
    await tab('foreign');
    const propose=name=>p.locator('#proposals').getByRole('button',{name}).click();
    await propose('Independencia');
    assert.match(await p.locator('#notice').textContent(),/dos avales/);
    await propose('Misión');await propose('Misión');
    for(const key of ['west','union']){
      await p.locator('#partner').selectOption(key);
      await propose('Misión');await propose('Aval exterior');
    }
    await p.locator('#partner').selectOption('parent');
    await propose('Independencia');
    assert.match(await p.locator('#country').textContent(),/Independiente/);
    await tab('files');
    await p.locator('#load-game').setInputFiles(await download.path());
    await p.locator('#country').filter({hasText:'Dirau'}).waitFor();
    assert.equal(await p.locator('#gauges').textContent(),original);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('economic shocks in Pages: forecast, intervention, comparison and isolation',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-crisis-browser-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'c'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780}});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    // Keep the original crisis control in rules 3 with exact macro forecasts.
    await p.locator('.desks [data-desk=files]').click();
    await p.locator('#game-rules').selectOption('3');
    await p.locator('#restart').click();
    assert.equal(await p.locator('#province-list button').count(),5);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    for(let i=0;i<3;i++)await p.locator('#month').click();
    assert.match(await p.locator('#population-lines').textContent(),/Sin empleo2400 → 2900/);
    assert.match(await p.locator('#province-list').textContent(),/Ría.*9,61 %/);
    await p.locator('#brief-action').click();
    assert.match(await p.locator('#shipments').textContent(),/Déficit esencial25 t/);
    assert.match(await p.locator('#macro-report').textContent(),/Paro7,25 %.*Inflación mensual1,25 %/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#import-order input').fill('25');
    await p.locator('#import-order button').click();
    assert.match(await p.locator('#shipments').textContent(),/Coste del contrato50 u.*Entrega prevista40 t/);
    await p.locator('#month').click();
    const before=await p.locator('#gauges').textContent();
    assert.match(before,/Hierro40 tParo6 %Inflación0 %/);
    await p.locator('[data-desk=summary]').click();
    assert.match(await p.locator('#population-lines').textContent(),/Sin empleo2400 → 2400/);
    await p.locator('#map-room summary').click();
    await p.locator('#province-list button').filter({hasText:'Ría'}).click();
    await p.locator('#layer').selectOption('5');
    assert.match(await p.locator('#province-jobs').textContent(),/660 en paro · 6 %/);
    await p.locator('#province-groups [data-sector=industry]').click();
    assert.match(await p.locator('#membership').textContent(),/16.360 residentes/);
    assert.equal(await p.locator('#actor').textContent(),'Industria');
    await p.locator('#lab-tab').click();
    await p.locator('#trial-rules').selectOption('3');
    await p.locator('#trial-length').selectOption('12');
    for(const id of ['a','b'])await p.locator('#plan-'+id).selectOption('base');
    await p.locator('#simulate-pair').click();
    const values=label=>p.locator('#trial-values tr').filter({hasText:label}).locator('td').allTextContents();
    assert.deepEqual(await values('Hierro faltante'),['150','0']);
    assert.deepEqual(await values('Paro máximo'),['16,78','14,6']);
    assert.deepEqual(await values('Compra urgente'),['0','300']);
    await p.locator('#school-trial').click();
    assert.match(await p.locator('#trial-services').textContent(),/Ene 65 \/ 65 · Feb 65 \/ 85/);
    assert.match(await p.locator('#trial-services').textContent(),/Mar 0 \/ 3/);
    assert.match(await p.locator('#key-plans').textContent(),/Educación 85 u/);
    const trial=await p.locator('#trial-services').textContent();
    await p.locator('#simulate-pair').click();
    assert.equal(await p.locator('#trial-services').textContent(),trial);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    assert.equal(await p.locator('#gauges').textContent(),before);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('election campaign: education pledge, delivery, campaign focus and five returns',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-election-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'e'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    await p.locator('#try-politics').click();
    await p.locator('#shock').selectOption('none');
    await p.locator('#restart').click();
    await p.locator('#mandate-tab').click();
    await p.locator('#campaign-orders form').first().locator('button').click();
    assert.match(await p.locator('#pledge-history').textContent(),/pendiente/);
    await p.locator('#mandates [data-desk=money]').click();
    const budget=p.locator('#budget-form form').filter({hasText:'Educación'});
    await budget.locator('input').fill('85');
    await budget.locator('button').click();
    await p.locator('#mandate-tab').click();
    for(let i=0;i<18;i++)await p.locator('#month').click();
    assert.match(await p.locator('#pledge-history').textContent(),/cumplida.*\+6/);
    await p.locator('#campaign-orders button').first().click();
    assert.match(await p.locator('#campaign-orders').textContent(),/Industria/);
    for(let i=0;i<6;i++)await p.locator('#month').click();
    assert.match(await p.locator('#ballot-history').textContent(),/Abstenciones.*Válidos.*Alto.*Bosque.*Ría.*Valle.*Costa/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('cabinet receipt survives double click, linked gauges, ministers, map and power',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-council-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'d'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    const desk=id=>p.locator('.desks [data-desk="'+id+'"]').click();
    await p.locator('#expand-nav').click();
    assert.equal(await p.locator('#expand-nav').getAttribute('aria-expanded'),'true');
    await p.locator('#gauges button').first().click();
    assert.ok(await p.locator('#money').isVisible());
    await desk('society');
    await p.locator('#suggestion button').dblclick();
    assert.match(await p.locator('#receipt').textContent(),/110 → 130/);
    await desk('money');
    assert.equal(await p.locator('#budget-form form').filter({hasText:'Pensiones'}).locator('input').inputValue(),'130');
    await desk('society');
    assert.equal(await p.locator('#suggestion button').count(),0);
    await p.locator('#lens').selectOption('civic');
    const radius=()=>p.locator('[data-collective=owners] circle').getAttribute('r');
    const old=Number(await radius());
    await p.locator('#institution').selectOption('oligarchy');
    assert.ok(Number(await radius())>old);
    await desk('team');
    await p.locator('#candidates button').first().click();
    assert.match(await p.locator('#minister').textContent(),/Ane Landa/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await desk('families');
    await p.locator('#family-orders input').first().fill('5');
    await p.locator('#family-orders button').first().click();
    assert.match(await p.locator('#children').textContent(),/30 u/);
    await p.locator('#month').click();
    await desk('summary');
    await p.locator('[data-place=ria]').press('Enter');
    assert.ok(await p.locator('#game-panel').isVisible());
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('market, copper bottleneck, household purchases and census at 320px',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-market-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'f'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    const fits=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#population-lines button').first().click();
    assert.match(await p.locator('#resident-legend').textContent(),/Francia.*Marruecos.*Alemania/);
    for(const filter of ['culture','family','citizenship']){
      await p.locator('#population-filter').selectOption(filter);
      assert.match(await p.locator('#population-wheel').textContent(),/78.600/);
      await fits();
    }
    await p.locator('#domestic-tab').click();
    await p.locator('#audit-orders input').fill('30');
    await p.locator('#audit-orders button').click();
    assert.match(await p.locator('#audit-result').textContent(),/32 → 28/);
    await fits();
    await p.locator('#supply-tab').click();
    assert.match(await p.locator('#line-flow').textContent(),/8 lotes/);
    assert.match(await p.locator('#shipment-log').textContent(),/Oria/);
    await p.locator('#copper-order input').fill('0');
    await p.locator('#copper-order button').click();
    assert.match(await p.locator('#line-flow').textContent(),/Chips0 lotes/);
    await p.locator('#month').click();
    await p.locator('#trade-month').selectOption('0');
    assert.match(await p.locator('#line-flow').textContent(),/Chips0 lotes/);
    await p.locator('#goods-picker button').first().click();
    assert.match(await p.locator('#resource-route').textContent(),/Alto.*Bosque/);
    await fits();
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('medieval port, jobs and crisis controls at 320px',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-market-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'f'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(packaged);await p.locator('#open-old').click();
    const fits=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#economic-tab').click();
    await p.locator('#port-open').click();
    await p.locator("#port-source").selectOption("mixed");
    for(const [ban,kg] of [["land",33],["both",20],["none",40]]){
      await p.locator("#port-ban").selectOption(ban);
      assert.ok((await p.locator("#port-supply").textContent()).includes(kg+" / 40 kg"));
      await fits();
    }
    await p.locator("#port-reset").click();
    assert.ok(await p.locator("#port-embargo").isHidden());
    assert.match(await p.locator('#port-risk').textContent(),/Falta financiación/);
    await p.locator('#port-aid').selectOption('loan');
    await p.locator('#port-next').click();
    assert.match(await p.locator('#port-book').textContent(),/830 u.*Barca exportada/);
    await p.locator('[data-port=families]').click();
    await p.locator('#port-relief').selectOption('yes');
    await p.locator('#port-harvest').selectOption('bad');
    await p.locator('#port-imports').selectOption('no');
    assert.match(await p.locator('#port-observed').textContent(),/Enero de 1450.*Falta por renta/);
    await p.locator('#port-next').click();
    assert.match(await p.locator('#port-observed').textContent(),/Febrero de 1450.*Socorro500 u/);
    assert.equal(await p.locator('#port-history details').count(),2);
    assert.ok(await p.locator('#ports').evaluate(d=>d.scrollWidth<=d.clientWidth));
    await p.locator('[data-port=goods]').click();
    await p.locator('#port-stop').selectOption('flour');
    assert.match(await p.locator('#port-meals').textContent(),/Pan · 0/);
    await p.locator('[data-port=jobs]').click();
    await p.locator('#port-group').selectOption('sectors');
    assert.match(await p.locator('#port-list').textContent(),/Naval · 6/);
    assert.ok(await p.locator('#ports').evaluate(d=>d.scrollWidth<=d.clientWidth));
    await p.locator('#port-exit').click();
    assert.match(await p.locator('#term').textContent(),/1.1.2028/);
    await p.clock.install({time:new Date('2028-01-01T00:00:00Z')});
    await p.clock.pauseAt(new Date('2028-01-01T00:01:00Z'));
    const click=selector=>p.locator(selector).evaluate(button=>button.click());
    for(const speed of [0.5,1,2,4,10]){
      await click('#speed [data-speed="'+speed+'"]');
      await p.clock.runFor(1000/speed);
    }
    await click('#speed [data-speed="0"]');
    await p.clock.runFor(3000);
    assert.equal(await p.locator('#civil-date').textContent(),'1/1/2028 · 05:00');
    await click('#week');
    assert.equal(await p.locator('#civil-date').textContent(),'8/1/2028 · 05:00');
    await click('#month');
    assert.equal(await p.locator('#civil-date').textContent(),'1/2/2028 · 00:00');
    await click('#speed [data-speed="10"]');
    await click('#port-open');
    await click('#port-reset');
    await click('#port-speed [data-speed="10"]');
    await p.clock.runFor(2500);
    assert.match(await p.locator('#port-date').textContent(),/^2 de Enero de 1450 · 01:00/);
    await click('#port-week');
    await p.clock.runFor(2000);
    assert.match(await p.locator('#port-date').textContent(),/^9 de Enero de 1450 · 01:00/);
    assert.equal(await p.locator('#civil-date').textContent(),'1/2/2028 · 00:00');
    await fits();
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

// The experimental cabinet import adapter must never let a stale file read
// replace (or report an error over) the latest user selection or a new game.
// This does not certify G1 persistence or the later physical-mobile gate.
test('cabinet file selection owns only its latest pending read',async t=>{
  const {createGame}=await import('../cabinet/engine.mjs');
  const output=await mkdtemp(join(tmpdir(),'dirau-save-order-browser-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'e'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const files={};
  for(const [name,seed,hours] of [['baseline',10,3],['A',11,10],['B',22,25]]){
    const game=createGame('republic',seed,7,'combined');game.elapse(hours);files[name]=game.save();
  }
  files.fresh=createGame('republic',42,7,'combined').save();
  files.restart=createGame('republic',99,7,'combined').save();files.bad='{ invalid';
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    for(const name of ['valid-valid','bad-old','bad-new','restart','decline-latest','fresh','old-first'])await t.test(name,async()=>{
      const c=await b.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true,acceptDownloads:true,reducedMotion:'reduce'});
      try{
        const p=await c.newPage(),errors=[],dialogs=[];let decline=false;
        p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(String(e)));
        p.on('dialog',d=>{dialogs.push(d.message());return decline?d.dismiss():d.accept()});
        await p.addInitScript(()=>{
          window.__pendingReads={};window.__savedBytes=[];
          const read=File.prototype.text;
          File.prototype.text=function(){
            if(!this.name.startsWith('queued-'))return read.call(this);
            const f=this;return new Promise((resolve,reject)=>{
              window.__pendingReads[f.name]=async()=>{try{resolve(await read.call(f))}catch(e){reject(e)}};
            });
          };
          const create=URL.createObjectURL;
          URL.createObjectURL=function(b){
            if(b instanceof Blob&&b.type==='application/json')b.text().then(x=>window.__savedBytes.push(x));
            return create.call(this,b);
          };
        });
        await p.goto(packaged);await p.locator('#open-old').click();await p.locator('#cabinet-tab').click();await p.locator('[data-desk="files"]').click();
        const select=async(label,key,queued=true)=>{
          const filename=(queued?'queued-':'direct-')+label+'.json';
          await p.locator('#load-game').setInputFiles({name:filename,mimeType:'application/json',buffer:Buffer.from(files[key])});
          if(queued)await p.waitForFunction(f=>!!window.__pendingReads[f],filename);
          else await p.waitForFunction(()=>document.getElementById('load-game').value==='');
          return filename;
        };
        const release=async filename=>p.evaluate(async f=>{await window.__pendingReads[f]();await Promise.resolve()},filename);
        const saved=async()=>{
          const n=await p.evaluate(()=>window.__savedBytes.length);
          await p.locator('#save-game').evaluate(btn=>btn.click());
          await p.waitForFunction(n=>window.__savedBytes.length>n,n);
          return p.evaluate(()=>window.__savedBytes.at(-1));
        };
        if(name!=='fresh'){await select('baseline','baseline',false);assert.equal(await saved(),files.baseline)}
        const before=await saved();dialogs.length=0;const earlier=await select('A',name==='bad-old'?'bad':'A');
        let expected;
        if(name==='restart'){
          await p.locator('[data-desk="files"]').click();await p.locator('#seed').fill('99');
          await p.locator('#restart').click();expected=files.restart;await release(earlier);
        }else{
          const later=await select('B',name==='bad-new'?'bad':'B');decline=name==='decline-latest';
          if(name==='old-first'){
            await release(earlier);
            assert.equal(await saved(),before);assert.equal(dialogs.length,0);
            assert.match(await p.locator('#load-game').inputValue(),/queued-B\.json$/);
            await release(later);
          }else{await release(later);decline=false;await release(earlier)}
          expected=name==='bad-new'||name==='decline-latest'?before:files.B;
        }
        assert.equal(await saved(),expected);
        assert.equal(dialogs.length,name==='bad-new'||name==='fresh'?0:1);
        const notice=await p.locator('#notice').textContent();
        assert.equal(notice.includes('No se pudo validar la partida'),name==='bad-new');
        assert.equal(await p.locator('#load-game').inputValue(),'');assert.deepEqual(errors,[]);
      }finally{await c.close()}
    });
  }finally{await b.close()}
});

test('Los nueve pasos: district census, alliance, campaign, ceasefire and reload at 320px',async t=>{
  const output=await mkdtemp(join(tmpdir(),'dirau-frontiers-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'e'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('dialog',d=>d.accept());
    await p.goto(packaged);await p.locator('#open-old').click();
    const fits=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    const desk=id=>p.locator('.desks [data-desk="'+id+'"]').tap();
    const propose=name=>p.locator('#proposals').getByRole('button',{name}).tap();
    await p.locator('#start-tribes').tap();
    await fits();
    assert.equal(await p.locator('#mini-map [data-zone]').count(),10);
    await p.locator('[data-zone="Puerto"]').press('Enter');
    assert.match(await p.locator('#district-info').textContent(),/Ría.*8640 habitantes/);
    await p.locator('#world-tab').tap();
    assert.equal(await p.locator('#campaign-world [data-post]').count(),9);
    await p.locator('#campaign-world [data-tribe=union]').press('Enter');
    await propose('Misión');await propose('Alianza');
    assert.match(await p.locator('#bilateral').textContent(),/Alianza/);
    await p.locator('#partner').selectOption('east');
    await propose('Declarar guerra');await propose('Ordenar avance');
    await fits();
    await p.locator('#front-order button').tap();
    assert.match(await p.locator('#front-order').textContent(),/Avance sobre Vega/);
    await desk('files');
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#save-game').tap()]);
    await desk('foreign');
    await propose('Ordenar avance');await p.locator('#front-order button').tap();
    assert.match(await p.locator('#front-order').textContent(),/Tregua durante 3/);
    await desk('files');
    await p.locator('#load-game').setInputFiles(await download.path());
    await p.locator('#frontier-summary [data-envoy=east]').filter({hasText:'2/3'}).tap();
    await propose('Acordar paz');
    assert.match(await p.locator('#bilateral').textContent(),/Tregua/);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});

test('Orígenes starts in one village, discovers Nara, sends settlers and keeps a separate lab',async t=>{
  const output=await mkdtemp(join(tmpdir(),'origins-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'e'.repeat(40)});
  const packaged=pathToFileURL(join(output,'preview/index.html')).href;
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
  try{
    const p=await b.newPage({viewport:{width:320,height:780},hasTouch:true});
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('dialog',d=>d.accept());
    await p.goto(packaged);
    const tap=id=>p.locator('[data-order="'+id+'"]').tap();
    assert.equal(await p.locator('#origin-population b').textContent(),'50');
    assert.ok(await p.locator('#talks').isHidden());
    assert.ok(await p.locator('#cabinet-tab').isHidden());
    await p.locator('#origin-map [data-pick="3"]').press('Enter');
    await tap('explore:3');await tap('pact:3');
    await tap('next');await tap('next');await tap('build:17');
    await tap('next');await tap('next');await tap('next');
    await p.locator('#origin-map [data-pick="24"]').tap();
    await tap('settle:24');
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export-tribe').tap()]);
    await tap('next');
    assert.equal(await p.locator('#count b').textContent(),'2');
    await p.locator('#origin-file').setInputFiles(await download.path());
    await p.locator('#camp').getByText(/En viaje a Vega/).waitFor();
    await p.locator('#open-old').tap();
    assert.ok(await p.locator('#start-tribes').isVisible());
    await p.locator('#back-home').tap();
    await tap('next');
    assert.equal(await p.locator('#count b').textContent(),'2');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    for(const [tribe,home] of ['Dirau.*Alba','Ardan.*Ocaso','Lume.*Aurora','Nara.*Nevero'].entries()){
      await p.locator('#choose-clan').selectOption(String(tribe));
      assert.match(await p.locator('#camp').textContent(),new RegExp(home));
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    }
    await p.locator('#choose-clan').selectOption('1');
    assert.match(await p.locator('#camp').textContent(),/Ardan.*Ocaso/);
    await p.locator('#origin-nav [data-screen=science]').tap();
    const nodes=p.locator('#science-map [data-node]');
    assert.equal(await nodes.count(),10);
    await nodes.nth(4).press('Enter');
    assert.match(await p.locator('#science-detail').textContent(),/Sin idea/);
    await tap('next');
    assert.match(await p.locator('#science-detail').textContent(),/Observar comida perdida/);
    assert.equal(await p.locator('[data-order="smoke"]').count(),0);
    await tap('focus:2');await tap('school');
    await tap('next');
    assert.match(await p.locator('#science-people').textContent(),/Enseñanza oral · 1/);
    for(let i=0;i<24&&!((await nodes.nth(4).textContent()).includes('Dominio'));i++)await tap('next');
    assert.match(await nodes.nth(4).textContent(),/Dominio/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#origin-nav [data-screen=valley]').tap();
    // Existing v2 files keep their manually directed experiments.
    await p.locator('#origin-file').setInputFiles({name:'legacy.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({version:2,tribe:1,actions:['next']}))});
    await p.locator('#learning').getByText(/Idea tras perder comida/).waitFor();
    assert.equal(await p.locator('[data-order="smoke"]').count(),0);
    for(let i=0;i<3;i++)await tap('next');
    await tap('smoke');await tap('next');await tap('next');
    assert.match(await p.locator('#learning').textContent(),/merma del 1 %/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.locator('#origin-file').setInputFiles({name:'v1.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({version:1,actions:['next','next','next','next']}))});
    await p.locator('#camp').getByText(/Alba/).first().waitFor();
    assert.doesNotMatch(await p.locator('#learning').textContent(),/Ahumado/);
    assert.equal(await p.locator('[data-order="smoke"]').count(),0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await p.goto(packaged+'?version=principal');
    assert.ok(await p.locator('#origin').isHidden());
    assert.ok(await p.locator('#start-tribes').isVisible());
    await p.locator('#back-home').tap();
    assert.ok(await p.locator('#origin').isVisible());
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
});
import '../origins/v4/browser.mjs';
import '../origins/continuo/browser.mjs';
