import {origins} from './core.mjs';
for(const mode of ['closed','hunt','school','trade','sharing']){
 let trap=0,avg=0,last=0,finished=0;
 for(let seed=1;seed<=64;seed++){
  const g=origins(undefined,0,seed);
  let i=0;
  const act=a=>g.run(i++,a);
  if(mode==='hunt')act('focus:2');
  if(mode==='school')act('school');
  if(['trade','sharing'].includes(mode)){act('explore:3');act('pact:3');}
  for(let season=1;season<=42;season++){
    if(mode==='trade'&&g.view().choices.includes('trade:3'))act('trade:3');
    if(mode==='sharing'&&season===7)act('teach:3');
    act('next');
    const s=g.view();
    if(s.learned.length===10){
      trap+=s.science.nodes[5].since;
      last=Math.max(last,season);avg+=season;finished++;break;
    }
  }
 }
 console.log(mode,{finished,trap:trap/finished,avg:avg/finished,last});
}
