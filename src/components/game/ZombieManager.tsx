import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOSS_DEFS, GRAPHICS_PRESETS, ZOMBIE_SPAWN_ZONES, ZOMBIE_STATS } from '../../data/gameData';
import { soundEngine } from '../../audio/soundEngine';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { ZombieEntity } from '../../types/game';
import { resolveObstacleCollisions, steerAroundObstacles } from './collisionUtils';
import { findPath, hasLineOfSight } from './pathfinding';

interface PathCacheEntry {
  waypoints: [number, number][];
  repathAt: number;
}

// Shared static Zombie geometries & materials (dramatically reduces GPU memory & draw-call overhead)
const Z_LEG_GEO = new THREE.CapsuleGeometry(0.1, 0.5, 4, 7);
const Z_ARM_GEO_STD = new THREE.CapsuleGeometry(0.075, 0.48, 4, 7);
const Z_ARM_GEO_TANK = new THREE.CapsuleGeometry(0.1, 0.48, 4, 7);
const Z_TORSO_GEO_STD = new THREE.BoxGeometry(0.54, 0.68, 0.34);
const Z_TORSO_GEO_TANK = new THREE.BoxGeometry(0.72, 0.68, 0.44);
const Z_WOUND_GEO_STD = new THREE.BoxGeometry(0.3, 0.34, 0.04);
const Z_WOUND_GEO_TANK = new THREE.BoxGeometry(0.4, 0.34, 0.04);
const Z_HEAD_GEO_STD = new THREE.SphereGeometry(0.21, 9, 9);
const Z_HEAD_GEO_TANK = new THREE.SphereGeometry(0.25, 10, 10);
const Z_EYE_GEO = new THREE.SphereGeometry(0.042, 5, 5);
const Z_HP_BAR_GEO = new THREE.BoxGeometry(0.95, 0.09, 0.04);
const Z_BRUTE_PAD_GEO = new THREE.DodecahedronGeometry(0.26, 0);
const Z_EXP_CORE_GEO = new THREE.SphereGeometry(0.14, 7, 7);
const Z_TELEGRAPH_RING_GEO = new THREE.RingGeometry(1.6, 2.2, 24);

const Z_LEG_MAT = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.92 });
const Z_WOUND_MAT = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.75 });
const Z_BRUTE_PAD_MAT = new THREE.MeshStandardMaterial({ color: '#52525b', roughness: 0.55, metalness: 0.45 });
const Z_EXP_CORE_MAT = new THREE.MeshStandardMaterial({
  color: '#22d3ee',
  emissive: '#06b6d4',
  emissiveIntensity: 1.5,
});
const Z_EYE_MAT_STD = new THREE.MeshBasicMaterial({ color: '#ef4444' });
const Z_EYE_MAT_BOSS = new THREE.MeshBasicMaterial({ color: '#facc15' });
const Z_EYE_MAT_EXP = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
const Z_HP_MAT_STD = new THREE.MeshBasicMaterial({ color: '#dc2626' });
const Z_HP_MAT_BOSS = new THREE.MeshBasicMaterial({ color: '#f59e0b' });

