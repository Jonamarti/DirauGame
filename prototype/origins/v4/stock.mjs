const keys=['people','food','wood','tools'];
export function town(id,name,terrain,owner,people,housing,food,wood){
  const t={id,name,terrain,owner,housing,operational:true,deficit:0,
    people:0,food:0,wood:0,tools:0,held:{people:0,food:0,wood:0,tools:0}};
  give(t,{people,food,wood});
  return t;
}
export const free=(t,k)=>t[k]-t.held[k];

function valid(bundle,limit){
  return Object.entries(bundle).every(([k,n])=>keys.includes(k)&&
    Number.isSafeInteger(n)&&n>=0&&n<=limit(k));
}
export const can=(t,b)=>valid(b,k=>free(t,k));

function move(target,b,sign,limit){
  if(!valid(b,limit))throw Error('Cantidad inválida o saldo libre insuficiente');
  for(const [k,n] of Object.entries(b))target[k]+=sign*n;
}
export const take=(t,b)=>move(t,b,-1,k=>free(t,k));
export const give=(t,b)=>move(t,b,1,k=>Number.MAX_SAFE_INTEGER-t[k]);
export const hold=(t,b)=>move(t.held,b,1,k=>free(t,k));
export const release=(t,b)=>move(t.held,b,-1,k=>t.held[k]);
