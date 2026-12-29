// Laboratory fixture. Each site starts stocked to isolate simulation load from starvation.
import assert from 'node:assert/strict';
import {generate} from './terrain.mjs';
import {start, elapse, loadCampaign} from './calendar.mjs';
import {enableShifts, foundCamp, saveGame} from './game.mjs';
import {isNeighborCell, neighbors} from './politics.mjs';
import {planContact, contactQuote} from './missions.mjs';

const world = generate('dirau-115');
const sites = world.cells.filter(c => c.viable && !isNeighborCell(world,c.id))
  .sort((a,b) => b.score-a.score || a.id-b.id);
for (const size of [1, 8, 24]) {
  let game = start(world.seed);
  const regions = new Set();
  for (const cell of sites) {
    if (regions.has(cell.region)) continue;
    const camp = foundCamp(start(world.seed),world,cell.id).camps[0];
    camp.stock = {food:20000, wood:100, copper:10};
    game.camps.push(camp);
    regions.add(cell.region);
    if (game.camps.length === size) break;
  }
  assert.equal(game.camps.length,size);
  for (const target of neighbors(game,world)) {
    const source = game.camps.find(c => !game.missions.some(m => m.from === c.id)
      && !contactQuote(game,world,c.id,target.id,'attack').reason);
    if (source) game = planContact(game,world,source.id,target.id,'attack');
  }
  const shifts = process.argv.includes('--shifts');
  if (shifts) for (const camp of game.camps) game = enableShifts(game, camp.id);
  const units = game.missions.length;
  assert.ok(units);
  const cpu = process.cpuUsage();
  const before = performance.now();
  const first = elapse(game,world,24*365);
  const resumed = loadCampaign(saveGame(first),world);
  const second = elapse(resumed,world,24*365);
  const ms = Math.round(performance.now()-before);
  const { user, system } = process.cpuUsage(cpu);
  const crafts = second.camps.filter(camp => camp.craft).length;
  const trips = second.shipments.length + (second.returns?.length ?? 0);
  const deadlines = crafts + trips + second.missions.length;
  assert.deepEqual(second,elapse(first,world,24*365));
  assert.equal(second.hour,24*730);
  assert.equal(second.missions.length,0);
  assert.ok(second.camps.every(c => Object.values(c.stock).every(v=>v>=0)));
  const population = second.camps.reduce((sum,c)=>sum+c.population,0);
  assert.ok(population <= size*24 && population >= size*24-units*4);
  console.log({size,shifts,units,population,ms,cpuMs:(user+system)/1000,crafts,trips,deadlines,saveBytes:Buffer.byteLength(saveGame(second)),rssMiB:Math.round(process.memoryUsage().rss/1048576)});
}
