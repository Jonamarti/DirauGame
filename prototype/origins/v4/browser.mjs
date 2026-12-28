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
  const tap=label=>p.getByRole('button',{name:label,exact:true}).tap();
  async function send(){
    for(const label of ['Planificar','Reservar','Salir'])await tap(label);
  }
  await send();
  await tap('Próximo evento');
  assert.match(await p.locator('#towns').innerText(),/Pinar/);
  await tap('Preparar suministros');
  await send();
  await tap('Guardar');
  await tap('+1 día');
  await tap('Cargar');
  assert.match(await p.locator('#date').innerText(),/12:00/);
  for(let i=0;i<5;i++)await tap('+1 día');
  assert.match(await p.locator('#town-1').innerText(),/Operativo/);
  assert.match(await p.locator('#trips').innerText(),/Entregas · 1/);
  await tap('Ampliar Pinar');
  await tap('Preparar suministros');
  await p.check('#repeat');
  await send();
  for(let i=0;i<12;i++)await tap('+1 día');
  assert.match(await p.locator('#town-1').innerText(),/5 habitantes/);
  await tap('Aprender · 1 persona de Alba');
  for(let i=0;i<3;i++)await tap('+1 día');
  await tap('Negociar el paso');
  for(let i=0;i<2;i++)await tap('+1 día');
  await tap('Proponer unión voluntaria');
  for(let i=0;i<2;i++)await tap('+1 día');
  assert.match(await p.locator('#town-3').innerText(),/Nevero/);
  assert.match(await p.locator('#relations').innerText(),/identidad Nara/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  await p.selectOption('#speed','10');
  await p.waitForFunction(()=>!document.querySelector('#date').textContent.includes('12:00'));
  await p.selectOption('#speed','0');
  const paused=await p.locator('#date').innerText();
  await p.waitForTimeout(250);
  assert.equal(await p.locator('#date').innerText(),paused);
  assert.deepEqual(errors,[]);
});
