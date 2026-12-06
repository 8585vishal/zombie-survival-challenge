import React, { useState } from 'react';
import { X, Wrench, ArrowUpCircle, Hammer, Crosshair } from 'lucide-react';
import { ATTACHMENTS_META, CRAFT_RECIPES, ITEMS_META, WEAPONS } from '../../data/gameData';
import { soundEngine } from '../../audio/soundEngine';
import { useGameStore } from '../../store/useGameStore';
import { getEffectiveWeaponStats } from '../../store/weaponUtils';
import { AttachmentId } from '../../types/game';

export const InventoryModal: React.FC = () => {
  const inventory = useGameStore((s) => s.inventory);
  const equippedWeapon = useGameStore((s) => s.equippedWeapon);
  const weaponLevels = useGameStore((s) => s.weaponLevels);
  const weaponDurability = useGameStore((s) => s.weaponDurability);
  const unlockedAttachments = useGameStore((s) => s.unlockedAttachments);
  const weaponAttachments = useGameStore((s) => s.weaponAttachments);
  const skillPoints = useGameStore((s) => s.skillPoints);
  const upgrades = useGameStore((s) => s.upgrades);

  const setScreen = useGameStore((s) => s.setScreen);
  const swapInventorySlots = useGameStore((s) => s.swapInventorySlots);
  const useInventorySlot = useGameStore((s) => s.useInventorySlot);
  const craftRecipe = useGameStore((s) => s.craftRecipe);
  const upgradeEquippedWeapon = useGameStore((s) => s.upgradeEquippedWeapon);
  const repairEquippedWeapon = useGameStore((s) => s.repairEquippedWeapon);
  const toggleWeaponAttachment = useGameStore((s) => s.toggleWeaponAttachment);
  const applySkillUpgrade = useGameStore((s) => s.applySkillUpgrade);
  const getItemCount = useGameStore((s) => s.getItemCount);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [moveSource, setMoveSource] = useState<number | null>(null);

  const selItem = selectedSlot !== null ? inventory[selectedSlot] : null;
  const selMeta = selItem?.itemId ? ITEMS_META[selItem.itemId] : null;
  const weaponCfg = WEAPONS[equippedWeapon];
  const equippedAtts = weaponAttachments[equippedWeapon] ?? [];
  const durability = Math.round(weaponDurability[equippedWeapon] ?? 100);
  const effStats = getEffectiveWeaponStats(
    equippedWeapon,
    weaponLevels[equippedWeapon],
    durability,
    equippedAtts
  );
  const upgradeKits = getItemCount('upgrade_part');
  const scrapCount = getItemCount('scrap');

  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/80 backdrop-blur-md pointer-events-auto overflow-hidden safe-area-pad">
      <div className="w-full max-w-5xl bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Backpack, Attachments & Workbench
            </h2>
            <p className="text-xs text-zinc-400">
              Drag and drop slots to organize. Click consumables/Power Cells to use, or customize weapon mods.
            </p>
          </div>
          <button
            onClick={() => { soundEngine.play('uiClick'); setScreen('playing'); }}
            className="p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Backpack Grid + Weapon Workbench + Perks */}
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-4 gap-2.5">
              {inventory.map((slot) => {
                const meta = slot.itemId ? ITEMS_META[slot.itemId] : null;
                const isSelected = selectedSlot === slot.slotIndex;
                return (
                  <div
                    key={slot.slotIndex}
                    draggable={Boolean(meta)}
                    onDragStart={() => setDragIndex(slot.slotIndex)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) swapInventorySlots(dragIndex, slot.slotIndex);
                      setDragIndex(null);
                    }}
                    onClick={() => {
                      if (moveSource !== null) {
                        swapInventorySlots(moveSource, slot.slotIndex);
                        setMoveSource(null);
                        setSelectedSlot(slot.slotIndex);
                      } else {
                        setSelectedSlot(slot.slotIndex);
                      }
                    }}
                    className={`h-18 rounded-lg border p-2 flex flex-col justify-between cursor-pointer transition ${
                      moveSource === slot.slotIndex
                        ? 'bg-amber-950/60 border-amber-400'
                        : isSelected
                        ? 'bg-zinc-800 border-red-500'
                        : meta
                        ? 'bg-zinc-950/80 border-zinc-700 hover:border-zinc-500'
                        : 'bg-zinc-950/40 border-zinc-800/70'
                    }`}
                  >
                    {meta ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                          <span className="text-xs font-mono font-bold text-zinc-200">x{slot.quantity}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-zinc-200 leading-tight truncate">
                          {meta.name}
                        </div>
                      </>
                    ) : (
                      <div className="m-auto text-[10px] uppercase tracking-widest text-zinc-700">Empty</div>
                    )}
                  </div>
                );
              })}
            </div>

            {selMeta && selItem && (
              <div className="flex items-center justify-between bg-zinc-950/80 border border-zinc-800 rounded-lg p-3.5">
                <div>
                  <div className="font-semibold text-sm text-white">{selMeta.name}</div>
                  <div className="text-xs text-zinc-400">{selMeta.description}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setMoveSource(moveSource === selItem.slotIndex ? null : selItem.slotIndex)}
                    className="px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold uppercase text-zinc-200"
                  >
                    {moveSource === selItem.slotIndex ? 'Tap Target...' : 'Move / Swap'}
                  </button>
                  {(selMeta.category === 'consumable' || selMeta.id === 'upgrade_part' || selMeta.id === 'battery') && (
                    <button
                      onClick={() => useInventorySlot(selItem.slotIndex)}
                      className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-xs font-bold uppercase text-white"
                    >
                      {selMeta.id === 'upgrade_part'
                        ? 'Upgrade Weapon'
                        : selMeta.id === 'battery'
                        ? 'Recharge Light'
                        : 'Use Item'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Weapon Bench: Stats + Durability Repair + Attachments */}
            <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" /> Weapon Bench — {weaponCfg.name} (Lv.{weaponLevels[equippedWeapon]})
                  </span>
                  <div className="text-[11px] font-mono text-zinc-400 mt-1 flex flex-wrap gap-3">
                    <span>DMG {effStats.damage}</span>
                    <span>MAG {effStats.magSize || '∞'}</span>
                    <span>SPREAD {(effStats.spread * 100).toFixed(1)}</span>
                    <span>NOISE {effStats.noiseRadius}m</span>
                    <span className={durability < 35 ? 'text-red-400' : 'text-emerald-400'}>
                      COND {durability}%
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={durability >= 99 || scrapCount < 1}
                    onClick={repairEquippedWeapon}
                    className={`px-3 py-1.5 rounded text-[11px] font-bold uppercase transition ${
                      durability < 99 && scrapCount >= 1
                        ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    Repair (1 Scrap)
                  </button>
                  <button
                    disabled={upgradeKits < 1}
                    onClick={upgradeEquippedWeapon}
                    className={`px-3 py-1.5 rounded text-[11px] font-bold uppercase transition ${
                      upgradeKits >= 1
                        ? 'bg-purple-600 hover:bg-purple-500 text-white'
                        : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    Upgrade ({upgradeKits} Kits)
                  </button>
                </div>
              </div>

              {/* Weapon Attachments Grid */}
              <div className="pt-2 border-t border-zinc-800/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-2 flex items-center gap-1.5">
                  <Crosshair className="w-3 h-3" /> Compatible Attachments (Craft or Loot to Unlock)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(ATTACHMENTS_META) as AttachmentId[]).map((attId) => {
                    const meta = ATTACHMENTS_META[attId];
                    const unlocked = unlockedAttachments.includes(attId);
                    const compatible = meta.compatibleWith.includes(equippedWeapon);
                    const equipped = equippedAtts.includes(attId);
                    return (
                      <button
                        key={attId}
                        disabled={!unlocked || !compatible}
                        onClick={() => toggleWeaponAttachment(attId)}
                        className={`p-2 rounded border text-left transition ${
                          equipped
                            ? 'bg-sky-950/70 border-sky-400 text-white'
                            : unlocked && compatible
                            ? 'bg-zinc-900 border-zinc-700 hover:border-zinc-500 text-zinc-200'
                            : 'bg-zinc-950/50 border-zinc-900 text-zinc-600 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="truncate">{meta.name}</span>
                          <span className="text-[9px] uppercase ml-1">
                            {equipped ? 'ON' : !unlocked ? 'LOCK' : !compatible ? 'N/A' : 'OFF'}
                          </span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">{meta.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Survivor Perks */}
            <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <ArrowUpCircle className="w-3.5 h-3.5" /> Survivor Perks
                </span>
                <span className="text-xs font-bold text-amber-300">Points: {skillPoints}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    ['maxHpRank', `HP +20 (${upgrades.maxHpRank})`],
                    ['staminaRank', `Stam +20 (${upgrades.staminaRank})`],
                    ['damageRank', `Dmg +10% (${upgrades.damageRank})`],
                    ['speedRank', `Spd +7% (${upgrades.speedRank})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    disabled={skillPoints <= 0}
                    onClick={() => applySkillUpgrade(key)}
                    className={`py-1.5 px-2 rounded text-[11px] font-semibold border transition ${
                      skillPoints > 0
                        ? 'bg-zinc-800 hover:bg-zinc-700 border-amber-500/60 text-amber-200'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Field Crafting & Attachment Fabrication */}
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-4 space-y-3 max-h-[640px] overflow-y-auto">
            <div className="flex items-center gap-2 font-display text-lg font-bold uppercase text-amber-400 border-b border-zinc-800 pb-2">
              <Hammer className="w-4 h-4" /> Crafting & Mods
            </div>
            <div className="space-y-2.5">
              {CRAFT_RECIPES.map((rec) => {
                const alreadyUnlocked = Boolean(rec.grantAttachment && unlockedAttachments.includes(rec.grantAttachment));
                const canCraft = !alreadyUnlocked && rec.ingredients.every((ing) => getItemCount(ing.id) >= ing.quantity);
                return (
                  <div key={rec.id} className="p-3 rounded bg-zinc-900/80 border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{rec.name}</span>
                      {alreadyUnlocked && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold">
                          UNLOCKED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400">{rec.description}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {rec.ingredients.map((ing) => {
                        const have = getItemCount(ing.id);
                        return (
                          <span
                            key={ing.id}
                            className={`text-[10px] px-2 py-0.5 rounded border ${
                              have >= ing.quantity
                                ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300'
                                : 'bg-red-950/40 border-red-900 text-red-300'
                            }`}
                          >
                            {ITEMS_META[ing.id].name}: {have}/{ing.quantity}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      disabled={!canCraft}
                      onClick={() => craftRecipe(rec.id)}
                      className={`w-full py-1.5 rounded text-xs font-bold uppercase transition ${
                        canCraft
                          ? 'bg-amber-600 hover:bg-amber-500 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      {alreadyUnlocked ? 'Unlocked' : 'Craft'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
