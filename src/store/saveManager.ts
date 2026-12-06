import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_DAILIES,
  INITIAL_DOORS,
  INITIAL_LOOT_NODES,
  INITIAL_SURVIVORS,
  STORY_MISSIONS,
} from '../data/gameData';
import {
  AttachmentId,
  BossKind,
  CompanionCommand,
  WeaponId,
  WeatherType,
} from '../types/game';

const VALID_WEAPONS: WeaponId[] = ['knife', 'pistol', 'shotgun', 'rifle', 'sniper'];
const VALID_WEATHER: WeatherType[] = [
  'clear',
  'cloudy',
  'light_rain',
  'heavy_rain',
  'fog',
  'thunderstorm',
];

function num(val: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

/**
 * Validates and migrates saved localStorage payloads safely, preventing corrupted
 * fields from breaking startup while preserving older v1 saves.
 */
export function validateSavePayload(rawStr: string | null): Record<string, any> | null {
  if (!rawStr) return null;
  try {
    const raw = JSON.parse(rawStr);
    if (!raw || typeof raw !== 'object') return null;

    const mode = raw.mode === 'endless' ? 'endless' : 'story';
    const characterId =
      raw.characterId === 'medic' || raw.characterId === 'engineer' ? raw.characterId : 'ranger';

    const unlockedWeapons: WeaponId[] = Array.isArray(raw.unlockedWeapons)
      ? raw.unlockedWeapons.filter((w: unknown): w is WeaponId =>
          VALID_WEAPONS.includes(w as WeaponId)
        )
      : ['knife', 'pistol'];
    if (!unlockedWeapons.includes('knife')) unlockedWeapons.unshift('knife');

    const equippedWeapon: WeaponId = unlockedWeapons.includes(raw.equippedWeapon)
      ? raw.equippedWeapon
      : unlockedWeapons[0];

    const posArr =
      Array.isArray(raw.playerPos) && raw.playerPos.length === 3
        ? [
            num(raw.playerPos[0], 0, -92, 92),
            Math.max(0.8, num(raw.playerPos[1], 1.2, 0.5, 20)),
            num(raw.playerPos[2], 0, -92, 92),
          ]
        : [0, 1.2, 0];

    const weather: WeatherType = VALID_WEATHER.includes(raw.weather) ? raw.weather : 'cloudy';
    const currentMissionIndex = Math.min(
      STORY_MISSIONS.length - 1,
      Math.max(0, Math.floor(num(raw.currentMissionIndex, 0, 0, STORY_MISSIONS.length - 1)))
    );

    const missionDef = STORY_MISSIONS[currentMissionIndex];
    const missionSteps =
      Array.isArray(raw.missionSteps) && raw.missionSteps.length === missionDef.steps.length
        ? raw.missionSteps
        : missionDef.steps.map((s) => ({ ...s, progress: 0 }));

    const survivors = Array.isArray(raw.survivors) && raw.survivors.length > 0
      ? INITIAL_SURVIVORS.map((def) => {
          const match = raw.survivors.find((s: any) => s && s.id === def.id);
          if (!match) return { ...def };
          const state =
            match.state === 'following' || match.state === 'rescued' || match.state === 'downed'
              ? match.state
              : 'trapped';
          const command: CompanionCommand =
            match.command === 'hold' || match.command === 'attack' || match.command === 'return'
              ? match.command
              : 'follow';
          return {
            ...def,
            x: num(match.x, def.x, -92, 92),
            z: num(match.z, def.z, -92, 92),
            hp: num(match.hp, def.maxHp, 0, def.maxHp),
            state,
            command,
          };
        })
      : INITIAL_SURVIVORS.map((s) => ({ ...s }));

    const lootNodes = Array.isArray(raw.lootNodes)
      ? INITIAL_LOOT_NODES.map((def) => {
          const match = raw.lootNodes.find((l: any) => l && l.id === def.id);
          return {
            ...def,
            items: def.items.map((i) => ({ ...i })),
            collected: Boolean(match?.collected),
          };
        })
      : INITIAL_LOOT_NODES.map((n) => ({ ...n, items: n.items.map((i) => ({ ...i })) }));

    const doors = Array.isArray(raw.doors)
      ? INITIAL_DOORS.map((def) => {
          const match = raw.doors.find((d: any) => d && d.id === def.id);
          if (!match) return { ...def };
          return {
            ...def,
            isOpen: Boolean(match.isOpen),
            broken: Boolean(match.broken),
            hp: num(match.hp, def.maxHp, 0, def.maxHp),
          };
        })
      : INITIAL_DOORS.map((d) => ({ ...d }));

    const bossesDefeated: BossKind[] = Array.isArray(raw.bossesDefeated)
      ? raw.bossesDefeated.filter(
          (b: unknown): b is BossKind => b === 'brute' || b === 'stalker' || b === 'experiment'
        )
      : [];

    const unlockedAttachments: AttachmentId[] = Array.isArray(raw.unlockedAttachments)
      ? raw.unlockedAttachments
      : [];

    const defaultDurability: Record<WeaponId, number> = {
      knife: 100,
      pistol: 100,
      shotgun: 100,
      rifle: 100,
      sniper: 100,
    };
    const weaponDurability =
      raw.weaponDurability && typeof raw.weaponDurability === 'object'
        ? { ...defaultDurability, ...raw.weaponDurability }
        : defaultDurability;

    const defaultAttachMap: Record<WeaponId, AttachmentId[]> = {
      knife: [],
      pistol: [],
      shotgun: [],
      rifle: [],
      sniper: [],
    };
    const weaponAttachments =
      raw.weaponAttachments && typeof raw.weaponAttachments === 'object'
        ? { ...defaultAttachMap, ...raw.weaponAttachments }
        : defaultAttachMap;

    return {
      mode,
      characterId,
      hp: Math.max(35, num(raw.hp, 100, 1, 300)),
      maxHp: num(raw.maxHp, 100, 50, 300),
      stamina: num(raw.stamina, 100, 0, 300),
      maxStamina: num(raw.maxStamina, 100, 50, 300),
      hunger: num(raw.hunger, 100, 0, 100),
      thirst: num(raw.thirst, 100, 0, 100),
      playerPos: posArr,
      survivalDay: Math.max(1, Math.floor(num(raw.survivalDay, 1, 1, 999))),
      timeOfDay: num(raw.timeOfDay, 0.35, 0, 0.9999),
      weather,
      flashlightBattery: num(raw.flashlightBattery, 100, 0, 100),
      survivalSeconds: num(raw.survivalSeconds, 0, 0, 1e8),
      bestSurvivalSeconds: num(raw.bestSurvivalSeconds, 0, 0, 1e8),
      unlockedWeapons,
      equippedWeapon,
      magAmmo: raw.magAmmo && typeof raw.magAmmo === 'object'
        ? raw.magAmmo
        : { knife: 0, pistol: 12, shotgun: 6, rifle: 30, sniper: 5 },
      weaponLevels: raw.weaponLevels && typeof raw.weaponLevels === 'object'
        ? raw.weaponLevels
        : { knife: 1, pistol: 1, shotgun: 1, rifle: 1, sniper: 1 },
      weaponDurability,
      unlockedAttachments,
      weaponAttachments,
      lootNodes,
      survivors,
      doors,
      vehicleRepaired: Boolean(raw.vehicleRepaired),
      bossesDefeated,
      inventory: Array.isArray(raw.inventory) ? raw.inventory : undefined,
      xp: num(raw.xp, 0, 0, 1e7),
      level: Math.max(1, Math.floor(num(raw.level, 1, 1, 100))),
      skillPoints: Math.max(0, Math.floor(num(raw.skillPoints, 0, 0, 100))),
      upgrades: raw.upgrades && typeof raw.upgrades === 'object'
        ? raw.upgrades
        : { maxHpRank: 0, staminaRank: 0, damageRank: 0, speedRank: 0 },
      killsTotal: Math.max(0, Math.floor(num(raw.killsTotal, 0, 0, 1e7))),
      killsByType: raw.killsByType && typeof raw.killsByType === 'object'
        ? raw.killsByType
        : { walker: 0, runner: 0, tank: 0, crawler: 0, boss: 0 },
      currentMissionIndex,
      missionSteps,
      missionsCompleted: Math.max(0, Math.floor(num(raw.missionsCompleted, 0, 0, 10))),
      endlessWave: Math.max(1, Math.floor(num(raw.endlessWave, 1, 1, 999))),
      achievements: Array.isArray(raw.achievements) ? raw.achievements : INITIAL_ACHIEVEMENTS.map((a) => ({ ...a })),
      dailyChallenges: Array.isArray(raw.dailyChallenges) ? raw.dailyChallenges : INITIAL_DAILIES.map((d) => ({ ...d })),
    };
  } catch {
    return null;
  }
}
