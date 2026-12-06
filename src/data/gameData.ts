import {
  Achievement,
  AttachmentId,
  AttachmentMeta,
  BossKind,
  CharacterConfig,
  CharacterId,
  CraftRecipe,
  DailyChallenge,
  GraphicsQuality,
  ItemMeta,
  LootNode,
  MapBuilding,
  MapVehicle,
  MissionDef,
  ResourceId,
  SurfaceType,
  SurvivorNpc,
  WeaponConfig,
  WeaponId,
  WorldDoor,
  ZombieType,
} from '../types/game';

export const WORLD_HALF_SIZE = 96;

export const GRAPHICS_PRESETS: Record<
  GraphicsQuality,
  {
    label: string;
    dpr: [number, number];
    shadowSize: number;
    postProcessing: boolean;
    bloom: boolean;
    rainCount: number;
    maxZombies: number;
    enableShadows: boolean;
  }
> = {
  low: { label: 'Low', dpr: [1, 1], shadowSize: 512, postProcessing: false, bloom: false, rainCount: 250, maxZombies: 18, enableShadows: false },
  medium: { label: 'Medium', dpr: [1, 1.25], shadowSize: 1024, postProcessing: true, bloom: true, rainCount: 650, maxZombies: 24, enableShadows: true },
  high: { label: 'High', dpr: [1, 1.5], shadowSize: 2048, postProcessing: true, bloom: true, rainCount: 1200, maxZombies: 30, enableShadows: true },
  ultra: { label: 'Ultra', dpr: [1, 2], shadowSize: 2048, postProcessing: true, bloom: true, rainCount: 2000, maxZombies: 36, enableShadows: true },
};

export const WEAPONS: Record<WeaponId, WeaponConfig> = {
  knife: {
    id: 'knife',
    name: 'Combat Knife',
    slotKey: '1',
    isMelee: true,
    fireMode: 'melee',
    damage: 42,
    fireRate: 2.3,
    magSize: 0,
    reloadTime: 0,
    range: 3.1,
    pellets: 1,
    spread: 0,
    recoil: 0.04,
    noiseRadius: 5,
    ammoType: null,
    color: '#d4d4d8',
    description: 'Silent close-quarters blade. Never runs out of ammo.',
  },
  pistol: {
    id: 'pistol',
    name: 'M9 Tactical Pistol',
    slotKey: '2',
    fireMode: 'semi',
    damage: 32,
    fireRate: 4.0,
    magSize: 12,
    reloadTime: 1.15,
    range: 52,
    pellets: 1,
    spread: 0.015,
    recoil: 0.08,
    noiseRadius: 28,
    ammoType: 'ammo_pistol',
    color: '#94a3b8',
    description: 'Reliable sidearm with crisp accuracy and fast reloads.',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Breacher Shotgun',
    slotKey: '3',
    fireMode: 'semi',
    damage: 19,
    fireRate: 1.15,
    magSize: 6,
    reloadTime: 1.85,
    range: 26,
    pellets: 6,
    spread: 0.085,
    recoil: 0.22,
    noiseRadius: 46,
    ammoType: 'ammo_shotgun',
    color: '#b45309',
    description: 'Devastating 6-pellet spread for close-range hordes.',
  },
  rifle: {
    id: 'rifle',
    name: 'M4 Carbine',
    slotKey: '4',
    fireMode: 'auto',
    damage: 25,
    fireRate: 8.5,
    magSize: 30,
    reloadTime: 1.65,
    range: 68,
    pellets: 1,
    spread: 0.025,
    recoil: 0.06,
    noiseRadius: 42,
    ammoType: 'ammo_rifle',
    color: '#52525b',
    description: 'Full-auto tactical carbine built for sustained firefights.',
  },
  sniper: {
    id: 'sniper',
    name: 'AMR-50 Sniper',
    slotKey: '5',
    fireMode: 'semi',
    damage: 130,
    fireRate: 0.85,
    magSize: 5,
    reloadTime: 2.25,
    range: 120,
    pellets: 1,
    spread: 0.004,
    recoil: 0.28,
    noiseRadius: 65,
    ammoType: 'ammo_sniper',
    color: '#4d7c0f',
    description: 'High-caliber precision rifle capable of dropping Tanks.',
  },
};

export const ATTACHMENTS_META: Record<AttachmentId, AttachmentMeta> = {
  red_dot: {
    id: 'red_dot',
    name: 'Holo Red-Dot Sight',
    slot: 'optic',
    compatibleWith: ['pistol', 'shotgun', 'rifle'],
    description: '-22% hip/ADS spread & faster target acquisition.',
    spreadMult: 0.78,
    adsFovBonus: -3,
  },
  scope: {
    id: 'scope',
    name: '4x ACOG Tactical Scope',
    slot: 'optic',
    compatibleWith: ['rifle', 'sniper'],
    description: '-38% spread, +10% precision damage, deep ADS zoom.',
    damageMult: 1.1,
    spreadMult: 0.62,
    adsFovBonus: -8,
  },
  suppressor: {
    id: 'suppressor',
    name: 'Heavy Suppressor',
    slot: 'muzzle',
    compatibleWith: ['pistol', 'rifle', 'sniper'],
    description: '-60% gunshot noise radius & -15% recoil kick.',
    noiseMult: 0.4,
    recoilMult: 0.85,
  },
  ext_mag: {
    id: 'ext_mag',
    name: 'Extended Magazine',
    slot: 'magazine',
    compatibleWith: ['pistol', 'shotgun', 'rifle', 'sniper'],
    description: '+50% round capacity before reloading.',
    magBonus: 0.5,
  },
  tactical_light: {
    id: 'tactical_light',
    name: 'Weapon Flashlight Module',
    slot: 'underbarrel',
    compatibleWith: ['pistol', 'shotgun', 'rifle', 'sniper'],
    description: 'Boosts tactical illumination cone + hip-fire stability.',
    spreadMult: 0.9,
  },
  foregrip: {
    id: 'foregrip',
    name: 'Angled Foregrip',
    slot: 'underbarrel',
    compatibleWith: ['shotgun', 'rifle', 'sniper'],
    description: '-30% weapon recoil climb during rapid fire.',
    recoilMult: 0.7,
  },
};

