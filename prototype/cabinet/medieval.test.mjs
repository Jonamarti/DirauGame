import test from 'node:test';
import assert from 'node:assert/strict';
import {ports} from './medieval.mjs';
const sum=a=>a.reduce((x,y)=>x+y,0);
test('input bottlenecks propagate and policies cannot create cargo',()=>{
  const s=ports.start();
  for(const [stop,product] of [['flour','bread'],['coal','iron'],['salt','cured']]){
    const a=structuredClone(s);
    a.stock[stop]=0;
    const r=ports.step(a,{stop});
    assert.equal(r.goods[product].made,0);
  }
  for(const aid of ['grant','loan','stake']){
    const r=ports.step(s,{stop:'wood',aid,route:false});
    assert.equal(r.goods[aid==='loan'?'wood':'boat'].made,0);
    assert.equal(r.goods.boat.sold,0);
    assert.equal(r.state.cash.crown,s.cash.crown);
  }
  assert.deepEqual(s,ports.start());
});
test('cash, physical flows and labour reconcile across seasonal campaigns',()=>{
  for(const aid of ['none','grant','loan','stake']){
    let s=ports.start();
    for(let i=0;i<240;i++){
      const policy={aid,stop:i%7===0?'wood':'',tax:i%4*10,release:i%5===0};
      const r=ports.step(s,policy);
      for(const [k,g] of Object.entries(r.goods)){
        assert.equal(g.open+g.made+g.bought+g.released,g.used+g.eaten+g.waste+g.tax+g.sold+g.end,k);
        assert.ok(g.end>=0);
        assert.equal(s.foreign[k]+g.sold-g.bought,r.state.foreign[k]);
      }
      assert.equal(sum(Object.values(s.cash)),sum(Object.values(r.state.cash)));
      assert.ok(Object.values(r.state.cash).every(x=>Number.isSafeInteger(x)&&x>=0));
      assert.equal(s.granary+r.goods.grain.tax-r.goods.grain.released,r.state.granary);
      assert.equal(r.jobs,sum(r.rows.map(x=>x.jobs)));
      assert.equal(r.value,sum(r.sectors.map(x=>x.value)));
      assert.ok(r.jobs<=r.capacity);
      s=r.state;
    }
  }
});
test('winter liquidity, outside route, dividends, repayment and closure',()=>{
  let s=ports.start();
  for(let i=0;i<3;i++)s=ports.step(s).state;
  assert.equal(s.idle,3);
  assert.equal(ports.step(s,{aid:'grant'}).goods.boat.made,0);
  for(const aid of ['grant','stake','loan']){
    s=ports.start();
    for(let i=0;i<12;i++){
      const r=ports.step(s,{aid});
      assert.equal(r.goods.boat.sold,1);
      if(!i){assert.equal(r.aid,830);assert.equal(r.goods.wood.bought,850)}
      s=r.state;
    }
    assert.equal(s.debt,0);
    if(aid==='stake')assert.ok(s.share>0&&s.cash.crown>6000-1290);
  }
  assert.equal(ports.step(ports.start(),{aid:'grant',route:false}).aid,0);
});
test('tax only on new grain, summer salt and advice bands',()=>{
  let s=ports.start();
  for(let i=1;i<=12;i++){
    const r=ports.step(s);
    assert.equal(r.goods.grain.tax,i===8?900:0);
    assert.equal(r.goods.salt.made,i>=6&&i<=9?210:0);
    if(i===7){
      const a=ports.forecast(r,{},10),b=ports.forecast(r,{},90);
      assert.ok(a.grain.high-a.grain.low>b.grain.high-b.grain.low);
      assert.ok(b.grain.high>=16&&b.grain.low<=16);
    }
    s=r.state;
  }
  assert.throws(()=>ports.step(s,{tax:99}));
});
test('the harvest requires autumn sowing and avoids taxing residual grain',()=>{
  let a=ports.start(),b=ports.start();
  for(let i=1;i<=20;i++){
    const r=ports.step(a,{stop:i===11?'grain':''}),control=ports.step(b);
    if(i===11){
      assert.equal(control.goods.grain.used,2500);
      assert.equal(r.state.sown,0);
    }
    if(i===20){
      assert.equal(r.goods.grain.made,0);
      assert.equal(control.goods.grain.tax,900);
    }
    a=r.state;b=control.state;
  }
});
