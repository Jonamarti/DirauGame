import {createGame,restore} from './engine.mjs';
import assert from 'node:assert/strict';
const rows=['escenario,crisis,politica,mes,caja,ventas_publicas,ventas_declaradas,ventas_ocultas,corrupcion,cobre_importado,stock_proveedor,lotes,carga_t,poblacion'];
for(const scenario of ['republic','autonomy'])for(const shock of ['none','combined'])for(const policy of ['base','sin-cobre','inspeccion']){
 let g=createGame(scenario,42,7,shock);
 if(policy==='sin-cobre')g.dispatch({type:'market',key:'copper',value:0,id:'stop'});
 if(policy==='inspeccion')g.dispatch({type:'budget',key:'inspection',value:30,id:'audit'});
 for(let i=0;i<240;i++){
  if(i===120){const next=g.preview();g=restore(g.save());assert.deepEqual(g.preview(),next)}
  g.dispatch({type:'month',id:'m'+i});
  const r=g.report(i),m=r.market,f=m.food;
  for(const x of Object.values(m.goods))assert.equal(x.open+x.produced+x.imported,x.used+x.exported+x.waste+x.close);
  assert.equal(r.cash,r.openingBeforeOrders+r.capital+r.financing+r.cashFlow);
  assert.equal(m.closingFunds-m.openingFunds+Object.values(m.partners).reduce((a,p)=>a+p.closeCash-p.openCash,0),r.paid.imports);
  assert.equal(m.goods.chips.produced,m.goods.copper.used);
  assert.ok(m.freight<=80);
  if(policy==='sin-cobre')assert.equal(m.goods.chips.produced,0);
  rows.push([scenario,shock,policy,i+1,r.cash,f.publicSales,f.declared,f.hidden,f.corruption,m.goods.copper.imported,m.partners.west.stock.copper,m.goods.chips.produced,m.freight,g.demographics().people].join(','));
 }
}
console.log(rows.join('\n'));