export const CHARACTERS: Record<CharacterId, CharacterConfig> = {
  ranger: {
    id: 'ranger',
    name: 'Marcus Vance',
    role: 'City Ranger',
    perk: '+25 Max Stamina & Fast Sprint Recovery',
    maxHpBonus: 0,
    maxStaminaBonus: 25,
    damageMultiplier: 1.0,
    accentColor: '#dc2626',
    startingWeapons: ['knife', 'pistol'],
    startingItems: [
      { id: 'ammo_pistol', quantity: 24 },
      { id: 'food', quantity: 1 },
      { id: 'water', quantity: 1 },
    ],
  },
  medic: {
    id: 'medic',
    name: 'Dr. Elena Cross',
    role: 'Field Trauma Medic',
    perk: '+30 Max Health & Starts with 2 Medkits',
    maxHpBonus: 30,
    maxStaminaBonus: 0,
    damageMultiplier: 1.0,
    accentColor: '#10b981',
    startingWeapons: ['knife', 'pistol'],
    startingItems: [
      { id: 'ammo_pistol', quantity: 18 },
      { id: 'medkit', quantity: 2 },
      { id: 'water', quantity: 2 },
    ],
  },
  engineer: {
    id: 'engineer',
    name: 'Jax Mercer',
    role: 'Combat Engineer',
    perk: '+15% Weapon Damage & Bonus Crafting Scrap',
    maxHpBonus: 10,
    maxStaminaBonus: 10,
    damageMultiplier: 1.15,
    accentColor: '#f59e0b',
    startingWeapons: ['knife', 'pistol'],
    startingItems: [
      { id: 'ammo_pistol', quantity: 20 },
      { id: 'scrap', quantity: 4 },
      { id: 'battery', quantity: 2 },
    ],
  },
};

export const ITEMS_META: Record<ResourceId, ItemMeta> = {
  food: { id: 'food', name: 'Canned Rations', category: 'consumable', description: 'Restores +35 Hunger and +10 Health.', color: '#f59e0b', maxStack: 10 },
  water: { id: 'water', name: 'Purified Water', category: 'consumable', description: 'Restores +40 Thirst and +15 Stamina.', color: '#38bdf8', maxStack: 10 },
  medkit: { id: 'medkit', name: 'Medical Kit', category: 'consumable', description: 'Restores +55 Health immediately.', color: '#ef4444', maxStack: 8 },
  ammo_pistol: { id: 'ammo_pistol', name: '9mm Ammo', category: 'ammo', description: 'Ammunition for M9 Tactical Pistol.', color: '#a1a1aa', maxStack: 120 },
  ammo_shotgun: { id: 'ammo_shotgun', name: '12G Shells', category: 'ammo', description: 'Buckshot shells for Breacher Shotgun.', color: '#d97706', maxStack: 60 },
  ammo_rifle: { id: 'ammo_rifle', name: '5.56mm Rounds', category: 'ammo', description: 'Rifle cartridges for M4 Carbine.', color: '#71717a', maxStack: 180 },
  ammo_sniper: { id: 'ammo_sniper', name: '.50 BMG Rounds', category: 'ammo', description: 'Armor-piercing rounds for AMR-50 Sniper.', color: '#84cc16', maxStack: 40 },
  upgrade_part: { id: 'upgrade_part', name: 'Weapon Upgrade Kit', category: 'material', description: 'Upgrades equipped weapon damage (+18%).', color: '#a855f7', maxStack: 10 },
  scrap: { id: 'scrap', name: 'Metal Scrap', category: 'material', description: 'Used to craft ammo and weapon upgrade kits.', color: '#9ca3af', maxStack: 30 },
  cloth: { id: 'cloth', name: 'Sterile Cloth', category: 'material', description: 'Used with water to craft medical kits.', color: '#e4e4e7', maxStack: 30 },
  fuel: { id: 'fuel', name: 'Diesel Fuel Can', category: 'quest', description: 'Required to fuel and repair the escape vehicle.', color: '#ea580c', maxStack: 5 },
  battery: { id: 'battery', name: 'Power Cell', category: 'material', description: 'Electronics component for crafting kits & ammo.', color: '#22d3ee', maxStack: 20 },
};

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_medkit',
    name: 'Craft Field Medkit',
    outputId: 'medkit',
    outputQty: 1,
    ingredients: [
      { id: 'cloth', quantity: 2 },
      { id: 'water', quantity: 1 },
    ],
    description: 'Combine Sterile Cloth and Water into a Medkit.',
  },
  {
    id: 'craft_ammo_rifle',
    name: 'Craft Rifle Ammo (x20)',
    outputId: 'ammo_rifle',
    outputQty: 20,
    ingredients: [
      { id: 'scrap', quantity: 2 },
      { id: 'battery', quantity: 1 },
    ],
    description: 'Press 20 rounds of 5.56mm ammunition.',
  },
  {
    id: 'craft_ammo_shotgun',
    name: 'Craft Shotgun Shells (x8)',
    outputId: 'ammo_shotgun',
    outputQty: 8,
    ingredients: [
      { id: 'scrap', quantity: 2 },
      { id: 'cloth', quantity: 1 },
    ],
    description: 'Pack 8 heavy 12-gauge shells.',
  },
  {
    id: 'craft_upgrade',
    name: 'Craft Upgrade Kit',
    outputId: 'upgrade_part',
    outputQty: 1,
    ingredients: [
      { id: 'scrap', quantity: 3 },
      { id: 'battery', quantity: 2 },
    ],
    description: 'Assemble precision parts to upgrade any weapon.',
  },
  {
    id: 'craft_ammo_pistol',
    name: 'Craft 9mm Ammo (x24)',
    outputId: 'ammo_pistol',
    outputQty: 24,
    ingredients: [
      { id: 'scrap', quantity: 2 },
    ],
    description: 'Press 24 rounds of 9mm handgun ammunition.',
  },
  {
    id: 'craft_red_dot',
    name: 'Fabricate Red-Dot Sight',
    grantAttachment: 'red_dot',
    ingredients: [
      { id: 'scrap', quantity: 2 },
      { id: 'battery', quantity: 1 },
    ],
    description: 'Unlock Holo Red-Dot optic for tighter spread.',
  },
  {
    id: 'craft_suppressor',
    name: 'Fabricate Heavy Suppressor',
    grantAttachment: 'suppressor',
    ingredients: [
      { id: 'scrap', quantity: 4 },
      { id: 'cloth', quantity: 2 },
    ],
    description: 'Mask gunfire noise (-60% sound radius) & reduce recoil.',
  },
  {
    id: 'craft_ext_mag',
    name: 'Fabricate Extended Mag',
    grantAttachment: 'ext_mag',
    ingredients: [
      { id: 'scrap', quantity: 3 },
    ],
    description: '+50% magazine capacity for equipped firearms.',
  },
  {
    id: 'craft_scope',
    name: 'Assemble 4x ACOG Scope',
    grantAttachment: 'scope',
    ingredients: [
      { id: 'scrap', quantity: 4 },
      { id: 'battery', quantity: 2 },
    ],
    description: 'Long-range precision optic for Rifle & Sniper.',
  },
];

