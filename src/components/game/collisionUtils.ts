import { FOREST_TREES, MAP_BUILDINGS, MAP_VEHICLES, WORLD_HALF_SIZE } from '../../data/gameData';
import { ZombieEntity } from '../../types/game';

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const OBSTACLES: AABB[] = [
  ...MAP_BUILDINGS.map((b) => ({
    minX: b.x - b.width / 2,
    maxX: b.x + b.width / 2,
    minZ: b.z - b.depth / 2,
    maxZ: b.z + b.depth / 2,
  })),
  ...MAP_VEHICLES.map((v) => {
    const r = Math.max(v.width, v.depth) * 0.45;
    return {
      minX: v.x - r,
      maxX: v.x + r,
      minZ: v.z - r,
      maxZ: v.z + r,
    };
  }),
  ...FOREST_TREES.map((t) => ({
    minX: t.x - 0.75 * t.scale,
    maxX: t.x + 0.75 * t.scale,
    minZ: t.z - 0.75 * t.scale,
    maxZ: t.z + 0.75 * t.scale,
  })),
];

export function isPointInsideObstacle(x: number, z: number, radius: number): boolean {
  if (Math.abs(x) > WORLD_HALF_SIZE - radius || Math.abs(z) > WORLD_HALF_SIZE - radius) {
    return true;
  }
  for (const o of OBSTACLES) {
    if (x + radius > o.minX && x - radius < o.maxX && z + radius > o.minZ && z - radius < o.maxZ) {
      return true;
    }
  }
  return false;
}

/**
 * Pushes an entity cleanly out of static building/vehicle/tree AABBs so zombies
 * never clip through walls or obstacles.
 */
export function resolveObstacleCollisions(
  x: number,
  z: number,
  radius: number
): [number, number] {
  let rx = Math.max(-WORLD_HALF_SIZE + radius, Math.min(WORLD_HALF_SIZE - radius, x));
  let rz = Math.max(-WORLD_HALF_SIZE + radius, Math.min(WORLD_HALF_SIZE - radius, z));

  for (const o of OBSTACLES) {
    const closestX = Math.max(o.minX, Math.min(rx, o.maxX));
    const closestZ = Math.max(o.minZ, Math.min(rz, o.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Inside AABB: push out along nearest edge
        const left = Math.abs(rx - o.minX);
        const right = Math.abs(o.maxX - rx);
        const top = Math.abs(rz - o.minZ);
        const bottom = Math.abs(o.maxZ - rz);
        const m = Math.min(left, right, top, bottom);
        if (m === left) rx = o.minX - radius;
        else if (m === right) rx = o.maxX + radius;
        else if (m === top) rz = o.minZ - radius;
        else rz = o.maxZ + radius;
      }
    }
  }

  return [rx, rz];
}

/**
 * Computes an obstacle-avoiding movement direction toward target (tx, tz).
 */
export function steerAroundObstacles(
  x: number,
  z: number,
  tx: number,
  tz: number,
  radius: number
): [number, number] {
  const dx = tx - x;
  const dz = tz - z;
  const baseAngle = Math.atan2(dx, dz);
  const probeDist = 2.2 + radius;

  const offsets = [0, 0.5, -0.5, 1.0, -1.0, 1.55, -1.55];
  for (const off of offsets) {
    const a = baseAngle + off;
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    if (!isPointInsideObstacle(x + sx * probeDist, z + sz * probeDist, radius)) {
      return [sx, sz];
    }
  }
  return [Math.sin(baseAngle), Math.cos(baseAngle)];
}

interface Box3D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind: 'building' | 'vehicle' | 'tree';
}

const CAMERA_OBSTACLES: Box3D[] = [
  ...MAP_BUILDINGS.map((b) => ({
    minX: b.x - b.width / 2 - 0.12,
    maxX: b.x + b.width / 2 + 0.12,
    minY: 0,
    maxY: b.height + 0.15,
    minZ: b.z - b.depth / 2 - 0.12,
    maxZ: b.z + b.depth / 2 + 0.12,
    kind: 'building' as const,
  })),
  ...MAP_VEHICLES.map((v) => {
    const r = Math.max(v.width, v.depth) * 0.45;
    return {
      minX: v.x - r,
      maxX: v.x + r,
      minY: 0,
      maxY: v.height + 0.2,
      minZ: v.z - r,
      maxZ: v.z + r,
      kind: 'vehicle' as const,
    };
  }),
  ...FOREST_TREES.map((t) => ({
    minX: t.x - 0.48 * t.scale,
    maxX: t.x + 0.48 * t.scale,
    minY: 0,
    maxY: 4.0 * t.scale,
    minZ: t.z - 0.48 * t.scale,
    maxZ: t.z + 0.48 * t.scale,
    kind: 'tree' as const,
  })),
  // Underground parking concrete slab canopy
  {
    minX: -28,
    maxX: -14,
    minY: 3.25,
    maxY: 3.9,
    minZ: 17,
    maxZ: 31,
    kind: 'building' as const,
  },
];

