// MIL-07a static contract oracles, not a research or production engine.
import {readFileSync} from 'node:fs';
const v=JSON.parse(readFileSync(new URL('./military-learning-vectors.json',import.meta.url),'utf8'));
function verify(v){
 let count=0;
 const int=n=>Number.isSafeInteger(n)&&n>=0&&!Object.is(n,-0);
 const id=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(s);
 const unique=a=>new Set(a).size===a.length;
 const same=(name,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(name+': expected '+JSON.stringify(b)+' observed '+JSON.stringify(a));count++};
 function graph(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>128)return 'invalid';
  const nodes=new Map();
  for(const row of rows){
   if(!Array.isArray(row)||row.length!==2)return 'invalid';
   const [key,groups]=row;
   if(!id(key)||nodes.has(key)||!Array.isArray(groups)||!groups.length)return 'invalid';
   if(groups.some(g=>!Array.isArray(g)||!g.every(id)||!unique(g)||(g.length===0&&groups.length!==1)))return 'invalid';
   if(!unique(groups.map(g=>JSON.stringify([...g].sort()))))return 'invalid';
   nodes.set(key,groups);
  }
  for(const groups of nodes.values())for(const g of groups)for(const dep of g)if(!nodes.has(dep))return 'reference';
  const visiting=new Set(),done=new Set();
  function cycle(n){
   if(visiting.has(n))return true;
   if(done.has(n))return false;
   visiting.add(n);
   for(const g of nodes.get(n))for(const d of g)if(cycle(d))return true;
   visiting.delete(n);done.add(n);return false;
  }
  return [...nodes.keys()].some(cycle)?'cycle':'valid';
 }
 function requirements(node,known){
  const g=new Map(v.graph);
  if(!g.has(node)||!Array.isArray(known)||!unique(known)||!known.every(k=>g.has(k)))return null;
  return g.get(node).some(group=>group.every(k=>known.includes(k)));
 }
 function action(kind,c){
  if(!['produce','equip','practice','use'].includes(kind)||!Array.isArray(c.known)||!unique(c.known)||!c.known.every(k=>new Map(v.graph).has(k))||![c.idea,c.opportunity,c.station,c.adopted,c.authorized].every(x=>typeof x==='boolean')||![c.materials,c.equipment].every(x=>x===null||int(x))||!int(c.practice))return 'invalid';
  if(!c.authorized)return 'authority';
  if(!c.known.includes(kind==='produce'?'method':'operation'))return 'knowledge';
  if(!c.opportunity)return 'opportunity';
  if(kind==='produce')return !c.station?'station':c.materials===null?'unresolved':c.materials<2?'materials':'eligible';
  if(c.equipment===null)return 'unresolved';
  if(c.equipment<1)return 'equipment';
  if(kind==='use'&&c.practice<40)return 'practice';
  if(kind==='use'&&!c.adopted)return 'adoption';
  return 'eligible';
 }
 function evidence(now,rows){
  if(!int(now))return null;
  const ids=new Map(),roots=new Map(),g=new Map(v.graph);let total=0;
  for(const r of rows){
   if(!Array.isArray(r)||r.length!==9)return null;
   const [report,root,node,holder,observed,received,authorized,accepted,points]=r;
   if(!id(report)||(root!==null&&!id(root))||!g.has(node)||!id(holder)||![observed,received,points].every(int)||observed>received||typeof authorized!=='boolean'||typeof accepted!=='boolean')return null;
   const key=JSON.stringify(r);
   if(ids.has(report)){if(ids.get(report)!==key)return null;continue}ids.set(report,key);
   if(received>now||!authorized||!accepted||root===null||holder!=='actor-a'||node!=='method')continue;
   if(roots.has(root)){if(roots.get(root)!==points)return null;continue}roots.set(root,points);
   if(!int(total+points))return null;total+=points;
  }
  return total;
 }
 const before=JSON.stringify(v);
 same('version',v.version,'mil-learning-v1');
 same('base-graph',graph(v.graph),'valid');
 for(const [name,rows,expected] of v.graphs)same('graph/'+name,graph(rows),expected);
 for(const [name,node,known,expected] of v.requirements)same('requirements/'+name,requirements(node,known),expected);
 for(const [name,kind,patch,expected] of v.actions)same('action/'+name,action(kind,{...v.context,...patch}),expected);
 for(const [name,now,rows,expected] of v.evidence)same('evidence/'+name,evidence(now,rows),expected);
 same('graph/permutation',graph([...v.graph].reverse()),'valid');
 const independent=v.evidence.find(r=>r[0]==='independent-roots');
 same('evidence/permutation',evidence(independent[1],[...independent[2]].reverse()),independent[3]);
 same('action/retained-knowledge-after-loss',action('produce',{...v.context,equipment:0}),'eligible');
 same('input-unchanged',JSON.stringify(v),before);
 return count;
}
const mutations=[
 ['cycle',a=>a.graphs.find(r=>r[0]==='or-cycle')[2]='valid'],
 ['and',a=>a.requirements.find(r=>r[0]==='and-partial')[3]=true],
 ['material',a=>a.actions.find(r=>r[0]==='known-no-material')[3]='eligible'],
 ['import',a=>a.actions.find(r=>r[0]==='imported-use')[3]='materials'],
 ['mastery',a=>a.actions.find(r=>r[0]==='below-mastery')[3]='eligible'],
 ['early',a=>a.evidence.find(r=>r[0]==='not-received')[3]=15],
 ['root',a=>a.evidence.find(r=>r[0]==='duplicate-root')[3]=30],
 ['lost-equipment',a=>a.actions.find(r=>r[0]==='lost-equipment')[3]='eligible']
];
const n=verify(v);
for(const [name,mutate] of mutations){const a=JSON.parse(JSON.stringify(v));mutate(a);let caught=false;try{verify(a)}catch(e){caught=true;console.log('DETECTED '+name+': '+e.message)}if(!caught)throw Error('negative escaped '+name)}
console.log('MIL-07a static oracles: '+n+'/'+n+' assertions; '+mutations.length+'/'+mutations.length+' negative controls detected');