export const ZombieManager: React.FC = () => {
  // Only forces shallow list reconciliation when zombie count changes (never remounts existing meshes via group key!)
  const [, setZombieCount] = useState(() => runtimeState.zombies.length);
  const lastCountRef = useRef(runtimeState.zombies.length);
  const growlTimerRef = useRef(0);
  const pathCacheRef = useRef<Map<string, PathCacheEntry>>(new Map());

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const zombies = runtimeState.zombies;
    if (zombies.length !== lastCountRef.current) {
      lastCountRef.current = zombies.length;
      setZombieCount(zombies.length);
    }

    if (store.screen !== 'playing' || store.cutscene?.active) return;

    const px = runtimeState.playerX;
    const pz = runtimeState.playerZ;
    const isNight = Math.sin(runtimeState.timeOfDay * Math.PI * 2) < -0.12;
    const isFog = store.weather === 'fog';
    const crouchFactor = runtimeState.crouching ? 0.56 : 1.0;
    const flashFactor = store.flashlightOn ? 1.24 : 1.0;
    const weatherSightMult = isFog ? 0.65 : 1.0;
    const nightSpeedMult = isNight ? 1.18 : 1.0;

    const now = performance.now();
    const recentNoise = now - runtimeState.noiseEventTime < 2400;
    const maxActiveZombies = GRAPHICS_PRESETS[store.graphicsQuality].maxZombies;
    let aliveCount = 0;
    for (let i = 0; i < zombies.length; i++) {
      if (zombies[i].state !== 'dead') aliveCount++;
    }

    let closestAliveDist = 999;
    let closestZombie: ZombieEntity | null = null;
    const cache = pathCacheRef.current;
    let repathsThisFrame = 0;
    const frameSlot = Math.floor(clock.elapsedTime * 12);

    for (let idx = 0; idx < zombies.length; idx++) {
      const z = zombies[idx];
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.staggerTimer > 0) z.staggerTimer = Math.max(0, z.staggerTimer - dt);
      if (z.attackAnimTimer > 0) z.attackAnimTimer = Math.max(0, z.attackAnimTimer - dt);
      if (z.attackCooldown > 0) z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      if (z.abilityCooldown > 0) z.abilityCooldown = Math.max(0, z.abilityCooldown - dt);
      if (z.telegraphTimer > 0) z.telegraphTimer = Math.max(0, z.telegraphTimer - dt);
      if (z.stealthTimer > 0) z.stealthTimer = Math.max(0, z.stealthTimer - dt);

      if (z.state === 'dead') {
        if (z.deathTimer > 0) z.deathTimer = Math.max(0, z.deathTimer - dt);
        z.respawnTimer -= dt;
        if (z.respawnTimer <= 0 && z.type !== 'boss' && aliveCount < maxActiveZombies) {
          const zone = ZOMBIE_SPAWN_ZONES.find((zn) => zn.id === z.zoneId) ?? ZOMBIE_SPAWN_ZONES[0];
          const angle = Math.random() * Math.PI * 2;
          const dist = 4 + Math.random() * Math.max(3, zone.radius - 4);
          const sx = zone.x + Math.cos(angle) * dist;
          const sz = zone.z + Math.sin(angle) * dist;
          if (Math.hypot(sx - px, sz - pz) > 20) {
            const stats = ZOMBIE_STATS[z.type];
            z.x = sx;
            z.z = sz;
            z.homeX = zone.x;
            z.homeZ = zone.z;
            z.hp = stats.hp;
            z.maxHp = stats.hp;
            z.state = 'wander';
            z.hitFlash = 0;
            z.staggerTimer = 0;
            z.deathTimer = 0;
            cache.delete(z.id);
            aliveCount++;
          } else {
            z.respawnTimer = 4;
          }
        }
        continue;
      }

      if (z.staggerTimer > 0) continue;

      const distToPlayer = Math.hypot(px - z.x, pz - z.z);
      // Distance-based AI scheduling: skip distant passive zombies except every 4th tick (use 4*dt stride)
      const isDistant = z.type !== 'boss' && distToPlayer > 42 && z.state !== 'chase' && z.state !== 'attack';
      if (isDistant && (idx + frameSlot) % 4 !== 0) {
        continue;
      }
      const stepDt = isDistant ? dt * 4 : dt;

      if (distToPlayer < closestAliveDist) {
        closestAliveDist = distToPlayer;
        closestZombie = z;
      }

      const playerInShelter = store.currentZone === 'shelter' && z.type !== 'boss';
      const sightRange = z.detectRange * crouchFactor * flashFactor * weatherSightMult * (isNight ? 1.15 : 1.0);
      const canSeePlayer =
        !playerInShelter && distToPlayer <= sightRange && hasLineOfSight(z.x, z.z, px, pz);
      const heardNoise =
        !playerInShelter &&
        recentNoise &&
        Math.hypot(runtimeState.noiseEventX - z.x, runtimeState.noiseEventZ - z.z) <= runtimeState.noiseEventRadius;

      // State Machine Transitions
      if (canSeePlayer || (!playerInShelter && distToPlayer <= 4.5)) {
        z.lastKnownPlayerX = px;
        z.lastKnownPlayerZ = pz;
        z.searchTimer = 7.5;
        const wasPassive = z.state === 'idle' || z.state === 'wander' || z.state === 'return';
        z.state = distToPlayer <= z.attackRange ? 'attack' : 'chase';

        if (wasPassive) {
          for (let j = 0; j < zombies.length; j++) {
            const ally = zombies[j];
            if (ally.id !== z.id && ally.state !== 'dead' && ally.state !== 'chase' && ally.state !== 'attack') {
              if (Math.hypot(ally.x - z.x, ally.z - z.z) <= 11) {
                ally.lastKnownPlayerX = px;
                ally.lastKnownPlayerZ = pz;
                ally.searchTimer = 6.5;
                ally.state = 'search';
              }
            }
          }
        }
      } else if (heardNoise) {
        z.lastKnownPlayerX = runtimeState.noiseEventX;
        z.lastKnownPlayerZ = runtimeState.noiseEventZ;
        z.searchTimer = 7.0;
        if (z.state !== 'chase' && z.state !== 'attack') {
          z.state = 'search';
        }
      } else if (z.state === 'chase' || z.state === 'attack') {
        if (playerInShelter || distToPlayer > z.detectRange * 1.45) {
          z.state = 'search';
          z.searchTimer = 5.5;
        }
      }

      // Boss Special Phase & Ability Logic
      if (z.type === 'boss' && z.state !== 'idle' && !playerInShelter) {
        if (z.bossKind === 'experiment' && z.hp < z.maxHp * 0.5 && z.phase === 1) {
          z.phase = 2;
          z.speed *= 1.24;
          store.pushBanner('WARNING: Specimen-09 entered Enraged Phase 2!');
        }
        if (z.abilityCooldown <= 0 && distToPlayer < 16) {
          if (z.telegraphTimer <= 0) {
            z.telegraphTimer = 0.85;
            soundEngine.playSpatial('zombieGrowl', z.x, 1.5, z.z);
          }
        }
        if (z.telegraphTimer > 0 && z.telegraphTimer <= dt * 1.2) {
          z.abilityCooldown = z.bossKind === 'stalker' ? 5.5 : 6.8;
          if (z.bossKind === 'brute') {
            if (distToPlayer < 4.6) {
              store.damagePlayer(22);
              runtimeState.cameraShake = 0.55;
            }
          } else if (z.bossKind === 'stalker') {
            z.stealthTimer = 2.2;
          } else if (z.bossKind === 'experiment') {
            if (distToPlayer < 5.8) {
              store.damagePlayer(26);
              runtimeState.cameraShake = 0.5;
            }
          }
        }
      }

      // Door Bashing (only check doors for nearby zombies)
      if (distToPlayer < 48 && z.attackCooldown <= 0) {
        const liveDoors = runtimeState.doors;
        for (let di = 0; di < liveDoors.length; di++) {
          const door = liveDoors[di];
          if (!door.isOpen && !door.broken && Math.hypot(z.x - door.x, z.z - door.z) < 2.2) {
            z.attackCooldown = 0.9;
            z.attackAnimTimer = 0.35;
            store.damageDoor(door.id, 18);
            break;
          }
        }
      }

      // Execute AI State
      if (z.state === 'attack') {
        z.rotY = Math.atan2(px - z.x, pz - z.z);
        if (distToPlayer > z.attackRange + 0.45) {
          z.state = 'chase';
        } else if (z.attackCooldown <= 0) {
          z.attackCooldown = z.bossKind === 'stalker' || z.type === 'runner' ? 0.8 : z.type === 'boss' ? 1.15 : 1.3;
          z.attackAnimTimer = 0.42;
          store.damagePlayer(z.damage);
        }
      } else if (z.state === 'chase') {
        let tx = px;
        let tz = pz;
        if (distToPlayer > 3.0 && distToPlayer < 9.5 && z.flankAngle !== 0) {
          const baseAng = Math.atan2(z.z - pz, z.x - px) + z.flankAngle * 0.55;
          tx = px + Math.cos(baseAng) * Math.max(1.8, distToPlayer * 0.45);
          tz = pz + Math.sin(baseAng) * Math.max(1.8, distToPlayer * 0.45);
        }

        if (!hasLineOfSight(z.x, z.z, px, pz)) {
          let entry = cache.get(z.id);
          if ((!entry || now >= entry.repathAt || entry.waypoints.length === 0) && repathsThisFrame < 3) {
            repathsThisFrame++;
            entry = { waypoints: findPath(z.x, z.z, px, pz, 260), repathAt: now + 850 };
            cache.set(z.id, entry);
          }
          const wp = entry?.waypoints[0];
          if (wp) {
            tx = wp[0];
            tz = wp[1];
            if (Math.hypot(tx - z.x, tz - z.z) < 1.35 && entry) {
              entry.waypoints.shift();
            }
          }
        }
        const bossBurst =
          z.bossKind === 'brute' && z.telegraphTimer > 0 && z.telegraphTimer < 0.35
            ? 2.25
            : z.bossKind === 'stalker' && z.stealthTimer > 0
            ? 1.45
            : 1.0;
        const moveSpd = z.speed * nightSpeedMult * bossBurst;
        moveZombieToward(z, tx, tz, moveSpd, zombies, idx, stepDt);
      } else if (z.state === 'search') {
        z.searchTimer -= stepDt;
        const distLast = Math.hypot(z.lastKnownPlayerX - z.x, z.lastKnownPlayerZ - z.z);
        if (distLast > 1.8) {
          let entry = cache.get(z.id);
          if ((!entry || now >= entry.repathAt || entry.waypoints.length === 0) && repathsThisFrame < 2) {
            repathsThisFrame++;
            entry = {
              waypoints: findPath(z.x, z.z, z.lastKnownPlayerX, z.lastKnownPlayerZ, 220),
              repathAt: now + 1300,
            };
            cache.set(z.id, entry);
          }
          const wp = entry?.waypoints[0] ?? [z.lastKnownPlayerX, z.lastKnownPlayerZ];
          if (Math.hypot(wp[0] - z.x, wp[1] - z.z) < 1.3 && entry && entry.waypoints.length > 0) {
            entry.waypoints.shift();
          }
          moveZombieToward(z, wp[0], wp[1], z.speed * 0.72 * nightSpeedMult, zombies, idx, stepDt);
        } else {
          z.rotY += stepDt * 1.4;
        }
        if (z.searchTimer <= 0 || playerInShelter) {
          z.state = 'return';
          cache.delete(z.id);
        }
      } else if (z.state === 'return') {
        const distHome = Math.hypot(z.homeX - z.x, z.homeZ - z.z);
        if (distHome < 5) {
          z.state = 'wander';
        } else {
          let entry = cache.get(z.id);
          if ((!entry || now >= entry.repathAt || entry.waypoints.length === 0) && repathsThisFrame < 2) {
            repathsThisFrame++;
            entry = {
              waypoints: findPath(z.x, z.z, z.homeX, z.homeZ, 200),
              repathAt: now + 1800,
            };
            cache.set(z.id, entry);
          }
          const wp = entry?.waypoints[0] ?? [z.homeX, z.homeZ];
          if (Math.hypot(wp[0] - z.x, wp[1] - z.z) < 1.5 && entry && entry.waypoints.length > 0) {
            entry.waypoints.shift();
          }
          moveZombieToward(z, wp[0], wp[1], z.speed * 0.5, zombies, idx, stepDt);
        }
      } else if (z.state === 'idle') {
        z.idleTimer -= stepDt;
        if (z.idleTimer <= 0) {
          z.state = 'wander';
          z.wanderTargetX = z.homeX + (Math.random() - 0.5) * 20;
          z.wanderTargetZ = z.homeZ + (Math.random() - 0.5) * 20;
        }
      } else {
        const dW = Math.hypot(z.wanderTargetX - z.x, z.wanderTargetZ - z.z);
        if (dW < 1.6) {
          z.state = 'idle';
          z.idleTimer = 1.4 + Math.random() * 2.8;
        } else {
          moveZombieToward(z, z.wanderTargetX, z.wanderTargetZ, z.speed * 0.42, zombies, idx, stepDt);
        }
      }
    }

    growlTimerRef.current += dt;
    if (closestZombie && closestAliveDist < 26 && growlTimerRef.current > 4.2) {
      growlTimerRef.current = 0;
      soundEngine.playSpatial('zombieGrowl', closestZombie.x, 1.2, closestZombie.z);
    }
  });

  return (
    <group>
      {runtimeState.zombies.map((z) => (
        <ZombieMesh key={z.id} zombie={z} />
      ))}
    </group>
  );
};

