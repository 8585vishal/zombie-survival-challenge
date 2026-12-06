import { create } from 'zustand';
import {
  ATTACHMENTS_META,
  BOSS_DEFS,
  CHARACTERS,
  CRAFT_RECIPES,
  INITIAL_ACHIEVEMENTS,
  INITIAL_DAILIES,
  INITIAL_DOORS,
  INITIAL_LOOT_NODES,
  INITIAL_SURVIVORS,
  ITEMS_META,
  STORY_MISSIONS,
  WEAPONS,
  ZOMBIE_SPAWN_ZONES,
  ZOMBIE_STATS,
  getZoneAtPosition,
} from '../data/gameData';
import { soundEngine } from '../audio/soundEngine';
import { findNearestInteractable } from '../components/game/interactionRegistry';
import { raycastWorldObstacles, steerAroundObstacles } from '../components/game/collisionUtils';
import { runtimeState } from './runtimeState';
import { validateSavePayload } from './saveManager';
import { getEffectiveWeaponStats } from './weaponUtils';
import { detectDeviceProfile } from '../utils/deviceDetector';
import {
  Achievement,
  AttachmentId,
  BossKind,
  CharacterId,
  CompanionCommand,
  CutsceneState,
  DailyChallenge,
  GameMode,
  GraphicsQuality,
  ImpactBurst,
  InventorySlot,
  LootNode,
  MissionStep,
  RadioMessage,
  ResourceId,
  ScreenState,
  ShellCasing,
  SurvivorNpc,
  TouchHandedness,
  TouchLayout,
  TracerEffect,
  WeaponId,
  WeatherType,
  WorldDoor,
  ZombieEntity,
  ZombieType,
} from '../types/game';

const SAVE_KEY = 'zombie_survival_challenge_save_v1';
const INVENTORY_SIZE = 16;

let pendingSurvivalDt = 0;
let survivorSyncAccum = 0;
let deferredSaveTimer: number | null = null;

function scheduleSave(get: () => GameStore) {
  if (typeof window === 'undefined') return;
  if (deferredSaveTimer !== null) {
    window.clearTimeout(deferredSaveTimer);
  }
  deferredSaveTimer = window.setTimeout(() => {
    deferredSaveTimer = null;
    get().saveGame();
  }, 50);
}

function insertItemsIntoSlots(
  baseInv: InventorySlot[],
  entries: { id: ResourceId; quantity: number }[]
): InventorySlot[] {
  const inv = baseInv.map((sl) => ({ ...sl }));
  for (const entry of entries) {
    if (entry.quantity <= 0) continue;
    const maxStack = ITEMS_META[entry.id].maxStack;
    let remaining = entry.quantity;
    for (const sl of inv) {
      if (sl.itemId === entry.id && sl.quantity < maxStack) {
        const add = Math.min(remaining, maxStack - sl.quantity);
        sl.quantity += add;
        remaining -= add;
        if (remaining <= 0) break;
      }
    }
    if (remaining > 0) {
      for (const sl of inv) {
        if (!sl.itemId) {
          const add = Math.min(remaining, maxStack);
          sl.itemId = entry.id;
          sl.quantity = add;
          remaining -= add;
          if (remaining <= 0) break;
        }
      }
    }
  }
  return inv;
}

function createEmptyInventory(): InventorySlot[] {
  return Array.from({ length: INVENTORY_SIZE }, (_, i) => ({
    slotIndex: i,
    itemId: null,
    quantity: 0,
  }));
}

function buildInitialZombies(): ZombieEntity[] {
  const list: ZombieEntity[] = [];
  let idx = 0;
  for (const zone of ZOMBIE_SPAWN_ZONES) {
    for (let i = 0; i < zone.count; i++) {
      const type = zone.types[i % zone.types.length];
      const stats = ZOMBIE_STATS[type];
      const angle = (i / zone.count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 3 + Math.random() * Math.max(2, zone.radius - 3);
      const x = zone.x + Math.cos(angle) * dist;
      const z = zone.z + Math.sin(angle) * dist;
      list.push({
        id: `z_${zone.id}_${idx++}`,
        type,
        x,
        y: 0,
        z,
        vx: 0,
        vz: 0,
        rotY: Math.random() * Math.PI * 2,
        hp: stats.hp,
        maxHp: stats.hp,
        speed: stats.speed,
        damage: stats.damage,
        attackRange: stats.attackRange,
        detectRange: stats.detectRange,
        state: 'wander',
        homeX: x,
        homeZ: z,
        wanderTargetX: x + (Math.random() - 0.5) * 10,
        wanderTargetZ: z + (Math.random() - 0.5) * 10,
        lastKnownPlayerX: x,
        lastKnownPlayerZ: z,
        searchTimer: 0,
        idleTimer: Math.random() * 2,
        staggerTimer: 0,
        attackCooldown: 0,
        attackAnimTimer: 0,
        abilityCooldown: 3 + Math.random() * 3,
        telegraphTimer: 0,
        stealthTimer: 0,
        phase: 1,
        flankAngle: ((idx % 5) - 2) * 0.52,
        hitFlash: 0,
        deathTimer: 0,
        respawnTimer: 0,
        zoneId: zone.id,
        scale: stats.scale,
        stepTimer: Math.random() * 0.5,
      });
    }
  }
  return list;
}

export function buildBossZombie(kind: BossKind, customX?: number, customZ?: number): ZombieEntity {
  const def = BOSS_DEFS[kind];
  const bx = customX ?? def.spawnPos[0];
  const bz = customZ ?? def.spawnPos[1];
  return {
    id: `z_boss_${kind}_${Date.now()}`,
    type: 'boss',
    bossKind: kind,
    bossName: def.name,
    x: bx,
    y: 0,
    z: bz,
    vx: 0,
    vz: 0,
    rotY: 0,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    damage: def.damage,
    attackRange: def.attackRange,
    detectRange: 48,
    state: 'wander',
    homeX: bx,
    homeZ: bz,
    wanderTargetX: bx,
    wanderTargetZ: bz,
    lastKnownPlayerX: runtimeState.playerX,
    lastKnownPlayerZ: runtimeState.playerZ,
    searchTimer: 0,
    idleTimer: 0,
    staggerTimer: 0,
    attackCooldown: 0,
    attackAnimTimer: 0,
    abilityCooldown: 4.5,
    telegraphTimer: 0,
    stealthTimer: 0,
    phase: 1,
    flankAngle: 0,
    hitFlash: 0,
    deathTimer: 0,
    respawnTimer: 9999,
    zoneId: `boss_${kind}`,
    scale: def.scale,
    stepTimer: 0,
  };
}

function createMissionSteps(missionIndex: number): MissionStep[] {
  const def = STORY_MISSIONS[missionIndex];
  if (!def) return [];
  return def.steps.map((s) => ({ ...s, progress: 0 }));
}

export interface GameStore {
  screen: ScreenState;
  previousScreen: ScreenState;
  screenHistory: ScreenState[];
  mode: GameMode;
  characterId: CharacterId;
  hasSave: boolean;

  // Player stats
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  playerPos: [number, number, number];
  currentZone: string;
  damageFlashId: number;

  // Time & Day/Night & Weather & Flashlight Battery
  survivalDay: number;
  timeOfDay: number;
  dayDurationSeconds: number;
  weather: WeatherType;
  flashlightOn: boolean;
  flashlightBattery: number;
  survivalSeconds: number;
  bestSurvivalSeconds: number;

  // Weapons, Durability & Attachments
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  magAmmo: Record<WeaponId, number>;
  weaponLevels: Record<WeaponId, number>;
  weaponDurability: Record<WeaponId, number>;
  unlockedAttachments: AttachmentId[];
  weaponAttachments: Record<WeaponId, AttachmentId[]>;
  reloadingUntil: number;
  lastFireTime: number;
  tracers: TracerEffect[];
  impactBursts: ImpactBurst[];
  shellCasings: ShellCasing[];
  lastHitTime: number;
  lastHitCrit: boolean;

  // World & Entities
  lootNodes: LootNode[];
  survivors: SurvivorNpc[];
  doors: WorldDoor[];
  companionCommand: CompanionCommand;
  vehicleRepaired: boolean;
  bossesDefeated: BossKind[];
  zombiesSnapshot: { id: string; x: number; z: number; type: ZombieType; bossKind?: BossKind; alive: boolean }[];

  // Story Radio & Cutscenes
  radioMessage: RadioMessage | null;
  cutscene: CutsceneState | null;

  // Inventory & Progression
  inventory: InventorySlot[];
  xp: number;
  level: number;
  skillPoints: number;
  upgrades: { maxHpRank: number; staminaRank: number; damageRank: number; speedRank: number };
  killsTotal: number;
  killsByType: Record<ZombieType, number>;
  currentMissionIndex: number;
  missionSteps: MissionStep[];
  missionsCompleted: number;
  endlessWave: number;
  achievements: Achievement[];
  dailyChallenges: DailyChallenge[];
  bannerMessage: string | null;
  interactPrompt: string | null;

  // Settings
  graphicsQuality: GraphicsQuality;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  mouseSensitivity: number;
  touchSensitivity: number;
  joystickSize: number;
  buttonSize: number;
  hudScale: number;
  touchHandedness: TouchHandedness;
  touchLayout: TouchLayout;
  mobileControls: boolean;
  hasEnteredLandscape: boolean;
  portraitPromptDismissed: boolean;
  portraitGateActive: boolean;

  // Actions
  markEnteredLandscape: () => void;
  dismissPortraitPrompt: () => void;
  setPortraitGateActive: (active: boolean) => void;
  resetMobileControlSettings: () => void;
  toggleFlashlight: () => void;
  rechargeFlashlightWithBattery: () => boolean;
  cycleWeather: () => void;
  setScreen: (screen: ScreenState) => void;
  navigateBack: () => void;
  setMode: (mode: GameMode) => void;
  setCharacter: (id: CharacterId) => void;
  startNewGame: (mode: GameMode, charId: CharacterId) => void;
  continueSavedGame: () => void;
  respawnPlayer: () => void;
  saveGame: () => void;
  skipCutscene: () => void;
  dismissRadio: () => void;

  // Gameplay ticks & updates
  setInteractPrompt: (prompt: string | null) => void;
  syncPlayerPosition: (x: number, y: number, z: number) => void;
  tickSurvival: (dt: number) => void;
  consumeStamina: (amount: number) => void;
  regenStamina: (amount: number) => void;
  damagePlayer: (amount: number) => void;

  // Combat & Weapons & Attachments
  switchWeapon: (id: WeaponId) => void;
  startReload: () => void;
  finishReloadIfReady: (now: number) => void;
  toggleWeaponAttachment: (attId: AttachmentId) => boolean;
  repairEquippedWeapon: () => boolean;
  fireWeapon: (
    origin: [number, number, number],
    dir: [number, number, number],
    now: number
  ) => boolean;
  pruneEffects: (now: number) => void;

  // World interactions, Doors, Bosses & Companions
  interactNearby: () => string | null;
  damageDoor: (doorId: string, amount: number) => void;
  setCompanionCommand: (cmd: CompanionCommand) => void;
  updateSurvivors: (dt: number) => void;
  spawnBoss: (kind: BossKind) => void;
  registerZombieKill: (type: ZombieType, bossKind?: BossKind) => void;

  // Inventory, Crafting & Upgrades
  addItem: (id: ResourceId, qty: number) => boolean;
  removeItem: (id: ResourceId, qty: number) => boolean;
  getItemCount: (id: ResourceId) => number;
  swapInventorySlots: (fromIdx: number, toIdx: number) => void;
  useInventorySlot: (slotIndex: number) => void;
  craftRecipe: (recipeId: string) => boolean;
  upgradeEquippedWeapon: () => boolean;
  applySkillUpgrade: (kind: 'maxHpRank' | 'staminaRank' | 'damageRank' | 'speedRank') => void;

  // Settings & Banner
  updateSettings: (
    partial: Partial<
      Pick<
        GameStore,
        | 'graphicsQuality'
        | 'musicVolume'
        | 'sfxVolume'
        | 'muted'
        | 'mouseSensitivity'
        | 'touchSensitivity'
        | 'joystickSize'
        | 'buttonSize'
        | 'hudScale'
        | 'touchHandedness'
        | 'touchLayout'
        | 'mobileControls'
        | 'dayDurationSeconds'
      >
    >
  ) => void;
  pushBanner: (msg: string) => void;
}

const initialDevice = detectDeviceProfile();
const SETTINGS_STORAGE_KEY = 'zsc_player_settings_v1';

interface PersistedSettings {
  graphicsQuality?: GraphicsQuality;
  musicVolume?: number;
  sfxVolume?: number;
  muted?: boolean;
  mouseSensitivity?: number;
  touchSensitivity?: number;
  joystickSize?: number;
  buttonSize?: number;
  hudScale?: number;
  touchHandedness?: TouchHandedness;
  touchLayout?: TouchLayout;
  mobileControls?: boolean;
  dayDurationSeconds?: number;
}

function readSavedSettings(): PersistedSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PersistedSettings) : {};
  } catch {
    return {};
  }
}

