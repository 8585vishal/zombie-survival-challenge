import { LootNode, SurvivorNpc, WorldDoor } from '../../types/game';

export type InteractKind = 'escape' | 'revive' | 'rescue' | 'door' | 'loot';

export interface InteractCandidate {
  kind: InteractKind;
  id: string;
  prompt: string;
  distSq: number;
}

const ESCAPE_X = 40;
const ESCAPE_Z = 48;
const ESCAPE_RANGE_SQ = 6.2 * 6.2;
const REVIVE_RANGE_SQ = 4.2 * 4.2;
const RESCUE_RANGE_SQ = 4.5 * 4.5;
const DOOR_RANGE_SQ = 4.2 * 4.2;
const LOOT_RANGE_SQ = 4.35 * 4.35;

/**
 * Fast, zero-allocation nearest interactable lookup with explicit priority:
 * Escape Chopper > Downed Companion > Trapped Survivor > Closest Loot Crate > Closest Door.
 * Ensures multiple overlapping items pick the physically closest object cleanly.
 */
export function findNearestInteractable(
  px: number,
  pz: number,
  lootNodes: LootNode[],
  survivors: SurvivorNpc[],
  doors: WorldDoor[],
  vehicleRepaired: boolean
): InteractCandidate | null {
  if (!vehicleRepaired) {
    const dx = px - ESCAPE_X;
    const dz = pz - ESCAPE_Z;
    const dSq = dx * dx + dz * dz;
    if (dSq < ESCAPE_RANGE_SQ) {
      return {
        kind: 'escape',
        id: 'escape_chopper',
        prompt: '[E] Repair Escape Chopper (2 Fuel)',
        distSq: dSq,
      };
    }
  }

  let bestRevive: InteractCandidate | null = null;
  let bestRescue: InteractCandidate | null = null;
  for (let i = 0; i < survivors.length; i++) {
    const sv = survivors[i];
    if (sv.state !== 'downed' && sv.state !== 'trapped') continue;
    const dx = px - sv.x;
    const dz = pz - sv.z;
    const dSq = dx * dx + dz * dz;
    if (sv.state === 'downed' && dSq < REVIVE_RANGE_SQ) {
      if (!bestRevive || dSq < bestRevive.distSq) {
        bestRevive = {
          kind: 'revive',
          id: sv.id,
          prompt: `[E] Revive ${sv.name}`,
          distSq: dSq,
        };
      }
    } else if (sv.state === 'trapped' && dSq < RESCUE_RANGE_SQ) {
      if (!bestRescue || dSq < bestRescue.distSq) {
        bestRescue = {
          kind: 'rescue',
          id: sv.id,
          prompt: `[E] Rescue ${sv.name}`,
          distSq: dSq,
        };
      }
    }
  }
  if (bestRevive) return bestRevive;
  if (bestRescue) return bestRescue;

  // Closest uncollected loot crate (prioritized over doors if holding loot)
  let bestLoot: InteractCandidate | null = null;
  for (let i = 0; i < lootNodes.length; i++) {
    const n = lootNodes[i];
    if (n.collected) continue;
    const dx = px - n.x;
    const dz = pz - n.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < LOOT_RANGE_SQ && (!bestLoot || dSq < bestLoot.distSq)) {
      bestLoot = {
        kind: 'loot',
        id: n.id,
        prompt: `[E] Collect ${n.label}`,
        distSq: dSq,
      };
    }
  }
  if (bestLoot) return bestLoot;

  let bestDoor: InteractCandidate | null = null;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (d.broken) continue;
    const dx = px - d.x;
    const dz = pz - d.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < DOOR_RANGE_SQ && (!bestDoor || dSq < bestDoor.distSq)) {
      bestDoor = {
        kind: 'door',
        id: d.id,
        prompt: `[E] ${d.isOpen ? 'Close' : 'Open'} ${d.label}`,
        distSq: dSq,
      };
    }
  }
  return bestDoor;
}
