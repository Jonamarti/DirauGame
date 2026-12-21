import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
export async function buildPreview({output,unit,browser,sha}) {
  const badge=renderBadge(unit,browser,sha);
  const input=await readFile('prototype/ui-map/index.html','utf8');
  if (!input.includes('<main>')) throw new Error('unexpected preview source');
  const dir=join(output,'preview'); await mkdir(dir,{recursive:true});
  await writeFile(join(dir,'index.html'),input.replace('<main>',badge+'\n<main>'),'utf8');
  await writeFile(join(output,'index.html'),'<!doctype html><html lang="es"><meta charset="utf-8"><title>DIRAU · Preview</title><p><a href="./preview/">Abrir la vista de pruebas de DIRAU</a>. No hay versión estable en este sitio.</p></html>','utf8');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await buildPreview({output:process.argv[2],unit:process.env.UNIT_RESULT,browser:process.env.BROWSER_RESULT,sha:process.env.SOURCE_SHA});
}
