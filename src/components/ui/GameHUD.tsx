import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  ClipboardList,
  Pause,
  Skull,
  Sun,
  Moon,
  Flashlight,
  CloudRain,
  CloudLightning,
  Cloud,
  CloudFog,
  Navigation,
  Radio,
  ShieldAlert,
  FastForward,
  Users,
  Smartphone,
} from 'lucide-react';
import {
  ATTACHMENTS_META,
  BOSS_DEFS,
  MAP_BUILDINGS,
  STORY_MISSIONS,
  WEAPONS,
  WORLD_HALF_SIZE,
} from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { getEffectiveWeaponStats } from '../../store/weaponUtils';
import { CompanionCommand, WeaponId } from '../../types/game';
import { MobileControlsOverlay } from './MobileControlsOverlay';

function formatClock24(timeOfDay: number): string {
  // 0.0 = 06:00 dawn, 0.25 = 12:00 noon, 0.5 = 18:00 dusk, 0.75 = 00:00 midnight
  const totalMinutes = Math.floor(((timeOfDay + 0.25) % 1) * 1440);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const GameHUD: React.FC = () => {
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const stamina = useGameStore((s) => s.stamina);
  const maxStamina = useGameStore((s) => s.maxStamina);
  const hunger = useGameStore((s) => s.hunger);
  const thirst = useGameStore((s) => s.thirst);
  const level = useGameStore((s) => s.level);
  const xp = useGameStore((s) => s.xp);
  const skillPoints = useGameStore((s) => s.skillPoints);
  const currentZone = useGameStore((s) => s.currentZone);
  const survivalDay = useGameStore((s) => s.survivalDay);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const flashlightBattery = useGameStore((s) => s.flashlightBattery);
  const killsTotal = useGameStore((s) => s.killsTotal);
  const mode = useGameStore((s) => s.mode);
  const endlessWave = useGameStore((s) => s.endlessWave);
  const currentMissionIndex = useGameStore((s) => s.currentMissionIndex);
  const missionSteps = useGameStore((s) => s.missionSteps);
  const unlockedWeapons = useGameStore((s) => s.unlockedWeapons);
  const equippedWeapon = useGameStore((s) => s.equippedWeapon);
  const magAmmo = useGameStore((s) => s.magAmmo);
  const weaponLevels = useGameStore((s) => s.weaponLevels);
  const weaponDurability = useGameStore((s) => s.weaponDurability);
  const weaponAttachments = useGameStore((s) => s.weaponAttachments);
  const reloadingUntil = useGameStore((s) => s.reloadingUntil);
  const lootNodes = useGameStore((s) => s.lootNodes);
  const survivors = useGameStore((s) => s.survivors);
  const doors = useGameStore((s) => s.doors);
  const companionCommand = useGameStore((s) => s.companionCommand);
  const vehicleRepaired = useGameStore((s) => s.vehicleRepaired);
  const playerPos = useGameStore((s) => s.playerPos);
  const damageFlashId = useGameStore((s) => s.damageFlashId);
  const bannerMessage = useGameStore((s) => s.bannerMessage);
  const radioMessage = useGameStore((s) => s.radioMessage);
  const cutscene = useGameStore((s) => s.cutscene);
  const mobileControls = useGameStore((s) => s.mobileControls);

  const setScreen = useGameStore((s) => s.setScreen);
  const switchWeapon = useGameStore((s) => s.switchWeapon);
  const getItemCount = useGameStore((s) => s.getItemCount);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const cycleWeather = useGameStore((s) => s.cycleWeather);
  const setCompanionCommand = useGameStore((s) => s.setCompanionCommand);
  const skipCutscene = useGameStore((s) => s.skipCutscene);
  const dismissRadio = useGameStore((s) => s.dismissRadio);

  const minimapRef = useRef<HTMLCanvasElement>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(
    typeof window !== 'undefined' && window.innerHeight > window.innerWidth
  );

  useEffect(() => {
    const onResize = () => setIsPortraitMobile(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const weaponCfg = WEAPONS[equippedWeapon];
  const equippedAtts = weaponAttachments[equippedWeapon] ?? [];
  const effStats = getEffectiveWeaponStats(
    equippedWeapon,
    weaponLevels[equippedWeapon],
    weaponDurability[equippedWeapon],
    equippedAtts
  );
  const reserveAmmo = weaponCfg.ammoType ? getItemCount(weaponCfg.ammoType) : 0;
  const isReloading = reloadingUntil > performance.now();
  const durability = Math.round(weaponDurability[equippedWeapon] ?? 100);

  const px = playerPos[0];
  const pz = playerPos[2];
  const nearLoot = lootNodes.find((n) => !n.collected && Math.hypot(px - n.x, pz - n.z) < 4.2);
  const nearDowned = survivors.find((sv) => sv.state === 'downed' && Math.hypot(px - sv.x, pz - sv.z) < 4.2);
  const nearSurvivor = survivors.find((sv) => sv.state === 'trapped' && Math.hypot(px - sv.x, pz - sv.z) < 4.5);
  const nearDoor = doors.find((d) => !d.broken && Math.hypot(px - d.x, pz - d.z) < 4.2);
  const nearEscape = !vehicleRepaired && Math.hypot(px - 40, pz - 48) < 6.2;

  const interactPrompt = nearEscape
    ? '[E] Repair Escape Chopper (2 Fuel)'
    : nearDowned
    ? `[E] Revive ${nearDowned.name}`
    : nearSurvivor
    ? `[E] Rescue ${nearSurvivor.name}`
    : nearDoor
    ? `[E] ${nearDoor.isOpen ? 'Close' : 'Open'} ${nearDoor.label}`
    : nearLoot
    ? `[E] Collect ${nearLoot.label}`
    : null;

  const activeCompanions = survivors.filter((sv) => sv.state === 'following' || sv.state === 'downed');
  const activeBoss = runtimeState.zombies.find(
    (z) => z.type === 'boss' && z.state !== 'dead' && Math.hypot(px - z.x, pz - z.z) < 55
  );

  const missionDef = STORY_MISSIONS[currentMissionIndex];
  const objDist =
    mode === 'story' && missionDef?.markerPos
      ? Math.round(Math.hypot(missionDef.markerPos[0] - px, missionDef.markerPos[2] - pz))
      : null;

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const scale = size / (WORLD_HALF_SIZE * 2);
    const toMap = (wx: number, wz: number): [number, number] => [
      size / 2 + wx * scale,
      size / 2 + wz * scale,
    ];

    ctx.fillStyle = '#07090d';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1;
    for (let g = 24; g < size; g += 24) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }

    ctx.fillStyle = '#27272a';
    const [rx] = toMap(-7, 0);
    ctx.fillRect(rx, 0, 14 * scale, size);
    const [, rz1] = toMap(0, -20.5);
    ctx.fillRect(0, rz1, size, 13 * scale);

    ctx.fillStyle = '#52525b';
    for (const b of MAP_BUILDINGS) {
      const [bx, bz] = toMap(b.x - b.width / 2, b.z - b.depth / 2);
      ctx.fillRect(bx, bz, b.width * scale, b.depth * scale);
    }

    const [sx, sz] = toMap(0, 0);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sz, 9 * scale, 0, Math.PI * 2);
    ctx.stroke();

    if (mode === 'story' && missionDef?.markerPos) {
      const [ox, oz] = toMap(missionDef.markerPos[0], missionDef.markerPos[2]);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ox, oz, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#f59e0b';
    for (const l of lootNodes) {
      if (l.collected) continue;
      const [lx, lz] = toMap(l.x, l.z);
      ctx.fillRect(lx - 1.8, lz - 1.8, 3.6, 3.6);
    }

    // Companions (cyan)
    for (const sv of survivors) {
      if (sv.state === 'rescued') continue;
      const [svx, svz] = toMap(sv.x, sv.z);
      ctx.fillStyle = sv.state === 'trapped' ? '#fbbf24' : '#38bdf8';
      ctx.fillRect(svx - 2, svz - 2, 4, 4);
    }

    const [ex, ez] = toMap(40, 48);
    ctx.fillStyle = vehicleRepaired ? '#10b981' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(ex, ez, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    for (const z of runtimeState.zombies) {
      if (z.state === 'dead') continue;
      const [zx, zz] = toMap(z.x, z.z);
      ctx.beginPath();
      ctx.arc(zx, zz, z.type === 'boss' ? 4.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const [mx, mz] = toMap(playerPos[0], playerPos[2]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx, mz, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }, [playerPos, lootNodes, survivors, vehicleRepaired, mode, missionDef]);

  const isNight = timeOfDay > 0.55 || timeOfDay < 0.08;
  const WeatherIcon =
    weather === 'thunderstorm'
      ? CloudLightning
      : weather === 'light_rain' || weather === 'heavy_rain'
      ? CloudRain
      : weather === 'fog'
      ? CloudFog
      : weather === 'cloudy'
      ? Cloud
      : Sun;

  // Render Widescreen Skippable Cutscene Overlay
  if (cutscene?.active) {
    return (
      <div className="fixed inset-0 z-20 pointer-events-auto flex flex-col justify-between">
        <div className="h-16 bg-zinc-950/95 border-b border-zinc-800 px-6 flex items-center justify-between">
          <div className="text-xs font-mono tracking-[0.25em] uppercase text-red-400">
            {cutscene.title}
          </div>
          <button
            onClick={skipCutscene}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold uppercase text-zinc-200"
          >
            <FastForward className="w-3.5 h-3.5" /> Skip [Enter]
          </button>
        </div>
        <div className="h-20 bg-zinc-950/95 border-t border-zinc-800 px-8 flex items-center justify-center text-center">
          <div>
            <div className="font-display text-2xl font-bold uppercase tracking-wider text-white">
              {cutscene.subtitle}
            </div>
            {radioMessage && (
              <div className="text-xs text-zinc-300 mt-0.5">
                <span className="text-amber-400 font-semibold">{radioMessage.speaker}:</span> {radioMessage.text}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4 md:p-5 safe-area-pad touch-play-surface">
      {damageFlashId > 0 && (
        <div
          key={damageFlashId}
          className="fixed inset-0 pointer-events-none damage-vignette-flash"
          style={{ boxShadow: 'inset 0 0 120px 50px rgba(220,38,38,0.75)' }}
        />
      )}

      {mobileControls && <MobileControlsOverlay interactPrompt={interactPrompt} />}

      {/* Portrait Mobile Orientation Advisory Pill */}
      {mobileControls && isPortraitMobile && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-amber-950/90 border border-amber-500/70 text-[10px] font-bold uppercase text-amber-300 flex items-center gap-1.5 shadow-lg">
          <Smartphone className="w-3 h-3" /> Rotate to Landscape for Best Controls
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Vitals */}
        <div className="w-44 sm:w-64 bg-zinc-950/80 border border-zinc-800/90 rounded-lg p-2.5 sm:p-3 backdrop-blur-md shadow-xl space-y-1.5 sm:space-y-2 pointer-events-auto">
          <div className="flex items-center justify-between text-xs border-b border-zinc-800/80 pb-1.5">
            <span className="font-display font-bold uppercase tracking-wider text-zinc-100">
              Lv.{level} Survivor
            </span>
            <span className="text-[11px] text-zinc-400">
              XP {xp}/{level * 180}{' '}
              {skillPoints > 0 && <span className="text-amber-400 font-bold">({skillPoints} SP)</span>}
            </span>
          </div>

          <StatBar label="HEALTH" value={hp} max={maxHp} color="bg-gradient-to-r from-red-700 to-red-500" />
          <StatBar label="STAMINA" value={stamina} max={maxStamina} color="bg-gradient-to-r from-amber-600 to-amber-400" />
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <StatBar label="HUNGER" value={hunger} max={100} color="bg-orange-500" compact />
            <StatBar label="THIRST" value={thirst} max={100} color="bg-sky-400" compact />
          </div>
        </div>

        {/* Top-Center: 24h Clock + Weather + Flashlight Battery + Boss Bar + Mission */}
        <div className="hidden md:flex flex-col items-center gap-2 max-w-xl pointer-events-auto">
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-zinc-950/85 border border-zinc-800 backdrop-blur-md text-xs font-semibold uppercase tracking-wider shadow-lg">
            <span className="flex items-center gap-1.5 text-amber-300 font-mono">
              {isNight ? <Moon className="w-3.5 h-3.5 text-sky-300" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
              Day {survivalDay} • {formatClock24(timeOfDay)}
            </span>
            <span className="text-zinc-600">|</span>
            <button
              onClick={cycleWeather}
              title="Click to cycle weather"
              className="flex items-center gap-1.5 text-sky-300 hover:text-white transition"
            >
              <WeatherIcon className="w-3.5 h-3.5" />
              <span className="capitalize">{weather.replace('_', ' ')}</span>
            </button>
            <span className="text-zinc-600">|</span>
            <span className="text-zinc-300">{currentZone}</span>
            <span className="text-zinc-600">|</span>
            <button
              onClick={toggleFlashlight}
              className={`flex items-center gap-1 transition font-mono ${
                flashlightOn
                  ? 'text-amber-300'
                  : flashlightBattery < 20
                  ? 'text-red-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Flashlight className="w-3.5 h-3.5" />
              <span>{Math.round(flashlightBattery)}%</span>
            </button>
          </div>

          {/* Dedicated Boss Encounter Bar */}
          {activeBoss && (
            <div className="w-full max-w-md bg-zinc-950/90 border border-red-600/80 rounded-lg px-4 py-2 shadow-2xl">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-red-400 mb-1">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  {activeBoss.bossName || BOSS_DEFS.brute.name}
                </span>
                <span className="font-mono text-zinc-200">
                  {Math.ceil(activeBoss.hp)} / {activeBoss.maxHp}
                  {activeBoss.telegraphTimer > 0 && (
                    <span className="ml-2 text-amber-300 animate-pulse">TELEGRAPH!</span>
                  )}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-100"
                  style={{ width: `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {mode === 'story' && missionDef ? (
            <div className="w-full bg-zinc-950/80 border border-red-900/50 rounded-lg px-4 py-2.5 backdrop-blur-md shadow-xl">
              <div className="flex items-center justify-between gap-4">
                <div className="font-display text-sm font-bold uppercase tracking-wider text-red-400">
                  {missionDef.title}
                </div>
                {objDist !== null && (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-amber-400">
                    <Navigation className="w-3 h-3" /> {objDist}m
                  </span>
                )}
              </div>
              <div className="space-y-1 mt-1">
                {missionSteps.map((st) => {
                  const done = st.progress >= st.target;
                  return (
                    <div
                      key={st.id}
                      className={`flex items-center justify-between text-xs ${
                        done ? 'text-emerald-400 line-through' : 'text-zinc-200'
                      }`}
                    >
                      <span>{st.label}</span>
                      <span className="font-mono font-semibold ml-3">
                        {st.progress}/{st.target}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-zinc-950/80 border border-amber-700/50 rounded-lg px-4 py-2 text-xs text-amber-300 font-semibold uppercase tracking-wider shadow-xl">
              Endless Survival • Wave {endlessWave}
            </div>
          )}

          {/* Live Story Radio Dialogue Transmission */}
          {radioMessage && (
            <div
              onClick={dismissRadio}
              className="w-full bg-zinc-950/90 border border-sky-700/60 rounded-lg px-3.5 py-2 text-xs shadow-xl cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sky-400 font-bold uppercase tracking-wider text-[10px]">
                <Radio className="w-3 h-3 animate-pulse" /> {radioMessage.speaker}
              </div>
              <div className="text-zinc-200 mt-0.5 leading-snug">{radioMessage.text}</div>
            </div>
          )}

          {bannerMessage && (
            <div className="px-4 py-1.5 rounded bg-red-950/90 border border-red-500/70 text-xs font-medium text-white shadow-lg">
              {bannerMessage}
            </div>
          )}
        </div>

        {/* Top-Right: Tactical Radar + Kill Counter + Mobile Ammo/Pause Quick Bar */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="bg-zinc-950/85 border border-zinc-800 rounded-lg p-1 sm:p-1.5 shadow-2xl backdrop-blur-md">
            <canvas
              ref={minimapRef}
              width={148}
              height={148}
              className="rounded block w-24 h-24 sm:w-32 sm:h-32 md:w-[148px] md:h-[148px]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {mobileControls && (
              <>
                <span className="px-2 py-1 rounded bg-zinc-950/85 border border-zinc-800 text-[11px] font-display font-bold text-red-400">
                  {weaponCfg.isMelee ? '∞' : `${magAmmo[equippedWeapon]}/${reserveAmmo}`}
                </span>
                <button
                  onClick={() => setScreen('paused')}
                  className="p-1.5 rounded bg-zinc-950/85 border border-zinc-800 text-zinc-200"
                  aria-label="Pause"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-950/85 border border-zinc-800 text-[11px] sm:text-xs font-semibold backdrop-blur-md">
              <Skull className="w-3.5 h-3.5 text-red-500" />
              <span>{killsTotal}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER CROSSHAIR + HITMARKER + RELOAD BAR + INTERACT */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center">
        <TacticalReticle reloadTotalMs={effStats.reloadTime * 1000} reloadingUntil={reloadingUntil} />
        {interactPrompt && (
          <div className="mt-12 px-4 py-1.5 rounded bg-zinc-950/90 border border-amber-500/80 text-amber-300 text-xs font-bold uppercase tracking-wider shadow-lg">
            {interactPrompt}
          </div>
        )}
      </div>

      {/* BOTTOM BAR (Hidden on Touch Mode so Joystick & Action Pads have clean corner space) */}
      {!mobileControls && (
        <div className="flex items-end justify-between gap-4">
          {/* Bottom-Left: Companion Squad Commands + Quick Menus */}
          <div className="flex flex-col gap-2.5 pointer-events-auto">
            {activeCompanions.length > 0 && (
              <div className="bg-zinc-950/85 border border-emerald-800/60 rounded-lg p-2 backdrop-blur-md space-y-1.5 max-w-xs">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" /> Companions ({activeCompanions.length})
                  </span>
                  <span className="text-zinc-400">{companionCommand.toUpperCase()}</span>
                </div>
                <div className="flex gap-1">
                  {(
                    [
                      ['follow', '[F1] Follow'],
                      ['hold', '[F2] Hold'],
                      ['attack', '[F3] Attack'],
                      ['return', '[F4] Safe'],
                    ] as [CompanionCommand, string][]
                  ).map(([cmd, label]) => (
                    <button
                      key={cmd}
                      onClick={() => setCompanionCommand(cmd)}
                      className={`px-2 py-1 rounded text-[10px] font-bold uppercase border transition ${
                        companionCommand === cmd
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setScreen('inventory')}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-800 text-xs font-semibold uppercase tracking-wider backdrop-blur-md"
              >
                <Backpack className="w-3.5 h-3.5 text-amber-400" /> [I] Inventory
              </button>
              <button
                onClick={() => setScreen('missions')}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-800 text-xs font-semibold uppercase tracking-wider backdrop-blur-md"
              >
                <ClipboardList className="w-3.5 h-3.5 text-red-400" /> [M] Missions
              </button>
              <button
                onClick={toggleFlashlight}
                className={`flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-semibold uppercase tracking-wider backdrop-blur-md ${
                  flashlightOn
                    ? 'bg-amber-950/85 border-amber-600/70 text-amber-300'
                    : 'bg-zinc-950/85 hover:bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" /> [F]
              </button>
              <button
                onClick={() => setScreen('paused')}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-800 text-xs font-semibold uppercase tracking-wider backdrop-blur-md"
              >
                <Pause className="w-3.5 h-3.5 text-zinc-400" /> [Esc]
              </button>
            </div>
          </div>

          {/* Bottom-Right: Weapon Loadout, Attachments, Durability & Ammo */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto">
            <div className="bg-zinc-950/85 border border-zinc-800 rounded-lg px-4 py-2.5 backdrop-blur-md shadow-2xl min-w-[275px]">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-display text-lg font-bold uppercase text-white leading-none flex items-center gap-2">
                    <span>{weaponCfg.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] font-mono text-amber-300">
                      {weaponCfg.fireMode.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-2">
                    {isReloading ? (
                      <span className="text-amber-400 font-semibold animate-pulse">Reloading magazine...</span>
                    ) : (
                      <span>[LMB] Fire • [RMB] Aim • [Q] Shoulder • [R] Reload</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {!weaponCfg.isMelee && (
                      <span className={`text-[10px] font-mono ${durability < 35 ? 'text-red-400' : 'text-zinc-500'}`}>
                        Cond: {durability}%
                      </span>
                    )}
                    {equippedAtts.map((a) => (
                      <span
                        key={a}
                        className="text-[9px] px-1.5 py-0.5 rounded bg-sky-950/80 border border-sky-800/70 text-sky-300 uppercase"
                      >
                        {ATTACHMENTS_META[a].slot}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="font-display text-2xl font-bold text-red-400 text-right">
                  {weaponCfg.isMelee ? '∞' : `${magAmmo[equippedWeapon]}/${effStats.magSize}`}
                  {!weaponCfg.isMelee && (
                    <div className="text-[11px] font-mono text-zinc-400 font-normal">Res: {reserveAmmo}</div>
                  )}
                </div>
              </div>

              <div className="flex gap-1.5 mt-2 pt-2 border-t border-zinc-800">
                {(['knife', 'pistol', 'shotgun', 'rifle', 'sniper'] as WeaponId[]).map((wId) => {
                  const owned = unlockedWeapons.includes(wId);
                  const active = equippedWeapon === wId;
                  return (
                    <button
                      key={wId}
                      disabled={!owned}
                      onClick={() => switchWeapon(wId)}
                      title={WEAPONS[wId].name}
                      className={`flex-1 py-1.5 px-1.5 rounded text-[10px] font-bold uppercase border transition flex items-center justify-center gap-1 ${
                        active
                          ? 'bg-red-600 border-red-400 text-white shadow shadow-red-900/40'
                          : owned
                          ? 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-700 cursor-not-allowed'
                      }`}
                    >
                      <span>[{WEAPONS[wId].slotKey}]</span>
                      <span className="hidden sm:inline">{wId.slice(0, 3).toUpperCase()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatBar: React.FC<{ label: string; value: number; max: number; color: string; compact?: boolean }> = ({
  label,
  value,
  max,
  color,
  compact,
}) => {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="flex justify-between text-[10px] font-semibold text-zinc-300 mb-0.5">
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className={`w-full ${compact ? 'h-1.5' : 'h-2'} rounded-full bg-zinc-800 overflow-hidden`}>
        <div className={`h-full ${color} transition-all duration-150`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const TacticalReticle: React.FC<{ reloadTotalMs: number; reloadingUntil: number }> = ({
  reloadTotalMs,
  reloadingUntil,
}) => {
  const topRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const reloadFillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const now = performance.now();
      const spreadPx = Math.round(
        (runtimeState.aiming ? 4 : 9) +
          runtimeState.recoilSpread * 210 +
          Math.min(8, runtimeState.playerSpeed * 0.65)
      );
      if (topRef.current) topRef.current.style.transform = `translateY(-${spreadPx}px)`;
      if (botRef.current) botRef.current.style.transform = `translateY(${spreadPx}px)`;
      if (leftRef.current) leftRef.current.style.transform = `translateX(-${spreadPx}px)`;
      if (rightRef.current) rightRef.current.style.transform = `translateX(${spreadPx}px)`;

      if (hitRef.current) {
        const hitAge = now - runtimeState.lastHitTime;
        const active = hitAge >= 0 && hitAge < 190;
        hitRef.current.style.opacity = active ? String(1 - hitAge / 190) : '0';
        hitRef.current.style.color = runtimeState.lastHitCrit ? '#facc15' : '#ef4444';
      }

      if (reloadFillRef.current && reloadingUntil > now && reloadTotalMs > 0) {
        const pct = Math.max(0, Math.min(100, 100 - ((reloadingUntil - now) / reloadTotalMs) * 100));
        reloadFillRef.current.style.width = `${pct}%`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reloadingUntil, reloadTotalMs]);

  const reloading = reloadingUntil > performance.now();

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div className="relative w-12 h-12 flex items-center justify-center">
        <div className="w-1 h-1 rounded-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.9)]" />
        <div ref={topRef} className="absolute w-0.5 h-2 bg-white/90 rounded-full shadow" />
        <div ref={botRef} className="absolute w-0.5 h-2 bg-white/90 rounded-full shadow" />
        <div ref={leftRef} className="absolute h-0.5 w-2 bg-white/90 rounded-full shadow" />
        <div ref={rightRef} className="absolute h-0.5 w-2 bg-white/90 rounded-full shadow" />
        <div
          ref={hitRef}
          style={{ opacity: 0 }}
          className="absolute inset-0 flex items-center justify-center font-bold text-lg select-none"
        >
          <span className="rotate-45 inline-block w-4 h-0.5 bg-current absolute" />
          <span className="-rotate-45 inline-block w-4 h-0.5 bg-current absolute" />
        </div>
      </div>

      {reloading && (
        <div className="mt-1 w-20 h-1 bg-zinc-900/90 border border-zinc-700 rounded-full overflow-hidden">
          <div ref={reloadFillRef} className="h-full bg-amber-400" style={{ width: '0%' }} />
        </div>
      )}
    </div>
  );
};
