// Reproducible two-term fixture. Print a loadable save just before either election.
import {createGame} from './engine.mjs';
const end=Number(process.argv[2]??23);
if(!Number.isInteger(end)||end<1||end>48)throw Error('Selecciona de 1 a 48 cierres');
const g=createGame('republic',42,5,'none');
const order=(id,type,key,value)=>g.dispatch({id,type,key,value});
order('education','promise','education',85);
order('reform','budget','education',85);
order('tax','rates','income',55);
for(let m=1;m<=end;m++){
  if(m===25){
    order('tax2','rates','income',18);
    order('defense','promise','defense',40);
  }
  g.dispatch({id:'m'+m,type:'month'});
  if(m%24===0){
    const {incoming,outgoing,challenger,totals}=g.view().lastElection;
    console.error(m,outgoing,totals.incumbent,challenger,totals.opposition,"→",incoming);
  }
}
console.log(g.save());
