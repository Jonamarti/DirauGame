import {journeyStep} from './visibility.mjs';

const palette = {
  'Valle fluvial': [167, 162, 108],
  Bosque: [100, 133, 100],
  Montaña: [153, 144, 130],
  Costa: [186, 168, 126],
  Estepa: [180, 161, 112],
  Llanura: [169, 166, 112],
};
const highRock = [194, 183, 166];
const seaDeep = [30, 65, 73];
const seaShallow = [64, 106, 109];
export const aptitudeColors = ['#c56351', '#d6bd65', '#5da574'];
export const foreignMapColor = '#94506a';
const scoreLow = [197, 99, 81];
const scoreMid = [214, 189, 101];
const scoreHigh = [93, 165, 116];
const copperLow = [102, 111, 106];
const copperHigh = [232, 139, 66];
export const tribeColors = ['#438457', '#b66935', '#80649a', '#b28c33'];
export const neighborMapColors = {
  'Sin contacto': '#766647',
  Neutral: '#5e6970',
  Aliada: '#376849',
  'En guerra': '#873f31',
  Tregua: '#765789',
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const isLand = (cell) => cell != null && cell.biome !== 'Mar';

function noise(x, y) {
  let bits = Math.imul(x + 17, 374761393) + Math.imul(y + 83, 668265263);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967295;
}

function prepare(world) {
  const { width, height, cells } = world;
  const land = Uint8Array.from(cells, (cell) => Number(isLand(cell)));
  const depth = Float32Array.from(land, (value) => value ? 0 : 80);
  const relief = new Float32Array(cells.length);
  const colors = new Uint8Array(cells.length * 3);
  const trees = [];
  const coast = new Path2D();
  const border = new Path2D();
  const contours = new Path2D();
  const streams = [];
  const cellById = new Map(cells.map((cell) => [cell.id, cell]));
  const at = (x, y) => cells[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];

  // Two sweeps approximate distance to the shoreline in grid units.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (x > 0) depth[i] = Math.min(depth[i], depth[i - 1] + 1);
      if (y > 0) depth[i] = Math.min(depth[i], depth[i - width] + 1);
      if (x > 0 && y > 0) depth[i] = Math.min(depth[i], depth[i - width - 1] + Math.SQRT2);
      if (x + 1 < width && y > 0) depth[i] = Math.min(depth[i], depth[i - width + 1] + Math.SQRT2);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      if (x + 1 < width) depth[i] = Math.min(depth[i], depth[i + 1] + 1);
      if (y + 1 < height) depth[i] = Math.min(depth[i], depth[i + width] + 1);
      if (x + 1 < width && y + 1 < height) depth[i] = Math.min(depth[i], depth[i + width + 1] + Math.SQRT2);
      if (x > 0 && y + 1 < height) depth[i] = Math.min(depth[i], depth[i + width - 1] + Math.SQRT2);
    }
  }

  for (const cell of cells) {
    const { x, y, elevation } = cell;
    const i = y * width + x;
    if (land[i]) {
      const dx = at(x + 1, y).elevation - at(x - 1, y).elevation;
      const dy = at(x, y + 1).elevation - at(x, y - 1).elevation;
      relief[i] = 15 * Math.tanh((dx + dy) / 13) + 10 * Math.tanh((dx + dy) / 37);
      const rock = clamp((elevation - 59) / 51, 0, 0.62);
      const base = palette[cell.biome] ?? palette.Llanura;
      for (let c = 0; c < 3; c++) colors[i * 3 + c] = mix(base[c], highRock[c], rock);
      if (cell.biome === 'Bosque' && noise(x, y) > 0.77) {
        trees.push([x + 0.2 + 0.58 * noise(x + 3, y), y + 0.2 + 0.58 * noise(x, y + 9)]);
      }
    }

    if (x === width - 1 || y === height - 1) continue;
    const corners = [cell, at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
    const points = [[x + 0.5, y + 0.5], [x + 1.5, y + 0.5], [x + 1.5, y + 1.5], [x + 0.5, y + 1.5]];
    const crossings = [];
    for (let edge = 0; edge < 4; edge++) {
      const next = (edge + 1) % 4;
      const a = corners[edge];
      const b = corners[next];
      const point = [(points[edge][0] + points[next][0]) / 2, (points[edge][1] + points[next][1]) / 2];
      if (isLand(a) !== isLand(b)) crossings.push(point);
      if ((edge === 0 || edge === 3) && isLand(a) && isLand(b) && a.region !== b.region) {
        const [px, py] = point;
        border.moveTo(px - (edge === 3 ? 0.5 : 0), py - (edge === 0 ? 0.5 : 0));
        border.lineTo(px + (edge === 3 ? 0.5 : 0), py + (edge === 0 ? 0.5 : 0));
      }
    }
    for (let j = 0; j < crossings.length; j += 2) {
      coast.moveTo(...crossings[j]);
      coast.lineTo(...crossings[j + 1]);
    }

    if (corners.every(isLand)) {
      const elevations = corners.map((corner) => corner.elevation);
      const minimum = Math.min(...elevations);
      const maximum = Math.max(...elevations);
      for (let level = Math.max(10, Math.ceil(minimum / 10) * 10); level < maximum; level += 10) {
        const intersections = [];
        for (let edge = 0; edge < 4; edge++) {
          const next = (edge + 1) % 4;
          const a = elevations[edge];
          const b = elevations[next];
          if ((a <= level) === (b <= level)) continue;
          const t = (level - a) / (b - a);
          intersections.push([mix(points[edge][0], points[next][0], t), mix(points[edge][1], points[next][1], t)]);
        }
        for (let j = 0; j + 1 < intersections.length; j += 2) {
          contours.moveTo(...intersections[j]);
          contours.lineTo(...intersections[j + 1]);
        }
      }
    }
  }

  for (const cell of cells) {
    if (!isLand(cell) || !cell.river) continue;
    const other = cellById.get(cell.riverTo);
    const x = cell.x + 0.5, y = cell.y + 0.5;
    const endX = other ? other.x + 0.5 : x + 0.34;
    const endY = other ? other.y + 0.5 : y - 0.32;
    const turn = (noise(cell.x, cell.y) - 0.5) * 0.5;
    const path = new Path2D();
    path.moveTo(x, y);
    path.quadraticCurveTo((x + endX) / 2 + turn, (y + endY) / 2 - turn, endX, endY);
    streams.push({ path, width: 0.15 + 0.22 * (1 - cell.elevation / 100) });
  }
  return { land, depth, relief, colors, coast, border, contours, streams, trees, cellById };
}

