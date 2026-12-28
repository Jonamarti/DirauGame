import {town,free} from './stock.mjs';
import {initLearning,assign} from './learning.mjs';
import {schedule} from './clock.mjs';

export function neighbors(s){
  const n=initLearning(town(3,'Nevero','meadow','nara',12,16,30,8));
  n.identity='Nara';
  assign(n,1,1);
  s.towns.push(n);
  for(const k of Object.keys(s.balance))s.balance[k]+=n[k];
  s.contact={present:false,seen:null,language:0,learning:false,pass:false,
    control:'Nara',sovereignty:'Nara',dispute:false,trust:1,pending:null,message:''};
}

const present=s=>s.towns.some(t=>t.id===1&&t.people>0);
export function observe(s){
  const c=s.contact;
  if(!c||c.sovereignty!=='Nara')return;
  c.present=present(s);
  if(!c.present){
    c.learning=false;
    return;
  }
  if(c.seen===null)c.message='Ves gente en la ribera. Solo podéis comunicaros por gestos.';
  c.seen=s.clock.now;
}

export function interpret(s,t){
  const c=s.contact;
  if(t.id!==0||!c?.learning||!c.present||!free(t,'people'))return 0;
  c.language+=8;
  if(c.language===24){
    c.learning=false;
    c.message='Ya podéis conversar con Nara.';
  }
  return 1;
}

export function negotiate(s,action){
  const c=s.contact;
  if(!c?.present||!present(s)||c.pending||c.sovereignty!=='Nara')
    throw Error('Sin interlocutor disponible');
  if(action==='learn'&&c.language<24&&!c.learning){
    c.learning=true;
    return;
  }
  if(c.language<24)throw Error('Falta comprensión mutua');
  if(action==='claim'&&!c.dispute){
    c.dispute=true;
    c.pass=false;
    c.trust=0;
    c.message='La reclamación exclusiva provoca una disputa. Se suspende el paso.';
    return;
  }
  const allowed=c.dispute?'mediate':c.pass?'union':'pact';
  if(action!==allowed)throw Error('Primero resuelve los derechos de paso');
  const id=schedule(s.clock,48,3,'decision');
  c.pending={id,action,at:s.clock.now+48};
  c.message='El consejo de Nara está deliberando.';
}

export function decide(s,event){
  const c=s.contact;
  if(event.kind!=='decision'||event.at!==s.clock.now||c?.pending?.id!==event.id)return;
  const {action}=c.pending;
  c.pending=null;
  const n=s.towns.find(t=>t.id===3);
  if(!present(s)||n.deficit||free(n,'food')<n.people||(action==='union'&&c.trust<2)){
    c.message='La propuesta queda sin acuerdo.';
    return;
  }
  if(action==='mediate'){
    c.dispute=false;
    c.trust=1;
    c.message='Mediación aceptada. Podéis negociar de nuevo.';
  }else if(action==='pact'){
    c.pass=true;
    c.trust=2;
    c.message='Paso compartido por la ribera. Nevero mantiene su soberanía.';
  }else{
    n.owner='home';
    c.control='Consejo común';
    c.sovereignty='Unión voluntaria';
    c.message='Nevero se incorpora por decisión de su consejo. Conserva su identidad Nara.';
  }
}

export function visible(s){
  if(!s.contact)return;
  const n=s.towns.find(t=>t.id===3);
  if(n.owner==='home')return;
  for(const k of Object.keys(s.balance))s.balance[k]-=n[k];
  s.towns=s.towns.filter(t=>t!==n);
  if(s.contact.seen===null)delete s.contact;
}
