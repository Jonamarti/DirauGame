// Read-only LAB adapter for the shared experimental G1 contract.
import { begin, step, save, load, type Session } from '../g1-contract/contract.js';
type Scalar = number | string;
type Simple = 'score' | 'date' | 'draws' | 'pending-count' | 'population' | 'government' | 'closed-count';
type Keyed = 'receipt-status' | 'receipt-reason' | 'event-delta' | 'month-closed';
type Query = Readonly<{ kind: Simple } | { kind: Keyed; key: string }>;
type Assertion = Readonly<{ id: string; tick: number; query: Query; expected: Scalar }>;
type Fixture = Readonly<{ version: 1; id: string; scenario: Session['scenario']; assertions: readonly Assertion[] }>;
type Detail = Readonly<{ id: string; tick: number; assertionId: string; query: Query; expected: Scalar; checked: number }>;
type Result = Readonly<{ status: 'invalid_fixture'; path: string } | { status: 'unsupported_rules'; rules: string } | { status: 'passed'; id: string; tick: number; checked: number } | (Detail & { status: 'assertion_failed'; observed: Scalar }) | (Detail & { status: 'not_exercised' })>;
export type Frame = Readonly<{ session: Session | null; checked: number; result: Result | null }>;
const RULES = 'contract-bench-v1', MAX = 2_000_000;
const simple = ['score','date','draws','pending-count','population','government','closed-count'] as const;
const keyed = ['receipt-status','receipt-reason','event-delta','month-closed'] as const;
function fail(path: string): never { throw new RangeError(path); }
function object(x: unknown, keys: readonly string[], path: string): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) fail(path);
  const o = x as Record<string, unknown>;
  if (Object.keys(o).length !== keys.length || keys.some(k => !Object.hasOwn(o,k))) fail(path);
  return o;
}
function id(x: unknown, path: string): string {
  if (typeof x !== 'string' || x.length > 64 || !/^[a-z][a-z0-9-]*$/.test(x) || /\s/.test(x)) fail(path);
  return x;
}
function integer(x: unknown, max: number, path: string): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || Object.is(x,-0) || x < 0 || x > max) fail(path);
  return x;
}
function parse(text: string): unknown {
  if (typeof text !== 'string' || text.length > MAX) fail('text/size');
  return JSON.parse(text);
}
function stable(x: unknown): string {
  function sort(value: unknown): unknown {
    if (typeof value === 'number' && (!Number.isSafeInteger(value) || Object.is(value,-0))) fail('noncanonical number');
    if (Array.isArray(value)) return value.map(sort);
    if (value !== null && typeof value === 'object') { const o = value as Record<string,unknown>; return Object.fromEntries(Object.keys(o).sort().map(k=>[k,sort(o[k])])); }
    return value;
  }
  return JSON.stringify(sort(x));
}
function assertion(raw: unknown, ticks: number, path: string): Assertion {
  const a = object(raw,['id','tick','query','expected'],path);
  const q = a.query as Record<string,unknown> | null;
  const kind = q?.kind;
  let query: Query;
  if (simple.includes(kind as Simple)) { object(q,['kind'],path+'.query'); query = Object.freeze({kind:kind as Simple}); }
  else if (keyed.includes(kind as Keyed)) {
    const o = object(q,['kind','key'],path+'.query');
    const key = kind === 'month-closed' ? o.key : id(o.key,path+'.key');
    if (typeof key !== 'string' || (kind === 'month-closed' && (key.length !== 7 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)))) fail(path+'.key');
    query = Object.freeze({kind:kind as Keyed,key});
  } else fail(path+'.query');
  let expected: Scalar;
  if (kind === 'receipt-status' || kind === 'receipt-reason' || kind === 'government' || kind === 'date') {
    if (typeof a.expected !== 'string') fail(path+'.expected');
    expected = a.expected;
    if (kind === 'receipt-status' && !['accepted','rejected'].includes(expected)) fail(path+'.expected');
    if (kind === 'receipt-reason' && !['none','authority','payload','precondition'].includes(expected)) fail(path+'.expected');
    if (kind === 'government') id(expected,path+'.expected');
    if (kind === 'date' && (expected.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(expected))) fail(path+'.expected');
  } else expected = integer(a.expected,Number.MAX_SAFE_INTEGER,path+'.expected');
  return Object.freeze({id:id(a.id,path+'.id'),tick:integer(a.tick,ticks,path+'.tick'),query,expected});
}
function observe(s: Session,q: Query): Scalar | undefined {
  switch(q.kind) {
    case 'score': return s.world.score;
    case 'date': return s.world.clock.date;
    case 'draws': return s.world.rng.draws;
    case 'pending-count': return s.pending.length;
    case 'population': return s.world.identities.population.total;
    case 'government': return s.world.identities.state.governmentId;
    case 'closed-count': return s.closed.length;
    case 'receipt-status': return s.receipts.find(r=>r.id===q.key)?.status;
    case 'receipt-reason': { const r=s.receipts.find(r=>r.id===q.key); return r ? r.reason ?? 'none' : undefined; }
    case 'event-delta': { const e=s.events.find(e=>e.cause===q.key); return e ? e.after-e.before : undefined; }
    case 'month-closed': return s.closed.find(c=>c.period===q.key)?.tick;
  }
}
function publish(f: Fixture,s: Session,checked: number): Frame {
  const tick=s.world.clock.tick;
  let result: Result | null=null;
  for(const a of f.assertions) {
    if(a.tick!==tick) continue;
    const observed=observe(s,a.query), detail={id:f.id,tick,assertionId:a.id,query:a.query,expected:a.expected,checked};
    if(observed===undefined) { result={status:'not_exercised',...detail}; break; }
    if(observed!==a.expected) { result={status:'assertion_failed',...detail,observed}; break; }
    checked++;
  }
  if(!result && tick===s.scenario.ticks) result={status:'passed',id:f.id,tick,checked};
  return Object.freeze({session:s,checked,result:result && Object.freeze(result)});
}
export function openLab(text: string) {
  let fixture: Fixture | null=null;
  let first: Frame;
  try {
    const o=object(parse(text),['version','id','scenario','assertions'],'fixture');
    if(o.version!==1) fail('version');
    const name=id(o.id,'id');
    const scenario=object(o.scenario,['version','rules','date','seed','ticks','identities','commands'],'scenario');
    if(scenario.version!==1 || typeof scenario.rules!=='string') fail('scenario version/rules');
    if(scenario.rules!==RULES) {
      first=Object.freeze({session:null,checked:0,result:Object.freeze({status:'unsupported_rules' as const,rules:scenario.rules})});
    } else {
      const initial=begin(stable(scenario));
      if(!Array.isArray(o.assertions)||o.assertions.length<1||o.assertions.length>256) fail('assertions');
      const assertions=Object.freeze(o.assertions.map((a,i)=>assertion(a,initial.scenario.ticks,'assertions['+i+']')));
      if(new Set(assertions.map(a=>a.id)).size!==assertions.length) fail('duplicate assertion ID');
      fixture=Object.freeze({version:1,id:name,scenario:initial.scenario,assertions});
      first=publish(fixture,initial,0);
    }
  } catch(error) { first=Object.freeze({session:null,checked:0,result:Object.freeze({status:'invalid_fixture' as const,path:error instanceof RangeError?error.message:'json'})}); }
  const f=fixture;
  let frame=first;
  function next(current: Frame): Frame { return current.result || !current.session || !f ? current : publish(f,step(current.session),current.checked); }
  return Object.freeze({
    fixture:f, snapshot:()=>frame,
    step:()=>{frame=next(frame);return frame;}, reset:()=>{frame=first;return frame;},
    checkpoint:()=>{if(!f||!frame.session) fail('no session');return stable({format:1,fixture:f,checkpoint:JSON.parse(save(frame.session))});},
    restore:(text:string)=>{
      try {
        if(!f) fail('no fixture');
        const o=object(parse(text),['format','fixture','checkpoint'],'checkpoint');
        if(o.format!==1||stable(o.fixture)!==stable(f)) fail('fixture mismatch');
        const restored=load(stable(o.checkpoint));
        let candidate=first;
        while(candidate.session && candidate.session.world.clock.tick<restored.world.clock.tick && !candidate.result) candidate=next(candidate);
        if(!candidate.session || save(candidate.session)!==save(restored)) fail('checkpoint outside observed prefix');
        frame=candidate; return true;
      } catch { return false; }
    }
  });
}
function invariant(ok: unknown, detail: string): asserts ok { if(!ok) throw Error('Trace invariant: '+detail); }
function observation(current: Session, previous: Session | null) {
  const tick=current.world.clock.tick, before=previous?.world.score??0, drawsBefore=previous?.world.rng.draws??0;
  const receipts=current.receipts.slice(previous?.receipts.length??0), events=current.events.slice(previous?.events.length??0), closed=current.closed.slice(previous?.closed.length??0);
  const commands=current.scenario.commands.filter(c=>c.tick===tick);
  invariant(receipts.length===commands.length,'receipts');
  const accepted=receipts.filter(r=>r.status==='accepted');
  invariant(accepted.length===events.length,'events');
  let score=before, draws=drawsBefore;
  for(const [i,r] of receipts.entries()) invariant(r.id===commands[i]?.id && r.sequence===commands[i]?.sequence && r.tick===tick,'receipt origin');
  for(const [i,e] of events.entries()) {
    const c=commands.find(c=>c.id===e.cause);
    invariant(c && e.cause===accepted[i]?.id && e.sequence===c.sequence && e.tick===tick && e.entityId===current.world.identities.state.id,'event origin');
    invariant(e.before===score && e.units===c.payload.units && e.after===e.before+e.units+e.sample && e.drawsBefore===draws && e.drawsAfter>draws,'contributions');
    score=e.after; draws=e.drawsAfter;
  }
  invariant(score===current.world.score && draws===current.world.rng.draws,'publication totals');
  if(previous && !events.length) invariant(stable(current.world.rng)===stable(previous.world.rng),'RNG without events');
  invariant(closed.every(c=>c.tick===tick) && new Set(current.closed.map(c=>c.period)).size===current.closed.length,'closures');
  return {tick,date:current.world.clock.date,commands,receipts,events,closed,before,after:score,rng:current.world.rng};
}
export function capture(text: string) {
  const lab=openLab(text); let frame=lab.snapshot();
  if(!lab.fixture || !frame.session) return {format:1,status:'unavailable' as const,result:frame.result};
  const frames: ReturnType<typeof observation>[]=[]; let previous: Session | null=null;
  for(;;) {
    invariant(frame.session,'missing session'); frames.push(observation(frame.session,previous));
    if(frame.result) return {format:1,status:'captured' as const,fixture:lab.fixture,frames,result:frame.result};
    previous=frame.session; frame=lab.step();
  }
}
export function exportReport(text: string): string {return stable(capture(text));}
export function verifyReport(text: string): boolean {
  try {const r=parse(text) as {format?:unknown;status?:unknown;fixture?:unknown};return r?.format===1 && r.status==='captured' && stable(capture(JSON.stringify(r.fixture)))===stable(r);} catch {return false;}
}
export function compare(left: string,right: string) {
  const a=capture(left), b=capture(right);
  if(a.status!=='captured'||b.status!=='captured') return {status:'unavailable' as const};
  if(stable(a.fixture.scenario.identities)!==stable(b.fixture.scenario.identities)) return {status:'divergent' as const,tick:0,field:'identities'};
  const common=Math.min(a.frames.length,b.frames.length);
  for(let i=0;i<common;i++) {
    const x=a.frames[i]!,y=b.frames[i]!;
    for(const field of ['date','commands','receipts','events','closed','before','after','rng'] as const) if(stable(x[field])!==stable(y[field])) return {status:'divergent' as const,tick:x.tick,field,left:x[field],right:y[field]};
  }
  if(a.result.status!=='passed'||b.result.status!=='passed') return {status:'incomplete' as const,lastCommonTick:common-1};
  if(a.frames.length!==b.frames.length) return {status:'different_duration' as const,firstUnsharedTick:common};
  return {status:'same_trace' as const,ticksCompared:common};
}
