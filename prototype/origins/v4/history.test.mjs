import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fixture from '../fixtures/v3.json' with {type:'json'};
import {origins} from '../core.mjs';

test('v3 · archivo original y primera orden divergente',()=>{
  const {save,states}=fixture;
  const g=origins(JSON.stringify({...save,actions:[]}));
  save.actions.forEach((action,i)=>{
    g.run(i,action);
    const digest=createHash('sha256').update(JSON.stringify(g.view())).digest('hex');
    assert.equal(digest,states[i],'orden '+i);
  });
  assert.deepEqual(origins(JSON.stringify(save)).view(),g.view());
  assert.deepEqual(JSON.parse(g.save()),save);
});
