import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start,elapse,loadCampaign} from './calendar.mjs';
import {initialPopulation,planFoundation,foundationQuote} from './missions.mjs';
import {saveGame,enableShifts,foundCamp,recommendedSite} from './game.mjs';
import {adultPopulation,campFoodNeed} from './demography.mjs';
import {OPENING_50,selectOpeningProfile} from './opening-profile.mjs';
const world=generate('dirau-115');
const id=5157;
const reload=g=>loadCampaign(saveGame(g),world);
const initial=(profile)=>start(world.seed,0,2,profile);
function foundation(g){const sent=planFoundation(g,world,id);return elapse(reload(sent),world,sent.missions[0].complete);}
test('nuevo perfil explícito, sin migrar versiones antiguas ni cambiarlo con expedición',()=>{
  const legacy=start(world.seed);
  const old=initial();
  assert.equal(initialPopulation(legacy),24);
  assert.equal(initialPopulation(old),40);
  const profile=selectOpeningProfile(old,OPENING_50);
  assert.equal(initialPopulation(profile),50);
  assert.deepEqual(reload(profile),profile);
  assert.deepEqual(selectOpeningProfile(profile,undefined),old);
  assert.throws(()=>start(world.seed,0,undefined,OPENING_50));
  assert.throws(()=>start(world.seed,0,2,'unknown'));
  assert.throws(()=>selectOpeningProfile(planFoundation(profile,world,id),undefined));
  assert.throws(()=>foundCamp(profile,world,id));
  assert.equal(foundation(legacy).camps[0].capacity,24);
  assert.equal(foundation(old).camps[0].capacity,48);
});
test('expedición de 50: edades mixtas, 64 plazas y existencias reales, sin población duplicada',()=>{
  const g=initial(OPENING_50);
  assert.match(foundationQuote(g,world,id).cost,/50 personas, 25 alimento/);
  const sent=planFoundation(g,world,id);
  assert.equal(sent.missions[0].people,50);
  assert.equal(sent.missions[0].children.length,6);
  assert.equal(sent.missions[0].elders,4);
  assert.equal(sent.missions[0].families.reduce((n,x)=>n+x.count,0),22);
  for(const hours of [1,sent.missions[0].travel,sent.missions[0].travel+12,sent.missions[0].complete-1]){
    const a=elapse(sent,world,hours);
    assert.deepEqual(reload(a),a);
    assert.equal(a.missions[0].children[0],sent.missions[0].children[0]-Math.floor(a.hour/24));
    assert.deepEqual(elapse(reload(a),world,sent.missions[0].complete-a.hour),elapse(sent,world,sent.missions[0].complete));
  }
  const done=elapse(sent,world,sent.missions[0].complete);
  const c=done.camps[0];
  assert.equal(c.population,50);
  assert.equal(adultPopulation(c),44);
  assert.equal(c.capacity,64);
  assert.equal(c.stock.food,25);
  assert.equal(c.stock.wood,8);
  assert.equal(c.children.length,6);
  assert.equal(c.elders,4);
  assert.equal(campFoodNeed(c),13);
  assert.deepEqual(reload(done),done);
});
test('no acepta mezclar perfil, censo o capacidad incompatible en el guardado',()=>{
  const sent=planFoundation(initial(OPENING_50),world,id);
  assert.throws(()=>reload({...sent,openingProfile:undefined}));
  assert.throws(()=>reload({...sent,openingProfile:'unknown'}));
  assert.throws(()=>reload({...sent,missions:[{...sent.missions[0],children:[1]}]}));
  const done=foundation(initial(OPENING_50));
  assert.throws(()=>reload({...done,openingProfile:undefined}));
  assert.throws(()=>reload({...done,camps:[{...done.camps[0],baseHousing:48}]}));
});
test('Vega: un año de jornadas sostenibles y nacimientos sin cambiar los límites de fecundidad',()=>{
  const base=foundation(initial(OPENING_50));
  let g=enableShifts(base,id);
  const end=elapse(g,world,365*24);
  assert.equal(end.hour,g.hour+365*24);
  assert.equal(end.camps[0].shortage,0);
  assert.ok(end.camps[0].population>50);
  const middle=elapse(g,world,180*24);
  assert.deepEqual(elapse(reload(middle),world,185*24),end);
  assert.deepEqual(reload(end),end);
});

test('expansión conserva las cohortes y usa las plazas originales de las colonias',()=>{
  let g=elapse(foundation(initial(OPENING_50)),world,48);
  const sent=planFoundation(g,world,4546,'Mina',10);
  assert.equal(sent.camps[0].population,40);
  assert.equal(sent.camps[0].children.length,6);
  assert.equal(sent.missions[0].people,10);
  assert.equal(sent.missions[0].children,undefined);
  const done=elapse(reload(sent),world,sent.missions[0].complete-sent.hour);
  assert.deepEqual(done.camps.map(c=>[c.population,c.capacity]),[[40,64],[10,24]]);
  assert.equal(done.camps.reduce((n,c)=>n+c.population,0),50);
  assert.deepEqual(reload(done),done);
});

test('doce campañas recomendadas, tres semillas y cuatro tribus: 365 días sin escasez',()=>{
  for(const seed of ['dirau-115','dirau-233','Orígenes']){
    const w=generate(seed);
    for(const tribe of [0,1,2,3]){
      let g=start(seed,tribe,2,OPENING_50);
      const site=recommendedSite(g,w);
      g=planFoundation(g,w,site);
      g=elapse(g,w,g.missions[0].complete);
      g=enableShifts(g,site);
      let first=null;
      for(let d=1;d<=365;d++){
        g=elapse(g,w,24);
        if(first===null&&g.camps[0].population>50)first=d;
        assert.equal(g.camps[0].shortage,0,`${seed}/${tribe}/día ${d}`);
      }
      assert.equal(first,85);
      assert.equal(g.camps[0].population,54);
      assert.deepEqual(loadCampaign(saveGame(g),w),g);
    }
  }
});
