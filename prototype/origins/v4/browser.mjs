import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPreview} from '../../../ci/preview.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');

test('v4 · Chromium, fundación y abastecimiento reales en el paquete a 320 px',async t=>{
  const output=await mkdtemp(join(tmpdir(),'origins4-'));
  t.after(()=>rm(output,{recursive:true,force:true}));
  await buildPreview({output,unit:'success',browser:'success',sha:'e'.repeat(40)});
  const server=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(!/^\/preview\/(?:v4\/)?[a-z0-9.-]+$/.test(path))throw Error();
      const data=await readFile(join(output,path));
      res.setHeader('content-type',path.endsWith('.mjs')?'text/javascript':'text/html');
      res.end(data);
    }catch{res.writeHead(404);res.end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
  t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:320,height:740},hasTouch:true});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto('http://127.0.0.1:'+server.address().port+'/preview/index.html');
  await p.locator('a[href="./v4/index.html"]').click();
  await p.locator('#map [data-place="0"]').waitFor({state:'visible'});
  const tap=label=>p.getByRole('button',{name:label,exact:true}).tap();
  const tab=label=>p.getByRole('tab',{name:label,exact:true}).tap();
  const file=async label=>{await p.locator('#file summary').tap();await tap(label)};
  assert.equal(await p.locator('#clock').evaluate(el=>el.offsetHeight<=46),true);
  assert.equal(await p.locator('#map [data-place]').count(),3);
  assert.equal(await p.locator('#map').isVisible(),true);
  assert.equal(await p.locator('#route').isVisible(),false);
  assert.equal(await p.locator('#tree').isVisible(),false);
  await tab('Tecnología');
  assert.equal(await p.locator('#tree [data-node]').count(),10);
  assert.ok(await p.locator('#tree-panel').evaluate(panel=>{
    const box=panel.getBoundingClientRect();
    return [...panel.querySelectorAll('button,select')].every(el=>{
      const r=el.getBoundingClientRect();
      return r.left>=box.left&&r.right<=box.right&&r.bottom<=box.bottom;
    });
  }));
  assert.equal(await p.locator('#tree .unknown').count(),8);
  assert.equal(await p.locator('#tree path').count(),14);
  await p.locator('[data-node="4"]').tap();
  assert.match(await p.locator('#lesson').innerText(),/Fuego/);
  assert.match(await p.locator('#lesson').innerText(),/Herramientas o Conservación/);
  await p.locator('[data-node="0"]').tap();
  await tap('Priorizar');
  await tap('+1 día');
  assert.equal(await p.locator('#tree .working').count(),1);
  await tap('Suspender');
  for(let i=0;i<3;i++)await tap('+1 día');
  assert.match(await p.locator('#lesson').innerText(),/40 %/);
  await tap('Priorizar');
  for(let i=0;i<2;i++)await tap('+1 día');
  assert.equal(await p.locator('#tree .known').count(),1);
  assert.match(await p.locator('#lesson').innerText(),/Falta 1 herramienta/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  p.once('dialog',d=>d.accept());
  await file('Reiniciar');
  await p.locator('[data-place="1"]').tap();
  await tap('Fundar en Pinar');
  async function send(){
    for(const label of ['Planificar','Reservar','Salir'])await tap(label);
  }
  await send();
  await tap('Próximo evento');
  await tab('Región');
  assert.match(await p.locator('#towns').innerText(),/Pinar/);
  await tap('Preparar suministros');
  await send();
  await file('Guardar');
  await tap('+1 día');
  await file('Cargar');
  assert.match(await p.locator('#date').innerText(),/12:00/);
  for(let i=0;i<5;i++)await tap('+1 día');
  await tab('Región');
  assert.match(await p.locator('#town-1').innerText(),/Operativo/);
  await tab('Viajes');
  assert.match(await p.locator('#trips').innerText(),/Entregas · 1/);
  await tab('Región');
  await tap('Ampliar Pinar');
  await tap('Preparar suministros');
  await p.check('#repeat');
  await send();
  for(let i=0;i<12;i++)await tap('+1 día');
  await tab('Región');
  assert.match(await p.locator('#town-1').innerText(),/5 habitantes/);
  assert.equal(await p.locator('#map [data-place]').count(),4);
  await tab('Contacto');
  await tap('Aprender · 1 persona de Alba');
  for(let i=0;i<3;i++)await tap('+1 día');
  await tap('Negociar el paso');
  for(let i=0;i<2;i++)await tap('+1 día');
  await tap('Proponer unión voluntaria');
  for(let i=0;i<2;i++)await tap('+1 día');
  await tab('Región');
  await p.locator('[data-place="3"]').tap();
  assert.match(await p.locator('#town-3').innerText(),/Nevero/);
  await tab('Contacto');
  assert.match(await p.locator('#relations').innerText(),/identidad Nara/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  await p.selectOption('#speed','10');
  await p.waitForFunction(()=>!document.querySelector('#date').textContent.includes('12:00'));
  await tap('Pausa');
  const paused=await p.locator('#date').innerText();
  await p.waitForTimeout(250);
  assert.equal(await p.locator('#date').innerText(),paused);
  // Linux runners can use wider system glyphs than the local browser.
  const font=await p.addStyleTag({content:'body{font-family:"DejaVu Sans",sans-serif}'});
  await p.locator('#day').evaluate(el=>{el.textContent='E500 · D30'});
  assert.ok(await p.locator('#clock').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await font.evaluate(el=>el.remove());
  await tap('Velocidad normal');
  assert.equal(await p.locator('[data-rate="1"]').getAttribute('aria-pressed'),'true');
  await tap('Pausa');
  for(const width of [320,390,768,1200]){
    await p.setViewportSize({width,height:770});
    for(const name of ['Región','Tecnología','Viajes','Contacto']){
      await tab(name);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,name+' '+width);
      assert.ok(await p.locator('#clock').evaluate(el=>el.scrollWidth<=el.clientWidth));
      assert.ok(await p.locator('#workspace').evaluate(el=>el.scrollWidth<=el.clientWidth));
    }
  }
  await tab('Región');
  await p.locator('[data-place="0"]').press('Enter');
  assert.match(await p.locator('#towns').innerText(),/Alba/);
  await p.getByRole('tab',{name:'Región'}).press('ArrowRight');
  assert.ok(await p.locator('#trips').isVisible());
  assert.deepEqual(errors,[]);
});