// Buildings form collision obstacles and city districts
export const MAP_BUILDINGS: MapBuilding[] = [
  // Survival Shelter perimeter walls (center around [0, 0])
  { id: 'shelter_n', name: 'Shelter North Wall', zone: 'shelter', x: 0, z: -8, width: 14, height: 3.4, depth: 1.2, color: '#3f3f46', trimColor: '#71717a', signText: 'SURVIVAL SHELTER', signColor: '#10b981' },
  { id: 'shelter_w', name: 'Shelter West Wall', zone: 'shelter', x: -7, z: -1, width: 1.2, height: 3.2, depth: 12, color: '#3f3f46', trimColor: '#52525b' },
  { id: 'shelter_e', name: 'Shelter East Wall', zone: 'shelter', x: 7, z: -1, width: 1.2, height: 3.2, depth: 12, color: '#3f3f46', trimColor: '#52525b' },

  // Destroyed City Ruins (Central Streets)
  { id: 'city_tower_1', name: 'Ruined Office Tower', zone: 'city', x: -22, z: 18, width: 12, height: 14, depth: 12, color: '#27272a', trimColor: '#52525b' },
  { id: 'city_block_2', name: 'Collapsed Apartments', zone: 'city', x: 22, z: 16, width: 11, height: 10, depth: 13, color: '#2e2a27', trimColor: '#57534e' },
  { id: 'city_block_3', name: 'Shattered Mall', zone: 'city', x: -20, z: -24, width: 10, height: 8, depth: 10, color: '#262626', trimColor: '#404040' },
  { id: 'city_block_4', name: 'Abandoned Bank', zone: 'city', x: 20, z: -18, width: 10, height: 9, depth: 10, color: '#1f2937', trimColor: '#4b5563' },

  // Police Station (West District)
  { id: 'police_hq', name: 'Precinct 14 Police Station', zone: 'police', x: -42, z: -14, width: 14, height: 6.5, depth: 12, color: '#1e293b', trimColor: '#3b82f6', signText: 'POLICE PRECINCT 14', signColor: '#3b82f6' },

  // Abandoned Hospital (East District)
  { id: 'hospital_main', name: 'Mercy General Hospital', zone: 'hospital', x: 44, z: -14, width: 16, height: 9.5, depth: 14, color: '#334155', trimColor: '#dc2626', signText: '+ MERCY HOSPITAL +', signColor: '#ef4444' },

  // Military Checkpoint (North Road)
  { id: 'mil_bunker', name: 'Military Checkpoint Alpha', zone: 'military', x: 0, z: -56, width: 16, height: 5.2, depth: 8, color: '#363b2d', trimColor: '#65a30d', signText: 'CHECKPOINT ALPHA', signColor: '#eab308' },
  { id: 'mil_tower_l', name: 'Watchtower West', zone: 'military', x: -12, z: -48, width: 3.5, height: 8.5, depth: 3.5, color: '#3f3f46', trimColor: '#84cc16' },
  { id: 'mil_tower_r', name: 'Watchtower East', zone: 'military', x: 12, z: -48, width: 3.5, height: 8.5, depth: 3.5, color: '#3f3f46', trimColor: '#84cc16' },

  // Abandoned Shops (Market Row)
  { id: 'shop_pharmacy', name: '24H Corner Pharmacy', zone: 'shop', kind: 'shop', x: -16, z: 4, width: 8, height: 4.8, depth: 8, color: '#2b313a', trimColor: '#10b981', signText: 'PHARMACY', signColor: '#34d399' },
  { id: 'shop_diner', name: 'Rusty Diner & Grocer', zone: 'shop', kind: 'shop', x: 16, z: 2, width: 8, height: 4.5, depth: 8, color: '#3b2b27', trimColor: '#f59e0b', signText: 'DINER & MART', signColor: '#fbbf24' },

  // Underground Parking Entrance & Bunker Deck (South-West Avenue)
  { id: 'parking_deck_w', name: 'Underground Parking West', zone: 'parking', kind: 'parking', x: -28, z: 24, width: 4, height: 3.6, depth: 14, color: '#27272a', trimColor: '#eab308', signText: 'P - UNDERGROUND', signColor: '#facc15' },
  { id: 'parking_deck_e', name: 'Underground Parking East', zone: 'parking', kind: 'parking', x: -14, z: 24, width: 4, height: 3.6, depth: 14, color: '#27272a', trimColor: '#eab308' },

  // Extraction Zone Pad Structure (South-East Clearing)
  { id: 'extraction_hangar', name: 'Extraction Pad Tower', zone: 'extraction', x: 52, z: 48, width: 10, height: 6, depth: 8, color: '#27272a', trimColor: '#f59e0b', signText: 'EXTRACTION ZONE', signColor: '#f59e0b', interiorLightColor: '#f59e0b' },

  // Research Laboratory Compound (North-West Sector)
  { id: 'lab_main', name: 'Bioscience Research Lab-04', zone: 'lab', kind: 'lab', x: -48, z: -50, width: 16, height: 7.5, depth: 14, color: '#1e293b', trimColor: '#06b6d4', signText: 'BIO-LAB SECTOR 04', signColor: '#22d3ee', interiorLightColor: '#22d3ee' },

  // Abandoned Village Cabins (North-East Woods)
  { id: 'village_cabin_1', name: 'Outskirts Cabin North', zone: 'village', kind: 'village', x: 52, z: -48, width: 8, height: 4.4, depth: 7, color: '#3b2f26', trimColor: '#78350f', signText: 'OLD MILL VILLAGE', signColor: '#fbbf24', interiorLightColor: '#fb923c' },
  { id: 'village_cabin_2', name: 'Abandoned Barnhouse', zone: 'village', kind: 'village', x: 66, z: -38, width: 9, height: 4.8, depth: 8, color: '#3f2e21', trimColor: '#713f12' },
];

