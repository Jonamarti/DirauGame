// Sweep reachable fronts without carrying any previous encounter into the next.
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start} from './calendar.mjs';
import {foundCamp, recommendedSite} from './game.mjs';
import {neighbors} from './politics.mjs';
import {contactQuote, planContact, orderCharge, resolveMissions} from './missions.mjs';

const totals = {};
for (let seed=0; seed<12; seed++) {
  const world = generate('balance-'+seed);
  const initial = start(world.seed);
  const site = recommendedSite(initial,world);
  const game = foundCamp(initial,world,site);
  game.camps[0].stock = {food:100,wood:50,copper:1};
  for (const {id} of neighbors(game,world,site)) {
    if (contactQuote(game,world,site,id,'attack').reason) continue;
    for (const tech of [[],['tools'],['tools','copperwork']]) {
      const queued = planContact({...game,tech},world,site,id,'attack',tech.includes('copperwork'));
      const entered = resolveMissions({...queued,hour:queued.missions[0].due},world);
      for (const charge of [false,true]) {
        let state = charge ? orderCharge(entered,id) : entered;
        while (state.missions[0].stage === 'battle') {
          state = resolveMissions({...state,hour:state.missions[0].due},world);
        }
        const {battle} = state.missions[0];
        const key = (tech.at(-1) ?? 'base') + (charge ? ' + asalto' : '');
        const row = totals[key] ??= {victory:0,resisted:0,retreat:0,fallen:0,wounded:0};
        row[battle.outcome]++;
        row.fallen += battle.fallen;
        row.wounded += battle.wounded;
      }
    }
  }
}
console.table(totals);
assert.ok(totals.base.victory && totals.base.retreat && totals.base.resisted);
assert.ok(totals.tools.victory > totals.base.victory);
assert.ok(totals['base + asalto'].wounded < totals.base.wounded);
