import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeFixture, advance, issueMove, select, camera} from './fixture.mjs';
test('four communities and unique combatants',()=>{const s=makeFixture();assert.equal(s.communities.length,4);assert.ok(s.communities.every(c=>c.population>=100&&c.population<=800&&c.count>=10&&c.count<=100));assert.equal(new Set(s.units.map(u=>u.id)).size,s.units.length);assert.equal(s.units.length,80)});
test('single and group selection, no foreign unit orders',()=>{const s=makeFixture();assert.deepEqual(select(s,'A-1',false),['A-1']);assert.equal(select(s,'A-1',true).length,24);assert.deepEqual(select(s,'B-1',true),[])});
test('pending order moves only after delivery',()=>{const s=makeFixture(),p=s.units[0];const q=issueMove(s,['A-1'],220,220);assert.equal(q.orders.length,1);assert.deepEqual(advance(q,4).units[0],p);assert.equal(advance(q,5).units[0].x,p.x);assert.equal(advance(q,5).units[0].y,p.y);assert.notDeepEqual(advance(q,6).units[0],p);assert.equal(advance(q,1000).units[0].x,220)});
test('invalid orders and time preserve state',()=>{const s=makeFixture();for(const args of [[[],220,220],[['B-1'],220,220],[['A-1'],220,10],[['A-1'],NaN,220],[['A-1'],-1,220]])assert.equal(issueMove(s,...args),s);assert.equal(advance(s,-1),s);assert.equal(advance(s,0),s);assert.equal(advance(s,1.5),s)});
test('batch, partition, and camera independent',()=>{const s=issueMove(makeFixture(),['A-1','A-2'],220,220);assert.deepEqual(advance(s,30),advance(advance(s,10),20));const before=JSON.stringify(s);assert.deepEqual(camera(2,500,300),[250,150,500,300]);assert.equal(JSON.stringify(s),before)});
test('queued replacement and arrival',()=>{let s=issueMove(makeFixture(),['A-1'],220,220);s=advance(s,2);s=issueMove(s,['A-1'],240,240);assert.equal(s.orders.length,1);assert.equal(s.orders[0].due,7);assert.equal(advance(s,1000).units[0].y,240)});
test('invalid selections and unsafe counters leave pending orders intact',()=>{
  const pending=issueMove(makeFixture(),['A-1'],220,220);
  for(const [state,ids] of [
    [pending,['A-1',,'A-2']],
    [{...pending,t:Number.MAX_SAFE_INTEGER-4},['A-1']],
    [{...pending,seq:Number.MAX_SAFE_INTEGER},['A-1']]
  ]){
    const before=structuredClone(state);
    assert.equal(issueMove(state,ids,240,240),state);
    assert.deepEqual(state,before);
  }
  const last=issueMove({...makeFixture(),t:Number.MAX_SAFE_INTEGER-5},['A-1'],240,240);
  assert.equal(last.orders[0].due,Number.MAX_SAFE_INTEGER);
  assert.deepEqual(advance(last,5).units[0].target,{x:240,y:240});
});
