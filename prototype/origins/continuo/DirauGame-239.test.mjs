// Propuesta local para #239. Colocar junto al JSON y a los módulos de la PR 238
// en prototype/origins/continuo. Ver la revisión exacta en lab.sha.
// Este ensayo solo consulta los módulos. No activa un perfil ni escribe partidas.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {generate} from './terrain.mjs'
import {civil} from './civil.mjs'
import {wildHour,createWild,restoreWild,SOURCES,sourceSpec,dailyWildBudget} from './wild-food.mjs'
import {emptySources,settleSources,accrueSources} from './source-receipts.mjs'
import {UNIT} from './shifts.mjs'
import {beginSowing,createCropTrial,CROP_SPEC} from './crop-cycle.mjs'
import {campFoodNeed} from './demography.mjs'
const d=JSON.parse(readFileSync(new URL('./DirauGame-239-catalogo.json',import.meta.url)))
const f=d.fixture,p=f.syntheticParameters,cell=generate(f.seed).cells[f.siteId],g=id=>d.groups.find(x=>x.id===id)
const start=m=>{let h=0;while(civil(h).month!==m)h+=24;return h}
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
const cap=sourceSpec(cell)
const scale=(n,b)=>Math.floor(n*b/p.denominator)
const visible=(known,access)=>known && access ? [f.target] : []
function run(access,{workers=f.gatherers,month=f.month,known=true,reload=false}={}){
 const h=start(month),share=access?p.oysterShareOfFishWithAccess:p.oysterShareOfFishWithoutAccess
 const can=visible(known,access).includes(f.target)
 const factor=g(f.target).season.preferredMonths.includes(month)?p.peakAccessible:p.offPeakOysterAccessible
 let trial=createWild(cell,h),ledger=emptySources(),total=0
 const opening=scale(cap.fish,share)
 let bed=opening
 for(let t=h;t<h+f.workHours;t++){
   const grant=can?workers:0
   const x=wildHour(trial,cell,t,workers,{plants:0,game:0,fish:grant})
   assert.equal(x.recovered.fish,0) // Reserva completa al comenzar el día.
   const gain=Math.min(bed,scale(scale(x.gains.fish,share),factor))
   bed-=gain
   // Se descuenta solo lo extraído del banco. No se vuelve a abonar como pescado.
   trial={...x.state,stocks:{...x.state.stocks,fish:trial.stocks.fish-gain}}
   assert.equal(trial.stocks.fish,cap.fish-opening+bed)
   ledger=accrueSources(ledger,{plants:0,game:0,fish:gain},gain);total+=gain
   if(reload&&t===h+11){let raw=JSON.parse(JSON.stringify({trial,ledger,total,bed}));trial=restoreWild(raw.trial,cell,t+1);ledger=raw.ledger;total=raw.total;bed=raw.bed}
 }
 const close=settleSources(ledger,total)
 assert.equal(close.quantity*UNIT+sum(close.remainder),opening-bed)
 assert.equal(close.quantity,close.receipts.reduce((a,r)=>a+r.quantity,0))
 const consumed=campFoodNeed(f)
 assert.equal(consumed,f.foodNeedPerDay)
 assert.ok(f.initialFood>=consumed)
 return {points:total,receipt:close.quantity,carry:sum(close.remainder),stock:f.initialFood+close.quantity-consumed}
}
test('Estructura, claves, fuentes y presupuestos de los doce meses',()=>{
 assert.deepEqual(d.lab.nativeSources,SOURCES);assert.equal(d.lab.pointsPerFood,UNIT);assert.equal(cell.biome,f.biome)
 assert.equal(new Set(d.groups.map(x=>x.id)).size,5);assert.equal(sum(p.plantShares),10000)
 for(let x of d.groups){
  assert.ok(x.budget==='crop'||SOURCES.includes(x.budget))
  for(let id of [...x.evidence.flatMap(e=>e.refs),...x.season.refs,...x.foodUse.analogyRefs??[]])assert.ok(d.sources[id],id)
  for(let e of x.evidence)if(e.dating)assert.ok(e.dating.older>=e.dating.younger)
  assert.ok(x.season.preferredMonths.every(m=>m>0&&m<=12))
 }
 assert.ok(cap.fish>0);assert.equal(sum(cap),(cell.food*4+cell.water)*UNIT)
 for(let m=1;m<=12;m++)for(const resource of [cap,dailyWildBudget(cell,start(m))]){
 let split=Object.values(p.plantShares).map(b=>scale(resource.plants,b))
 assert.ok(resource.plants-sum(split)>=0&&resource.plants-sum(split)<3)
 let oysters=scale(resource.fish,p.oysterShareOfFishWithAccess)
 assert.ok(oysters<=resource.fish)
 }
})
test('Descubrir sin trabajar no produce alimento',()=>{
 assert.deepEqual(visible(false,true),[]);assert.deepEqual(visible(true,false),[])
 assert.equal(run(true,{known:false}).points,0);assert.equal(run(true,{workers:0}).points,0)
})
test('Estuario e interior con recarga intermedia de la reserva y las fracciones',()=>{
 const A=run(true),B=run(false);console.log({A,B})
 assert.deepEqual(run(true,{reload:true}),A);assert.deepEqual(run(false,{reload:true}),B)
 assert.equal(B.points,0);assert.ok(A.receipt>0);assert.equal(A.stock-B.stock,A.receipt)
})
test('Enero mantiene una oportunidad menor que abril',()=>{
 let january=run(true,{month:1});console.log({january})
 assert.ok(january.points>0&&january.points<run(true).points)
})
test('El piloto agrícola rechaza la siembra sin semilla',()=>{
 assert.equal(g('grain').season.specId,CROP_SPEC.id)
 assert.throws(()=>beginSowing(createCropTrial({siteId:cell.id,parcelId:0,hour:start(4),seeds:f.initialSeeds}),start(4)),/semilla/)
})

test('El hábitat común admite los mismos grupos vegetales y la bellota queda pendiente',()=>{
 const plants=d.groups.filter(x=>x.budget==='plants')
 const usable=(habitat,month,tech)=>plants.filter(x=>habitat.includes(x.requiresHabitat)
   && x.season.preferredMonths.includes(month)
   && (!x.foodUse.requiresCapability||tech.includes(x.foodUse.requiresCapability))).map(x=>x.id)
 for(const variant of Object.values(f.variants)){
   const tags=[...f.commonHabitat,...Object.keys(variant).filter(k=>variant[k])]
   assert.deepEqual(usable(tags,9,[]),['hazelnut','pome'])
   assert.deepEqual(usable(tags,9,['acornProcessing']),['hazelnut','acorn','pome'])
   assert.deepEqual(usable(tags,4,['acornProcessing']),[])
   assert.deepEqual(usable(tags.filter(x=>x!=='hazelPatch'),9,[]),['pome'])
 }
})
