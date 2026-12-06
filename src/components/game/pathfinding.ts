import { FOREST_TREES, MAP_BUILDINGS, MAP_VEHICLES, WORLD_HALF_SIZE } from '../../data/gameData';

export const NAV_CELL_SIZE = 2;
const GRID_DIM = Math.floor((WORLD_HALF_SIZE * 2) / NAV_CELL_SIZE);
const HALF_WORLD = WORLD_HALF_SIZE;
const PADDING = 0.72;

// 0 = walkable, 1 = blocked
const navGrid = new Uint8Array(GRID_DIM * GRID_DIM);

interface NavAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const NAV_OBSTACLES: NavAABB[] = [
  ...MAP_BUILDINGS.map((b) => ({
    minX: b.x - b.width / 2 - PADDING,
    maxX: b.x + b.width / 2 + PADDING,
    minZ: b.z - b.depth / 2 - PADDING,
    maxZ: b.z + b.depth / 2 + PADDING,
  })),
  ...MAP_VEHICLES.map((v) => {
    const r = Math.max(v.width, v.depth) * 0.45 + PADDING * 0.65;
    return {
      minX: v.x - r,
      maxX: v.x + r,
      minZ: v.z - r,
      maxZ: v.z + r,
    };
  }),
  ...FOREST_TREES.map((t) => ({
    minX: t.x - 0.75 * t.scale - 0.4,
    maxX: t.x + 0.75 * t.scale + 0.4,
    minZ: t.z - 0.75 * t.scale - 0.4,
    maxZ: t.z + 0.75 * t.scale + 0.4,
  })),
];

function worldToCell(x: number, z: number): [number, number] {
  const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((x + HALF_WORLD) / NAV_CELL_SIZE)));
  const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((z + HALF_WORLD) / NAV_CELL_SIZE)));
  return [gx, gz];
}

function cellToWorld(gx: number, gz: number): [number, number] {
  return [
    -HALF_WORLD + (gx + 0.5) * NAV_CELL_SIZE,
    -HALF_WORLD + (gz + 0.5) * NAV_CELL_SIZE,
  ];
}

function initNavGrid() {
  for (let gz = 0; gz < GRID_DIM; gz++) {
    for (let gx = 0; gx < GRID_DIM; gx++) {
      if (gx === 0 || gz === 0 || gx === GRID_DIM - 1 || gz === GRID_DIM - 1) {
        navGrid[gz * GRID_DIM + gx] = 1;
        continue;
      }
      const [wx, wz] = cellToWorld(gx, gz);
      let blocked = false;
      for (const o of NAV_OBSTACLES) {
        if (wx >= o.minX && wx <= o.maxX && wz >= o.minZ && wz <= o.maxZ) {
          blocked = true;
          break;
        }
      }
      navGrid[gz * GRID_DIM + gx] = blocked ? 1 : 0;
    }
  }
}

initNavGrid();

export function isCellWalkable(gx: number, gz: number): boolean {
  if (gx < 0 || gz < 0 || gx >= GRID_DIM || gz >= GRID_DIM) return false;
  return navGrid[gz * GRID_DIM + gx] === 0;
}

function findNearestWalkableCell(gx: number, gz: number): [number, number] {
  if (isCellWalkable(gx, gz)) return [gx, gz];
  for (let r = 1; r <= 6; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const nx = gx + dx;
        const nz = gz + dz;
        if (isCellWalkable(nx, nz)) return [nx, nz];
      }
    }
  }
  return [gx, gz];
}

/**
 * Checks whether a straight line segment between (ax, az) and (bx, bz)
 * is unobstructed by static buildings or vehicles (sight & ray LOS check).
 */
export function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.8) return true;
  const steps = Math.min(48, Math.ceil(dist / 1.25));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = ax + dx * t;
    const pz = az + dz * t;
    for (let j = 0; j < MAP_BUILDINGS.length; j++) {
      const b = MAP_BUILDINGS[j];
      const hx = b.width * 0.5 + 0.15;
      const hz = b.depth * 0.5 + 0.15;
      if (px >= b.x - hx && px <= b.x + hx && pz >= b.z - hz && pz <= b.z + hz) {
        return false;
      }
    }
  }
  return true;
}