function rayBoxIntersectT(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  b: Box3D,
  maxT: number
): number | null {
  let tmin = 0;
  let tmax = maxT;
  const axes: [number, number, number, number][] = [
    [ox, dx, b.minX, b.maxX],
    [oy, dy, b.minY, b.maxY],
    [oz, dz, b.minZ, b.maxZ],
  ];
  for (let a = 0; a < 3; a++) {
    const [p, d, mn, mx] = axes[a];
    if (Math.abs(d) < 1e-6) {
      if (p < mn || p > mx) return null;
    } else {
      const inv = 1 / d;
      let t1 = (mn - p) * inv;
      let t2 = (mx - p) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin > 0.005 && tmin <= maxT ? tmin : null;
}

export interface WorldHitResult {
  dist: number;
  kind: 'building' | 'vehicle' | 'tree' | 'ground';
  point: [number, number, number];
}

/**
 * Raycasts a unit direction (rx, ry, rz) from (ox, oy, oz) up to maxDist
 * against static world obstacles (buildings, vehicles, trees, ground plane).
 */
export function raycastWorldObstacles(
  ox: number,
  oy: number,
  oz: number,
  rx: number,
  ry: number,
  rz: number,
  maxDist: number
): WorldHitResult | null {
  let bestDist = maxDist + 0.001;
  let bestKind: WorldHitResult['kind'] | null = null;

  for (let i = 0; i < CAMERA_OBSTACLES.length; i++) {
    const b = CAMERA_OBSTACLES[i];
    const t = rayBoxIntersectT(ox, oy, oz, rx, ry, rz, b, bestDist);
    if (t !== null && t < bestDist) {
      bestDist = t;
      bestKind = b.kind;
    }
  }

  // Ground plane y = 0
  if (ry < -1e-4 && oy > 0.02) {
    const tGround = -oy / ry;
    if (tGround > 0.05 && tGround < bestDist) {
      bestDist = tGround;
      bestKind = 'ground';
    }
  }

  if (!bestKind) return null;
  return {
    dist: bestDist,
    kind: bestKind,
    point: [ox + rx * bestDist, oy + ry * bestDist, oz + rz * bestDist],
  };
}

/**
 * Raycasts from the screen-center crosshair (camPos along camDir) into the
 * 3D world (testing both zombies and static world geometry after minRayDist)
 * so weapon muzzles converge onto the true reticle target without parallax offset.
 */
export function computeCameraAimPoint(
  camX: number,
  camY: number,
  camZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  minRayDist: number,
  maxDist: number,
  zombies: ZombieEntity[]
): [number, number, number] {
  let bestDist = maxDist;

  // Test world obstacles along camera ray starting slightly past camera
  const startOffset = Math.max(0.2, minRayDist);
  const startX = camX + dirX * startOffset;
  const startY = camY + dirY * startOffset;
  const startZ = camZ + dirZ * startOffset;
  const worldHit = raycastWorldObstacles(
    startX,
    startY,
    startZ,
    dirX,
    dirY,
    dirZ,
    Math.max(1, maxDist - startOffset)
  );
  if (worldHit) {
    bestDist = startOffset + worldHit.dist;
  }

  // Test zombies along camera ray so reticle locks onto enemy silhouette
  for (let i = 0; i < zombies.length; i++) {
    const zb = zombies[i];
    if (zb.state === 'dead') continue;
    const zCenterY = zb.type === 'crawler' ? 0.5 : 1.08 * zb.scale;
    const hitRadius = zb.type === 'boss' ? 1.45 : zb.type === 'tank' ? 1.05 : 0.78;
    const toZx = zb.x - camX;
    const toZy = zCenterY - camY;
    const toZz = zb.z - camZ;
    const proj = toZx * dirX + toZy * dirY + toZz * dirZ;
    if (proj < minRayDist || proj > bestDist) continue;
    const cx = camX + dirX * proj;
    const cy = camY + dirY * proj;
    const cz = camZ + dirZ * proj;
    const dSq = (zb.x - cx) ** 2 + (zCenterY - cy) ** 2 + (zb.z - cz) ** 2;
    if (dSq <= hitRadius * hitRadius) {
      bestDist = proj;
    }
  }

  return [camX + dirX * bestDist, camY + dirY * bestDist, camZ + dirZ * bestDist];
}

/**
 * Ray-AABB slab test from shoulder pivot (ox, oy, oz) toward desired camera
 * position (cx, cy, cz). Pulls camera inward before any building/vehicle/tree clip.
 */
export function clampCameraPosition(
  ox: number,
  oy: number,
  oz: number,
  cx: number,
  cy: number,
  cz: number
): [number, number, number] {
  const dirX = cx - ox;
  const dirY = cy - oy;
  const dirZ = cz - oz;
  let closestT = 1.0;

  for (let i = 0; i < CAMERA_OBSTACLES.length; i++) {
    const t = rayBoxIntersectT(ox, oy, oz, dirX, dirY, dirZ, CAMERA_OBSTACLES[i], closestT);
    if (t !== null && t < closestT) {
      closestT = Math.max(0.02, t - 0.05);
    }
  }

  const outX = Math.max(-WORLD_HALF_SIZE + 0.6, Math.min(WORLD_HALF_SIZE - 0.6, ox + dirX * closestT));
  const outY = Math.max(0.55, oy + dirY * closestT);
  const outZ = Math.max(-WORLD_HALF_SIZE + 0.6, Math.min(WORLD_HALF_SIZE - 0.6, oz + dirZ * closestT));
  return [outX, outY, outZ];
}
