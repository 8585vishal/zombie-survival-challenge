import { ATTACHMENTS_META, WEAPONS } from '../data/gameData';
import { AttachmentId, WeaponId } from '../types/game';

export interface EffectiveWeaponStats {
  damage: number;
  fireRate: number;
  magSize: number;
  reloadTime: number;
  range: number;
  pellets: number;
  spread: number;
  recoil: number;
  noiseRadius: number;
  adsFovDelta: number;
  hasTacticalLight: boolean;
}

export function getEffectiveWeaponStats(
  weaponId: WeaponId,
  weaponLevel = 1,
  durability = 100,
  equippedAttachments: AttachmentId[] = []
): EffectiveWeaponStats {
  const base = WEAPONS[weaponId];
  let damageMult = 1 + (weaponLevel - 1) * 0.18;
  let spreadMult = 1;
  let recoilMult = 1;
  let magBonusRatio = 0;
  let noiseMult = 1;
  let adsFovDelta = 0;
  let hasTacticalLight = false;

  for (const attId of equippedAttachments) {
    const att = ATTACHMENTS_META[attId];
    if (!att || !att.compatibleWith.includes(weaponId)) continue;
    if (att.damageMult) damageMult *= att.damageMult;
    if (att.spreadMult) spreadMult *= att.spreadMult;
    if (att.recoilMult) recoilMult *= att.recoilMult;
    if (att.magBonus) magBonusRatio += att.magBonus;
    if (att.noiseMult) noiseMult *= att.noiseMult;
    if (att.adsFovBonus) adsFovDelta += att.adsFovBonus;
    if (att.id === 'tactical_light') hasTacticalLight = true;
  }

  // Worn durability below 35% degrades performance cleanly (never hard-jams player mid-boss)
  const durFactor = durability >= 35 ? 1.0 : 0.8 + (durability / 35) * 0.2;
  damageMult *= durFactor;
  if (durability < 35) {
    spreadMult *= 1.18;
  }

  const effectiveMagSize = base.isMelee
    ? 0
    : Math.max(1, Math.round(base.magSize * (1 + magBonusRatio)));

  return {
    damage: Math.round(base.damage * damageMult),
    fireRate: base.fireRate,
    magSize: effectiveMagSize,
    reloadTime: base.reloadTime,
    range: base.range,
    pellets: base.pellets,
    spread: base.spread * spreadMult,
    recoil: base.recoil * recoilMult,
    noiseRadius: Math.round(base.noiseRadius * noiseMult),
    adsFovDelta,
    hasTacticalLight,
  };
}