const NEIGHBORS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [-1, 1, 1.414],
  [1, -1, 1.414],
  [-1, -1, 1.414],
];

/**
 * Bounded A* pathfinder on the static 2m navigation grid.
 * Returns world-space waypoints [[x, z], ...] excluding start.
 */
export function findPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  maxExpansions = 420
): [number, number][] {
  if (hasLineOfSight(startX, startZ, goalX, goalZ)) {
    return [[goalX, goalZ]];
  }

  const [sgxRaw, sgzRaw] = worldToCell(startX, startZ);
  const [ggxRaw, ggzRaw] = worldToCell(goalX, goalZ);
  const [sgx, sgz] = findNearestWalkableCell(sgxRaw, sgzRaw);
  const [ggx, ggz] = findNearestWalkableCell(ggxRaw, ggzRaw);

  if (sgx === ggx && sgz === ggz) {
    return [[goalX, goalZ]];
  }

  const totalCells = GRID_DIM * GRID_DIM;
  const gScore = new Float32Array(totalCells).fill(Infinity);
  const cameFrom = new Int32Array(totalCells).fill(-1);
  const closed = new Uint8Array(totalCells);

  const startIdx = sgz * GRID_DIM + sgx;
  const goalIdx = ggz * GRID_DIM + ggx;
  gScore[startIdx] = 0;

  // Lightweight binary-free open list sorted on extract-min (small maxExpansions makes this fast)
  const open: { idx: number; f: number }[] = [
    { idx: startIdx, f: Math.hypot(ggx - sgx, ggz - sgz) },
  ];

  let bestIdx = startIdx;
  let bestDist = Math.hypot(ggx - sgx, ggz - sgz);
  let expansions = 0;

  while (open.length > 0 && expansions < maxExpansions) {
    let minPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[minPos].f) minPos = i;
    }
    const current = open[minPos];
    open[minPos] = open[open.length - 1];
    open.pop();

    const cIdx = current.idx;
    if (closed[cIdx]) continue;
    closed[cIdx] = 1;
    expansions++;

    if (cIdx === goalIdx) {
      bestIdx = goalIdx;
      break;
    }

    const cx = cIdx % GRID_DIM;
    const cz = (cIdx - cx) / GRID_DIM;
    const distToGoal = Math.hypot(ggx - cx, ggz - cz);
    if (distToGoal < bestDist) {
      bestDist = distToGoal;
      bestIdx = cIdx;
    }

    const currentG = gScore[cIdx];

    for (let k = 0; k < NEIGHBORS.length; k++) {
      const [dx, dz, cost] = NEIGHBORS[k];
      const nx = cx + dx;
      const nz = cz + dz;
      if (!isCellWalkable(nx, nz)) continue;
      // Prevent corner cutting across diagonal blocked cells
      if (dx !== 0 && dz !== 0) {
        if (!isCellWalkable(cx + dx, cz) || !isCellWalkable(cx, cz + dz)) continue;
      }
      const nIdx = nz * GRID_DIM + nx;
      if (closed[nIdx]) continue;

      const tentativeG = currentG + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = cIdx;
        gScore[nIdx] = tentativeG;
        const h = Math.hypot(ggx - nx, ggz - nz) * 1.15;
        open.push({ idx: nIdx, f: tentativeG + h });
      }
    }
  }

  const reversed: [number, number][] = [];
  let trace = bestIdx;
  let guard = 0;
  while (trace !== -1 && trace !== startIdx && guard++ < 250) {
    const tx = trace % GRID_DIM;
    const tz = (trace - tx) / GRID_DIM;
    reversed.push(cellToWorld(tx, tz));
    trace = cameFrom[trace];
  }

  if (reversed.length === 0) {
    return [[goalX, goalZ]];
  }

  reversed.reverse();
  // Subsample waypoints cleanly
  const path: [number, number][] = [];
  for (let i = 0; i < reversed.length; i += 2) {
    path.push(reversed[i]);
  }
  if (bestIdx === goalIdx) {
    path.push([goalX, goalZ]);
  }
  return path;
}