function moveZombieToward(
  z: ZombieEntity,
  tx: number,
  tz: number,
  speed: number,
  zombies: ZombieEntity[],
  selfIdx: number,
  dt: number
) {
  const [sx, sz] = steerAroundObstacles(z.x, z.z, tx, tz, 0.52 * z.scale);

  let sepX = 0;
  let sepZ = 0;
  const minSep = 1.15 * z.scale;
  const minSepSq = minSep * minSep;
  for (let i = 0; i < zombies.length; i++) {
    if (i === selfIdx) continue;
    const other = zombies[i];
    if (other.state === 'dead') continue;
    const dx = z.x - other.x;
    if (dx > minSep || dx < -minSep) continue;
    const dz = z.z - other.z;
    if (dz > minSep || dz < -minSep) continue;
    const dSq = dx * dx + dz * dz;
    if (dSq > 0.001 && dSq < minSepSq) {
      const d = Math.sqrt(dSq);
      const push = (minSep - d) / minSep;
      sepX += (dx / d) * push * 0.85;
      sepZ += (dz / d) * push * 0.85;
    }
  }

  let dirX = sx + sepX;
  let dirZ = sz + sepZ;
  const dLen = Math.hypot(dirX, dirZ) || 1;
  dirX /= dLen;
  dirZ /= dLen;

  const [nx, nz] = resolveObstacleCollisions(z.x + dirX * speed * dt, z.z + dirZ * speed * dt, 0.5 * z.scale);
  z.vx = (nx - z.x) / Math.max(0.001, dt);
  z.vz = (nz - z.z) / Math.max(0.001, dt);
  z.x = nx;
  z.z = nz;
  z.rotY = Math.atan2(dirX, dirZ);

  z.stepTimer += dt * speed;
  if (z.stepTimer >= 2.2) {
    z.stepTimer = 0;
    const dPlayer = Math.hypot(runtimeState.playerX - z.x, runtimeState.playerZ - z.z);
    if (dPlayer < 16) {
      soundEngine.playSpatial('zombieStep', z.x, 0.1, z.z);
    }
  }
}

