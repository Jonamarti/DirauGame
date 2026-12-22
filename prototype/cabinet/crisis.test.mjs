import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restore} from './engine.mjs';
import {stressCases} from './stress.mjs';

function campaign(shock,limit=0){
  const g=createGame('republic',42,3,shock);
  if(limit)g.dispatch({type:'imports',id:'supply',value:limit});
  return g;
}
function through(g,month){
  for(let m=g.view().month+1;m<=month;m++)g.dispatch({type:'month',id:'m'+m});
  return g.view().last;
}
test('first divergence, exact scarcity, unemployment, delayed tax and reopening',()=>{
  const g=campaign('supply'),control=campaign('none');
  through(g,3);through(control,3);
  assert.deepEqual(g.read().reports,control.read().reports);
  const r=through(g,4);
  assert.equal(r.iron,15);
  assert.equal(r.macro.gap,25);
  assert.equal(r.macro.jobless,725);
  assert.equal(r.macro.inflation,125);
  assert.equal(r.macro.index,10125);
  assert.equal(r.taxes.income.base,2000);
  assert.equal(r.activity,94);
  assert.equal(through(g,5).taxes.income.base,1855);
  assert.equal(through(g,9).iron,15);
  assert.equal(through(g,10).iron,40);
  assert.equal(through(g,24).macro.jobless,600);
});
test('full, partial and cash-limited replacement reconcile freight and budget',()=>{
  for(const [quota,cash,actual] of [[100,1500,25],[25,1500,25],[9,1500,9],[25,19,9],[25,0,0]]){
    const g=campaign('supply',quota);
    through(g,3);
    const {cash:money,price}=g.view();
    const buy=Math.ceil((money-cash)/price);
    const loan=buy*price+cash-money;
    if(loan)g.dispatch({type:'finance',value:loan,id:'credit'});
    if(buy)g.dispatch({type:'stock',value:buy,id:'buy'});
    assert.equal(g.view().cash,cash);
    const forecast=g.preview();
    const r=through(g,4);
    assert.deepEqual(r,{...forecast,price:g.view().price});
    assert.equal(r.macro.alternative,actual);
    assert.equal(r.paid.imports,actual*2);
    assert.equal(r.iron+r.macro.gap,40);
    assert.equal(r.opening+ r.receipts+r.borrowed-r.executed,r.cash);

  }
});
test('recession is temporary, does not remove iron, replay preserves the selected path',()=>{
  const g=campaign('demand'),baseline=campaign('none');
  through(g,6);through(baseline,6);
  assert.deepEqual(g.read().reports,baseline.read().reports);
  const r=through(g,7);
  assert.equal(r.activity,78);
  assert.equal(r.macro.inflation,-44);
  assert.equal(r.macro.jobless,820);
  assert.equal(r.macro.gap,0);
  assert.equal(r.taxes.income.base,2000);
  const copy=restore(g.save());
  through(g,24);through(copy,24);
  assert.equal(g.report(11).macro.demandLoss,22);
  assert.equal(g.report(12).macro.demandLoss,0);
  assert.deepEqual(copy.read(),g.read());
  assert.equal(g.view().macro.inflation,0);
});
test('no effect outside crisis, invalid limits rejected and existing saves retain their rules',()=>{
  for(const version of [1,2]){
    const g=createGame('republic',42,version);
    assert.throws(()=>g.dispatch({type:'imports',value:1,id:'invalid'}));
    assert.throws(()=>createGame('republic',42,version,'supply'));
    through(g,10);
    assert.deepEqual(restore(g.save()).read(),g.read());
  }
  assert.throws(()=>campaign('missing'));
  const g=campaign('none',100),before=g.save();
  for(const value of [-1,101,0.5])assert.throws(()=>g.dispatch({type:'imports',value,id:'invalid'}));
  assert.equal(g.save(),before);
  through(g,24);
  assert.ok(g.read().reports.every(r=>r.paid.imports===0&&r.macro.inflation===0&&r.macro.jobless===600));
});
test('stress matrix: 15 strategies, 2 territories, 4 paths and 2 response levels',()=>{
  let games=0;
  for(const {rows,summary} of stressCases()){
    const {shock,imports}=summary;
    games++;
    for(const [i,r] of rows.entries()){
      assert.ok(r.jobless>=2&&r.jobless<=30);
      assert.ok(r.prices>0);
      const affected=['supply','combined'].includes(shock)&&i>=3&&i<=8;
      assert.equal(r.gap+r.importsPaid/2,affected?25:0);
      assert.ok(r.importsPaid<=2*imports);
    }
    assert.equal(summary.totalGap+summary.importsPaid/2,['supply','combined'].includes(shock)?150:0);
  }
  assert.equal(games,240);
  console.log('DIRAU_STRESS',JSON.stringify({games,months:games*24}));
});
