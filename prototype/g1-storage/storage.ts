// Experimental IndexedDB adapter for #37; not part of the pure simulation.
import { load, save, type Session } from '../g1-contract/contract.js';
const STORE = 'checkpoints', KEY = 'active';
export const BENCH_DATABASE = 'dirau-g1-contract-experiment-v1';
type Entry = Readonly<{ format: 1; revision: number; text: string }>;
export type ReadResult = Readonly<{ status: 'empty'; revision: 0 } | { status: 'loaded'; revision: number; session: Session } | { status: 'corrupt' | 'read-failed' }>;
export type WriteResult = Readonly<{ status: 'committed'; revision: number } | { status: 'stale'; revision: number } | { status: 'invalid-save' | 'invalid-revision' | 'corrupt' | 'write-failed' }>;
function revision(x: unknown, min: number, max: number): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && !Object.is(x, -0) && x >= min && x <= max;
}
function decode(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid entry');
  const o = raw as Record<string, unknown>;
  if (Object.keys(o).length !== 3 || !Object.hasOwn(o,'format') || !Object.hasOwn(o,'revision') || !Object.hasOwn(o,'text') || o.format !== 1 || !revision(o.revision,1,Number.MAX_SAFE_INTEGER) || typeof o.text !== 'string') throw Error('Invalid entry');
  return { revision: o.revision, session: load(o.text) };
}
function adapt(db: IDBDatabase) {
  let closed = false;
  function close() { if (!closed) { closed = true; db.close(); } }
  db.onversionchange = close;
  db.onclose = () => { closed = true; };
  function read(): Promise<ReadResult> {
    return new Promise(resolve => {
      if (closed) { resolve({ status:'read-failed' }); return; }
      let tx: IDBTransaction;
      try { tx = db.transaction(STORE,'readonly'); } catch { resolve({status:'read-failed'}); return; }
      let result: ReadResult = { status:'read-failed' };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => resolve({status:'read-failed'});
      try {
        const request = tx.objectStore(STORE).openCursor(KEY);
        request.onsuccess = () => {
          try {
            const cursor = request.result;
            result = cursor === null ? {status:'empty',revision:0} : {status:'loaded',...decode(cursor.value)};
          } catch { result = {status:'corrupt'}; }
        };
      } catch { try { tx.abort(); } catch { resolve({status:'read-failed'}); } }
    });
  }
  function commit(expected: number, text: string): Promise<WriteResult> {
    if (!revision(expected,0,Number.MAX_SAFE_INTEGER-1)) return Promise.resolve({status:'invalid-revision'});
    let encoded: string;
    try { encoded = save(load(text)); } catch { return Promise.resolve({status:'invalid-save'}); }
    return new Promise(resolve => {
      if (closed) { resolve({status:'write-failed'}); return; }
      let tx: IDBTransaction;
      try { tx = db.transaction(STORE,'readwrite'); } catch { resolve({status:'write-failed'}); return; }
      let outcome: WriteResult = {status:'write-failed'};
      tx.oncomplete = () => resolve(outcome);
      // Even if the put request succeeded, an abort must never report success.
      tx.onabort = () => resolve({status:'write-failed'});
      const abort = () => { try { tx.abort(); } catch { resolve({status:'write-failed'}); } };
      try {
        const store = tx.objectStore(STORE), request = store.openCursor(KEY);
        request.onsuccess = () => {
          let current: number;
          try { const cursor = request.result; current = cursor === null ? 0 : decode(cursor.value).revision; }
          catch { outcome = {status:'corrupt'}; return; }
          if (current !== expected) { outcome = {status:'stale',revision:current}; return; }
          const entry: Entry = {format:1,revision:expected+1,text:encoded};
          // CAS read and write occur in the SAME readwrite transaction, without await.
          try { const put = store.put(entry,KEY); put.onsuccess = () => { outcome = {status:'committed',revision:entry.revision}; }; }
          catch { abort(); }
          // Unhandled asynchronous request errors abort the transaction by default.
        };
      } catch { abort(); }
    });
  }
  return Object.freeze({read,commit,close});
}
export function openCheckpointStore(factory: IDBFactory, name = BENCH_DATABASE): Promise<ReturnType<typeof adapt>> {
  return new Promise((resolve,reject) => {
    let settled = false;
    const fail = (error: unknown) => { if (!settled) { settled = true; reject(error); } };
    let req: IDBOpenDBRequest;
    try { req = factory.open(name,1); } catch (error) { fail(error); return; }
    req.onblocked = () => fail(Error('Database open blocked'));
    req.onerror = () => fail(req.error ?? Error('Database open failed'));
    req.onupgradeneeded = event => {
      if (settled || event.oldVersion !== 0) { req.transaction?.abort(); fail(Error('Unsupported database upgrade')); return; }
      try { req.result.createObjectStore(STORE); } catch (error) { req.transaction?.abort(); fail(error); }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (settled) { db.close(); return; }
      if (!db.objectStoreNames.contains(STORE)) { db.close(); fail(Error('Missing checkpoint store')); return; }
      settled = true; resolve(adapt(db));
    };
  });
}