const ZombieMesh: React.FC<{ zombie: ZombieEntity }> = React.memo(({ zombie }) => {
  const groupRef = useRef<THREE.Group>(null);
  const torsoMeshRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Mesh>(null);
  const legRRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<THREE.Mesh>(null);
  const armRRef = useRef<THREE.Mesh>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const headMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hpBarRef = useRef<THREE.Mesh>(null);
  const telegraphRingRef = useRef<THREE.Mesh>(null);

  const stats = zombie.bossKind ? BOSS_DEFS[zombie.bossKind] : ZOMBIE_STATS[zombie.type];
  const isCrawler = zombie.type === 'crawler';
  const isTank = zombie.type === 'tank' || zombie.type === 'boss';

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    if (zombie.state === 'dead' && zombie.deathTimer <= 0) {
      groupRef.current.visible = false;
      return;
    }

    const dxP = zombie.x - runtimeState.playerX;
    const dzP = zombie.z - runtimeState.playerZ;
    const distSq = dxP * dxP + dzP * dzP;
    // Distance culling beyond 72m for non-boss infected
    if (zombie.type !== 'boss' && distSq > 5184) {
      groupRef.current.visible = false;
      return;
    }

    const cloaked =
      zombie.bossKind === 'stalker' && zombie.stealthTimer > 0 && Math.sin(clock.elapsedTime * 22) > 0;
    groupRef.current.visible = !cloaked;
    groupRef.current.position.set(zombie.x, isCrawler ? 0.34 : 0, zombie.z);
    groupRef.current.rotation.y = zombie.rotY;

    // Limit shadow casting to torso mesh & only when close to player (huge shadow pass savings)
    if (torsoMeshRef.current) {
      torsoMeshRef.current.castShadow = distSq < 676; // 26m
    }

    // Distance LOD: skip limb animation damping beyond 36m
    if (zombie.state !== 'dead' && distSq > 1296 && zombie.type !== 'boss') {
      groupRef.current.rotation.x = isCrawler ? 1.18 : 0;
      groupRef.current.rotation.z = 0;
      return;
    }

    if (zombie.state === 'dead') {
      const collapse = 1 - zombie.deathTimer / 2.0;
      groupRef.current.rotation.x = Math.min(Math.PI / 2, collapse * 2.4);
      groupRef.current.position.y = 0.24;
    } else {
      const moving =
        zombie.state === 'chase' ||
        zombie.state === 'wander' ||
        zombie.state === 'search' ||
        zombie.state === 'return';
      const gaitFreq =
        zombie.state === 'chase' ? (zombie.type === 'runner' || zombie.bossKind === 'stalker' ? 12 : 7.5) : 3.8;
      const gait = moving ? Math.sin(clock.elapsedTime * gaitFreq + zombie.x * 0.5) : 0;

      groupRef.current.rotation.x = isCrawler ? 1.18 : zombie.staggerTimer > 0 ? -0.35 : gait * 0.07;
      groupRef.current.rotation.z = gait * 0.06;

      if (legLRef.current && legRRef.current) {
        legLRef.current.rotation.x = THREE.MathUtils.damp(legLRef.current.rotation.x, gait * 0.65, 12, delta);
        legRRef.current.rotation.x = THREE.MathUtils.damp(legRRef.current.rotation.x, -gait * 0.65, 12, delta);
      }

      const lunge = zombie.attackAnimTimer > 0 ? Math.sin((zombie.attackAnimTimer / 0.42) * Math.PI) * 0.95 : 0;
      if (armLRef.current && armRRef.current) {
        armLRef.current.rotation.x = THREE.MathUtils.damp(armLRef.current.rotation.x, 1.32 - gait * 0.25 + lunge, 14, delta);
        armRRef.current.rotation.x = THREE.MathUtils.damp(armRRef.current.rotation.x, 1.32 + gait * 0.25 + lunge, 14, delta);
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.x = THREE.MathUtils.damp(
          torsoRef.current.rotation.x,
          (zombie.type === 'runner' || zombie.bossKind === 'stalker' ? 0.3 : 0.14) + lunge * 0.28,
          12,
          delta
        );
      }
    }

    const flash = zombie.hitFlash > 0;
    const telegraphing = zombie.telegraphTimer > 0;
    if (bodyMatRef.current) {
      bodyMatRef.current.emissive.set(flash ? '#ef4444' : telegraphing ? '#f59e0b' : '#000000');
      bodyMatRef.current.emissiveIntensity = flash ? 1.4 : telegraphing ? 0.85 : 0;
    }
    if (headMatRef.current) {
      headMatRef.current.emissive.set(
        flash ? '#ef4444' : zombie.bossKind === 'experiment' ? '#06b6d4' : zombie.type === 'boss' ? '#7f1d1d' : '#000000'
      );
      headMatRef.current.emissiveIntensity = flash ? 1.4 : zombie.type === 'boss' ? 0.65 : 0;
    }

    if (telegraphRingRef.current) {
      telegraphRingRef.current.visible = telegraphing;
      if (telegraphing) {
        const p = 1 - zombie.telegraphTimer / 0.85;
        telegraphRingRef.current.scale.set(0.6 + p * 1.4, 0.6 + p * 1.4, 1);
      }
    }

    if (hpBarRef.current) {
      const ratio = Math.max(0.01, zombie.hp / zombie.maxHp);
      hpBarRef.current.scale.x = ratio;
      hpBarRef.current.visible =
        zombie.state !== 'dead' && (zombie.hp < zombie.maxHp || zombie.type === 'boss' || zombie.type === 'tank');
    }
  });

  const s = zombie.scale;
  const torsoWidth = isTank ? 0.72 : 0.54;
  const eyeMat =
    zombie.bossKind === 'experiment'
      ? Z_EYE_MAT_EXP
      : zombie.type === 'boss'
      ? Z_EYE_MAT_BOSS
      : Z_EYE_MAT_STD;

  return (
    <group ref={groupRef}>
      {zombie.type === 'boss' && (
        <mesh
          ref={telegraphRingRef}
          geometry={Z_TELEGRAPH_RING_GEO}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.08, 0]}
          visible={false}
        >
          <meshBasicMaterial
            color={zombie.bossKind === 'experiment' ? '#22d3ee' : '#f59e0b'}
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      <group scale={[s, s, s]}>
        <mesh ref={legLRef} geometry={Z_LEG_GEO} material={Z_LEG_MAT} position={[-0.14, 0.42, 0]} />
        <mesh ref={legRRef} geometry={Z_LEG_GEO} material={Z_LEG_MAT} position={[0.14, 0.42, 0]} />

        <group ref={torsoRef} position={[0, 0.85, 0]}>
          <mesh
            ref={torsoMeshRef}
            geometry={isTank ? Z_TORSO_GEO_TANK : Z_TORSO_GEO_STD}
            position={[0, 0.26, 0]}
          >
            <meshStandardMaterial ref={bodyMatRef} color={stats.color} roughness={0.86} />
          </mesh>
          <mesh
            geometry={isTank ? Z_WOUND_GEO_TANK : Z_WOUND_GEO_STD}
            material={Z_WOUND_MAT}
            position={[0, 0.25, isTank ? 0.23 : 0.18]}
          />

          {zombie.bossKind === 'brute' && (
            <>
              <mesh geometry={Z_BRUTE_PAD_GEO} material={Z_BRUTE_PAD_MAT} position={[-0.46, 0.54, 0]} />
              <mesh geometry={Z_BRUTE_PAD_GEO} material={Z_BRUTE_PAD_MAT} position={[0.46, 0.54, 0]} />
            </>
          )}
          {zombie.bossKind === 'experiment' && (
            <>
              <mesh geometry={Z_EXP_CORE_GEO} material={Z_EXP_CORE_MAT} position={[-0.18, 0.48, -0.24]} />
              <mesh geometry={Z_EXP_CORE_GEO} material={Z_EXP_CORE_MAT} position={[0.18, 0.48, -0.24]} />
            </>
          )}

          <mesh
            ref={armLRef}
            geometry={isTank ? Z_ARM_GEO_TANK : Z_ARM_GEO_STD}
            position={[-torsoWidth * 0.62, 0.46, 0.2]}
            rotation={[1.32, 0, 0]}
          >
            <meshStandardMaterial color={stats.headColor} roughness={0.85} />
          </mesh>
          <mesh
            ref={armRRef}
            geometry={isTank ? Z_ARM_GEO_TANK : Z_ARM_GEO_STD}
            position={[torsoWidth * 0.62, 0.46, 0.2]}
            rotation={[1.32, 0, 0]}
          >
            <meshStandardMaterial color={stats.headColor} roughness={0.85} />
          </mesh>

          <mesh geometry={isTank ? Z_HEAD_GEO_TANK : Z_HEAD_GEO_STD} position={[0, 0.8, 0.06]}>
            <meshStandardMaterial ref={headMatRef} color={stats.headColor} roughness={0.82} />
          </mesh>
          <mesh geometry={Z_EYE_GEO} material={eyeMat} position={[-0.08, 0.83, 0.25]} />
          <mesh geometry={Z_EYE_GEO} material={eyeMat} position={[0.08, 0.83, 0.25]} />
        </group>

        <mesh
          ref={hpBarRef}
          geometry={Z_HP_BAR_GEO}
          material={zombie.type === 'boss' ? Z_HP_MAT_BOSS : Z_HP_MAT_STD}
          position={[0, 2.25, 0]}
        />
      </group>
    </group>
  );
});
