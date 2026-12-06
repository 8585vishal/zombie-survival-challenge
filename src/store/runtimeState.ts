import { WorldDoor, ZombieEntity } from '../types/game';

export interface LivePerfStats {
  fps: number;
  avgFps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  physicsBodies: number;
  activeZombies: number;
  activeObjects: number;
  heapMb: number | null;
}

export interface LiveSurvivorTransform {
  x: number;
  z: number;
  rotY: number;
  moving: boolean;
}

export interface LiveRuntimeState {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerVx: number;
  playerVz: number;
  playerSpeed: number;
  playerYaw: number;
  playerPitch: number;
  charFacingYaw: number;
  turnRate: number;
  cameraShoulder: 1 | -1;
  crouching: boolean;
  sprinting: boolean;
  aiming: boolean;
  grounded: boolean;
  landingTimer: number;
  cameraShake: number;
  recoilPitch: number;
  recoilSpread: number;
  shootAnimTimer: number;
  hurtAnimTimer: number;
  muzzleFlashTimer: number;
  lightningFlash: number;
  lastHitTime: number;
  lastHitCrit: boolean;
  noiseEventTime: number;
  noiseEventX: number;
  noiseEventZ: number;
  noiseEventRadius: number;
  timeOfDay: number;
  stamina: number;
  maxStamina: number;
  lastInteractAt: number;
  activeInteractId: string | null;
  activeInteractPrompt: string | null;
  touchMoveX: number;
  touchMoveY: number;
  touchSprint: boolean;
  touchFire: boolean;
  touchJump: boolean;
  touchAutoLock: boolean;
  zombies: ZombieEntity[];
  doors: WorldDoor[];
  survivorTransforms: Record<string, LiveSurvivorTransform>;
  perf: LivePerfStats;
}

export const runtimeState: LiveRuntimeState = {
  playerX: 0,
  playerY: 1.2,
  playerZ: 0,
  playerVx: 0,
  playerVz: 0,
  playerSpeed: 0,
  playerYaw: 0,
  playerPitch: 0.14,
  charFacingYaw: 0,
  turnRate: 0,
  cameraShoulder: 1,
  crouching: false,
  sprinting: false,
  aiming: false,
  grounded: true,
  landingTimer: 0,
  cameraShake: 0,
  recoilPitch: 0,
  recoilSpread: 0,
  shootAnimTimer: 0,
  hurtAnimTimer: 0,
  muzzleFlashTimer: 0,
  lightningFlash: 0,
  lastHitTime: 0,
  lastHitCrit: false,
  noiseEventTime: 0,
  noiseEventX: 0,
  noiseEventZ: 0,
  noiseEventRadius: 0,
  timeOfDay: 0.35,
  stamina: 100,
  maxStamina: 100,
  lastInteractAt: 0,
  activeInteractId: null,
  activeInteractPrompt: null,
  touchMoveX: 0,
  touchMoveY: 0,
  touchSprint: false,
  touchFire: false,
  touchJump: false,
  touchAutoLock: false,
  zombies: [],
  doors: [],
  survivorTransforms: {},
  perf: {
    fps: 60,
    avgFps: 60,
    frameMs: 16.7,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    physicsBodies: 0,
    activeZombies: 0,
    activeObjects: 0,
    heapMb: null,
  },
};
