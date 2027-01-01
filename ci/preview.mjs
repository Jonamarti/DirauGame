import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const completed = new Set(['success','failure']);
export function previewStatus(unit, browser) {
  if (!completed.has(unit) || !completed.has(browser)) throw new Error('incomplete verification');
  return unit==='failure'||browser==='failure' ? 'preview-red' : 'preview-green';
}
export function renderBadge(unit,browser,sha) {
  const state=previewStatus(unit,browser);
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('invalid commit');
  const label=state==='preview-red'?'PRUEBAS FALLIDAS':'PRUEBAS DE ESTA VISTA PASADAS';
  return '<aside style="background:#fff5cb;color:#261c02;padding:1rem;font:1rem system-ui;border-bottom:3px solid #6b4000">'+
    '<strong>Experimental, no estable: '+label+'</strong><br>Unitaria: '+unit+' · Navegador: '+browser+
    ' · Revisión: <code>'+sha.slice(0,12)+'</code></aside>';
}
const experiments = new URL('../prototype/ui-map/experiments/',import.meta.url);
export async function catalog(directory=experiments) {
  const versions=[];
  const labels=new Set(['principal']);
  for(const name of (await readdir(directory)).sort()){
    if(!name.endsWith('.json'))continue;
    if(!/^[a-z][a-z0-9-]{0,30}\.json$/.test(name))throw Error('Invalid experiment: '+name);
    const entry=JSON.parse(await readFile(new URL(name,directory),'utf8'));
    const {id,label,...changes}=entry;
    const keys=Object.keys(changes), field=keys[0];
    if(typeof id!=='string'||!/^[a-z][a-z0-9-]{0,30}$/.test(id)||id==='principal'||name!==id+'.json'||
       typeof label!=='string'||!/^[\p{L} 0-9-]{1,36}$/u.test(label)||!label.trim()||labels.has(label.trim().toLowerCase())||
       keys.length!==1||!['hub','port'].includes(field)||!Number.isInteger(changes[field])||
       changes[field]<0||changes[field]>100||changes[field]===(field==='hub'?60:80)){
      throw Error('Invalid experiment: '+name);
    }
    labels.add(label.trim().toLowerCase());
    versions.push(entry);
  }
  return versions;
}
export async function buildPreview({output,unit,browser,sha,directory}) {
  const badge=renderBadge(unit,browser,sha);
  const input=await readFile('prototype/ui-map/index.html','utf8');
  if (!input.includes('<main>')) throw new Error('unexpected preview source');
  const marker='<script id="catalog" type="application/json">[]</script>';
  if(!input.includes(marker))throw Error('Missing catalog marker');
  const files=['board.css','board.html','engine.mjs','board.js','balance.mjs','balance.html','market.mjs','medieval.mjs','clock.mjs','frontiers.js'];
  const [css,board,source,adapter,balance,lab,market,portsSource,clock,frontiers]=await Promise.all(files.map(name=>
    readFile(new URL('../prototype/cabinet/'+name,import.meta.url),'utf8')));
  const clockImport="import {civilTime,checkHours} from './clock.mjs';";
  const medieval=portsSource.replace(clockImport,'');
  const engine=source.replace(clockImport,()=>clock).replace("import {marketModel} from './market.mjs';",()=>market);
  if(!engine.includes(market)||!engine.includes(clock)||medieval===portsSource)throw Error('Missing cabinet module');
  if(/<\/script/i.test(engine+balance+medieval+frontiers+adapter))throw Error('Unsafe inline module');
  const packaged=input.replace(marker, marker.replace('[]', JSON.stringify(await catalog(directory))))
    .replace('</style>',()=>css+'\n</style>')
    .replace('<!-- cabinet-tab -->','<button id="cabinet-tab" role="tab" aria-selected="false" aria-controls="cabinet-panel" tabindex="-1">Gobierno</button>')
    .replace('<!-- balance-lab -->',()=>lab)
    .replace('<!-- cabinet-board -->',()=>board)
    .replace('<!-- cabinet-link -->','<button id="open-network">Ver la red de influencia y las propuestas</button>')
    .replace('<!-- cabinet-module -->',()=>'<script type="module">\n'+engine+'\n'+medieval+'\n'+balance+'\n'+frontiers+'\n'+adapter+
      '\nactivate(document.getElementById("cabinet-tab"));\n</script>');
  const [entry,sourceCore,ui,ideas]=await Promise.all(['entry.html','core.mjs','ui.js','knowledge.mjs'].map(name=>
    readFile(new URL('../prototype/origins/'+name,import.meta.url),'utf8')));
  const core=sourceCore.replace("import {knowledge} from './knowledge.mjs';",()=>ideas);
  if(!core.includes(ideas))throw Error('Missing knowledge module');
  if(/<\/script/i.test(core+ui))throw Error('Unsafe origins module');
  const start=entry+'<script type="module">\n'+core+'\n'+ui+'\n</script>';
  const dir=join(output,'preview'); await mkdir(dir,{recursive:true});
  const v4=join(dir,'v4');
  await mkdir(v4,{recursive:true});
  const origins=new URL('../prototype/origins/',import.meta.url);
  for(const name of ['core','knowledge'])
    await copyFile(new URL(name+'.mjs',origins),join(dir,name+'.mjs'));
  for(const name of ['clock','stock','learning','economy','travel','contact','game','world','atlas','ui'])
    await copyFile(new URL('v4/'+name+'.mjs',origins),join(v4,name+'.mjs'));
  const campaign=await readFile(new URL('v4/index.html',origins),'utf8');
  await writeFile(join(v4,'index.html'),campaign.replace('<!-- status -->',()=>badge));
  const continuous=join(dir,'continuo');
  await mkdir(continuous,{recursive:true});
  for(const name of ['styles.css','game.mjs','map.mjs','terrain.mjs','ui.mjs','development.mjs','politics.mjs','campaign-ui.mjs','territory.mjs','timebar.mjs','timebar.css','calendar.mjs','civil.mjs','demography.mjs','census.mjs','labor.mjs','shifts.mjs','careers.mjs','resources.mjs','productivity.mjs','craft.mjs','recipes.mjs','jobs.mjs','logistics.mjs','visibility.mjs','missions.mjs','ledger.mjs','economy-ui.mjs','economy.css','graph.css','research-plan.mjs','population-ui.mjs','research-ui.mjs','knowledge-pilot.mjs','knowledge-campaign.mjs','opening-profile.mjs','lab-profile.mjs','crop-cycle.mjs', 'wild-food.mjs','source-receipts.mjs','regional-food.mjs','DirauGame-239-catalogo.json'])
    await copyFile(new URL('continuo/'+name,origins),join(continuous,name));
  const atlas=await readFile(new URL('continuo/index.html',origins),'utf8');
  if(!atlas.includes('<!-- status -->'))throw Error('Missing continuous map status marker');
  await writeFile(join(continuous,'index.html'),atlas.replace('<!-- status -->',()=>badge));
  const maplab=await readFile(new URL('../prototype/maplab/index.html',import.meta.url),'utf8');
  const mapDir=join(dir,'maplab'); await mkdir(mapDir,{recursive:true});
  await writeFile(join(mapDir,'index.html'),maplab.replace('<h1>',badge+'\n<h1>'),'utf8');
  const mapLink='<p><a href="./maplab/">Laboratorio cartografico experimental (no integrado en el juego)</a></p>';
  await writeFile(join(dir,'index.html'),packaged.replace('<main>',()=>start+'<main hidden><button id="back-home">← Volver a Orígenes</button>'+mapLink).replace('</main>',()=>'</main>'+badge),'utf8');
  await writeFile(join(output,'index.html'),'<!doctype html><html lang="es"><meta charset="utf-8"><title>DIRAU · Preview</title><p><a href="./preview/">Abrir la vista de pruebas de DIRAU</a>. No hay versión estable en este sitio.</p></html>','utf8');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await buildPreview({output:process.argv[2],unit:process.env.UNIT_RESULT,browser:process.env.BROWSER_RESULT,sha:process.env.SOURCE_SHA});
}
