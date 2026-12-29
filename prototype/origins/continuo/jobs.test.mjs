import test from 'node:test';
import assert from 'node:assert/strict';
import { freeJobs } from './jobs.mjs';
import { census } from './census.mjs';
import { setLabor, setWatch } from './game.mjs';

test('reservas profesionales y presencia al cambiar el reparto', () => {
  const camp = {id:1, population:5, children:[1], craft:{}, labor:{
    mode:'manual', farmers:2, gatherers:0, miners:0, loggers:0, artisans:1, porters:1,
  }};
  const game = { camps:[camp], returns:[{from:1, people:1}] };
  assert.equal(freeJobs(game,camp).porters,0);
  assert.equal(freeJobs(game,camp).artisans,0);
  assert.equal(freeJobs(game,camp).farmers,2);
  const {present, absent, residents, occupied, available} = census(game,camp);
  assert.deepEqual([present, absent, residents, occupied, available],[4,1,5,1,2]);
  assert.throws(()=>setWatch(game,1,4));
  assert.throws(()=>setLabor(game,1,{...camp.labor, artisans:-1}));
  const full = setWatch(game,1,2);
  assert.equal(freeJobs(full,full.camps[0]).porters,0);
});