export const INITIAL_DOORS: WorldDoor[] = [
  { id: 'door_police', x: -34.2, z: -14, rotY: Math.PI / 2, width: 2.8, height: 2.8, isOpen: false, hp: 90, maxHp: 90, broken: false, label: 'Precinct Security Door' },
  { id: 'door_hospital', x: 35.2, z: -14, rotY: Math.PI / 2, width: 3.0, height: 2.8, isOpen: false, hp: 100, maxHp: 100, broken: false, label: 'Hospital ER Airlock' },
  { id: 'door_parking', x: -21, z: 16.5, rotY: 0, width: 4.0, height: 3.0, isOpen: false, hp: 110, maxHp: 110, broken: false, label: 'Underground Bunker Gate' },
  { id: 'door_lab', x: -40, z: -50, rotY: Math.PI / 2, width: 3.2, height: 3.0, isOpen: false, hp: 130, maxHp: 130, broken: false, label: 'Research Lab Bulkhead' },
  { id: 'door_village', x: 47.6, z: -48, rotY: Math.PI / 2, width: 2.5, height: 2.6, isOpen: false, hp: 70, maxHp: 70, broken: false, label: 'Village Cabin Door' },
];

export const STREET_LIGHTS: { id: string; x: number; z: number; rotY: number; working: boolean }[] = [
  { id: 'sl_1', x: -8.5, z: -26, rotY: Math.PI / 2, working: true },
  { id: 'sl_2', x: 8.5, z: -10, rotY: -Math.PI / 2, working: true },
  { id: 'sl_3', x: -8.5, z: 12, rotY: Math.PI / 2, working: false },
  { id: 'sl_4', x: 8.5, z: 26, rotY: -Math.PI / 2, working: true },
  { id: 'sl_5', x: -26, z: -7.5, rotY: 0, working: true },
  { id: 'sl_6', x: 26, z: -21, rotY: Math.PI, working: true },
];

export const BLOOD_DECALS: { x: number; z: number; size: number; rot: number }[] = [
  { x: -2, z: 12, size: 3.2, rot: 0.4 },
  { x: 4, z: 22, size: 3.8, rot: 1.2 },
  { x: -31, z: -13, size: 3.4, rot: 2.1 },
  { x: 32, z: -14, size: 4.2, rot: 0.8 },
  { x: -21, z: 22, size: 3.6, rot: 1.7 },
  { x: 37, z: 44, size: 4.5, rot: 0.2 },
];

