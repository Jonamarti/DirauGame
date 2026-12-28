import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {origins} from './core.mjs';

export const tribes=['Dirau','Ardan','Lume','Nara'];
export const modes=['closed','hunt','school','trade','sharing'];
export const horizon=42, seedCount=64;
// Slots follow the selected tribe; every route reaches a real neighboring clan.
export const routes=[[3],[16,17],[18,17],[17]];
export function comparison(){
  const rows=[];
  for(const [tribe,name] of tribes.entries())for(const mode of modes){
    const completed=[],traps=[];
    for(let seed=1;seed<=seedCount;seed++){
      const g=origins(undefined,tribe,seed);
      let i=0;
      const act=a=>{assert.ok(g.view().choices.includes(a),name+' '+mode+' '+seed+' '+a);g.run(i++,a);};
      let partner;
      if(mode==='hunt')act('focus:2');
      if(mode==='school')act('school');
      if(['trade','sharing'].includes(mode)){
        for(const cell of routes[tribe])act('explore:'+cell);
        const s=g.view();
        partner=s.cells[routes[tribe].at(-1)];
        assert.ok(partner>0&&s.contacts.includes(partner));
        act('pact:'+partner);
      }
      for(let season=1;season<=horizon;season++){
        if(mode==='trade'&&g.view().choices.includes('trade:'+partner))act('trade:'+partner);
        if(mode==='sharing'&&season===7)act('teach:'+partner);
        act('next');
        const s=g.view();
        assert.ok(s.towns.every(t=>t.food>=0&&t.wood>=0));
        if(partner===undefined)assert.equal(s.pacts.length,0);
        if(s.learned.length===10){
          completed.push(season);traps.push(s.science.nodes[5].since);break;
        }
      }
    }
    const mean=a=>a.length?a.reduce((sum,n)=>sum+n,0)/a.length:null;
    const avg=mean(completed);
    const round=n=>n===null?null:Number(n.toFixed(2));
    rows.push({tribe:name,mode,finished:completed.length,unfinished:seedCount-completed.length,
      trap:round(mean(traps)),avg:round(avg),sd:round(avg===null?null:Math.sqrt(mean(completed.map(n=>(n-avg)**2)))),
      min:completed.length?Math.min(...completed):null,max:completed.length?Math.max(...completed):null});
  }
  return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const row of comparison())console.log(JSON.stringify(row));
}
