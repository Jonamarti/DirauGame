// Isolated identity fixture for #33, not the production WorldState contract.
type Entity = Readonly<{ id: string }>;
type Owned = Readonly<{ id: string; stateId: string }>;
type Province = Readonly<{ id: string; territoryId: string }>;
type Residents = Readonly<{ provinceId: string; people: number }>;
type State = Readonly<{ id: string; nationId: string; regimeId: string; territoryId: string; populationId: string; governmentId: string }>;
export type IdentityFixture = Readonly<{
  version: 1;
  nation: Entity;
  state: State;
  regime: Owned;
  governments: readonly Owned[];
  territory: Owned;
  provinces: readonly Province[];
  population: Readonly<{ id: string; territoryId: string; total: number; residents: readonly Residents[] }>;
}>;

type RecordValue = Record<string, unknown>;
function fail(path: string, reason: string): never { throw new RangeError(path + ': ' + reason); }
function fields(value: unknown, path: string, keys: readonly string[]): RecordValue {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected object');
  const obj = value as RecordValue;
  if (Object.keys(obj).length !== keys.length || keys.some(key => !Object.hasOwn(obj, key))) fail(path, 'unexpected fields');
  return obj;
}
function identifier(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length > 64 || !/^[a-z][a-z0-9-]*$/.test(value) || /\s/.test(value)) fail(path, 'invalid ID');
  return value;
}
function count(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || Object.is(value, -0)) fail(path, 'invalid population count');
  return value;
}
function list<T>(value: unknown, path: string, length: number, parse: (item: unknown, path: string) => T): readonly T[] {
  if (!Array.isArray(value) || value.length !== length) fail(path, 'unexpected fixture cardinality');
  return Object.freeze(value.map((item, index) => parse(item, path + '[' + index + ']')));
}
function owned(value: unknown, path: string): Owned {
  const obj = fields(value, path, ['id', 'stateId']);
  return Object.freeze({ id: identifier(obj.id, path + '.id'), stateId: identifier(obj.stateId, path + '.stateId') });
}
function reference(actual: string, expected: string, path: string): void {
  if (actual !== expected) fail(path, 'broken or foreign reference');
}

// Parse only JSON text; reconstructed objects contain scalar IDs, no object links.
export function decodeIdentityFixture(json: string): IdentityFixture {
  if (typeof json !== 'string') fail('fixture', 'expected JSON text');
  const root = fields(JSON.parse(json) as unknown, 'fixture', ['version', 'nation', 'state', 'regime', 'governments', 'territory', 'provinces', 'population']);
  if (root.version !== 1) fail('version', 'unsupported fixture version');
  const n = fields(root.nation, 'nation', ['id']);
  const nation = Object.freeze({ id: identifier(n.id, 'nation.id') });
  const s = fields(root.state, 'state', ['id', 'nationId', 'regimeId', 'territoryId', 'populationId', 'governmentId']);
  const state = Object.freeze({ id: identifier(s.id, 'state.id'), nationId: identifier(s.nationId, 'state.nationId'), regimeId: identifier(s.regimeId, 'state.regimeId'), territoryId: identifier(s.territoryId, 'state.territoryId'), populationId: identifier(s.populationId, 'state.populationId'), governmentId: identifier(s.governmentId, 'state.governmentId') });
  const regime = owned(root.regime, 'regime');
  const governments = list(root.governments, 'governments', 2, owned);
  const territory = owned(root.territory, 'territory');
  const provinces = list(root.provinces, 'provinces', 5, (value, path) => {
    const obj = fields(value, path, ['id', 'territoryId']);
    return Object.freeze({ id: identifier(obj.id, path + '.id'), territoryId: identifier(obj.territoryId, path + '.territoryId') });
  });
  const p = fields(root.population, 'population', ['id', 'territoryId', 'total', 'residents']);
  const residents = list(p.residents, 'population.residents', 5, (value, path) => {
    const obj = fields(value, path, ['provinceId', 'people']);
    return Object.freeze({ provinceId: identifier(obj.provinceId, path + '.provinceId'), people: count(obj.people, path + '.people') });
  });
  const population = Object.freeze({ id: identifier(p.id, 'population.id'), territoryId: identifier(p.territoryId, 'population.territoryId'), total: count(p.total, 'population.total'), residents });
  const ids = new Set<string>();
  for (const entity of [nation, state, regime, ...governments, territory, ...provinces, population]) {
    if (ids.has(entity.id)) fail('entities', 'duplicate ID ' + entity.id);
    ids.add(entity.id);
  }
  reference(state.nationId, nation.id, 'state.nationId');
  reference(state.regimeId, regime.id, 'state.regimeId');
  reference(state.territoryId, territory.id, 'state.territoryId');
  reference(state.populationId, population.id, 'state.populationId');
  reference(regime.stateId, state.id, 'regime.stateId');
  reference(territory.stateId, state.id, 'territory.stateId');
  reference(population.territoryId, territory.id, 'population.territoryId');
  const active = governments.find(g => g.id === state.governmentId);
  if (!active) fail('state.governmentId', 'unknown government');
  for (const g of governments) reference(g.stateId, state.id, 'government ' + g.id + '.stateId');
  for (const province of provinces) reference(province.territoryId, territory.id, 'province ' + province.id + '.territoryId');
  const provinceIds = new Set(provinces.map(province => province.id));
  const counted = new Set<string>();
  let sum = 0;
  for (const entry of residents) {
    if (!provinceIds.has(entry.provinceId)) fail('population.residents', 'unknown province ' + entry.provinceId);
    if (counted.has(entry.provinceId)) fail('population.residents', 'duplicate province ' + entry.provinceId);
    counted.add(entry.provinceId);
    sum += entry.people;
    if (!Number.isSafeInteger(sum)) fail('population.residents', 'unsafe sum');
  }
  if (counted.size !== provinceIds.size || sum !== population.total) fail('population.total', 'inconsistent population');
  return Object.freeze({ version: 1, nation, state, regime, governments, territory, provinces, population });
}