function boundaryPath(edges, stride) {
  const path = new Path2D();
  const connected = new Map();
  const remaining = new Set(edges);
  for (const edge of edges) {
    for (const vertex of edge) {
      if (!connected.has(vertex)) connected.set(vertex, []);
      connected.get(vertex).push(edge);
    }
  }
  function trace(vertex) {
    path.moveTo(vertex % stride, Math.floor(vertex / stride));
    let edge = connected.get(vertex).find((candidate) => remaining.has(candidate));
    while (edge) {
      remaining.delete(edge);
      vertex = edge[0] === vertex ? edge[1] : edge[0];
      path.lineTo(vertex % stride, Math.floor(vertex / stride));
      edge = connected.get(vertex).find((candidate) => remaining.has(candidate));
    }
  }
  // Follow open edges first, then closed loops, so the dash phase stays continuous.
  for (const [vertex, adjacent] of connected) {
    if (adjacent.length === 1 && remaining.has(adjacent[0])) trace(vertex);
  }
  for (const [start] of remaining) trace(start);
  return path;
}

function prepareTerritory(world, territory) {
  const { width, height, cells } = world;
  const { zones, owners, foreign } = territory;
  const fills = [null, new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const edges = [null, [], [], [], []];
  const stride = width + 1;
  const cellId = (x, y) => x >= 0 && x < width && y >= 0 && y < height ? cells[y * width + x].id : -1;
  const zone = (id) => zones[id] ? zones[id] + ((foreign?.[id] ?? -1) >= 0 ? 2 : 0) : 0;
  const claimant = (id) => foreign?.[id] >= 0 ? foreign[id] : owners[id];
  function mark(a, b, start, end) {
    const first = zone(a), second = zone(b);
    if (first === second && (first === 0 || claimant(a) === claimant(b))) return;
    if (first > 0 && second > 0 && (first > 2) !== (second > 2)) {
      edges[first].push([start, end]);
      edges[second].push([start, end]);
    } else {
      edges[Math.max(first, second)].push([start, end]);
    }
  }

  for (let y = 0; y <= height; y++) {
    let runStart = 0, runZone = 0;
    for (let x = 0; x <= width; x++) {
      const id = cellId(x, y), state = zone(id);
      if (state !== runZone) {
        if (runZone) fills[runZone].rect(runStart, y, x - runStart, 1);
        runStart = x;
        runZone = state;
      }
      const point = y * stride + x;
      if (x < width) mark(id, cellId(x, y - 1), point, point + 1);
      if (y < height) mark(id, cellId(x - 1, y), point, point + stride);
    }
  }
  return { fills, borders: edges.map((set) => set && boundaryPath(set, stride)) };
}

function prepareFog(world, visibility) {
  const { width, height, cells } = world;
  const paths = [new Path2D(), new Path2D()];
  for (let y = 0; y < height; y++) {
    let start = 0, mode = visibility[cells[y * width].id];
    for (let x = 1; x <= width; x++) {
      const state = x === width ? 2 : visibility[cells[y * width + x].id];
      if (state === mode) continue;
      if (mode < 2) paths[mode].rect(start, y, x - start, 1);
      start = x;
      mode = state;
    }
  }
  return paths;
}

function terrainImage(world, data, layer) {
  const density = 6;
  const raster = document.createElement('canvas');
  raster.width = world.width * density;
  raster.height = world.height * density;
  const context = raster.getContext('2d');
  const image = context.createImageData(raster.width, raster.height);
  const { width, height, cells } = world;
  const { land, depth, relief, colors } = data;
  for (let y = 0; y < raster.height; y++) {
    const gy = clamp((y + 0.5) / density - 0.5, 0, height - 1);
    const top = Math.floor(gy);
    const bottom = Math.min(height - 1, top + 1);
    for (let x = 0; x < raster.width; x++) {
      const gx = clamp((x + 0.5) / density - 0.5, 0, width - 1);
      const left = Math.floor(gx);
      const right = Math.min(width - 1, left + 1);
      const a = top * width + left, b = top * width + right;
      const c = bottom * width + left, d = bottom * width + right;
      const u = gx - left, v = gy - top;
      const wa = (1 - u) * (1 - v), wb = u * (1 - v), wc = (1 - u) * v, wd = u * v;
      const la = wa * land[a], lb = wb * land[b], lc = wc * land[c], ld = wd * land[d];
      const coverage = la + lb + lc + ld;
      const i = (y * raster.width + x) * 4;
      const grain = (noise(x, y) - 0.5) * 11 + (noise(x >> 2, y >> 2) - 0.5) * 5;
      if (coverage >= 0.5) {
        const shade = (la * relief[a] + lb * relief[b] + lc * relief[c] + ld * relief[d]) / coverage;
        const edge = clamp((1 - coverage) * 20, 0, 9);
        let value = 0;
        if (layer === 'score' || layer === 'copper') {
          value = (la * cells[a][layer] + lb * cells[b][layer] + lc * cells[c][layer] + ld * cells[d][layer]) / (100 * coverage);
        }
        // Most inhabitable land lies between scores 35 and 70.
        if (layer === 'score') value = clamp((value - 0.25) / 0.45, 0, 1);
        for (let k = 0; k < 3; k++) {
          const tint = (la * colors[a * 3 + k] + lb * colors[b * 3 + k] + lc * colors[c * 3 + k] + ld * colors[d * 3 + k]) / coverage;
          let tone = tint;
          if (layer === 'score') {
            const ramp = value < 0.5 ? mix(scoreLow[k], scoreMid[k], value * 2) : mix(scoreMid[k], scoreHigh[k], value * 2 - 1);
            tone = mix(tint, ramp, 0.9);
          }
          if (layer === 'copper') tone = mix(tint, mix(copperLow[k], copperHigh[k], value), 0.75);
          image.data[i + k] = tone + shade + grain + edge;
        }
      } else {
        const distance = wa * depth[a] + wb * depth[b] + wc * depth[c] + wd * depth[d];
        const shelf = Math.exp(-distance / 4.8);
        const bands = distance < 16 ? 1.25 * Math.cos(distance * 2.95) : 0;
        const variation = 1.9 * Math.sin(gx * 0.15 + gy * 0.085) + 1.2 * Math.cos(gy * 0.31);
        for (let k = 0; k < 3; k++) {
          image.data[i + k] = mix(seaDeep[k], seaShallow[k], shelf) + grain * 0.56 + bands + variation;
        }
      }
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return raster;
}

export function createMap(canvas, onSelect) {
  const ctx = canvas.getContext('2d');
  const camera = { x: 0, y: 0, zoom: 1 };
  const labels = [];
  const rasters = new Map();
  const pointers = new Map();
  let world, terrain, selectedId, width, height, ratio, fit, pending;
  let territory, territoryPaths;
  let visibility, fog, originId;
  let camps = [];
  let neighbors = [];
  let roads = [];
  let missions = [];
  let hour = 0;
  let activeLayer = 'terrain';
  let moved = false;
  let down;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';

  function measure() {
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    const pxWidth = Math.round(width * ratio);
    const pxHeight = Math.round(height * ratio);
    if (canvas.width !== pxWidth || canvas.height !== pxHeight) {
      canvas.width = pxWidth;
      canvas.height = pxHeight;
    }
    if (world) fit = Math.min(width / world.width, height / world.height) * 0.95;
  }

  function view() {
    const scale = fit * camera.zoom;
    return {
      scale,
      x: width / 2 - camera.x * scale,
      y: height / 2 - camera.y * scale,
    };
  }

  function constrain() {
    const { scale } = view();
    const spanX = width / scale, spanY = height / scale;
    const edgeX = Math.min(spanX * 0.23, world.width / 2);
    const edgeY = Math.min(spanY * 0.23, world.height / 2);
    camera.x = clamp(camera.x, edgeX, world.width - edgeX);
    camera.y = clamp(camera.y, edgeY, world.height - edgeY);
  }

  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = null;
      draw();
    });
  }

  function draw() {
    measure();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#1e4149';
    ctx.fillRect(0, 0, width, height);
    if (!world) return;
    if (!rasters.has(activeLayer)) rasters.set(activeLayer, terrainImage(world, terrain, activeLayer));
    const { x, y, scale } = view();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(rasters.get(activeLayer), 0, 0, world.width, world.height);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (territoryPaths) drawTerritory(scale);
    ctx.strokeStyle = '#e0cfab65';
    ctx.lineWidth = Math.max(0.13, 0.75 / scale);
    ctx.stroke(terrain.coast);
    if (scale > 4) {
      ctx.strokeStyle = `rgba(77, 62, 44, ${Math.min(0.26, (scale - 4) / 28)})`;
      ctx.lineWidth = 0.55 / scale;
      ctx.stroke(terrain.contours);
    }
    if (scale > 5 && activeLayer === 'terrain') {
      ctx.fillStyle = `rgba(37, 71, 52, ${Math.min(0.35, (scale - 5) / 25)})`;
      ctx.beginPath();
      for (const [px, py] of terrain.trees) {
        ctx.moveTo(px, py - 0.24);
        ctx.lineTo(px + 0.18, py + 0.13);
        ctx.lineTo(px - 0.18, py + 0.13);
        ctx.closePath();
      }
      ctx.fill();
    }
    for (const stream of terrain.streams) {
      ctx.strokeStyle = '#366d7b';
      ctx.lineWidth = Math.max(0.62 / scale, stream.width);
      ctx.stroke(stream.path);
      if (scale > 6) {
        ctx.strokeStyle = '#8bb6ad98';
        ctx.lineWidth *= 0.34;
        ctx.stroke(stream.path);
      }
    }
    ctx.strokeStyle = '#f9e3ac72';
    ctx.lineWidth = 2.1 / scale;
    ctx.stroke(terrain.border);
    ctx.strokeStyle = '#594c3b9c';
    ctx.lineWidth = 0.85 / scale;
    ctx.stroke(terrain.border);
    if (scale >= 30) {
      ctx.lineWidth = .7 / scale;
      ctx.strokeStyle = '#28352933';
      ctx.beginPath();
      for (let i=0; i<=world.width; i++) { ctx.moveTo(i,0); ctx.lineTo(i,world.height); }
      for (let j=0; j<=world.height; j++) { ctx.moveTo(0,j); ctx.lineTo(world.width,j); }
      ctx.stroke();
    }
    if (scale >= 6) drawBuildings(scale);
    for (const road of roads) {
      ctx.strokeStyle = '#58432ed9';
      ctx.lineWidth = 3.2 / scale;
      ctx.stroke(road);
      ctx.setLineDash([4 / scale, 4 / scale]);
      ctx.strokeStyle = '#ffdf91';
      ctx.lineWidth = 1.65 / scale;
      ctx.stroke(road);
      ctx.setLineDash([]);
    }
    if (fog) {
      ctx.fillStyle = '#12262d86';
      ctx.fill(fog[1]);
      ctx.fillStyle = '#263d46';
      ctx.fill(fog[0]);
    }

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    labels.length = 0;
    const battles = [];
    for (const mission of missions) {
      const points = mission.path.map(id => terrain.cellById.get(id)).filter(Boolean);
      if (!points.length) continue;
      const location = missionLocation(mission);
      if (!location) continue;
      const px = x + (location.x + 0.5) * scale;
      const py = y + (location.y + 0.5) * scale;
      ctx.beginPath();
      let linked = false;
      for (const cell of points) {
        if (!known(cell.id)) {
          linked = false;
          continue;
        }
        const cx = x + (cell.x + 0.5) * scale;
        const cy = y + (cell.y + 0.5) * scale;
        if (!linked) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
        linked = true;
      }
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = mission.key === 'attack' ? '#9a3928' : '#fff1be';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      if (mission.stage === 'battle') {
        battles.push({mission, x:px, y:py});
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(px, py - 7);
      ctx.lineTo(px + 7, py);
      ctx.lineTo(px, py + 7);
      ctx.lineTo(px - 7, py);
      ctx.closePath();
      ctx.fillStyle = mission.key === 'attack' ? '#bb4331' : mission.kind === 'foundation' ? '#f5cb70' : '#9dd2e7';
      ctx.fill();
      ctx.strokeStyle = '#382b21';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const selected = terrain.cellById.get(selectedId);
    const selectionRadius = Math.max(11, scale * 0.74);
    if (selected) {
      const sx = x + (selected.x + 0.5) * scale, sy = y + (selected.y + 0.5) * scale;
      ctx.beginPath();
      ctx.arc(sx, sy, selectionRadius, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffdb8d3c';
      ctx.fill();
      ctx.strokeStyle = '#382b21aa';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#fff4c9';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, 2 * Math.PI);
      ctx.fillStyle = '#fff4c9';
      ctx.fill();
      labels.push([sx - selectionRadius, sy - selectionRadius, sx + selectionRadius, sy + selectionRadius]);
    }
    const origin = terrain.cellById.get(originId);
    if (origin) {
      const px = x + (origin.x + 0.5) * scale, py = y + (origin.y + 0.5) * scale;
      ctx.beginPath();
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px + 7, py);
      ctx.lineTo(px, py + 9);
      ctx.lineTo(px - 7, py);
      ctx.closePath();
      ctx.fillStyle = '#f5cb70';
      ctx.fill();
      ctx.strokeStyle = '#3f3021';
      ctx.lineWidth = 2;
      ctx.stroke();
      label('Tu tribu', px, py - (origin.id === selectedId ? selectionRadius + 14 : 20), 12, 'origin');
    }
    for (const camp of camps) {
      const cell = terrain.cellById.get(camp.id);
      if (!cell || !known(cell.id)) continue;
      const px = x + (cell.x + 0.5) * scale, py = y + (cell.y + 0.5) * scale;
      const radius = 6;
      ctx.beginPath();
      ctx.moveTo(px, py - 8);
      ctx.lineTo(px + radius, py);
      ctx.lineTo(px, py + 8);
      ctx.lineTo(px - radius, py);
      ctx.closePath();
      ctx.fillStyle = '#fff0c1';
      ctx.fill();
      ctx.strokeStyle = '#514334';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (camp.name) label(camp.name, px, py + (camp.id === selectedId ? selectionRadius + 11 : 17), 12, 'camp');
    }
    for (const neighbor of neighbors) {
      const cell = terrain.cellById.get(neighbor.id);
      if (!cell || !known(cell.id)) continue;
      const px = x + (cell.x + 0.5) * scale, py = y + (cell.y + 0.5) * scale;
      const color = neighborMapColors[neighbor.status] ?? neighborMapColors['Sin contacto'];
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff2d6';
      ctx.lineWidth = 1.65;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 3.7, py);
      ctx.lineTo(px, py - 3.25);
      ctx.lineTo(px + 3.7, py);
      ctx.moveTo(px - 2.45, py - 1);
      ctx.lineTo(px - 2.45, py + 2.8);
      ctx.lineTo(px + 2.45, py + 2.8);
      ctx.lineTo(px + 2.45, py - 1);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      const selectedNeighbor = neighbor.id === selectedId;
      const size = selectedNeighbor ? 12 : 10.5;
      const text = selectedNeighbor ? `${neighbor.name} · ${neighbor.status}` : neighbor.name;
      const offset = selectedNeighbor ? selectionRadius + 12 : 16;
      if (text && (selectedNeighbor || scale > 3)) label(text, px, py - offset, size, 'neighbor', color);
    }
    for (const {mission, x, y} of battles) {
      const labelOffset = mission.to === selectedId ? Math.max(22, selectionRadius + 12) : 22;
      drawBattle(mission, x, y, labelOffset);
    }
    const size = clamp(width * 0.017 + Math.log2(camera.zoom) * 1.5, 9.5, 16);
    for (const region of world.regions) {
      if (!known(Math.round(region.y) * world.width + Math.round(region.x))) continue;
      label(region.name, x + (region.x + 0.5) * scale, y + (region.y + 0.5) * scale, size, 'region');
    }
  }

  function known(id) {
    return !visibility || visibility[id] > 0;
  }

  function missionLocation(mission) {
    const step = journeyStep(world, mission, hour);
    const from = terrain.cellById.get(mission.path[Math.floor(step)]);
    const to = terrain.cellById.get(mission.path[Math.ceil(step)]);
    if (!from || !to) return null;
    return {x:mix(from.x, to.x, step % 1), y:mix(from.y, to.y, step % 1)};
  }

  function drawBattle(mission, x, y, labelOffset) {
    const forces = [
      {x:x-15, color:'#24513d', count:mission.people-mission.battle.wounded, radius:6},
      {x:x+15, color:'#853e31', count:mission.battle.enemyGuard, radius:1},
    ];
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const force of forces) {
      ctx.beginPath();
      ctx.roundRect(force.x-11, y-10, 22, 20, force.radius);
      ctx.fillStyle = force.color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fff2d6';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(String(force.count), force.x, y);
    }
    labels.push([x-27, y-11, x+27, y+11]);
    label('Combate', x, y+labelOffset, 11, 'battle');
  }

  function drawBuildings(scale) {
    ctx.save();
    ctx.lineWidth = 0.8 / scale;
    const slots = new Map();
    function lot(cell) {
      if (scale < 30) return [cell.x + .5, cell.y + .5, 1];
      const index = slots.get(cell.id) ?? 0;
      if (!index) {
        ctx.fillStyle = '#e6cc974d';
        ctx.fillRect(cell.x+.025, cell.y+.025,.95,.95);
        ctx.strokeStyle = '#443d31a8';
        ctx.strokeRect(cell.x+.025, cell.y+.025,.95,.95);
      }
      slots.set(cell.id,index+1);
      // Keep the central band clear for transport and campaign markers.
      const offset = [0.11,0.30,0.50,0.70,0.89][index%5];
      return [cell.x+offset,cell.y+(index<5 ? .21 : .79),.25];
    }
    for (const camp of camps) {
      for (const [index, cellId] of (camp.buildingCells ?? []).entries()) {
        const cell = terrain.cellById.get(cellId);
        if (!cell || !known(cellId)) continue;
        const key = camp.buildings[index];
        const [cx,cy,size] = lot(cell);
        ctx.save();
        ctx.translate(cx,cy);
        ctx.scale(size,size);
        ctx.lineWidth = .8 / (scale * size);
        const x = 0, y = 0;
        if (key === 'field') {
          ctx.fillStyle = '#826527';
          ctx.fillRect(x - 0.33, y - 0.32, 0.66, 0.64);
          ctx.fillStyle = '#dfc16d';
          for (const row of [-0.23, -0.07, 0.09, 0.25]) {
            ctx.fillRect(x - 0.27, y + row, 0.54, 0.06);
          }
          ctx.restore();
          continue;
        }
        ctx.fillStyle = '#fff0bd';
        ctx.fillRect(x - 0.24, y - 0.08, 0.48, 0.35);
        ctx.beginPath();
        ctx.moveTo(x - 0.34, y - 0.03);
        ctx.lineTo(x, y - 0.34);
        ctx.lineTo(x + 0.34, y - 0.03);
        ctx.closePath();
        ctx.fillStyle = key === 'workshop' ? '#b7653d' : key === 'woodshed' ? '#6d5734' : '#954b36';
        ctx.fill();
        ctx.strokeStyle = '#392d25';
        ctx.stroke();
        if (key === 'workshop') ctx.fillRect(x + 0.13, y - 0.35, 0.10, 0.20);
        ctx.restore();
      }
      const reserved = terrain.cellById.get(camp.construction?.cellId);
      if (!reserved || !known(reserved.id)) continue;
      const [x,y,size] = lot(reserved);
      ctx.fillStyle = '#574026a6';
      ctx.fillRect(x - size*.34, y - size*.34, size*.68, size*.68);
      ctx.setLineDash([1.7 / scale, 1.3 / scale]);
      ctx.strokeStyle = '#ffdb84';
      ctx.strokeRect(x - size*.34, y - size*.34, size*.68, size*.68);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawTerritory(scale) {
    const { fills, borders } = territoryPaths;
    const color = territory.color ?? tribeColors[0];
    const sideColor = (level) => level > 2 ? foreignMapColor : color;
    ctx.save();
    for (const level of [1, 3]) {
      ctx.fillStyle = '#fff9e6';
      ctx.globalAlpha = 0.28;
      ctx.fill(fills[level]);
      ctx.fillStyle = sideColor(level);
      ctx.globalAlpha = 0.26;
      ctx.fill(fills[level]);
      ctx.globalAlpha = 0.54;
      ctx.fill(fills[level + 1]);
    }
    for (const level of [1, 3, 2, 4]) {
      const controlled = level % 2 === 0;
      ctx.setLineDash(controlled ? [] : [3.7 / scale, 2.8 / scale]);
      ctx.globalAlpha = controlled ? 0.88 : 0.64;
      ctx.strokeStyle = '#f9ebce';
      ctx.lineWidth = (controlled ? 3.4 : 2.8) / scale;
      ctx.stroke(borders[level]);
      ctx.globalAlpha = controlled ? 1 : 0.92;
      ctx.strokeStyle = sideColor(level);
      ctx.lineWidth = (controlled ? 1.8 : 1.4) / scale;
      ctx.stroke(borders[level]);
    }
    ctx.restore();
  }

  function label(name, x, y, size, kind, color = '#372a24') {
    const region = kind === 'region';
    const value = region ? name.toLocaleUpperCase('es') : name;
    ctx.font = region ? `700 ${size}px Georgia, serif` : `700 ${size}px system-ui, sans-serif`;
    const box = [x - ctx.measureText(value).width / 2 - 5, y - size / 2 - 3,
      x + ctx.measureText(value).width / 2 + 5, y + size / 2 + 3];
    if (box[0] < 3 || box[1] < 3 || box[2] > width - 3 || box[3] > height - 3) return;
    if (kind !== 'origin' && labels.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) return;
    labels.push(box);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = region ? 3.2 : 3.8;
    ctx.strokeStyle = region ? '#f6e5bbce' : '#fff1d2';
    ctx.strokeText(value, x, y);
    ctx.fillStyle = region ? '#3a392c' : color;
    ctx.fillText(value, x, y);
  }

  function zoomAt(factor, x, y) {
    if (!world || !Number.isFinite(factor) || factor <= 0) return;
    const previous = view().scale;
    camera.zoom = clamp(camera.zoom * factor, 0.9, 48);
    const next = view().scale;
    camera.x += (x - width / 2) * (1 / previous - 1 / next);
    camera.y += (y - height / 2) * (1 / previous - 1 / next);
    constrain();
    schedule();
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function midpoint(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pan(dx, dy) {
    const { scale } = view();
    camera.x -= dx / scale;
    camera.y -= dy / scale;
    constrain();
    schedule();
  }

  function markerAt(point) {
    const { x, y, scale } = view();
    const mapX = (point.x - x) / scale, mapY = (point.y - y) / scale;
    let hit, proximity = 11 / scale;
    const origin = originId == null ? [] : [{ id: originId, name: 'Tu tribu' }];
    for (const markers of [origin, camps, neighbors]) {
      for (const marker of markers) {
        const cell = terrain.cellById.get(marker.id);
        if (!cell || (!known(cell.id) && cell.id !== originId)) continue;
        const gap = Math.hypot(mapX - cell.x - 0.5, mapY - cell.y - 0.5);
        if (gap < proximity) {
          hit = marker;
          proximity = gap;
        }
      }
    }
    return hit;
  }

  function select(point) {
    const hit = markerAt(point);
    if (hit) {
      onSelect(hit.id);
      return;
    }
    const { x, y, scale } = view();
    const mapX = (point.x - x) / scale, mapY = (point.y - y) / scale;
    const gx = Math.floor(mapX), gy = Math.floor(mapY);
    if (gx < 0 || gy < 0 || gx >= world.width || gy >= world.height) return;
    const cell = world.cells[gy * world.width + gx];
    if (cell) onSelect(cell.id);
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!world || event.button !== 0 || pointers.size >= 2) return;
    const current = point(event);
    if (!pointers.size) {
      down = current;
      moved = false;
    } else {
      moved = true;
    }
    pointers.set(event.pointerId, current);
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) {
      if (world && !pointers.size && event.pointerType === 'mouse') {
        const marker = markerAt(point(event));
        canvas.style.cursor = marker ? 'pointer' : 'grab';
        canvas.title = marker?.status ? `${marker.name} · ${marker.status}` : marker?.name ?? '';
      }
      return;
    }
    const previous = pointers.get(event.pointerId);
    const current = point(event);
    pointers.set(event.pointerId, current);
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const before = midpoint(previous, other);
      const after = midpoint(current, other);
      const separation = distance(previous, other);
      if (separation > 0) zoomAt(distance(current, other) / separation, before.x, before.y);
      pan(after.x - before.x, after.y - before.y);
    } else if (moved) {
      pan(current.x - previous.x, current.y - previous.y);
    } else if (distance(current, down) >= 5) {
      moved = true;
      pan(current.x - down.x, current.y - down.y);
    }
  });

  function endPointer(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) {
      if (!moved && event.type === 'pointerup' && distance(point(event), down) < 5) select(point(event));
      canvas.style.cursor = 'grab';
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  canvas.addEventListener('wheel', (event) => {
    if (!world) return;
    event.preventDefault();
    const cursor = point(event);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    zoomAt(Math.exp(-clamp(event.deltaY * unit, -220, 220) * 0.0017), cursor.x, cursor.y);
  }, { passive: false });
  new ResizeObserver(schedule).observe(canvas);
  measure();

  function home() {
    if (!world) return;
    camera.x = world.width / 2;
    camera.y = world.height / 2;
    camera.zoom = 1;
    schedule();
  }

  function center(location, minimumZoom) {
    camera.x = location.x + 0.5;
    camera.y = location.y + 0.5;
    camera.zoom = Math.max(camera.zoom, minimumZoom);
    constrain();
    schedule();
  }

  return {
    update(nextWorld, nextCamps = [], nextSelected, routes = [], nextNeighbors = [], nextTerritory = null, nextMissions = [], nextHour = 0, nextVisibility = null, nextOriginId = null) {
      const newWorld = nextWorld !== world;
      if (newWorld) {
        world = nextWorld;
        terrain = prepare(world);
        rasters.clear();
        measure();
        home();
      }
      if (!nextTerritory) {
        territoryPaths = null;
      } else if (newWorld || territory?.zones !== nextTerritory.zones || territory?.owners !== nextTerritory.owners
        || territory?.foreign !== nextTerritory.foreign) {
        territoryPaths = prepareTerritory(world, nextTerritory);
      }
      territory = nextTerritory;
      if (newWorld || visibility !== nextVisibility) fog = nextVisibility ? prepareFog(world, nextVisibility) : null;
      visibility = nextVisibility;
      originId = nextOriginId;
      camps = nextCamps;
      neighbors = nextNeighbors;
      missions = nextMissions;
      hour = nextHour;
      selectedId = nextSelected;
      roads = routes.map(({ path }) => {
        const road = new Path2D();
        const points = path.map((id) => terrain.cellById.get(id)).filter(Boolean);
        for (const [index, cell] of points.entries()) {
          if (index === 0) road.moveTo(cell.x + 0.5, cell.y + 0.5);
          else road.lineTo(cell.x + 0.5, cell.y + 0.5);
        }
        return road;
      });
      schedule();
    },
    focus(regionId) {
      const region = world?.regions.find(({ id }) => id === regionId);
      if (region) center(region, 2.15);
    },
    focusMission(mission) {
      const location = missionLocation(mission);
      if (!location) return;
      measure();
      camera.zoom = clamp(40/fit,4,48);
      center(location,4);
    },
    focusDistrict(id) {
      const cell = terrain?.cellById.get(id);
      if (!cell) return;
      measure();
      center(cell, Math.min(48, 72 / fit));
    },
    focusCell(id, opening = false) {
      const cell = terrain?.cellById.get(id);
      if (!cell) return;
      if (opening) camera.zoom = clamp(Math.min(width,height) / (25 * fit), 4, 10);
      center(cell, 4);
    },
    home,
    zoom(factor) {
      zoomAt(factor, width / 2, height / 2);
    },
    layer(key) {
      if (key !== 'terrain' && key !== 'score' && key !== 'copper') return;
      activeLayer = key;
      schedule();
    },
  };
}
