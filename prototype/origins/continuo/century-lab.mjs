// Daily isolated economy. Two settlements share a world but have no external flows.
import assert from 'node:assert/strict';
import {advanceTurn, build, createGame, foundCamp, restoreGame, saveGame} from './game.mjs';
import {civil} from './civil.mjs';

const world = {
  seed:'century', width:2, height:1,
  cells:[100,0].map((food,id) => ({id, x:id, y:0, biome:'Llanura', region:0,
    elevation:0, river:false, food, water:food, wood:100, copper:0})),
};
let game = createGame(world.seed);
for (const id of [0,1]) game = foundCamp(game, world, id);
game = advanceTurn(game, world);
for (const id of [0,1]) game = build(game, world, id, 'housing');
const births = [0,0];
for (const years of [10,20,50,100]) {
  while (civil((game.turn-1)*24).year <= years) {
    game = advanceTurn(game, world);
    for (const camp of game.camps) {
      births[camp.id] += (camp.children ?? []).filter(days=>days===16*365).length;
      assert.equal(camp.population, 24 + births[camp.id], 'Día ' + game.turn);
      assert.ok(camp.population <= camp.capacity);
    }
  }
  assert.ok(births[0] > 0);
  assert.equal(births[1],0);
  const loaded = restoreGame(saveGame(game),world);
  assert.deepEqual(advanceTurn(loaded,world), advanceTurn(game,world));
  game = loaded;
  console.log({years,day:game.turn,births:[...births],population:game.camps.map(c=>c.population)});
}