export const MAP_VEHICLES: MapVehicle[] = [
  { id: 'veh_1', x: -6, z: 14, rotY: 0.4, width: 2.2, height: 1.5, depth: 4.4, color: '#7f1d1d', kind: 'sedan' },
  { id: 'veh_2', x: 8, z: 22, rotY: -0.9, width: 2.8, height: 3.1, depth: 9.0, color: '#ca8a04', kind: 'bus' },
  { id: 'veh_3', x: -12, z: -36, rotY: 0.25, width: 2.3, height: 1.8, depth: 4.6, color: '#3f6212', kind: 'jeep' },
  { id: 'veh_4', x: 14, z: -34, rotY: -0.5, width: 2.2, height: 1.5, depth: 4.4, color: '#334155', kind: 'sedan' },
  { id: 'veh_5', x: -30, z: 4, rotY: 1.2, width: 2.8, height: 3.1, depth: 9.0, color: '#52525b', kind: 'bus' },
  { id: 'veh_6', x: 30, z: 6, rotY: -0.7, width: 2.2, height: 1.5, depth: 4.4, color: '#1e3a8a', kind: 'sedan' },
  { id: 'escape_vehicle', x: 40, z: 48, rotY: -0.4, width: 3.0, height: 2.8, depth: 6.5, color: '#365314', kind: 'helicopter' },
];

export const FOREST_TREES: { id: string; x: number; z: number; scale: number }[] = [
  { id: 'tree_1', x: -46, z: 28, scale: 1.1 },
  { id: 'tree_2', x: -56, z: 36, scale: 1.3 },
  { id: 'tree_3', x: -38, z: 42, scale: 0.95 },
  { id: 'tree_4', x: -62, z: 50, scale: 1.25 },
  { id: 'tree_5', x: -48, z: 58, scale: 1.15 },
  { id: 'tree_6', x: -32, z: 54, scale: 1.05 },
  { id: 'tree_7', x: -58, z: 22, scale: 1.2 },
  { id: 'tree_8', x: -34, z: 32, scale: 0.9 },
  { id: 'tree_9', x: -24, z: 56, scale: 1.1 },
  { id: 'tree_10', x: 16, z: 54, scale: 1.15 },
  { id: 'tree_11', x: 24, z: 64, scale: 1.3 },
  { id: 'tree_12', x: 64, z: 24, scale: 1.2 },
  { id: 'tree_13', x: 68, z: 38, scale: 1.05 },
  { id: 'tree_14', x: -64, z: -38, scale: 1.25 },
  { id: 'tree_15', x: 66, z: -42, scale: 1.15 },
];

export const INITIAL_LOOT_NODES: LootNode[] = [
  {
    id: 'loot_shelter_supplies',
    x: 3.5,
    y: 0.5,
    z: -4.5,
    label: 'Shelter Ration Crate',
    items: [
      { id: 'food', quantity: 2 },
      { id: 'water', quantity: 2 },
      { id: 'ammo_pistol', quantity: 18 },
    ],
    collected: false,
    zone: 'shelter',
  },
  {
    id: 'loot_street_shotgun',
    x: -7,
    y: 0.5,
    z: 16,
    label: 'Abandoned Cruiser Trunk (Shotgun)',
    items: [
      { id: 'ammo_shotgun', quantity: 16 },
      { id: 'scrap', quantity: 3 },
    ],
    grantWeapon: 'shotgun',
    collected: false,
    zone: 'city',
  },
  {
    id: 'loot_police_armory',
    x: -33,
    y: 0.5,
    z: -14,
    label: 'Police Armory Cache (M4 Carbine)',
    items: [
      { id: 'ammo_rifle', quantity: 60 },
      { id: 'ammo_pistol', quantity: 24 },
      { id: 'upgrade_part', quantity: 1 },
    ],
    grantWeapon: 'rifle',
    collected: false,
    zone: 'police',
  },
  {
    id: 'loot_hospital_med_1',
    x: 34,
    y: 0.5,
    z: -12,
    label: 'Hospital Triage Supply',
    items: [
      { id: 'medkit', quantity: 2 },
      { id: 'cloth', quantity: 4 },
      { id: 'water', quantity: 2 },
    ],
    collected: false,
    zone: 'hospital',
  },
  {
    id: 'loot_hospital_med_2',
    x: 36,
    y: 0.5,
    z: -21,
    label: 'Hospital Pharmacy Locker',
    items: [
      { id: 'medkit', quantity: 2 },
      { id: 'food', quantity: 2 },
      { id: 'battery', quantity: 2 },
    ],
    collected: false,
    zone: 'hospital',
  },
  {
    id: 'loot_military_sniper',
    x: 0,
    y: 0.5,
    z: -48,
    label: 'Military Spec-Ops Crate (Sniper)',
    items: [
      { id: 'ammo_sniper', quantity: 15 },
      { id: 'ammo_rifle', quantity: 45 },
      { id: 'fuel', quantity: 1 },
    ],
    grantWeapon: 'sniper',
    collected: false,
    zone: 'military',
  },
  {
    id: 'loot_military_fuel',
    x: 11,
    y: 0.5,
    z: -42,
    label: 'Checkpoint Fuel Drum',
    items: [
      { id: 'fuel', quantity: 1 },
      { id: 'scrap', quantity: 4 },
      { id: 'battery', quantity: 2 },
    ],
    collected: false,
    zone: 'military',
  },
  {
    id: 'loot_forest_cache',
    x: -44,
    y: 0.5,
    z: 38,
    label: 'Ranger Forest Cache',
    items: [
      { id: 'food', quantity: 2 },
      { id: 'water', quantity: 2 },
      { id: 'medkit', quantity: 1 },
      { id: 'cloth', quantity: 3 },
    ],
    collected: false,
    zone: 'forest',
  },
  {
    id: 'loot_city_fuel',
    x: 10,
    y: 0.5,
    z: 25,
    label: 'Bus Depot Fuel & Parts',
    items: [
      { id: 'fuel', quantity: 1 },
      { id: 'scrap', quantity: 4 },
      { id: 'ammo_shotgun', quantity: 12 },
    ],
    collected: false,
    zone: 'city',
  },
  {
    id: 'loot_parking_tactical',
    x: -21,
    y: 0.5,
    z: 24,
    label: 'Underground Tactical Footlocker',
    items: [
      { id: 'ammo_rifle', quantity: 30 },
      { id: 'battery', quantity: 2 },
      { id: 'scrap', quantity: 4 },
    ],
    grantAttachment: 'suppressor',
    collected: false,
    zone: 'parking',
  },
  {
    id: 'loot_lab_vault',
    x: -38,
    y: 0.5,
    z: -48,
    label: 'Bio-Lab Containment Locker',
    items: [
      { id: 'medkit', quantity: 2 },
      { id: 'upgrade_part', quantity: 2 },
      { id: 'battery', quantity: 3 },
      { id: 'ammo_sniper', quantity: 10 },
    ],
    grantAttachment: 'tactical_light',
    collected: false,
    zone: 'lab',
  },
  {
    id: 'loot_village_barn',
    x: 56,
    y: 0.5,
    z: -42,
    label: 'Abandoned Village Supply Cache',
    items: [
      { id: 'food', quantity: 2 },
      { id: 'water', quantity: 2 },
      { id: 'scrap', quantity: 5 },
      { id: 'fuel', quantity: 1 },
    ],
    grantAttachment: 'foregrip',
    collected: false,
    zone: 'village',
  },
];

