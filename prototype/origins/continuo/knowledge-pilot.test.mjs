import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATLAS_PILOT, createKnowledgeLaboratory, observeWork, studyKnowledge, visibleIdeas,
  researchStatus, capabilityStatus, restoreKnowledge, validateCatalog,
} from './knowledge-pilot.mjs';

const site = () => createKnowledgeLaboratory('vega');
const event = (sequence, role, hours, context = [], expertise = 0) =>
  ({sequence, role, personHours:hours, context, expertise});
const study = (sequence, key, hours, people = 1, context = []) =>
  ({sequence,key,personHours:hours,people,context});

test('catálogo: IDs estables, referencias válidas, sin ciclos; las ideas ocultas no salen al comienzo', () => {
  assert.equal(validateCatalog(ATLAS_PILOT),true);
  assert.equal(Object.keys(ATLAS_PILOT).length,17);
  assert.deepEqual(visibleIdeas(site()),[]);
  assert.throws(()=>validateCatalog({...ATLAS_PILOT, stoneSelection:{...ATLAS_PILOT.stoneSelection,idea:[['unknown']]}}),/referencia/);
  assert.throws(()=>validateCatalog({...ATLAS_PILOT, stoneSelection:{...ATLAS_PILOT.stoneSelection,idea:[['stoneFlakes']]}}),/ciclo/);
});

test('trabajo con oportunidad pertinente revela una idea; otro oficio o contexto no cuenta', () => {
  let s=site();
  s=observeWork(s,event(1,'farmers',120,['stone'])).state;
  s=observeWork(s,event(2,'gatherers',120,[])).state;
  assert.deepEqual(visibleIdeas(s),[]);
  assert.equal(s.evidence.stoneSelection,undefined);
  const a=observeWork(s,event(3,'gatherers',8,['stone']));
  assert.deepEqual(a.discovered,['stoneSelection']);
  assert.deepEqual(visibleIdeas(a.state),['stoneSelection']);
  assert.equal(s.ideas.length,0);
  assert.equal(capabilityStatus(a.state,'stoneSelection',[]).allowed,false);
});

test('la experiencia acorta el umbral y la evidencia se conserva tras recargar', () => {
  const first=observeWork(site(),event(1,'gatherers',3,['stone'])).state;
  const reopened=restoreKnowledge(JSON.stringify(first));
  assert.deepEqual(reopened,first);
  const next=event(2,'gatherers',3,['stone'],1);
  assert.deepEqual(observeWork(reopened,next),observeWork(first,next));
  assert.deepEqual(observeWork(first,next).discovered,['stoneSelection']);
  assert.deepEqual(observeWork(first,event(2,'gatherers',3,['stone'])).discovered,[]);
});

test('una observación jamás se contabiliza dos veces y no hay saltos de secuencia',()=>{
  const first=observeWork(site(),event(1,'gatherers',8,['stone'])).state;
  assert.strictEqual(observeWork(first,event(1,'gatherers',8,['stone'])).state,first);
  assert.throws(()=>observeWork(first,event(1,'gatherers',9,['stone'])),/reutilizada/);
  assert.throws(()=>observeWork(first,event(3,'gatherers',1,['stone'])),/secuencia/);
  assert.throws(()=>observeWork(first,event(2,'gatherers',-1,['stone'])),/horas/);
});

test('descubrimiento y requisitos de investigación son distintos; se puede intuir antes de disponer',()=>{
  let s=observeWork(site(),event(1,'gatherers',12,['wildPlants'])).state;
  assert.ok(s.ideas.includes('plantGrowth'));
  s=observeWork(s,event(2,'farmers',24,['seeds'])).state;
  assert.ok(s.ideas.includes('seedSelection'));
  assert.ok(s.ideas.includes('sowing')===false);
  assert.equal(researchStatus(s,'seedSelection',['seeds']).allowed,false);
  assert.throws(()=>studyKnowledge(s,study(3,'seedSelection',8,1,['seeds'])),/requisitos/);
  assert.equal(s.sequence,2);
});

test('rutas alternativas de descubrimiento y conocimientos básicos completables en pocas jornadas',()=>{
  let s=site();
  s=observeWork(s,event(1,'gatherers',16,['embers'])).state;
  assert.ok(s.ideas.includes('fireKeeping'));
  s=studyKnowledge(s,study(2,'fireKeeping',8,1,['embers'])).state;
  s=observeWork(s,event(3,'artisans',24,['dryFuel'])).state;
  assert.ok(s.ideas.includes('fire'));
  s=studyKnowledge(s,study(4,'fire',16,1,['dryFuel'])).state;
  assert.ok(s.known.includes('fire'));
  assert.equal(capabilityStatus(s,'fire',[]).allowed,false);
  assert.equal(capabilityStatus(s,'fire',['hearth','dryFuel']).allowed,true);
});

