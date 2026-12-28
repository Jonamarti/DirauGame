import assert from 'node:assert/strict'
import { test } from 'node:test'
import { regions as catalog } from '../v4/world.mjs'
import { generate } from './terrain.mjs'

const world = generate('Orígenes')
const alternate = generate('Arenisca')
const measures = ['elevation', 'moisture', 'food', 'wood', 'copper', 'water', 'score']
const biomes = ['Mar', 'Valle fluvial', 'Bosque', 'Montaña', 'Costa', 'Estepa', 'Llanura']

function neighbors(world, cell) {
  const { cells, width, height } = world
  const { id, x, y } = cell
  const nearby = []
  if (x > 0) nearby.push(cells[id - 1])
  if (x < width - 1) nearby.push(cells[id + 1])
  if (y > 0) nearby.push(cells[id - width])
  if (y < height - 1) nearby.push(cells[id + width])
  return nearby
}

test('la semilla repite el terreno y conserva el contorno al cambiar', () => {
  assert.deepEqual(generate('Orígenes'), world)
  assert.equal(world.seed, 'Orígenes')
  assert.equal(alternate.seed, 'Arenisca')
  assert.deepEqual(alternate.regions, world.regions)
  assert.deepEqual(alternate.cells.map(cell => cell.region), world.cells.map(cell => cell.region))
  assert.ok(world.cells.filter((cell, id) => cell.biome !== 'Mar'
    && cell.elevation !== alternate.cells[id].elevation).length > 1000)
})

test('las celdas y las regiones mantienen índices estables y aptitudes válidas', () => {
  for (const map of [world, alternate]) {
    const { width, height, cells, regions } = map
    assert.equal(cells.length, width * height)
    assert.deepEqual(regions.map(({ id, name }) => [id, name]), catalog.map(({ id, name }) => [id, name]))
    assert.deepEqual(new Set(cells.map(cell => cell.biome)), new Set(biomes))
    for (const region of regions) {
      assert.equal(cells[region.y * width + region.x].region, region.id)
      assert.ok(cells.some(cell => cell.region === region.id && cell.viable), region.name)
    }

    for (const [id, cell] of cells.entries()) {
      assert.equal(cell.id, id)
      assert.equal(id, cell.y * width + cell.x)
      for (const measure of measures) {
        assert.ok(Number.isInteger(cell[measure]) && cell[measure] >= 0 && cell[measure] <= 100, measure)
      }
      assert.ok(cell.risk.length && cell.opportunity.length)
      if (cell.biome === 'Mar') {
        assert.equal(cell.region, -1)
        assert.equal(cell.viable, false)
        assert.ok(measures.every(measure => cell[measure] === 0))
      } else {
        assert.ok(regions[cell.region])
      }
      if (cell.river) assert.equal(cell.viable, false)
    }
  }
})

test('cada cauce llega al mar y varios atraviesan límites regionales', () => {
  for (const map of [world, alternate]) {
    const rivers = map.cells.filter(cell => cell.river)
    const remaining = new Set(rivers)
    assert.ok(remaining.size > 200)
    for (const source of rivers) {
      let head = source
      const visited = new Set()
      while (head.river) {
        assert.ok(!visited.has(head.id), `Cauce circular desde la celda ${source.id}`)
        visited.add(head.id)
        const next = map.cells[head.riverTo]
        assert.ok(neighbors(map, head).includes(next))
        head = next
      }
      assert.equal(head.biome, 'Mar')
    }
    let crossRegion = 0
    for (const source of remaining) {
      remaining.delete(source)
      const visited = [source]
      const regions = new Set()
      let touchesSea = false
      for (let i = 0; i < visited.length; i++) {
        const cell = visited[i]
        regions.add(cell.region)
        for (const nearby of neighbors(map, cell)) {
          if (nearby.biome === 'Mar') touchesSea = true
          if (remaining.delete(nearby)) visited.push(nearby)
        }
      }
      assert.ok(touchesSea, `Cauce sin salida desde la celda ${source.id}`)
      if (regions.size > 1) crossRegion++
    }
    assert.ok(crossRegion > 2)
  }
})

test('el relieve y la humedad presentan continuidad y oportunidades diferenciadas', () => {
  const land = world.cells.filter(cell => cell.biome !== 'Mar')
  const average = (cells, measure) => cells.reduce((sum, cell) => sum + cell[measure], 0) / cells.length
  const river = land.filter(cell => cell.river)
  const steppe = land.filter(cell => cell.biome === 'Estepa')
  const forest = land.filter(cell => cell.biome === 'Bosque')
  const mountains = land.filter(cell => cell.biome === 'Montaña')
  const coast = land.filter(cell => cell.biome === 'Costa')
  const changes = land.flatMap(cell => neighbors(world, cell)
    .filter(nearby => nearby.biome !== 'Mar')
    .map(nearby => Math.abs(nearby.elevation - cell.elevation)))
  assert.ok(changes.reduce((sum, value) => sum + value, 0) / changes.length < 5)
  assert.ok(average(river, 'water') - average(steppe, 'water') > 45)
  assert.ok(average(forest, 'wood') - average(coast, 'wood') > 15)
  assert.ok(average(mountains, 'copper') - average(coast, 'copper') > 25)
  assert.ok(land.some(cell => cell.viable && cell.opportunity === 'Afloramientos de cobre'))
  assert.ok(new Set(land.filter(cell => cell.viable).map(cell => cell.risk)).size >= 4)
})
