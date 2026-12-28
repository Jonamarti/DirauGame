import { regions as catalog } from '../v4/world.mjs'

const width = 200
const height = 130
const scale = 4
const size = width * height
// Contorno del atlas v4 en su vista de 800 × 520 unidades.
const shore = [
  [42, 228], [72, 203], [48, 177], [84, 128], [126, 116], [158, 63], [193, 33],
  [233, 42], [274, 18], [347, 12], [383, 31], [423, 24], [448, 47], [491, 29],
  [538, 48], [577, 20], [632, 28], [663, 65], [642, 102], [690, 117], [717, 165],
  [699, 196], [763, 208], [785, 245], [762, 287], [728, 308], [765, 339],
  [730, 393], [688, 413], [652, 390], [616, 411], [587, 476], [545, 496],
  [496, 463], [449, 486], [398, 507], [350, 479], [302, 495], [230, 482],
  [197, 438], [152, 406], [106, 427], [71, 393], [89, 340], [30, 314], [12, 269],
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const rating = value => Math.round(clamp(value, 0, 100))
const interpolate = (a, b, t) => a + (b - a) * t
const smooth = t => t * t * (3 - 2 * t)

function hashSeed(seed) {
  let value = 2166136261
  for (const character of seed) {
    value = Math.imul(value ^ character.codePointAt(0), 16777619)
  }
  return value
}

function lattice(x, y, seed) {
  let value = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296
}

function noise(x, y, span, seed) {
  const column = Math.floor(x / span)
  const row = Math.floor(y / span)
  const dx = smooth(x / span - column)
  const dy = smooth(y / span - row)
  const upper = interpolate(lattice(column, row, seed), lattice(column + 1, row, seed), dx)
  const lower = interpolate(lattice(column, row + 1, seed), lattice(column + 1, row + 1, seed), dx)
  return interpolate(upper, lower, dy)
}

function distanceToShore(x, y) {
  let land = false
  let squaredDistance = Infinity
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [ax, ay] = shore[j]
    const [bx, by] = shore[i]
    const dx = bx - ax
    const dy = by - ay
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
    squaredDistance = Math.min(squaredDistance, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * dx) / dy) land = !land
  }
  return (land ? 1 : -1) * Math.sqrt(squaredDistance) / scale
}

function nearestRegion(x, y) {
  let region = -1
  let distance = Infinity
  for (const hub of catalog) {
    const squaredDistance = (x - hub.x) ** 2 + (y - hub.y) ** 2
    if (squaredDistance < distance) {
      region = hub.id
      distance = squaredDistance
    }
  }
  return region
}

function adjacent(id, visit) {
  const x = id % width
  if (x > 0) visit(id - 1)
  if (x < width - 1) visit(id + 1)
  if (id >= width) visit(id - width)
  if (id < size - width) visit(id + width)
}

function landHeight(x, y, coast, seed) {
  const relief = noise(x, y, 34, seed) - 0.5
  const hills = noise(x, y, 16, seed ^ 19) - 0.5
  const texture = noise(x, y, 6, seed ^ 37) - 0.5
  const bed = 12 + Math.min(coast, 28) * 0.58 + relief * 26 + hills * 15 + texture * 6
  const northernAxis = 23 + Math.sin(x / 23) * 8 + relief * 9
  const northernRange = 70 * Math.exp(-((y - northernAxis) ** 2) / 180)
    * Math.exp(-((x - 99) ** 2) / 8700)
  const easternAxis = 145 + Math.sin(y / 16) * 9 + hills * 8
  const easternRange = 48 * Math.exp(-((x - easternAxis) ** 2) / 185)
    * Math.exp(-((y - 66) ** 2) / 980)
  const southernAxis = 95 + Math.sin(x / 18) * 8 + relief * 10
  const southernRange = 41 * Math.exp(-((y - southernAxis) ** 2) / 150)
    * Math.exp(-((x - 55) ** 2) / 920)
  const valleyAxis = 91 + Math.sin(y / 14) * 9 + y * 0.09
  const valley = 19 * Math.exp(-((x - valleyAxis) ** 2) / 125)
  const coastTaper = interpolate(0.13, 1, smooth(clamp(coast / 20, 0, 1)))
  return clamp((bed + northernRange + easternRange + southernRange - valley) * coastTaper, 1, 100)
}

function riverNetwork(coast, elevation) {
  // Inundación desde el mar. Cada celda apunta a otra que ya se procesó.
  // Elevar el nivel de salida de una cubeta permite drenarla sin cortes.
  const downstream = new Int32Array(size).fill(-1)
  const seen = new Uint8Array(size)
  const levels = [[]]
  const orderedLand = []
  for (let id = 0; id < size; id++) {
    if (coast[id] < 0) {
      seen[id] = 1
      levels[0].push(id)
    }
  }
  for (let level = 0; level < levels.length; level++) {
    for (const id of levels[level] ?? []) {
      if (coast[id] >= 0) orderedLand.push(id)
      adjacent(id, next => {
        if (seen[next]) return
        seen[next] = 1
        downstream[next] = id
        const outlet = Math.max(level + 1, Math.round(elevation[next] * 100))
        const bucket = levels[outlet] ??= []
        bucket.push(next)
      })
    }
  }
  const flow = new Uint32Array(size).fill(1)
  for (let i = orderedLand.length - 1; i >= 0; i--) {
    const id = orderedLand[i]
    flow[downstream[id]] += flow[id]
  }

  const distance = new Uint8Array(size).fill(25)
  const queue = []
  for (const id of orderedLand) {
    if (flow[id] >= 115) {
      distance[id] = 0
      queue.push(id)
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]
    if (distance[id] >= 24) continue
    adjacent(id, next => {
      if (distance[next] !== 25 || coast[next] < 0) return
      distance[next] = distance[id] + 1
      queue.push(next)
    })
  }
  return { distance, flow, downstream }
}