export const INITIAL_SURVIVORS: SurvivorNpc[] = [
  {
    id: 'surv_1',
    name: 'Maya Lin',
    role: 'Recon Scout',
    bio: 'Former park ranger tracking horde movement through the pine woods.',
    x: -36,
    z: 36,
    hp: 120,
    maxHp: 120,
    state: 'trapped',
    command: 'follow',
    fireCooldown: 0,
    dialogue: 'Watch the treeline! Clear nearby biters and I will cover your flank.',
  },
  {
    id: 'surv_2',
    name: 'Sgt. Briggs',
    role: 'National Guard Marksman',
    bio: 'Separated from Alpha Squad during the hospital evacuation.',
    x: 26,
    z: -26,
    hp: 145,
    maxHp: 145,
    state: 'trapped',
    command: 'follow',
    fireCooldown: 0,
    dialogue: 'My rifle still has mags! Order me to Hold, Follow, or Engage.',
  },
  {
    id: 'surv_3',
    name: 'Dr. Aris Thorne',
    role: 'Bio-Lab Researcher',
    bio: 'Holds the containment decryption key needed to purge The Experiment.',
    x: -34,
    z: -44,
    hp: 110,
    maxHp: 110,
    state: 'trapped',
    command: 'follow',
    fireCooldown: 0,
    dialogue: 'Thank god someone came! Specimen-09 broke containment in Lab-04.',
  },
];

export const ZOMBIE_SPAWN_ZONES: { id: string; x: number; z: number; radius: number; types: ZombieType[]; count: number }[] = [
  { id: 'zone_city_north', x: 0, z: 22, radius: 14, types: ['walker', 'walker', 'runner'], count: 4 },
  { id: 'zone_police', x: -32, z: -12, radius: 12, types: ['walker', 'runner', 'crawler'], count: 3 },
  { id: 'zone_hospital', x: 34, z: -14, radius: 14, types: ['walker', 'tank', 'runner'], count: 4 },
  { id: 'zone_military', x: 0, z: -42, radius: 14, types: ['runner', 'tank', 'walker'], count: 4 },
  { id: 'zone_forest', x: -45, z: 42, radius: 15, types: ['crawler', 'runner', 'walker'], count: 4 },
  { id: 'zone_extraction', x: 38, z: 42, radius: 14, types: ['walker', 'runner', 'tank'], count: 3 },
  { id: 'zone_lab', x: -36, z: -46, radius: 12, types: ['runner', 'crawler', 'tank'], count: 3 },
  { id: 'zone_village', x: 54, z: -40, radius: 14, types: ['walker', 'runner', 'crawler'], count: 3 },
];

export const BOSS_DEFS: Record<
  BossKind,
  {
    name: string;
    hp: number;
    speed: number;
    damage: number;
    attackRange: number;
    scale: number;
    color: string;
    headColor: string;
    rewardXp: number;
    spawnPos: [number, number];
  }
