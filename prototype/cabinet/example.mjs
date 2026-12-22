// Run with Node, no browser or server needed. The output is also a loadable save.
import {createGame,restore} from './engine.mjs';
import assert from 'node:assert/strict';
const game=createGame('autonomy',42);
let id=0;
function send(type,fields={}){
  game.dispatch({id:'demo-'+ ++id,type,...fields});
}
function negotiate(action,key){
  send('diplomacy',{action,key});
}
send('rates',{key:'income',value:20});
send('budget',{key:'education',value:80});
send('ownership',{key:'energy',value:75});
send('buy',{key:'trucks',value:4});
send('stock',{value:4});
send('month');
for(const key of ['west','union']){
  negotiate('talk',key);
  negotiate('support',key);
}
negotiate('talk','parent');
negotiate('talk','parent');
negotiate('independence','parent');
for(let i=0;i<11;i++)send('month');
assert.deepEqual(restore(game.save()).view(),game.view());
for(const r of game.read().reports){
  console.error(r.month,'caja',r.cash,'resultado',r.result,'apoyo',r.support,'hierro',r.iron);
}
console.log(game.save());