function landCell(id, x, y, geometry, seed) {
  const { coast, elevation, distance, flow, downstream } = geometry
  const altitude = elevation[id]
  const shoreDistance = coast[id]
  const riverDistance = distance[id]
  const river = riverDistance === 0
  const lowland = clamp((58 - altitude) / 55, 0, 1)
  const coastalAir = 17 * Math.exp(-shoreDistance / 14)
  const riverWater = 46 * Math.exp(-riverDistance / 5)
  const oceanWinds = (1 - x / width) * 17
  const rainShadow = 28 * smooth(clamp((x - 117) / 60, 0, 1))
  const moisture = rating(25 + 41 * noise(x, y, 34, seed ^ 53) + coastalAir + riverWater
    + oceanWinds - rainShadow - Math.max(0, altitude - 72) * 0.32)
  const biome = river || (riverDistance <= 3 && altitude < 52) ? 'Valle fluvial'
    : shoreDistance < 5 ? 'Costa'
    : altitude >= 60 ? 'Montaña'
    : moisture >= 58 ? 'Bosque'
    : moisture < 43 ? 'Estepa'
    : 'Llanura'
  const slope = Math.max(
    Math.abs(elevation[id - 1] - altitude), Math.abs(elevation[id + 1] - altitude),
    Math.abs(elevation[id - width] - altitude), Math.abs(elevation[id + width] - altitude),
  )
  const coastFood = shoreDistance < 5 ? 19 : 0
  const food = rating(12 + moisture * 0.52 + lowland * 27 + coastFood - slope * 2.2)
  const wood = rating(11 + moisture * 0.86 - Math.max(0, altitude - 61) * 1.65
    + (biome === 'Bosque' ? 16 : 0) - (biome === 'Costa' ? 16 : 0))
  const ore = noise(x, y, 18, seed ^ 71) * 0.66 + noise(x, y, 7, seed ^ 89) * 0.34
  const copper = rating((ore - 0.43) * 160 + (altitude - 41) * 1.08 + slope * 2.3)
  const water = rating(moisture * 0.65 + riverWater * 1.36 - (shoreDistance < 3 ? 10 : 0))
  let nearbyFlow = flow[id]
  if (riverDistance === 1) adjacent(id, next => {
    if (coast[next] >= 0) nearbyFlow = Math.max(nearbyFlow, flow[next])
  })
  const flood = river ? (nearbyFlow >= 320 ? 26 : 17)
    : riverDistance === 1 && nearbyFlow >= 320 ? 10 : 0
  const salt = shoreDistance < 3 ? 12 : 0
  const steep = Math.max(0, altitude - 53) * 0.55 + slope * 1.7
  const score = rating(food * 0.43 + water * 0.33 + wood * 0.17 + copper * 0.07 - flood - salt - steep)
  const viable = score >= 35 && food >= 39 && water >= 25 && slope <= 9 && altitude <= 66 && !river
  const risk = flood || (riverDistance <= 2 && lowland > 0.68) ? 'Crecidas estacionales'
    : biome === 'Costa' ? 'Temporales y salinidad'
    : biome === 'Montaña' || slope > 7 ? 'Pendientes y frío'
    : water < 28 ? 'Agua dulce escasa'
    : biome === 'Bosque' ? 'Desbroce y suelo sombreado'
    : 'Reservas para la estación seca'
  const opportunity = copper >= 63 ? 'Afloramientos de cobre'
    : biome === 'Valle fluvial' ? 'Agua dulce y suelo aluvial'
    : biome === 'Costa' ? 'Pesca litoral'
    : biome === 'Bosque' ? 'Madera y frutos silvestres'
    : biome === 'Montaña' ? 'Piedra y pastos altos'
    : biome === 'Estepa' ? 'Pastos abiertos'
    : 'Campos de cultivo'
  return {
    id, x, y, region: nearestRegion((x + 0.5) * scale, (y + 0.5) * scale),
    biome, elevation: rating(altitude), moisture, river, riverTo: river ? downstream[id] : null,
    food, wood, copper, water, score,
    viable, risk, opportunity,
  }
}

export function generate(seed = 'Orígenes') {
  const key = hashSeed(seed)
  const coast = new Float64Array(size)
  const elevation = new Float64Array(size)
  for (let id = 0; id < size; id++) {
    const x = id % width
    const y = Math.floor(id / width)
    coast[id] = distanceToShore((x + 0.5) * scale, (y + 0.5) * scale)
    if (coast[id] >= 0) elevation[id] = landHeight(x, y, coast[id], key)
  }
  const geometry = { coast, elevation, ...riverNetwork(coast, elevation) }
  const cells = Array.from({ length: size }, (_, id) => {
    const x = id % width
    const y = Math.floor(id / width)
    if (coast[id] >= 0) return landCell(id, x, y, geometry, key)
    return {
      id, x, y, region: -1, biome: 'Mar', elevation: 0, moisture: 0, river: false, riverTo: null,
      food: 0, wood: 0, copper: 0, water: 0, score: 0, viable: false,
      risk: 'Mar abierto', opportunity: 'Pesca en la costa cercana',
    }
  })
  const regions = catalog.map(({ id, name, x, y }) => ({
    id, name, x: Math.floor(x / scale), y: Math.floor(y / scale),
  }))
  return { seed, width, height, cells, regions }
}