> = {
  brute: {
    name: 'THE BRUTE — Armored Juggernaut',
    hp: 580,
    speed: 3.1,
    damage: 28,
    attackRange: 2.8,
    scale: 1.95,
    color: '#3f3f46',
    headColor: '#ef4444',
    rewardXp: 300,
    spawnPos: [0, -34],
  },
  stalker: {
    name: 'THE STALKER — Night Ambush Predator',
    hp: 460,
    speed: 5.9,
    damage: 24,
    attackRange: 2.35,
    scale: 1.55,
    color: '#3b0764',
    headColor: '#c084fc',
    rewardXp: 360,
    spawnPos: [-21, 20],
  },
  experiment: {
    name: 'THE EXPERIMENT — Specimen-09',
    hp: 820,
    speed: 3.55,
    damage: 34,
    attackRange: 3.1,
    scale: 2.25,
    color: '#064e3b',
    headColor: '#22d3ee',
    rewardXp: 550,
    spawnPos: [-36, -50],
  },
};

export const ZOMBIE_STATS: Record<
  ZombieType,
  { hp: number; speed: number; damage: number; attackRange: number; detectRange: number; scale: number; color: string; headColor: string }
> = {
  walker: { hp: 75, speed: 2.8, damage: 11, attackRange: 1.9, detectRange: 22, scale: 1.0, color: '#4d6b47', headColor: '#6b8e5e' },
  runner: { hp: 55, speed: 5.6, damage: 14, attackRange: 1.85, detectRange: 28, scale: 0.94, color: '#7f1d1d', headColor: '#b91c1c' },
  tank: { hp: 240, speed: 2.2, damage: 24, attackRange: 2.35, detectRange: 24, scale: 1.48, color: '#3f3f46', headColor: '#52525b' },
  crawler: { hp: 50, speed: 3.7, damage: 9, attackRange: 1.7, detectRange: 20, scale: 0.78, color: '#365314', headColor: '#4d7c0f' },
  boss: { hp: 620, speed: 3.4, damage: 32, attackRange: 2.8, detectRange: 45, scale: 2.05, color: '#450a0a', headColor: '#dc2626' },
};

