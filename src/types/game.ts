export type ScreenState =
  | 'menu'
  | 'character'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'missions'
  | 'settings'
  | 'howto'
  | 'credits'
  | 'gameover'
  | 'victory';

export type TouchLayout = 'standard' | 'compact';
export type TouchHandedness = 'right' | 'left';

export type GameMode = 'story' | 'endless';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WeatherType =
  | 'clear'
  | 'cloudy'
  | 'light_rain'
  | 'heavy_rain'
  | 'fog'
  | 'thunderstorm';

export type CharacterId = 'ranger' | 'medic' | 'engineer';

export type WeaponId = 'knife' | 'pistol' | 'shotgun' | 'rifle' | 'sniper';
export type WeaponFireMode = 'melee' | 'semi' | 'auto';
export type SurfaceType = 'asphalt' | 'concrete' | 'grass';

export type AttachmentId =
  | 'red_dot'
  | 'scope'
  | 'suppressor'
  | 'ext_mag'
  | 'tactical_light'
  | 'foregrip';

export interface AttachmentMeta {
  id: AttachmentId;
  name: string;
  slot: 'optic' | 'muzzle' | 'magazine' | 'underbarrel';
  compatibleWith: WeaponId[];
  description: string;
  damageMult?: number;
  spreadMult?: number;
  recoilMult?: number;
  magBonus?: number;
  noiseMult?: number;
  adsFovBonus?: number;
}

export type ZombieType = 'walker' | 'runner' | 'tank' | 'crawler' | 'boss';
export type BossKind = 'brute' | 'stalker' | 'experiment';

export type ZombieAiState =
  | 'idle'
  | 'wander'
  | 'chase'
  | 'attack'
  | 'search'
  | 'return'
  | 'dead';

export type CompanionCommand = 'follow' | 'hold' | 'attack' | 'return';

export type ResourceId =
  | 'food'
  | 'water'
  | 'medkit'
  | 'ammo_pistol'
  | 'ammo_shotgun'
  | 'ammo_rifle'
  | 'ammo_sniper'
  | 'upgrade_part'
  | 'scrap'
  | 'cloth'
  | 'fuel'
  | 'battery';

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  slotKey: string;
  isMelee?: boolean;
  fireMode: WeaponFireMode;
  damage: number;
  fireRate: number;
  magSize: number;
  reloadTime: number;
  range: number;
  pellets: number;
  spread: number;
  recoil: number;
  noiseRadius: number;
  ammoType: ResourceId | null;
  color: string;
  description: string;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  role: string;
  perk: string;
  maxHpBonus: number;
  maxStaminaBonus: number;
  damageMultiplier: number;
  accentColor: string;
  startingWeapons: WeaponId[];
  startingItems: { id: ResourceId; quantity: number }[];
}

export interface InventorySlot {
  slotIndex: number;
  itemId: ResourceId | null;
  quantity: number;
}

export interface ItemMeta {
  id: ResourceId;
  name: string;
  category: 'consumable' | 'ammo' | 'material' | 'quest';
  description: string;
  color: string;
  maxStack: number;
}

export interface CraftRecipe {
  id: string;
  name: string;
  outputId?: ResourceId;
  outputQty?: number;
  grantAttachment?: AttachmentId;
  ingredients: { id: ResourceId; quantity: number }[];
  description: string;
}

export interface MapBuilding {
  id: string;
  name: string;
  zone:
    | 'shelter'
    | 'city'
    | 'police'
    | 'hospital'
    | 'military'
    | 'extraction'
    | 'parking'
    | 'shop'
    | 'lab'
    | 'village';
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: string;
  trimColor: string;
  signText?: string;
  signColor?: string;
  kind?: 'building' | 'shop' | 'parking' | 'lab' | 'village';
  interiorLightColor?: string;
}

export interface WorldDoor {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  isOpen: boolean;
  hp: number;
  maxHp: number;
  broken: boolean;
  label: string;
}

export interface MapVehicle {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  depth: number;
  color: string;
  kind: 'sedan' | 'bus' | 'jeep' | 'helicopter';
}

export interface LootNode {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
  items: { id: ResourceId; quantity: number }[];
  grantWeapon?: WeaponId;
  grantAttachment?: AttachmentId;
  collected: boolean;
  zone: string;
}

export interface ZombieEntity {
  id: string;
  type: ZombieType;
  bossKind?: BossKind;
  bossName?: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackRange: number;
  detectRange: number;
  state: ZombieAiState;
  homeX: number;
  homeZ: number;
  wanderTargetX: number;
  wanderTargetZ: number;
  lastKnownPlayerX: number;
  lastKnownPlayerZ: number;
  searchTimer: number;
  idleTimer: number;
  staggerTimer: number;
  attackCooldown: number;
  attackAnimTimer: number;
  abilityCooldown: number;
  telegraphTimer: number;
  stealthTimer: number;
  phase: number;
  flankAngle: number;
  hitFlash: number;
  deathTimer: number;
  respawnTimer: number;
  zoneId: string;
  scale: number;
  stepTimer: number;
}

export interface SurvivorNpc {
  id: string;
  name: string;
  role: string;
  bio: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  state: 'trapped' | 'following' | 'rescued' | 'downed';
  command: CompanionCommand;
  fireCooldown: number;
  dialogue: string;
}

export interface MissionStep {
  id: string;
  label: string;
  type:
    | 'collect_weapon'
    | 'kill_zombies'
    | 'collect_food_water'
    | 'visit_zone'
    | 'collect_medkit'
    | 'kill_specials'
    | 'rescue_survivors'
    | 'escort_shelter'
    | 'collect_fuel'
    | 'repair_vehicle'
    | 'kill_boss';
  target: number;
  progress: number;
  zoneTarget?: string;
  bossTarget?: BossKind;
}

export interface RadioMessage {
  speaker: string;
  text: string;
  expiresAt: number;
}

export interface CutsceneState {
  active: boolean;
  title: string;
  subtitle: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  endsAt: number;
}

export interface MissionDef {
  id: number;
  title: string;
  subtitle: string;
  radioSpeaker: string;
  radioLine: string;
  cutsceneCam?: [number, number, number];
  rewardXp: number;
  rewardItems: { id: ResourceId; quantity: number }[];
  unlockWeapon?: WeaponId;
  grantAttachment?: AttachmentId;
  markerPos?: [number, number, number];
  steps: Omit<MissionStep, 'progress'>[];
}

export interface TracerEffect {
  id: string;
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  createdAt: number;
}

export interface ImpactBurst {
  id: string;
  position: [number, number, number];
  kind: 'blood' | 'spark' | 'dust';
  color: string;
  createdAt: number;
}

export interface ShellCasing {
  id: string;
  position: [number, number, number];
  velocity: [number, number, number];
  rotSpeed: [number, number, number];
  caliber: 'pistol' | 'shotgun' | 'rifle' | 'sniper';
  createdAt: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface DailyChallenge {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardXp: number;
  completed: boolean;
}