function writeSavedSettings(s: PersistedSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Ignore storage restriction
  }
}

const savedSettings = readSavedSettings();

function readSaveExists(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'menu',
  previousScreen: 'menu',
  screenHistory: [],
  mode: 'story',
  characterId: 'ranger',
  hasSave: readSaveExists(),

  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  hunger: 100,
  thirst: 100,
  playerPos: [0, 1.2, 0],
  currentZone: 'shelter',
  damageFlashId: 0,

  survivalDay: 1,
  timeOfDay: 0.35,
  dayDurationSeconds: savedSettings.dayDurationSeconds ?? 180,
  weather: 'cloudy',
  flashlightOn: false,
  flashlightBattery: 100,
  survivalSeconds: 0,
  bestSurvivalSeconds: 0,

  unlockedWeapons: ['knife', 'pistol'],
  equippedWeapon: 'pistol',
  magAmmo: { knife: 0, pistol: 12, shotgun: 6, rifle: 30, sniper: 5 },
  weaponLevels: { knife: 1, pistol: 1, shotgun: 1, rifle: 1, sniper: 1 },
  weaponDurability: { knife: 100, pistol: 100, shotgun: 100, rifle: 100, sniper: 100 },
  unlockedAttachments: [],
  weaponAttachments: { knife: [], pistol: [], shotgun: [], rifle: [], sniper: [] },
  reloadingUntil: 0,
  lastFireTime: 0,
  tracers: [],
  impactBursts: [],
  shellCasings: [],
  lastHitTime: 0,
  lastHitCrit: false,

  lootNodes: INITIAL_LOOT_NODES.map((n) => ({ ...n, items: n.items.map((i) => ({ ...i })) })),
  survivors: INITIAL_SURVIVORS.map((s) => ({ ...s })),
  doors: INITIAL_DOORS.map((d) => ({ ...d })),
  companionCommand: 'follow',
  vehicleRepaired: false,
  bossesDefeated: [],
  zombiesSnapshot: [],

  radioMessage: null,
  cutscene: null,

  inventory: createEmptyInventory(),
  xp: 0,
  level: 1,
  skillPoints: 0,
  upgrades: { maxHpRank: 0, staminaRank: 0, damageRank: 0, speedRank: 0 },
  killsTotal: 0,
  killsByType: { walker: 0, runner: 0, tank: 0, crawler: 0, boss: 0 },
  currentMissionIndex: 0,
  missionSteps: createMissionSteps(0),
  missionsCompleted: 0,
  endlessWave: 1,
  achievements: INITIAL_ACHIEVEMENTS.map((a) => ({ ...a })),
  dailyChallenges: INITIAL_DAILIES.map((d) => ({ ...d })),
  bannerMessage: null,
  interactPrompt: null,

  graphicsQuality: savedSettings.graphicsQuality ?? initialDevice.recommendedQuality,
  musicVolume: savedSettings.musicVolume ?? 0.45,
  sfxVolume: savedSettings.sfxVolume ?? 0.75,
  muted: savedSettings.muted ?? false,
  mouseSensitivity: savedSettings.mouseSensitivity ?? 1.0,
  touchSensitivity: savedSettings.touchSensitivity ?? 1.0,
  joystickSize: savedSettings.joystickSize ?? 1.0,
  buttonSize: savedSettings.buttonSize ?? 1.0,
  hudScale: savedSettings.hudScale ?? 1.0,
  touchHandedness: savedSettings.touchHandedness ?? 'right',
  touchLayout: savedSettings.touchLayout ?? 'standard',
  mobileControls: savedSettings.mobileControls ?? initialDevice.isTouchDevice,
  hasEnteredLandscape: false,
  portraitPromptDismissed: false,
  portraitGateActive: false,

  markEnteredLandscape: () =>
    set((s) =>
      s.hasEnteredLandscape && s.portraitPromptDismissed && !s.portraitGateActive
        ? s
        : { hasEnteredLandscape: true, portraitPromptDismissed: true, portraitGateActive: false }
    ),

  dismissPortraitPrompt: () => set({ portraitPromptDismissed: true, portraitGateActive: false }),

  setPortraitGateActive: (active) =>
    set((s) => (s.portraitGateActive === active ? s : { portraitGateActive: active })),

  resetMobileControlSettings: () =>
    set((prev) => {
      const next = {
        ...prev,
        touchSensitivity: 1.0,
        joystickSize: 1.0,
        buttonSize: 1.0,
        hudScale: 1.0,
        touchHandedness: 'right' as TouchHandedness,
        touchLayout: 'standard' as TouchLayout,
      };
      writeSavedSettings({
        graphicsQuality: next.graphicsQuality,
        musicVolume: next.musicVolume,
        sfxVolume: next.sfxVolume,
        muted: next.muted,
        mouseSensitivity: next.mouseSensitivity,
        touchSensitivity: next.touchSensitivity,
        joystickSize: next.joystickSize,
        buttonSize: next.buttonSize,
        hudScale: next.hudScale,
        touchHandedness: next.touchHandedness,
        touchLayout: next.touchLayout,
        mobileControls: next.mobileControls,
        dayDurationSeconds: next.dayDurationSeconds,
      });
      return next;
    }),

  toggleFlashlight: () => {
    const s = get();
    if (!s.flashlightOn && s.flashlightBattery <= 0) {
      if (!s.rechargeFlashlightWithBattery()) {
        set({ bannerMessage: 'Flashlight Battery Empty! Collect or use a Power Cell.' });
        return;
      }
    }
    soundEngine.play('uiClick');
    set((prev) => ({ flashlightOn: !prev.flashlightOn }));
  },

  rechargeFlashlightWithBattery: () => {
    const s = get();
    if (s.getItemCount('battery') <= 0) return false;
    s.removeItem('battery', 1);
    soundEngine.play('pickup');
    set((prev) => ({
      flashlightBattery: Math.min(100, prev.flashlightBattery + 65),
      bannerMessage: 'Replaced Flashlight Power Cell (+65% Battery).',
    }));
    return true;
  },

  cycleWeather: () => {
    const order: WeatherType[] = ['clear', 'cloudy', 'light_rain', 'heavy_rain', 'fog', 'thunderstorm'];
    set((s) => {
      const next = order[(order.indexOf(s.weather) + 1) % order.length];
      soundEngine.setRainActive(
        next === 'light_rain' || next === 'heavy_rain' || next === 'thunderstorm'
      );
      return { weather: next, bannerMessage: `Weather: ${next.replace('_', ' ').toUpperCase()}` };
    });
  },

  setScreen: (screen) => {
    if (screen !== 'playing') {
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      runtimeState.touchFire = false;
      runtimeState.touchJump = false;
      runtimeState.touchSprint = false;
      runtimeState.touchAutoLock = false;
      runtimeState.aiming = false;
    }
    set((s) => {
      if (s.screen === screen) return s;
      // Returning to root Menu or active Playing resets stack cleanly
      if (screen === 'menu' || screen === 'playing') {
        return {
          previousScreen: screen,
          screenHistory: [],
          screen,
        };
      }
      // Prevent circular / duplicate screens stacking in history
      const existingIdx = s.screenHistory.indexOf(screen);
      const nextHistory =
        existingIdx >= 0 ? s.screenHistory.slice(0, existingIdx) : [...s.screenHistory, s.screen];
      return {
        previousScreen: s.screen === 'playing' || s.screen === 'menu' ? s.screen : s.previousScreen,
        screenHistory: nextHistory,
        screen,
      };
    });
  },

  navigateBack: () => {
    const s = get();
    if (s.screen === 'menu' || s.screen === 'playing') return;

    const history = [...s.screenHistory];
    const popped = history.pop();
    const target: ScreenState =
      popped ??
      (s.screen === 'paused' || s.screen === 'inventory'
        ? 'playing'
        : s.previousScreen === 'playing'
        ? 'playing'
        : 'menu');

    if (target !== 'playing') {
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      runtimeState.touchFire = false;
      runtimeState.touchJump = false;
      runtimeState.touchSprint = false;
      runtimeState.touchAutoLock = false;
      runtimeState.aiming = false;
    }

    set({
      screen: target,
      screenHistory: target === 'menu' || target === 'playing' ? [] : history,
      previousScreen: history.length > 0 ? history[history.length - 1] : target === 'playing' ? 'playing' : 'menu',
    });
  },

  setMode: (mode) => set({ mode }),
  setCharacter: (characterId) => set({ characterId }),

  skipCutscene: () => set({ cutscene: null }),
  dismissRadio: () => set({ radioMessage: null }),

  startNewGame: (mode, charId) => {
    const char = CHARACTERS[charId];
    const inv = createEmptyInventory();
    char.startingItems.forEach((entry, i) => {
      inv[i] = { slotIndex: i, itemId: entry.id, quantity: entry.quantity };
    });

    const zombies = buildInitialZombies();
    const doors = INITIAL_DOORS.map((d) => ({ ...d }));
    runtimeState.zombies = zombies;
    runtimeState.doors = doors;
    runtimeState.playerX = 0;
    runtimeState.playerY = 1.2;
    runtimeState.playerZ = 0;
    runtimeState.playerYaw = 0;
    runtimeState.charFacingYaw = 0;
    runtimeState.playerPitch = 0.14;
    runtimeState.cameraShake = 0;
    runtimeState.recoilPitch = 0;
    runtimeState.recoilSpread = 0;

    soundEngine.startAmbience();
    soundEngine.setRainActive(false);

    const m0 = STORY_MISSIONS[0];
    const now = performance.now();

    pendingSurvivalDt = 0;
    survivorSyncAccum = 0;
    runtimeState.stamina = 100 + char.maxStaminaBonus;
    runtimeState.maxStamina = 100 + char.maxStaminaBonus;
    runtimeState.timeOfDay = 0.35;
    runtimeState.lastInteractAt = 0;
    runtimeState.activeInteractPrompt = null;
    runtimeState.touchAutoLock = false;
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    runtimeState.survivorTransforms = {};

    set((prev) => ({
      screen: 'playing',
      previousScreen: 'playing',
      screenHistory: [],
      interactPrompt: null,
      portraitPromptDismissed: prev.hasEnteredLandscape ? prev.portraitPromptDismissed : false,
      mode,
      characterId: charId,
      hp: 100 + char.maxHpBonus,
      maxHp: 100 + char.maxHpBonus,
      stamina: 100 + char.maxStaminaBonus,
      maxStamina: 100 + char.maxStaminaBonus,
      hunger: 100,
      thirst: 100,
      playerPos: [0, 1.2, 0],
      currentZone: 'shelter',
      survivalDay: 1,
      timeOfDay: 0.35,
      survivalSeconds: 0,
      unlockedWeapons: [...char.startingWeapons],
      equippedWeapon: 'pistol',
      magAmmo: { knife: 0, pistol: 12, shotgun: 6, rifle: 30, sniper: 5 },
      weaponLevels: { knife: 1, pistol: 1, shotgun: 1, rifle: 1, sniper: 1 },
      weaponDurability: { knife: 100, pistol: 100, shotgun: 100, rifle: 100, sniper: 100 },
      unlockedAttachments: [],
      weaponAttachments: { knife: [], pistol: [], shotgun: [], rifle: [], sniper: [] },
      reloadingUntil: 0,
      lastFireTime: 0,
      tracers: [],
      impactBursts: [],
      shellCasings: [],
      lastHitTime: 0,
      lastHitCrit: false,
      weather: 'cloudy',
      flashlightOn: false,
      flashlightBattery: 100,
      lootNodes: INITIAL_LOOT_NODES.map((n) => ({ ...n, items: n.items.map((i) => ({ ...i })), collected: false })),
      survivors: INITIAL_SURVIVORS.map((s) => ({ ...s })),
      doors,
      companionCommand: 'follow',
      vehicleRepaired: false,
      bossesDefeated: [],
      zombiesSnapshot: zombies.map((z) => ({ id: z.id, x: z.x, z: z.z, type: z.type, alive: true })),
      inventory: inv,
      xp: 0,
      level: 1,
      skillPoints: 0,
      upgrades: { maxHpRank: 0, staminaRank: 0, damageRank: 0, speedRank: 0 },
      killsTotal: 0,
      killsByType: { walker: 0, runner: 0, tank: 0, crawler: 0, boss: 0 },
      currentMissionIndex: 0,
      missionSteps: mode === 'story' ? createMissionSteps(0) : [],
      missionsCompleted: 0,
      endlessWave: 1,
      radioMessage:
        mode === 'story'
          ? { speaker: m0.radioSpeaker, text: m0.radioLine, expiresAt: now + 9000 }
          : { speaker: 'SECTOR ALARM', text: 'Endless Outbreak Wave 1 initialized. Hold out!', expiresAt: now + 7000 },
      cutscene:
        mode === 'story' && m0.cutsceneCam
          ? {
              active: true,
              title: 'OUTBREAK PROTOCOL',
              subtitle: m0.title,
              camPos: m0.cutsceneCam,
              lookAt: m0.markerPos ?? [0, 1.5, 8],
              endsAt: now + 3800,
            }
          : null,
      bannerMessage: mode === 'story' ? `${m0.title} — Check your radar waypoint.` : 'Endless Survival: Waves incoming!',
    }));

    get().saveGame();
  },

  continueSavedGame: () => {
    try {
      const validated = validateSavePayload(localStorage.getItem(SAVE_KEY));
      if (!validated) {
        get().startNewGame('story', 'ranger');
        return;
      }
      const zombies = buildInitialZombies();
      runtimeState.zombies = zombies;
      runtimeState.doors = validated.doors;
      runtimeState.playerX = validated.playerPos[0];
      runtimeState.playerY = validated.playerPos[1];
      runtimeState.playerZ = validated.playerPos[2];

      soundEngine.startAmbience();
      soundEngine.setRainActive(
        validated.weather === 'light_rain' ||
          validated.weather === 'heavy_rain' ||
          validated.weather === 'thunderstorm'
      );

      set((prev) => ({
        ...validated,
        inventory: validated.inventory ?? prev.inventory,
        screen: 'playing',
        previousScreen: 'playing',
        screenHistory: [],
        portraitPromptDismissed: prev.hasEnteredLandscape ? prev.portraitPromptDismissed : false,
        tracers: [],
        impactBursts: [],
        shellCasings: [],
        cutscene: null,
        bannerMessage: 'Checkpoint loaded cleanly.',
      }));
    } catch {
      get().startNewGame('story', 'ranger');
    }
  },

  respawnPlayer: () => {
    const s = get();
    runtimeState.playerX = 0;
    runtimeState.playerY = 1.2;
    runtimeState.playerZ = 0;
    soundEngine.startAmbience();
    runtimeState.stamina = s.maxStamina;
    runtimeState.timeOfDay = s.timeOfDay;
    runtimeState.touchAutoLock = false;
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    set({
      screen: 'playing',
      previousScreen: 'playing',
      screenHistory: [],
      interactPrompt: null,
      hp: s.maxHp,
      stamina: s.maxStamina,
      hunger: Math.max(60, s.hunger),
      thirst: Math.max(60, s.thirst),
      playerPos: [0, 1.2, 0],
      currentZone: 'shelter',
      cutscene: null,
      bannerMessage: 'Respawned at Survival Shelter Checkpoint!',
    });
  },

  saveGame: () => {
    try {
      const s = get();
      const payload = {
        mode: s.mode,
        characterId: s.characterId,
        hp: s.hp,
        maxHp: s.maxHp,
        stamina: s.stamina,
        maxStamina: s.maxStamina,
        hunger: s.hunger,
        thirst: s.thirst,
        playerPos: s.playerPos,
        survivalDay: s.survivalDay,
        timeOfDay: s.timeOfDay,
        weather: s.weather,
        flashlightBattery: s.flashlightBattery,
        survivalSeconds: s.survivalSeconds,
        bestSurvivalSeconds: Math.max(s.bestSurvivalSeconds, s.survivalSeconds),
        unlockedWeapons: s.unlockedWeapons,
        equippedWeapon: s.equippedWeapon,
        magAmmo: s.magAmmo,
        weaponLevels: s.weaponLevels,
        weaponDurability: s.weaponDurability,
        unlockedAttachments: s.unlockedAttachments,
        weaponAttachments: s.weaponAttachments,
        lootNodes: s.lootNodes,
        survivors: s.survivors,
        doors: s.doors,
        companionCommand: s.companionCommand,
        vehicleRepaired: s.vehicleRepaired,
        bossesDefeated: s.bossesDefeated,
        inventory: s.inventory,
        xp: s.xp,
        level: s.level,
        skillPoints: s.skillPoints,
        upgrades: s.upgrades,
        killsTotal: s.killsTotal,
        killsByType: s.killsByType,
        currentMissionIndex: s.currentMissionIndex,
        missionSteps: s.missionSteps,
        missionsCompleted: s.missionsCompleted,
        endlessWave: s.endlessWave,
        achievements: s.achievements,
        dailyChallenges: s.dailyChallenges,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      set({ hasSave: true, bestSurvivalSeconds: payload.bestSurvivalSeconds });
    } catch {
      // Ignore storage errors
    }
  },

  setInteractPrompt: (prompt) =>
    set((s) => (s.interactPrompt === prompt ? s : { interactPrompt: prompt })),

  syncPlayerPosition: (x, y, z) => {
    const zone = getZoneAtPosition(x, z);
    const s = get();

    let updatedSteps = s.missionSteps;
    let changed = false;
    if (s.mode === 'story') {
      updatedSteps = s.missionSteps.map((step) => {
        if (step.type === 'visit_zone' && step.zoneTarget === zone && step.progress < step.target) {
          changed = true;
          return { ...step, progress: step.target };
        }
        return step;
      });
    }

    // Trigger zone boss automatically upon approaching Mission 3/4/5 boss lairs if not yet spawned
    if (s.mode === 'story') {
      const activeIdx = s.currentMissionIndex;
      if (activeIdx === 2 && zone === 'parking' && !s.bossesDefeated.includes('stalker')) {
        if (!runtimeState.zombies.some((zb) => zb.bossKind === 'stalker' && zb.state !== 'dead')) {
          get().spawnBoss('stalker');
        }
      } else if (activeIdx === 3 && zone === 'military' && !s.bossesDefeated.includes('brute')) {
        if (!runtimeState.zombies.some((zb) => zb.bossKind === 'brute' && zb.state !== 'dead')) {
          get().spawnBoss('brute');
        }
      } else if (activeIdx === 4 && zone === 'lab' && !s.bossesDefeated.includes('experiment')) {
        if (!runtimeState.zombies.some((zb) => zb.bossKind === 'experiment' && zb.state !== 'dead')) {
          get().spawnBoss('experiment');
        }
      }
    }

    set({
      playerPos: [x, y, z],
      currentZone: zone,
      ...(changed ? { missionSteps: updatedSteps } : {}),
    });

    if (changed) {
      checkAndAdvanceMission(get, set);
    }
  },

  tickSurvival: (dt) => {
    const s = get();
    if (s.screen !== 'playing') return;

    const now = performance.now();
    pendingSurvivalDt += dt;

    // Smoothly advance live 60 FPS timeOfDay without forcing 60 FPS React renders
    let liveTod = runtimeState.timeOfDay + dt / Math.max(30, s.dayDurationSeconds);
    let dayRolled = false;
    if (liveTod >= 1) {
      liveTod -= 1;
      dayRolled = true;
    }
    runtimeState.timeOfDay = liveTod;

    const cutsceneExpired = Boolean(s.cutscene && now >= s.cutscene.endsAt);
    const radioExpired = Boolean(s.radioMessage && now >= s.radioMessage.expiresAt);
    const willCycleWeather =
      Math.floor((s.survivalSeconds + pendingSurvivalDt) / 38) > Math.floor(s.survivalSeconds / 38);
    const willAutoBattery =
      s.flashlightOn && s.flashlightBattery - pendingSurvivalDt * 1.75 <= 0;

    // Only flush React state at ~2 Hz (0.45s) unless a discrete event occurs
    if (
      !dayRolled &&
      !cutsceneExpired &&
      !radioExpired &&
      !willCycleWeather &&
      !willAutoBattery &&
      pendingSurvivalDt < 0.45
    ) {
      return;
    }

    const stepDt = pendingSurvivalDt;
    pendingSurvivalDt = 0;

    const nextSeconds = s.survivalSeconds + stepDt;
    const nextDay = dayRolled ? s.survivalDay + 1 : s.survivalDay;

    // Flashlight battery drain (reduced when equipped with tactical light module)
    let nextBattery = s.flashlightBattery;
    let nextFlashOn = s.flashlightOn;
    if (s.flashlightOn) {
      const hasMod = s.weaponAttachments[s.equippedWeapon]?.includes('tactical_light');
      nextBattery = Math.max(0, nextBattery - stepDt * (hasMod ? 1.15 : 1.75));
      if (nextBattery <= 0) {
        if (s.getItemCount('battery') > 0) {
          s.removeItem('battery', 1);
          nextBattery = 70;
          soundEngine.play('pickup');
          set({ bannerMessage: 'Auto-loaded spare Power Cell into flashlight!' });
        } else {
          nextFlashOn = false;
          set({ bannerMessage: 'Flashlight Battery Depleted!' });
        }
      }
    }

    // Smooth weather cycle every 38 seconds
    let nextWeather = s.weather;
    if (Math.floor(nextSeconds / 38) > Math.floor(s.survivalSeconds / 38)) {
      const pool: WeatherType[] = ['clear', 'cloudy', 'light_rain', 'heavy_rain', 'fog', 'thunderstorm'];
      nextWeather = pool[(Math.floor(nextSeconds / 38) + nextDay) % pool.length];
      soundEngine.setRainActive(
        nextWeather === 'light_rain' || nextWeather === 'heavy_rain' || nextWeather === 'thunderstorm'
      );
    }

    if (nextWeather === 'thunderstorm' && Math.random() < stepDt * 0.16) {
      runtimeState.lightningFlash = 1.0;
      soundEngine.play('thunder');
    } else if (Math.random() < stepDt * 0.035) {
      const ang = Math.random() * Math.PI * 2;
      soundEngine.playSpatial(
        'distantScream',
        runtimeState.playerX + Math.cos(ang) * 28,
        1.5,
        runtimeState.playerZ + Math.sin(ang) * 28
      );
    }

    const nextCutscene = cutsceneExpired ? null : s.cutscene;
    const nextRadio = radioExpired ? null : s.radioMessage;

    const nextHunger = Math.max(0, s.hunger - stepDt * 0.25);
    const nextThirst = Math.max(0, s.thirst - stepDt * 0.32);

    let nextHp = s.hp;
    if (nextHunger <= 0 || nextThirst <= 0) {
      nextHp = Math.max(0, nextHp - stepDt * 2.0);
    } else if (s.currentZone === 'shelter' && nextHunger > 40 && nextThirst > 40) {
      nextHp = Math.min(s.maxHp, nextHp + stepDt * 1.5);
    }

    // Endless escalating boss & horde waves
    let endlessWave = s.endlessWave;
    if (s.mode === 'endless') {
      const targetWave = 1 + Math.floor(nextSeconds / 42);
      if (targetWave > endlessWave) {
        endlessWave = targetWave;
        const bossRotation: BossKind[] = ['brute', 'stalker', 'experiment'];
        if (endlessWave % 3 === 0) {
          const kind = bossRotation[(endlessWave / 3) % bossRotation.length];
          runtimeState.zombies.push(
            buildBossZombie(kind, (Math.random() > 0.5 ? 1 : -1) * 32, (Math.random() > 0.5 ? 1 : -1) * 32)
          );
        } else {
          const stats = ZOMBIE_STATS.tank;
          runtimeState.zombies.push({
            id: `z_wave_${endlessWave}_${Date.now()}`,
            type: 'tank',
            x: (Math.random() > 0.5 ? 1 : -1) * 30,
            y: 0,
            z: (Math.random() > 0.5 ? 1 : -1) * 30,
            vx: 0,
            vz: 0,
            rotY: 0,
            hp: stats.hp + endlessWave * 25,
            maxHp: stats.hp + endlessWave * 25,
            speed: stats.speed,
            damage: stats.damage,
            attackRange: stats.attackRange,
            detectRange: 45,
            state: 'chase',
            homeX: 0,
            homeZ: 0,
            wanderTargetX: 0,
            wanderTargetZ: 0,
            lastKnownPlayerX: runtimeState.playerX,
            lastKnownPlayerZ: runtimeState.playerZ,
            searchTimer: 0,
            idleTimer: 0,
            staggerTimer: 0,
            attackCooldown: 0,
            attackAnimTimer: 0,
            abilityCooldown: 4,
            telegraphTimer: 0,
            stealthTimer: 0,
            phase: 1,
            flankAngle: 0,
            hitFlash: 0,
            deathTimer: 0,
            respawnTimer: 0,
            zoneId: 'zone_city_north',
            scale: stats.scale,
            stepTimer: 0,
          });
        }
      }
    }

    if (nextHp <= 0) {
      runtimeState.touchAutoLock = false;
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      soundEngine.stopAmbience();
      set({
        hp: 0,
        screen: 'gameover',
        survivalSeconds: nextSeconds,
        bestSurvivalSeconds: Math.max(s.bestSurvivalSeconds, nextSeconds),
      });
      return;
    }

    set({
      survivalSeconds: nextSeconds,
      bestSurvivalSeconds: Math.max(s.bestSurvivalSeconds, nextSeconds),
      timeOfDay: liveTod,
      survivalDay: nextDay,
      weather: nextWeather,
      flashlightBattery: nextBattery,
      flashlightOn: nextFlashOn,
      hunger: nextHunger,
      thirst: nextThirst,
      hp: nextHp,
      endlessWave,
      cutscene: nextCutscene,
      radioMessage: nextRadio,
    });
  },

  consumeStamina: (amount) =>
    set((s) => {
      const next = Math.max(0, s.stamina - amount);
      return Math.abs(next - s.stamina) < 0.01 ? s : { stamina: next };
    }),

  regenStamina: (amount) =>
    set((s) => {
      if (s.stamina >= s.maxStamina) return s;
      return { stamina: Math.min(s.maxStamina, s.stamina + amount) };
    }),

  damagePlayer: (amount) => {
    const s = get();
    if (s.screen !== 'playing' || s.cutscene?.active) return;
    soundEngine.play('playerHurt');
    runtimeState.hurtAnimTimer = 0.28;
    runtimeState.cameraShake = Math.min(0.6, runtimeState.cameraShake + 0.34);
    const nextHp = Math.max(0, s.hp - amount);
    if (nextHp <= 0) {
      runtimeState.touchAutoLock = false;
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      soundEngine.stopAmbience();
      set({
        hp: 0,
        damageFlashId: s.damageFlashId + 1,
        screen: 'gameover',
        bestSurvivalSeconds: Math.max(s.bestSurvivalSeconds, s.survivalSeconds),
      });
    } else {
      set({ hp: nextHp, damageFlashId: s.damageFlashId + 1 });
    }
  },

  switchWeapon: (id) => {
    const s = get();
    if (!s.unlockedWeapons.includes(id)) return;
    soundEngine.play('uiClick');
    set({ equippedWeapon: id, reloadingUntil: 0 });
  },

  toggleWeaponAttachment: (attId) => {
    const s = get();
    if (!s.unlockedAttachments.includes(attId)) return false;
    const meta = ATTACHMENTS_META[attId];
    if (!meta.compatibleWith.includes(s.equippedWeapon)) {
      set({ bannerMessage: `${meta.name} is incompatible with ${WEAPONS[s.equippedWeapon].name}.` });
      return false;
    }
    const cur = s.weaponAttachments[s.equippedWeapon] ?? [];
    let next: AttachmentId[];
    if (cur.includes(attId)) {
      next = cur.filter((id) => id !== attId);
    } else {
      // Replace any attachment occupying the same slot
      next = cur.filter((id) => ATTACHMENTS_META[id].slot !== meta.slot);
      next.push(attId);
    }
    soundEngine.play('uiClick');
    const eff = getEffectiveWeaponStats(
      s.equippedWeapon,
      s.weaponLevels[s.equippedWeapon],
      s.weaponDurability[s.equippedWeapon],
      next
    );
    set((prev) => ({
      weaponAttachments: { ...prev.weaponAttachments, [s.equippedWeapon]: next },
      magAmmo: {
        ...prev.magAmmo,
        [s.equippedWeapon]: Math.min(prev.magAmmo[s.equippedWeapon], eff.magSize),
      },
      bannerMessage: `${cur.includes(attId) ? 'Detached' : 'Equipped'} ${meta.name}!`,
    }));
    return true;
  },

  repairEquippedWeapon: () => {
    const s = get();
    if (s.weaponDurability[s.equippedWeapon] >= 99) return false;
    if (!s.removeItem('scrap', 1)) return false;
    soundEngine.play('missionComplete');
    set((prev) => ({
      weaponDurability: { ...prev.weaponDurability, [prev.equippedWeapon]: 100 },
      bannerMessage: `Repaired ${WEAPONS[s.equippedWeapon].name} to 100% durability!`,
    }));
    return true;
  },

  startReload: () => {
    const s = get();
    const baseCfg = WEAPONS[s.equippedWeapon];
    if (baseCfg.isMelee || !baseCfg.ammoType) return;
    if (s.reloadingUntil > performance.now()) return;
    const eff = getEffectiveWeaponStats(
      s.equippedWeapon,
      s.weaponLevels[s.equippedWeapon],
      s.weaponDurability[s.equippedWeapon],
      s.weaponAttachments[s.equippedWeapon]
    );
    const currentMag = s.magAmmo[s.equippedWeapon];
    if (currentMag >= eff.magSize) return;
    if (s.getItemCount(baseCfg.ammoType) <= 0) {
      get().pushBanner(`Out of ${ITEMS_META[baseCfg.ammoType].name}! Craft or scavenge ammo.`);
      return;
    }
    soundEngine.play('reload');
    set({ reloadingUntil: performance.now() + eff.reloadTime * 1000 });
  },

  finishReloadIfReady: (now) => {
    const s = get();
    if (s.reloadingUntil <= 0 || now < s.reloadingUntil) return;
    const baseCfg = WEAPONS[s.equippedWeapon];
    if (!baseCfg.ammoType) {
      set({ reloadingUntil: 0 });
      return;
    }
    const eff = getEffectiveWeaponStats(
      s.equippedWeapon,
      s.weaponLevels[s.equippedWeapon],
      s.weaponDurability[s.equippedWeapon],
      s.weaponAttachments[s.equippedWeapon]
    );
    const needed = Math.max(0, eff.magSize - s.magAmmo[s.equippedWeapon]);
    const available = s.getItemCount(baseCfg.ammoType);
    const load = Math.min(needed, available);
    if (load > 0) {
      s.removeItem(baseCfg.ammoType, load);
      set((prev) => ({
        reloadingUntil: 0,
        magAmmo: { ...prev.magAmmo, [s.equippedWeapon]: prev.magAmmo[s.equippedWeapon] + load },
      }));
    } else {
      set({ reloadingUntil: 0 });
    }
  },

  fireWeapon: (origin, dir, now) => {
    const s = get();
    if (s.screen !== 'playing' || s.hp <= 0 || s.cutscene?.active) return false;
    if (s.reloadingUntil > now) return false;

    const cfg = WEAPONS[s.equippedWeapon];
    const eff = getEffectiveWeaponStats(
      cfg.id,
      s.weaponLevels[cfg.id],
      s.weaponDurability[cfg.id],
      s.weaponAttachments[cfg.id]
    );
    const minIntervalMs = 1000 / eff.fireRate;
    if (now - s.lastFireTime < minIntervalMs) return false;

    if (!cfg.isMelee) {
      const mag = s.magAmmo[cfg.id];
      if (mag <= 0) {
        set({ lastFireTime: now });
        soundEngine.play('dryFire');
        s.startReload();
        return false;
      }
      const wear = cfg.id === 'sniper' ? 1.1 : cfg.id === 'shotgun' ? 0.8 : 0.35;
      set((prev) => ({
        lastFireTime: now,
        magAmmo: { ...prev.magAmmo, [cfg.id]: prev.magAmmo[cfg.id] - 1 },
        weaponDurability: {
          ...prev.weaponDurability,
          [cfg.id]: Math.max(10, (prev.weaponDurability[cfg.id] ?? 100) - wear),
        },
      }));
    } else {
      set({ lastFireTime: now });
    }

    soundEngine.playWeapon(cfg.id);
    if (!cfg.isMelee) soundEngine.play('shellClink');

    const aimStabilizer = runtimeState.aiming ? 0.52 : 1.0;
    const crouchStabilizer = runtimeState.crouching ? 0.72 : 1.0;
    const spreadScale = (1 + runtimeState.recoilSpread * 2.2) * aimStabilizer * crouchStabilizer;

    runtimeState.cameraShake = Math.min(0.42, runtimeState.cameraShake + eff.recoil * 0.42 * aimStabilizer);
    runtimeState.recoilPitch = Math.min(0.22, runtimeState.recoilPitch + eff.recoil * 0.16 * aimStabilizer);
    runtimeState.recoilSpread = Math.min(0.08, runtimeState.recoilSpread + eff.recoil * 0.12);
    runtimeState.shootAnimTimer = cfg.isMelee ? 0.24 : 0.16;
    runtimeState.muzzleFlashTimer = cfg.isMelee ? 0 : 0.055;

    runtimeState.noiseEventTime = now;
    runtimeState.noiseEventX = origin[0];
    runtimeState.noiseEventZ = origin[2];
    runtimeState.noiseEventRadius = eff.noiseRadius;

    const charMult = CHARACTERS[s.characterId].damageMultiplier;
    const skillMult = 1 + s.upgrades.damageRank * 0.1;
    const dmgPerHit = eff.damage * charMult * skillMult;

    const newTracers: TracerEffect[] = [];
    const newBursts: ImpactBurst[] = [];
    const newCasings: ShellCasing[] = [];
    const killed: { type: ZombieType; bossKind?: BossKind }[] = [];
    let anyHit = false;
    let anyCrit = false;

    if (!cfg.isMelee && (cfg.id === 'pistol' || cfg.id === 'shotgun' || cfg.id === 'rifle' || cfg.id === 'sniper')) {
      const sideX = Math.cos(runtimeState.playerYaw);
      const sideZ = -Math.sin(runtimeState.playerYaw);
      newCasings.push({
        id: `sh_${now}_${Math.random()}`,
        position: [origin[0] - dir[0] * 0.25, origin[1] + 0.04, origin[2] - dir[2] * 0.25],
        velocity: [
          sideX * (2.2 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.5,
          2.6 + Math.random() * 1.1,
          sideZ * (2.2 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.5,
        ],
        rotSpeed: [10 + Math.random() * 12, 12 + Math.random() * 14, 8 + Math.random() * 10],
        caliber: cfg.id,
        createdAt: now,
      });
    }

    for (let p = 0; p < eff.pellets; p++) {
      const dx = dir[0] + (Math.random() - 0.5) * eff.spread * spreadScale;
      const dy = dir[1] + (Math.random() - 0.5) * eff.spread * 0.7 * spreadScale;
      const dz = dir[2] + (Math.random() - 0.5) * eff.spread * spreadScale;
      const len = Math.hypot(dx, dy, dz) || 1;
      const rx = dx / len;
      const ry = dy / len;
      const rz = dz / len;

      const worldHit = raycastWorldObstacles(origin[0], origin[1], origin[2], rx, ry, rz, eff.range);
      let bestDist = worldHit ? worldHit.dist : eff.range;
      let hitDoor: WorldDoor | null = null;

      // Test closed intact doors along shot ray
      for (const door of s.doors) {
        if (door.isOpen || door.broken) continue;
        const t = ((door.x - origin[0]) * rx + (1.4 - origin[1]) * ry + (door.z - origin[2]) * rz);
        if (t > 0.1 && t < bestDist) {
          const hx = origin[0] + rx * t;
          const hy = origin[1] + ry * t;
          const hz = origin[2] + rz * t;
          if (Math.hypot(hx - door.x, hz - door.z) <= door.width * 0.55 && hy >= 0 && hy <= door.height) {
            bestDist = t;
            hitDoor = door;
          }
        }
      }

      let hitZombie: ZombieEntity | null = null;
      let isCrit = false;
      let hitPoint: [number, number, number] = worldHit
        ? worldHit.point
        : [origin[0] + rx * eff.range, origin[1] + ry * eff.range, origin[2] + rz * eff.range];

      for (const zb of runtimeState.zombies) {
        if (zb.state === 'dead') continue;
        const zCenterY = zb.type === 'crawler' ? 0.45 : 1.05 * zb.scale;
        const hitRadius = zb.type === 'boss' ? 1.4 : zb.type === 'tank' ? 1.02 : 0.76;

        const toZx = zb.x - origin[0];
        const toZy = zCenterY - origin[1];
        const toZz = zb.z - origin[2];
        const proj = toZx * rx + toZy * ry + toZz * rz;
        if (proj < 0.08 || proj > bestDist) continue;

        const closestX = origin[0] + rx * proj;
        const closestY = origin[1] + ry * proj;
        const closestZ = origin[2] + rz * proj;
        const radialSq = (zb.x - closestX) ** 2 + (zb.z - closestZ) ** 2;
        const yDiff = Math.abs(closestY - zCenterY);
        if (radialSq <= hitRadius * hitRadius && yDiff <= 0.95 * zb.scale) {
          bestDist = proj;
          hitZombie = zb;
          hitDoor = null;
          hitPoint = [closestX, closestY, closestZ];
          isCrit = zb.type !== 'crawler' && closestY >= 1.38 * zb.scale;
          // Experiment boss glowing bio-core back/upper torso gives extra weakpoint crit
          if (zb.bossKind === 'experiment' && closestY >= 1.15 * zb.scale) {
            isCrit = true;
          }
        }
      }

      if (!cfg.isMelee) {
        newTracers.push({
          id: `tr_${now}_${p}`,
          from: [origin[0], origin[1], origin[2]],
          to: hitPoint,
          color: cfg.id === 'sniper' ? '#fde047' : '#fbbf24',
          createdAt: now,
        });
      }

      if (hitZombie) {
        anyHit = true;
        if (isCrit) anyCrit = true;
        const finalDmg = dmgPerHit * (isCrit ? 1.75 : 1.0);
        hitZombie.hp -= finalDmg;
        hitZombie.hitFlash = 0.18;
        hitZombie.staggerTimer =
          hitZombie.bossKind === 'brute'
            ? 0.04
            : cfg.id === 'sniper' || cfg.id === 'shotgun' || isCrit
            ? 0.34
            : 0.16;
        hitZombie.state = 'chase';
        hitZombie.stealthTimer = 0;
        hitZombie.lastKnownPlayerX = runtimeState.playerX;
        hitZombie.lastKnownPlayerZ = runtimeState.playerZ;
        hitZombie.x += rx * (hitZombie.type === 'boss' ? 0.12 : cfg.id === 'shotgun' ? 0.65 : 0.3);
        hitZombie.z += rz * (hitZombie.type === 'boss' ? 0.12 : cfg.id === 'shotgun' ? 0.65 : 0.3);
        soundEngine.playSpatial(isCrit ? 'headshot' : 'zombieHit', hitZombie.x, 1.2, hitZombie.z);
        newBursts.push({
          id: `bb_${now}_${p}`,
          position: hitPoint,
          kind: 'blood',
          color: isCrit ? '#facc15' : '#dc2626',
          createdAt: now,
        });
        if (hitZombie.hp <= 0) {
          hitZombie.hp = 0;
          hitZombie.state = 'dead';
          hitZombie.deathTimer = 2.0;
          hitZombie.respawnTimer = hitZombie.type === 'boss' ? 9999 : 18;
          killed.push({ type: hitZombie.type, bossKind: hitZombie.bossKind });
        }
      } else if (hitDoor) {
        s.damageDoor(hitDoor.id, dmgPerHit * 0.8);
        newBursts.push({
          id: `db_${now}_${p}`,
          position: hitPoint,
          kind: 'spark',
          color: '#fbbf24',
          createdAt: now,
        });
      } else if (worldHit && !cfg.isMelee) {
        newBursts.push({
          id: `wb_${now}_${p}`,
          position: hitPoint,
          kind: worldHit.kind === 'vehicle' ? 'spark' : 'dust',
          color: worldHit.kind === 'vehicle' ? '#fde047' : '#a1a1aa',
          createdAt: now,
        });
      }
    }

    if (anyHit) {
      runtimeState.lastHitTime = now;
      runtimeState.lastHitCrit = anyCrit;
    }

    if (newTracers.length > 0 || newBursts.length > 0 || newCasings.length > 0 || anyHit) {
      set((prev) => ({
        tracers: [...prev.tracers.slice(-14), ...newTracers],
        impactBursts: [...prev.impactBursts.slice(-18), ...newBursts],
        shellCasings: [...prev.shellCasings.slice(-24), ...newCasings],
        ...(anyHit ? { lastHitTime: now, lastHitCrit: anyCrit } : {}),
      }));
    }

    for (const k of killed) {
      get().registerZombieKill(k.type, k.bossKind);
    }

    return true;
  },

  pruneEffects: (now) => {
    const s = get();
    if (s.tracers.length === 0 && s.impactBursts.length === 0 && s.shellCasings.length === 0) return;
    const tracers = s.tracers.filter((t) => now - t.createdAt < 105);
    const impactBursts = s.impactBursts.filter((b) => now - b.createdAt < 420);
    const shellCasings = s.shellCasings.filter((c) => now - c.createdAt < 1100);
    if (
      tracers.length !== s.tracers.length ||
      impactBursts.length !== s.impactBursts.length ||
      shellCasings.length !== s.shellCasings.length
    ) {
      set({ tracers, impactBursts, shellCasings });
    }
  },

  damageDoor: (doorId, amount) => {
    const nextDoors = get().doors.map((d) => {
      if (d.id !== doorId || d.broken) return d;
      const nhp = Math.max(0, d.hp - amount);
      return { ...d, hp: nhp, broken: nhp <= 0, isOpen: nhp <= 0 ? true : d.isOpen };
    });
    runtimeState.doors = nextDoors;
    set({ doors: nextDoors });
  },

  setCompanionCommand: (cmd) => {
    soundEngine.play('uiClick');
    const updated = get().survivors.map((sv) =>
      sv.state === 'following' || sv.state === 'rescued' ? { ...sv, command: cmd } : sv
    );
    set({
      companionCommand: cmd,
      survivors: updated,
      bannerMessage: `Companions ordered: ${cmd.toUpperCase()}`,
    });
  },

  spawnBoss: (kind) => {
    runtimeState.touchAutoLock = false;
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    const def = BOSS_DEFS[kind];
    runtimeState.zombies.push(buildBossZombie(kind));
    soundEngine.play('zombieGrowl');
    const now = performance.now();
    set({
      radioMessage: {
        speaker: 'THREAT ALERT',
        text: `${def.name} spotted! Watch attack telegraphs and aim for weak spots!`,
        expiresAt: now + 8000,
      },
      cutscene: {
        active: true,
        title: 'BOSS ENCOUNTER',
        subtitle: def.name,
        camPos: [def.spawnPos[0] + 8, 6.5, def.spawnPos[1] + 9],
        lookAt: [def.spawnPos[0], 1.8, def.spawnPos[1]],
        endsAt: now + 3200,
      },
    });
  },

  interactNearby: () => {
    const now = performance.now();
    if (now - runtimeState.lastInteractAt < 90) return null;
    runtimeState.lastInteractAt = now;

    const s = get();
    if (s.screen !== 'playing' || s.cutscene?.active) return null;

    const px = runtimeState.playerX;
    const pz = runtimeState.playerZ;
    const target = findNearestInteractable(px, pz, s.lootNodes, s.survivors, s.doors, s.vehicleRepaired);
    if (!target) return null;

    // 1. Extraction Chopper Repair (Mission 6)
    if (target.kind === 'escape') {
      const fuelCount = s.getItemCount('fuel');
      if (fuelCount >= 2) {
        s.removeItem('fuel', 2);
        soundEngine.play('missionComplete');
        const nextSteps = s.missionSteps.map((st) =>
          st.type === 'repair_vehicle' ? { ...st, progress: st.target } : st
        );
        set({
          vehicleRepaired: true,
          missionSteps: nextSteps,
          interactPrompt: null,
          bannerMessage: 'Extraction Chopper Fueled & Ready!',
        });
        checkAndAdvanceMission(get, set);
        return 'Extraction Chopper fueled & ready!';
      }
      return `Need 2 Fuel Cans to repair Extraction Chopper (have ${fuelCount}/2).`;
    }

    // 2. Downed Companion Revival
    if (target.kind === 'revive') {
      const idx = s.survivors.findIndex((sv) => sv.id === target.id && sv.state === 'downed');
      if (idx < 0) return null;
      const nextSurv = s.survivors.map((sv, i) =>
        i === idx ? { ...sv, state: 'following' as const, hp: Math.round(sv.maxHp * 0.7) } : sv
      );
      soundEngine.play('pickup');
      const nextCandidate = findNearestInteractable(px, pz, s.lootNodes, nextSurv, s.doors, s.vehicleRepaired);
      runtimeState.activeInteractPrompt = nextCandidate?.prompt ?? null;
      set({
        survivors: nextSurv,
        interactPrompt: runtimeState.activeInteractPrompt,
        bannerMessage: `Revived ${nextSurv[idx].name}!`,
      });
      return `Revived ${nextSurv[idx].name}!`;
    }

    // 3. Rescue Trapped Survivors (Requires nearby infected cleared!)
    if (target.kind === 'rescue') {
      const survIdx = s.survivors.findIndex((sv) => sv.id === target.id && sv.state === 'trapped');
      if (survIdx < 0) return null;
      const sv = s.survivors[survIdx];
      let nearbyCount = 0;
      for (let i = 0; i < runtimeState.zombies.length; i++) {
        const z = runtimeState.zombies[i];
        if (z.state !== 'dead' && Math.hypot(z.x - sv.x, z.z - sv.z) < 9.5) {
          nearbyCount++;
        }
      }
      if (nearbyCount > 0) {
        return `Clear ${nearbyCount} nearby zombie(s) before rescuing ${sv.name}!`;
      }
      const updatedSurvivors = s.survivors.map((item, i) =>
        i === survIdx ? { ...item, state: 'following' as const, command: s.companionCommand } : item
      );
      runtimeState.survivorTransforms[sv.id] = { x: sv.x, z: sv.z, rotY: 0, moving: false };
      soundEngine.play('pickup');
      const rescuedCount = updatedSurvivors.filter((item) => item.state !== 'trapped').length;
      const nextSteps = s.missionSteps.map((st) =>
        st.type === 'rescue_survivors' ? { ...st, progress: Math.min(st.target, rescuedCount) } : st
      );
      const achievements = s.achievements.map((a) =>
        a.id === 'savior' ? { ...a, unlocked: true } : a
      );
      const nextCandidate = findNearestInteractable(
        px,
        pz,
        s.lootNodes,
        updatedSurvivors,
        s.doors,
        s.vehicleRepaired
      );
      runtimeState.activeInteractPrompt = nextCandidate?.prompt ?? null;
      set({
        survivors: updatedSurvivors,
        missionSteps: nextSteps,
        achievements,
        interactPrompt: runtimeState.activeInteractPrompt,
        radioMessage: {
          speaker: sv.name.toUpperCase(),
          text: sv.dialogue,
          expiresAt: now + 7500,
        },
        bannerMessage: `${sv.name} (${sv.role}) joined you!`,
      });
      checkAndAdvanceMission(get, set);
      scheduleSave(get);
      return `Rescued ${sv.name}!`;
    }

    // 4. Interactive Doors
    if (target.kind === 'door') {
      const door = s.doors.find((d) => d.id === target.id && !d.broken);
      if (!door) return null;
      const nextDoors = s.doors.map((d) =>
        d.id === door.id ? { ...d, isOpen: !d.isOpen } : d
      );
      runtimeState.doors = nextDoors;
      soundEngine.play('uiClick');
      const nextCandidate = findNearestInteractable(px, pz, s.lootNodes, s.survivors, nextDoors, s.vehicleRepaired);
      runtimeState.activeInteractPrompt = nextCandidate?.prompt ?? null;
      set({ doors: nextDoors, interactPrompt: runtimeState.activeInteractPrompt });
      return `${door.isOpen ? 'Closed' : 'Opened'} ${door.label}`;
    }

    // 5. Instant Loot Crate Collection (atomic single store update + async save)
    const loot = s.lootNodes.find((n) => n.id === target.id && !n.collected);
    if (!loot) return null;

    soundEngine.play('pickup');
    const updatedLoot = s.lootNodes.map((n) => (n.id === loot.id ? { ...n, collected: true } : n));
    const updatedInv = insertItemsIntoSlots(s.inventory, loot.items);

    let unlockedWeapons = s.unlockedWeapons;
    let equippedWeapon = s.equippedWeapon;
    if (loot.grantWeapon && !unlockedWeapons.includes(loot.grantWeapon)) {
      unlockedWeapons = [...unlockedWeapons, loot.grantWeapon];
      equippedWeapon = loot.grantWeapon;
    }

    let unlockedAttachments = s.unlockedAttachments;
    if (loot.grantAttachment && !unlockedAttachments.includes(loot.grantAttachment)) {
      unlockedAttachments = [...unlockedAttachments, loot.grantAttachment];
    }

    const hasFoodOrWater = loot.items.some((i) => i.id === 'food' || i.id === 'water');
    const medCount = loot.items.find((i) => i.id === 'medkit')?.quantity ?? 0;
    const fuelCount = loot.items.find((i) => i.id === 'fuel')?.quantity ?? 0;

    const nextSteps = s.missionSteps.map((st) => {
      if (st.type === 'collect_weapon' && loot.grantWeapon) {
        return { ...st, progress: Math.min(st.target, st.progress + 1) };
      }
      if (st.type === 'collect_food_water' && hasFoodOrWater) {
        return { ...st, progress: Math.min(st.target, st.progress + 1) };
      }
      if (st.type === 'collect_medkit' && medCount > 0) {
        return { ...st, progress: Math.min(st.target, st.progress + medCount) };
      }
      if (st.type === 'collect_fuel' && fuelCount > 0) {
        return { ...st, progress: Math.min(st.target, st.progress + fuelCount) };
      }
      return st;
    });

    const dailyChallenges = s.dailyChallenges.map((d) => {
      if (d.id === 'daily_loot' && !d.completed) {
        const p = Math.min(d.target, d.progress + 1);
        return { ...d, progress: p, completed: p >= d.target };
      }
      return d;
    });

    const nextCandidate = findNearestInteractable(
      px,
      pz,
      updatedLoot,
      s.survivors,
      s.doors,
      s.vehicleRepaired
    );
    runtimeState.activeInteractPrompt = nextCandidate?.prompt ?? null;

    set({
      lootNodes: updatedLoot,
      inventory: updatedInv,
      unlockedWeapons,
      equippedWeapon,
      unlockedAttachments,
      missionSteps: nextSteps,
      dailyChallenges,
      interactPrompt: runtimeState.activeInteractPrompt,
      bannerMessage: loot.grantAttachment
        ? `Collected ${loot.label} (+${ATTACHMENTS_META[loot.grantAttachment].name})!`
        : `Collected ${loot.label}!`,
    });
    checkAndAdvanceMission(get, set);
    scheduleSave(get);
    return `Collected ${loot.label}`;
  },

  updateSurvivors: (dt) => {
    const s = get();
    if (s.screen !== 'playing') return;
    let hasFollower = false;
    let stateEvent = false;
    let newlyRescued = false;
    let downedMsg: string | null = null;
    const now = performance.now();
    const newTracers: TracerEffect[] = [];

    for (let idx = 0; idx < s.survivors.length; idx++) {
      const sv = s.survivors[idx];
      if (sv.state !== 'following') continue;
      hasFollower = true;

      let nx = sv.x;
      let nz = sv.z;
      let nextCd = Math.max(0, sv.fireCooldown - dt);
      let nextHp = sv.hp;
      let rotY = runtimeState.survivorTransforms[sv.id]?.rotY ?? 0;
      let moving = false;

      const angleSlot = idx * 1.4 + 0.6;
      const goalX =
        sv.command === 'return'
          ? (idx - 1) * 2
          : sv.command === 'hold'
          ? sv.x
          : runtimeState.playerX + Math.cos(angleSlot) * 3.0;
      const goalZ =
        sv.command === 'return'
          ? 2
          : sv.command === 'hold'
          ? sv.z
          : runtimeState.playerZ + Math.sin(angleSlot) * 3.0;

      if (sv.command !== 'hold') {
        const dGoal = Math.hypot(goalX - nx, goalZ - nz);
        if (dGoal > 1.2) {
          const [sx, sz] = steerAroundObstacles(nx, nz, goalX, goalZ, 0.48);
          const spd = sv.command === 'return' ? 6.5 : Math.min(6.4, Math.max(2.5, dGoal * 1.9));
          nx += sx * spd * dt;
          nz += sz * spd * dt;
          rotY = Math.atan2(sx, sz);
          moving = true;
        }
      }

      // Companion Combat Assist (shoots closest active zombie within 20m)
      let nearestZb: ZombieEntity | null = null;
      let nearestDist = 20;
      for (let zi = 0; zi < runtimeState.zombies.length; zi++) {
        const zb = runtimeState.zombies[zi];
        if (zb.state === 'dead') continue;
        const d = Math.hypot(zb.x - nx, zb.z - nz);
        if (d < nearestDist) {
          nearestDist = d;
          nearestZb = zb;
        }
        if (d < 1.55) {
          nextHp = Math.max(0, nextHp - zb.damage * 0.35 * dt);
        }
      }

      if (nextHp <= 0) {
        sv.state = 'downed';
        sv.hp = 0;
        sv.x = nx;
        sv.z = nz;
        stateEvent = true;
        downedMsg = `${sv.name} is DOWN! Approach and press [E] to revive.`;
      } else {
        if (nearestZb && nextCd <= 0 && (sv.command === 'attack' || nearestDist < 15)) {
          nextCd = 1.15;
          nearestZb.hp -= 18;
          nearestZb.hitFlash = 0.12;
          if (nearestZb.hp <= 0) {
            nearestZb.hp = 0;
            nearestZb.state = 'dead';
            nearestZb.deathTimer = 2.0;
            nearestZb.respawnTimer = nearestZb.type === 'boss' ? 9999 : 18;
          }
          newTracers.push({
            id: `ctr_${sv.id}_${now}`,
            from: [nx, 1.35, nz],
            to: [nearestZb.x, 1.1, nearestZb.z],
            color: '#38bdf8',
            createdAt: now,
          });
        }
        sv.x = nx;
        sv.z = nz;
        sv.hp = nextHp;
        sv.fireCooldown = nextCd;

        if (Math.hypot(nx, nz) < 8.5 && (sv.command === 'return' || s.currentMissionIndex === 5)) {
          sv.state = 'rescued';
          newlyRescued = true;
          stateEvent = true;
        }
      }

      runtimeState.survivorTransforms[sv.id] = { x: nx, z: nz, rotY, moving };
    }

    if (!hasFollower) return;

    survivorSyncAccum += dt;
    const periodicSync = survivorSyncAccum >= 1.2;
    if (periodicSync) survivorSyncAccum = 0;

    if (!stateEvent && newTracers.length === 0 && !periodicSync) return;

    const syncedSurvivors = s.survivors.map((sv) => ({ ...sv }));

    if (newlyRescued) {
      const rescuedTotal = syncedSurvivors.filter((sv) => sv.state === 'rescued').length;
      const nextSteps = s.missionSteps.map((st) =>
        st.type === 'escort_shelter' ? { ...st, progress: Math.min(st.target, rescuedTotal) } : st
      );
      soundEngine.play('missionComplete');
      set((prev) => ({
        survivors: syncedSurvivors,
        missionSteps: nextSteps,
        ...(newTracers.length ? { tracers: [...prev.tracers.slice(-14), ...newTracers] } : {}),
        bannerMessage: 'Survivor escorted safely to Survival Shelter!',
      }));
      checkAndAdvanceMission(get, set);
    } else {
      set((prev) => ({
        survivors: syncedSurvivors,
        ...(downedMsg ? { bannerMessage: downedMsg } : {}),
        ...(newTracers.length ? { tracers: [...prev.tracers.slice(-14), ...newTracers] } : {}),
      }));
    }
  },

  registerZombieKill: (type, bossKind) => {
    const s = get();
    const xpGain =
      bossKind ? BOSS_DEFS[bossKind].rewardXp : type === 'boss' ? 250 : type === 'tank' ? 75 : type === 'runner' ? 40 : 25;
    let nextXp = s.xp + xpGain;
    let nextLevel = s.level;
    let nextSp = s.skillPoints;
    const needed = nextLevel * 180;
    if (nextXp >= needed) {
      nextXp -= needed;
      nextLevel += 1;
      nextSp += 1;
    }

    const nextKillsTotal = s.killsTotal + 1;
    const nextByType = { ...s.killsByType, [type]: (s.killsByType[type] || 0) + 1 };

    let nextBossesDefeated = s.bossesDefeated;
    if (bossKind && !nextBossesDefeated.includes(bossKind)) {
      nextBossesDefeated = [...nextBossesDefeated, bossKind];
      s.addItem('upgrade_part', 1);
      s.addItem('medkit', 1);
    }

    const nextSteps = s.missionSteps.map((st) => {
      if (st.type === 'kill_zombies') {
        return { ...st, progress: Math.min(st.target, st.progress + 1) };
      }
      if (st.type === 'kill_specials' && (type === 'tank' || type === 'runner' || type === 'boss')) {
        return { ...st, progress: Math.min(st.target, st.progress + 1) };
      }
      if (st.type === 'kill_boss' && type === 'boss') {
        if (!st.bossTarget || st.bossTarget === bossKind) {
          return { ...st, progress: st.target };
        }
      }
      return st;
    });

    const achievements = s.achievements.map((a) => {
      if (a.id === 'first_blood' && nextKillsTotal >= 1) return { ...a, unlocked: true };
      if (a.id === 'slayer_25' && nextKillsTotal >= 25) return { ...a, unlocked: true };
      return a;
    });

    const dailyChallenges = s.dailyChallenges.map((d) => {
      if (d.id === 'daily_kills' && !d.completed) {
        const p = Math.min(d.target, d.progress + 1);
        return { ...d, progress: p, completed: p >= d.target };
      }
      return d;
    });

    set({
      xp: nextXp,
      level: nextLevel,
      skillPoints: nextSp,
      killsTotal: nextKillsTotal,
      killsByType: nextByType,
      bossesDefeated: nextBossesDefeated,
      missionSteps: nextSteps,
      achievements,
      dailyChallenges,
      ...(bossKind ? { bannerMessage: `BOSS DEFEATED: ${BOSS_DEFS[bossKind].name} (+Upgrade Kit & Medkit!)` } : {}),
    });

    checkAndAdvanceMission(get, set);
  },

  addItem: (id, qty) => {
    if (qty <= 0) return true;
    const inv = get().inventory.map((sl) => ({ ...sl }));
    const maxStack = ITEMS_META[id].maxStack;
    let remaining = qty;

    for (const sl of inv) {
      if (sl.itemId === id && sl.quantity < maxStack) {
        const add = Math.min(remaining, maxStack - sl.quantity);
        sl.quantity += add;
        remaining -= add;
        if (remaining <= 0) break;
      }
    }
    if (remaining > 0) {
      for (const sl of inv) {
        if (!sl.itemId) {
          const add = Math.min(remaining, maxStack);
          sl.itemId = id;
          sl.quantity = add;
          remaining -= add;
          if (remaining <= 0) break;
        }
      }
    }

    set({ inventory: inv });
    return remaining === 0;
  },

  removeItem: (id, qty) => {
    if (get().getItemCount(id) < qty) return false;
    const inv = get().inventory.map((sl) => ({ ...sl }));
    let remaining = qty;
    for (const sl of inv) {
      if (sl.itemId === id && sl.quantity > 0) {
        const take = Math.min(remaining, sl.quantity);
        sl.quantity -= take;
        remaining -= take;
        if (sl.quantity <= 0) {
          sl.itemId = null;
          sl.quantity = 0;
        }
        if (remaining <= 0) break;
      }
    }
    set({ inventory: inv });
    return true;
  },

  getItemCount: (id) =>
    get().inventory.reduce((sum, sl) => (sl.itemId === id ? sum + sl.quantity : sum), 0),

  swapInventorySlots: (fromIdx, toIdx) => {
    if (fromIdx === toIdx) return;
    const inv = get().inventory.map((sl) => ({ ...sl }));
    const a = inv[fromIdx];
    const b = inv[toIdx];
    if (!a || !b) return;
    inv[fromIdx] = { slotIndex: fromIdx, itemId: b.itemId, quantity: b.quantity };
    inv[toIdx] = { slotIndex: toIdx, itemId: a.itemId, quantity: a.quantity };
    set({ inventory: inv });
  },

  useInventorySlot: (slotIndex) => {
    const s = get();
    const slot = s.inventory[slotIndex];
    if (!slot || !slot.itemId || slot.quantity <= 0) return;
    const id = slot.itemId;

    if (id === 'food') {
      s.removeItem('food', 1);
      soundEngine.play('pickup');
      set((prev) => ({
        hunger: Math.min(100, prev.hunger + 35),
        hp: Math.min(prev.maxHp, prev.hp + 10),
      }));
    } else if (id === 'water') {
      s.removeItem('water', 1);
      soundEngine.play('pickup');
      set((prev) => ({
        thirst: Math.min(100, prev.thirst + 40),
        stamina: Math.min(prev.maxStamina, prev.stamina + 20),
      }));
    } else if (id === 'medkit') {
      s.removeItem('medkit', 1);
      soundEngine.play('pickup');
      set((prev) => ({
        hp: Math.min(prev.maxHp, prev.hp + 55),
      }));
    } else if (id === 'battery') {
      s.rechargeFlashlightWithBattery();
    } else if (id === 'upgrade_part') {
      s.upgradeEquippedWeapon();
    }
  },

  craftRecipe: (recipeId) => {
    const s = get();
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    for (const ing of recipe.ingredients) {
      if (s.getItemCount(ing.id) < ing.quantity) return false;
    }
    for (const ing of recipe.ingredients) {
      s.removeItem(ing.id, ing.quantity);
    }

    let nextAtts = s.unlockedAttachments;
    if (recipe.grantAttachment && !nextAtts.includes(recipe.grantAttachment)) {
      nextAtts = [...nextAtts, recipe.grantAttachment];
    }
    if (recipe.outputId && recipe.outputQty) {
      s.addItem(recipe.outputId, recipe.outputQty);
    }

    soundEngine.play('pickup');
    set((prev) => ({
      unlockedAttachments: nextAtts,
      achievements: prev.achievements.map((a) => (a.id === 'tinkerer' ? { ...a, unlocked: true } : a)),
      bannerMessage: recipe.grantAttachment
        ? `Fabricated Attachment: ${ATTACHMENTS_META[recipe.grantAttachment].name}!`
        : recipe.outputId
        ? `Crafted ${recipe.outputQty}x ${ITEMS_META[recipe.outputId].name}!`
        : 'Crafted item!',
    }));
    return true;
  },

  upgradeEquippedWeapon: () => {
    const s = get();
    if (s.getItemCount('upgrade_part') < 1) return false;
    s.removeItem('upgrade_part', 1);
    soundEngine.play('missionComplete');
    set((prev) => ({
      weaponLevels: {
        ...prev.weaponLevels,
        [prev.equippedWeapon]: prev.weaponLevels[prev.equippedWeapon] + 1,
      },
      achievements: prev.achievements.map((a) => (a.id === 'tinkerer' ? { ...a, unlocked: true } : a)),
      bannerMessage: `Upgraded ${WEAPONS[s.equippedWeapon].name} to Lv.${s.weaponLevels[s.equippedWeapon] + 1}!`,
    }));
    return true;
  },

  applySkillUpgrade: (kind) => {
    const s = get();
    if (s.skillPoints <= 0) return;
    soundEngine.play('missionComplete');
    const nextUpgrades = { ...s.upgrades, [kind]: s.upgrades[kind] + 1 };
    const bonusHp = kind === 'maxHpRank' ? 20 : 0;
    const bonusStam = kind === 'staminaRank' ? 20 : 0;
    set({
      skillPoints: s.skillPoints - 1,
      upgrades: nextUpgrades,
      maxHp: s.maxHp + bonusHp,
      hp: s.hp + bonusHp,
      maxStamina: s.maxStamina + bonusStam,
      stamina: s.stamina + bonusStam,
    });
  },

  updateSettings: (partial) =>
    set((prev) => {
      const next = { ...prev, ...partial };
      soundEngine.setVolumes(next.musicVolume, next.sfxVolume, next.muted);
      writeSavedSettings({
        graphicsQuality: next.graphicsQuality,
        musicVolume: next.musicVolume,
        sfxVolume: next.sfxVolume,
        muted: next.muted,
        mouseSensitivity: next.mouseSensitivity,
        touchSensitivity: next.touchSensitivity,
        joystickSize: next.joystickSize,
        buttonSize: next.buttonSize,
        hudScale: next.hudScale,
        touchHandedness: next.touchHandedness,
        touchLayout: next.touchLayout,
        mobileControls: next.mobileControls,
        dayDurationSeconds: next.dayDurationSeconds,
      });
      return next;
    }),

  pushBanner: (msg) => set({ bannerMessage: msg }),
}));

function checkAndAdvanceMission(
  get: () => GameStore,
  set: (partial: Partial<GameStore> | ((s: GameStore) => Partial<GameStore>)) => void
) {
  const s = get();
  if (s.mode !== 'story') return;
  if (s.missionSteps.length === 0) return;

  const allDone = s.missionSteps.every((st) => st.progress >= st.target);
  if (!allDone) return;

  const completedDef = STORY_MISSIONS[s.currentMissionIndex];
  if (!completedDef) return;

  soundEngine.play('missionComplete');

  for (const r of completedDef.rewardItems) {
    s.addItem(r.id, r.quantity);
  }

  let unlockedWeapons = s.unlockedWeapons;
  if (completedDef.unlockWeapon && !unlockedWeapons.includes(completedDef.unlockWeapon)) {
    unlockedWeapons = [...unlockedWeapons, completedDef.unlockWeapon];
  }
  let unlockedAttachments = s.unlockedAttachments;
  if (completedDef.grantAttachment && !unlockedAttachments.includes(completedDef.grantAttachment)) {
    unlockedAttachments = [...unlockedAttachments, completedDef.grantAttachment];
  }

  const nextIndex = s.currentMissionIndex + 1;
  if (nextIndex >= STORY_MISSIONS.length) {
    soundEngine.stopAmbience();
    runtimeState.touchAutoLock = false;
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    set((prev) => ({
      missionsCompleted: STORY_MISSIONS.length,
      xp: prev.xp + completedDef.rewardXp,
      unlockedWeapons,
      unlockedAttachments,
      achievements: prev.achievements.map((a) =>
        a.id === 'survivor_escape' ? { ...a, unlocked: true } : a
      ),
      screen: 'victory',
      bestSurvivalSeconds: Math.max(prev.bestSurvivalSeconds, prev.survivalSeconds),
    }));
    get().saveGame();
    return;
  }

  const nextDef = STORY_MISSIONS[nextIndex];
  const now = performance.now();
  if (nextDef.cutsceneCam) {
    runtimeState.touchAutoLock = false;
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
  }
  set((prev) => ({
    currentMissionIndex: nextIndex,
    missionsCompleted: nextIndex,
    missionSteps: createMissionSteps(nextIndex),
    xp: prev.xp + completedDef.rewardXp,
    unlockedWeapons,
    unlockedAttachments,
    radioMessage: {
      speaker: nextDef.radioSpeaker,
      text: nextDef.radioLine,
      expiresAt: now + 9500,
    },
    cutscene: nextDef.cutsceneCam
      ? {
          active: true,
          title: `MISSION ${nextDef.id}`,
          subtitle: nextDef.title,
          camPos: nextDef.cutsceneCam,
          lookAt: nextDef.markerPos ?? [0, 1.5, 0],
          endsAt: now + 3500,
        }
      : null,
    bannerMessage: `${completedDef.title} Complete! Next: ${nextDef.title}`,
  }));
  get().saveGame();
}
