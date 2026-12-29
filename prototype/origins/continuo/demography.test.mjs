import test from 'node:test';
import assert from 'node:assert/strict';
import {growCamp, demographicOutlook, setFamilyAid} from './demography.mjs';
import {createGame, foundCamp, saveGame, restoreGame, advanceTurn} from './game.mjs';
const village = {population:20, capacity:100, name:'Vega', stock:{food:100}, shortage:0};
function run(camp, days) {
  for (let i=0;i<days;i++) camp=growCamp(camp,[],0);
  return camp;
}

test('la población aporta fracciones diarias y el primer nacimiento depende del censo',()=>{
  for (const [population, days] of [[20,457],[40,229],[80,115]]) {
    const start = {...village,population};
    assert.equal(demographicOutlook(start).days, days);
    const before = run(start,days-1);
    assert.equal(before.population,population);
    assert.equal(run(before,1).population,population+1);
  }
  const near = {...village,birthProgress:364999};
  for (const blocked of [{shortage:1},{stock:{food:9}},{capacity:20},{population:1}]) {
    assert.deepEqual(run({...near,...blocked},31),{...near,...blocked});
  }
  assert.equal(growCamp(near,[],80).population,20);
});

test('la ayuda llega a los nacimientos 270 días después y conserva el gasto ya comprometido',()=>{
  const aided = {...village,familyAid:true};
  const paid=run(aided,270);
  assert.equal(paid.stock.food,82);
  assert.equal(paid.birthProgress,run(village,270).birthProgress);
  const stopped=run({...paid,familyAid:false},1);
  assert.equal(stopped.birthProgress-paid.birthProgress,1000);
  assert.equal(stopped.stock.food,82);
  const days=demographicOutlook(aided).days;
  assert.equal(days,419);
  assert.equal(run(aided,days-1).population,20);
  assert.equal(run(aided,days).population,21);
  const low=run({...aided,stock:{food:10}},1);
  assert.equal(low.stock.food,10);
  assert.equal(low.birthProgress,800);
});

test('el gasto de natalidad queda en el libro y el guardado conserva el avance',()=>{
  const world = {seed:'aid',width:1,height:1,cells:[{id:0,x:0,y:0,region:0,food:100,water:100,wood:50,copper:0,biome:'Llanura'}]};
  const game=foundCamp(createGame(world.seed),world,0);
  game.camps[0].population=20;
  const first=advanceTurn(setFamilyAid(game,0,true),world);
  assert.equal(first.ledger.find(e=>e.label==='Ayuda a la natalidad').delta,-2);
  const restored=restoreGame(saveGame(first),world);
  assert.deepEqual(advanceTurn(restored,world).camps,advanceTurn(first,world).camps);
  for(const field of [{birthProgress:365000},{aidDays:30},{familyAid:'yes'},{aidHistory:'10a'}]){
    assert.throws(()=>restoreGame(saveGame({...first,camps:[{...first.camps[0],...field}]}),world));
  }
});

test('los menores consumen y ocupan vivienda sin producir hasta cumplir 16 años', async () => {
  const {adultPopulation,validateDemography,campFoodNeed} = await import('./demography.mjs');
  const newborn = run({...village,birthProgress:364999},1);
  assert.equal(adultPopulation(newborn),20);
  assert.equal(campFoodNeed(newborn),6);
  const full = {...newborn,capacity:21};
  const eve = run(full,16*365-1);
  assert.equal(adultPopulation(eve),20);
  assert.equal(adultPopulation(run(eve,1)),21);
  for (const children of [[0],[5841],[1.5],Array(22).fill(1),'3']) {
    assert.throws(()=>validateDemography({...full,children}));
  }
});