test('las dos rutas AND/OR son alternativas auténticas',()=>{
  let s=observeWork(site(),event(1,'miners',8,['stone'])).state;
  s=studyKnowledge(s,study(2,'stoneSelection',8,1,['stone'])).state;
  s=observeWork(s,event(3,'artisans',24,['stone'])).state;
  assert.ok(s.ideas.includes('stoneFlakes'));
  s=studyKnowledge(s,study(4,'stoneFlakes',8,1,['stone'])).state;
  s=observeWork(s,event(5,'artisans',24,['stone'])).state;
  assert.ok(s.ideas.includes('tools'));
  assert.equal(researchStatus(s,'tools',['stone']).allowed,true);
  s=studyKnowledge(s,study(6,'tools',16,2,['stone'])).state;
  assert.equal(capabilityStatus(s,'tools',[]).allowed,false);
  assert.equal(capabilityStatus(s,'tools',['stoneTool']).allowed,true);
});

test('estudio parcial persiste, nunca concede capacidad antes de terminar',()=>{
  let s=observeWork(site(),event(1,'gatherers',12,['wildPlants'])).state;
  const p=studyKnowledge(s,study(2,'plantGrowth',4,1,['wildPlants'])).state;
  assert.equal(p.study.plantGrowth,4);
  assert.equal(capabilityStatus(p,'plantGrowth',['wildPlants']).allowed,false);
  const r=restoreKnowledge(JSON.stringify(p));
  assert.deepEqual(studyKnowledge(r,study(3,'plantGrowth',4,1,['wildPlants'])),studyKnowledge(p,study(3,'plantGrowth',4,1,['wildPlants'])));
});

test('cada localidad mantiene su evidencia y sus ideas independientes',()=>{
  const a=observeWork(site(),event(1,'gatherers',8,['stone'])).state;
  const b=createKnowledgeLaboratory('mina');
  assert.equal(a.ideas.length,1);
  assert.equal(b.ideas.length,0);
  assert.equal(b.site,'mina');
  assert.throws(()=>restoreKnowledge(JSON.stringify({...a,ideas:['unknown']})),/guardado/);
  assert.throws(()=>restoreKnowledge(JSON.stringify({...a,known:['fire']})),/guardado/);
  assert.throws(()=>restoreKnowledge(JSON.stringify({...a,evidence:{stoneSelection:-1}})),/guardado/);
});

test('ruta alternativa de herramientas por pulido, sin estudiar talla de lascas',()=>{
  let s=observeWork(site(),event(1,'miners',8,['stone'])).state;
  s=studyKnowledge(s,study(2,'stoneSelection',8,1,['stone'])).state;
  s=observeWork(s,event(3,'artisans',32,['stone','abrasive'])).state;
  assert.ok(s.ideas.includes('stonePolish'));
  s=studyKnowledge(s,study(4,'stonePolish',32,2,['stone','abrasive'])).state;
  s=observeWork(s,event(5,'artisans',24,['stone'])).state;
  assert.ok(s.ideas.includes('tools'));
  assert.ok(!s.known.includes('stoneFlakes'));
  s=studyKnowledge(s,study(6,'tools',16,2,['stone'])).state;
  assert.ok(s.known.includes('tools'));
});

test('la siembra se intuye sin herramientas; medios reales y una vía completa habilitan el estudio',()=>{
  let s=observeWork(site(),event(1,'gatherers',12,['wildPlants'])).state;
  s=studyKnowledge(s,study(2,'plantGrowth',8,1,['wildPlants'])).state;
  s=observeWork(s,event(3,'farmers',24,['seeds'])).state;
  s=studyKnowledge(s,study(4,'seedSelection',16,1,['seeds'])).state;
  s=observeWork(s,event(5,'farmers',40,['seeds','soil'])).state;
  assert.ok(s.ideas.includes('sowing'));
  assert.equal(researchStatus(s,'sowing',['seeds','soil']).allowed,false);
  s=studyKnowledge(s,study(6,'soilPreparation',24,2,['soil'])).state;
  assert.equal(researchStatus(s,'sowing',['soil']).reason,'faltan medios de experimentación');
  s=studyKnowledge(s,study(7,'sowing',32,2,['seeds','soil'])).state;
  assert.ok(!s.known.includes('tools'));
  assert.equal(capabilityStatus(s,'sowing',['selectedSeed']).allowed,false);
  assert.equal(capabilityStatus(s,'sowing',['selectedSeed','cultivatedPlot']).allowed,true);
});

test('la repetición del estudio no consume horas ni altera estado; una petición rechazada no avanza secuencia',()=>{
  const a=observeWork(site(),event(1,'gatherers',12,['wildPlants'])).state;
  const command=study(2,'plantGrowth',4,1,['wildPlants']);
  const b=studyKnowledge(a,command).state;
  assert.strictEqual(studyKnowledge(b,command).state,b);
  assert.throws(()=>studyKnowledge(b,study(2,'plantGrowth',8,1,['wildPlants'])),/reutilizada/);
  assert.throws(()=>studyKnowledge(b,study(3,'plantGrowth',4,1,[])),/medios/);
  assert.deepEqual(restoreKnowledge(JSON.stringify(b)),b);
});