export const STORY_MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Mission 1: The Beginning',
    subtitle: 'Gear up, scavenge survival supplies, and push out of the infected city streets.',
    radioSpeaker: 'HQ OVERWATCH',
    radioLine: 'Outbreak Protocol active. Grab a firearm, secure food and water, and thin the street swarm.',
    cutsceneCam: [8, 8, 12],
    rewardXp: 160,
    markerPos: [-7, 2.5, 16],
    rewardItems: [
      { id: 'ammo_pistol', quantity: 24 },
      { id: 'medkit', quantity: 1 },
      { id: 'battery', quantity: 1 },
    ],
    grantAttachment: 'red_dot',
    steps: [
      { id: 'm1_weapon', label: 'Find a second firearm (Shotgun / Rifle)', type: 'collect_weapon', target: 1 },
      { id: 'm1_kills', label: 'Eliminate 5 Zombies', type: 'kill_zombies', target: 5 },
      { id: 'm1_supplies', label: 'Collect Food & Water supplies (2 crates)', type: 'collect_food_water', target: 2 },
    ],
  },
  {
    id: 2,
    title: 'Mission 2: Silent Hospital',
    subtitle: 'Infiltrate Mercy General Hospital, gather medicine, and rescue trapped survivors.',
    radioSpeaker: 'DR. ELENA / MEDIC',
    radioLine: 'Hospital sensors detect survivors alive inside Mercy General. Watch the ER airlock!',
    cutsceneCam: [30, 10, -4],
    rewardXp: 280,
    markerPos: [36, 2.5, -14],
    rewardItems: [
      { id: 'ammo_shotgun', quantity: 16 },
      { id: 'upgrade_part', quantity: 1 },
    ],
    steps: [
      { id: 'm2_hosp', label: 'Enter Mercy General Hospital', type: 'visit_zone', target: 1, zoneTarget: 'hospital' },
      { id: 'm2_meds', label: 'Collect 2 Medical Kits', type: 'collect_medkit', target: 2 },
      { id: 'm2_rescue', label: 'Rescue 1 trapped Survivor [E]', type: 'rescue_survivors', target: 1 },
    ],
  },
  {
    id: 3,
    title: 'Mission 3: The Last Signal',
    subtitle: 'Investigate the underground emergency beacon and hunt down The Stalker.',
    radioSpeaker: 'UNKNOWN BEACON',
    radioLine: '...repeat, Underground Deck South-West is compromised... something fast is hunting in the fog!',
    cutsceneCam: [-15, 9, 14],
    rewardXp: 400,
    markerPos: [-21, 2.5, 24],
    rewardItems: [
      { id: 'ammo_rifle', quantity: 60 },
      { id: 'medkit', quantity: 2 },
    ],
    unlockWeapon: 'rifle',
    steps: [
      { id: 'm3_parking', label: 'Investigate Underground Facility (-21, 24)', type: 'visit_zone', target: 1, zoneTarget: 'parking' },
      { id: 'm3_boss_stalker', label: 'Defeat Boss: The Stalker', type: 'kill_boss', target: 1, bossTarget: 'stalker' },
    ],
  },
  {
    id: 4,
    title: 'Mission 4: Military Checkpoint',
    subtitle: 'Push north to Checkpoint Alpha, survive the horde, and bring down The Brute.',
    radioSpeaker: 'SGT. BRIGGS',
    radioLine: 'Checkpoint Alpha is overrun by an armored Juggernaut. Hit it with everything you have!',
    cutsceneCam: [10, 9, -28],
    rewardXp: 520,
    markerPos: [0, 2.5, -44],
    rewardItems: [
      { id: 'ammo_sniper', quantity: 12 },
      { id: 'upgrade_part', quantity: 1 },
      { id: 'fuel', quantity: 1 },
    ],
    grantAttachment: 'foregrip',
    steps: [
      { id: 'm4_mil', label: 'Reach Military Checkpoint Alpha', type: 'visit_zone', target: 1, zoneTarget: 'military' },
      { id: 'm4_specials', label: 'Eliminate 3 Special Infected (Tank/Runner)', type: 'kill_specials', target: 3 },
      { id: 'm4_boss_brute', label: 'Defeat Boss: The Brute', type: 'kill_boss', target: 1, bossTarget: 'brute' },
    ],
  },
  {
    id: 5,
    title: 'Mission 5: The Experiment',
    subtitle: 'Breach Bio-Lab Sector 04 in the northwest and terminate Specimen-09.',
    radioSpeaker: 'DR. ARIS THORNE',
    radioLine: 'Target Specimen-09 weak points are its glowing dorsal bio-cores! End the outbreak source.',
    cutsceneCam: [-28, 11, -38],
    rewardXp: 680,
    markerPos: [-40, 2.5, -50],
    rewardItems: [
      { id: 'medkit', quantity: 2 },
      { id: 'ammo_sniper', quantity: 15 },
      { id: 'fuel', quantity: 1 },
    ],
    grantAttachment: 'scope',
    steps: [
      { id: 'm5_lab', label: 'Enter Bioscience Lab Sector 04', type: 'visit_zone', target: 1, zoneTarget: 'lab' },
      { id: 'm5_boss_exp', label: 'Defeat Boss: The Experiment', type: 'kill_boss', target: 1, bossTarget: 'experiment' },
    ],
  },
  {
    id: 6,
    title: 'Mission 6: Extraction',
    subtitle: 'Escort rescued survivors back, refuel the extraction chopper, and escape!',
    radioSpeaker: 'EVAC-01 PILOT',
    radioLine: 'Rotor spun up and holding at SE Extraction Zone! Fuel the chopper and get aboard!',
    cutsceneCam: [32, 10, 38],
    rewardXp: 950,
    markerPos: [40, 3.5, 48],
    rewardItems: [{ id: 'medkit', quantity: 3 }],
    steps: [
      { id: 'm6_fuel', label: 'Secure 2 Diesel Fuel Cans', type: 'collect_fuel', target: 2 },
      { id: 'm6_escort', label: 'Escort Survivors to Shelter (or Safe Zone)', type: 'escort_shelter', target: 1 },
      { id: 'm6_repair', label: 'Repair & Board Extraction Chopper [E]', type: 'repair_vehicle', target: 1 },
    ],
  },
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_blood', title: 'First Blood', description: 'Eliminate your first zombie.', unlocked: false },
  { id: 'slayer_25', title: 'City Cleanser', description: 'Eliminate 25 zombies in total.', unlocked: false },
  { id: 'tinkerer', title: 'Field Mechanic', description: 'Craft an item, attachment, or upgrade a weapon.', unlocked: false },
  { id: 'savior', title: 'Beacon of Hope', description: 'Rescue a trapped survivor.', unlocked: false },
  { id: 'survivor_escape', title: 'Outbreak Survivor', description: 'Complete Mission 6 and escape the city.', unlocked: false },
];

export const INITIAL_DAILIES: DailyChallenge[] = [
  { id: 'daily_kills', title: 'Eliminate 15 Infected', target: 15, progress: 0, rewardXp: 200, completed: false },
  { id: 'daily_loot', title: 'Scavenge 4 Supply Crates', target: 4, progress: 0, rewardXp: 150, completed: false },
];

export function getZoneAtPosition(x: number, z: number): string {
  if (Math.hypot(x - 0, z - 0) < 11) return 'shelter';
  if (Math.hypot(x - -38, z - -14) < 15) return 'police';
  if (Math.hypot(x - 40, z - -14) < 16) return 'hospital';
  if (Math.hypot(x - 0, z - -50) < 16) return 'military';
  if (Math.hypot(x - -44, z - -48) < 18) return 'lab';
  if (Math.hypot(x - 56, z - -43) < 18) return 'village';
  if (Math.hypot(x - -21, z - 24) < 11) return 'parking';
  if (Math.hypot(x - 42, z - 48) < 16) return 'extraction';
  if (x < -28 && z > 22) return 'forest';
  return 'city';
}

/** Returns ground surface type at (x, z) for accurate surface footstep audio. */
export function getSurfaceAtPosition(x: number, z: number): SurfaceType {
  // Shelter pad & parking bay concrete
  if (Math.abs(x) <= 7.2 && Math.abs(z + 1) <= 7.2) return 'concrete';
  if (Math.abs(x + 21) <= 6.5 && Math.abs(z - 24) <= 7.5) return 'concrete';
  // Asphalt main N-S avenue and E-W streets
  if (Math.abs(x) <= 7.2) return 'asphalt';
  if (Math.abs(z + 14) <= 6.8 && Math.abs(x) <= 56) return 'asphalt';
  if (Math.abs(z - 34) <= 5.8 && Math.abs(x) <= 48) return 'asphalt';
  return 'grass';
}
