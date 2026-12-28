export const clock=()=>({now:0,sequence:0,queue:[]});

function deadline(c,hours){
  if(!Number.isSafeInteger(hours)||hours<1||!Number.isSafeInteger(c.now+hours))
    throw Error('Duración inválida');
  return c.now+hours;
}

export function schedule(c,hours,priority,kind,data=null){
  const at=deadline(c,hours);
  if(!Number.isSafeInteger(priority)||!Number.isSafeInteger(c.sequence+1)||!kind)
    throw Error('Evento inválido');
  const id=++c.sequence;
  c.queue.push({at,priority,id,kind,data});
  c.queue.sort((a,b)=>a.at-b.at||a.priority-b.priority||a.id-b.id);
  return id;
}

export function next(c){
  if(!c.queue.length)throw Error('Agenda vacía');
  return c.queue[0].at-c.now;
}

export function advance(c,hours,resolve){
  const end=deadline(c,hours);
  while(c.queue[0]?.at<=end){
    const event=c.queue.shift();
    c.now=event.at;
    resolve(event);
  }
  c.now=end;
}

// The presenter owns timers. No wall time enters a saved campaign.
export function driver(tick,wait,cancel){
  let generation=0,timer;
  return speed=>{
    if(![0,0.5,1,2,4,10].includes(speed))throw Error('Velocidad inválida');
    const token=++generation;
    if(timer!==undefined)cancel(timer);
    function queue(){
      if(speed&&token===generation)timer=wait(()=>{
        if(token!==generation)return;
        tick();
        queue();
      },1000/speed);
    }
    queue();
  };
}
