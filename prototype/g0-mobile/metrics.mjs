// Measurement utilities only. They never define simulation rules.
export const CORE_RUNS = 40;
export const CORE_WARMUP = 8;
export const TAP_RUNS = 30;
export const TAP_WARMUP = 5;
export const LIMITS = Object.freeze({ transferBytes: 250 * 1024, tickMs: 16, touchMs: 100 });
export const ASSETS = Object.freeze([
  '/g0-mobile/index.html', '/g0-mobile/ui.mjs', '/g0-mobile/metrics.mjs',
  '/g0-mobile/fixture.json', '/g0-mobile/manifest.json',
  '/g1-contract/contract.js', '/g1-clock/clock.js', '/g1-state/snapshot.js', '/g1-rng/rng.js',
]);
export function statistics(samples, minimum) {
  if (!Array.isArray(samples) || samples.length < minimum || Array.from(samples).some(n => !Number.isFinite(n) || n < 0)) throw Error('Incomplete or invalid samples');
  const sorted = [...samples].sort((a, b) => a - b);
  return { count: sorted.length, p50: sorted[Math.ceil(sorted.length * .5) - 1], p95: sorted[Math.ceil(sorted.length * .95) - 1], max: sorted.at(-1), samples: [...samples] };
}
export function assertFrame(s, tick) {
  const expected = [[0, 0, 0, 0, 0], [4, 1, 4, 1, 0], [4, 1, 4, 1, 1], [11, 2, 5, 2, 1]][tick];
  const dates = ['2026-01-24', '2026-01-31', '2026-02-07', '2026-02-14'];
  if (!expected || s.world.clock.tick !== tick || s.world.clock.date !== dates[tick] || s.scenario.seed !== 1 || s.world.identities.provinces.length !== 5 || s.world.identities.population.total !== 1000 || s.pending.length !== 5 - expected[2] || JSON.stringify([s.world.score, s.world.rng.draws, s.receipts.length, s.events.length, s.closed.length]) !== JSON.stringify(expected)) throw Error('Unexpected fixture state at tick ' + tick);
  if (tick >= 1 && s.receipts.slice(0, 4).map(r => r.reason ?? 'none').join(',') !== 'none,payload,authority,precondition') throw Error('Unexpected command results');
  if (tick >= 2 && (s.closed[0].period !== '2026-01' || s.closed[0].tick !== 2)) throw Error('Unexpected month closure');
}
export function measureCore(initial, step, now) {
  assertFrame(initial, 0);
  const samples = [[], [], []];
  for (let i = 0; i < CORE_WARMUP + CORE_RUNS; i++) {
    let state = initial;
    for (let j = 0; j < 3; j++) {
      const start = now();
      state = step(state);
      const elapsed = now() - start;
      if (!Number.isFinite(elapsed) || elapsed < 0) throw Error('Invalid timer');
      assertFrame(state, j + 1); // Outside measured interval.
      if (i >= CORE_WARMUP) samples[j].push(elapsed);
    }
  }
  const byTick = samples.map((s, i) => ({ tick: i + 1, ...statistics(s, CORE_RUNS) }));
  return { warmupRuns: CORE_WARMUP, byTick, worstP95: Math.max(...byTick.map(s => s.p95)) };
}
export function transferReport(entries, origin, manifest) {
  const errors = [], resources = [];
  const expected = new Set(ASSETS), seen = new Set();
  if (manifest.encoding !== 'gzip' || !manifest.gzipBytes || !/^[0-9a-f]{40}$/.test(manifest.sha)) errors.push('Invalid measurement manifest');
  for (const e of entries) {
    let url;
    try { url = new URL(e.name); } catch { errors.push('Invalid resource URL'); continue; }
    if (url.protocol === 'data:') continue; // Inline favicon, no HTTP transfer.
    if (url.origin !== origin || url.search || url.hash || !expected.has(url.pathname) || seen.has(url.pathname)) { errors.push('Unexpected or duplicate resource: ' + e.name); continue; }
    const p = url.pathname;
    seen.add(p);
    const { transferSize, encodedBodySize, decodedBodySize, workerStart } = e;
    if ([transferSize, encodedBodySize, decodedBodySize].some(n => !Number.isSafeInteger(n) || n <= 0) || transferSize < encodedBodySize || workerStart !== 0) errors.push('Cached, intercepted or incomplete timing: ' + p);
    if (p === ASSETS[0] && (e.entryType !== 'navigation' || e.type !== 'navigate')) errors.push('Fresh navigation required');
    if (p !== ASSETS[0] && e.entryType !== 'resource') errors.push('Wrong timing entry: ' + p);
    if (p !== '/g0-mobile/manifest.json' && encodedBodySize !== manifest.gzipBytes?.[p]) errors.push('Gzip size mismatch: ' + p);
    resources.push({ path: p, transferSize, encodedBodySize, decodedBodySize, workerStart });
  }
  for (const p of expected) if (!seen.has(p)) errors.push('Missing timing: ' + p);
  return { valid: errors.length === 0, errors, resources, transferBytes: resources.reduce((s, r) => s + r.transferSize, 0), encodedBytes: resources.reduce((s, r) => s + r.encodedBodySize, 0), decodedBytes: resources.reduce((s, r) => s + r.decodedBodySize, 0) };
}
export function tapSample(down, up, painted) {
  if (![down, up, painted].every(Number.isFinite) || down < 0 || up < down || painted < up) throw Error('Invalid touch timestamps');
  return { activationMs: painted - up, fullGestureMs: painted - down };
}
export function evaluate({ transfer, core, taps, granularityMs, interrupted, device }) {
  const eligible = Boolean(device?.physicalAndroid && device?.freshPrivateTab && device.model?.trim() && device.os?.trim() && device.browser?.trim());
  const complete = taps.length === TAP_RUNS && !interrupted && granularityMs > 0 && granularityMs <= 1;
  const touch = complete ? { activation: statistics(taps.map(t => t.activationMs), TAP_RUNS), gesture: statistics(taps.map(t => t.fullGestureMs), TAP_RUNS) } : null;
  const checks = {
    transfer: transfer.valid ? transfer.transferBytes <= LIMITS.transferBytes : null,
    tick: !interrupted && granularityMs > 0 && granularityMs <= 1 ? core.worstP95 <= LIMITS.tickMs : null,
    touch: touch ? touch.activation.p95 <= LIMITS.touchMs : null,
  };
  return { eligible, complete: eligible && complete && transfer.valid, checks, touch, gateApproved: false };
}
