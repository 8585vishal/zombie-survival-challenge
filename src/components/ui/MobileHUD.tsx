import React, { useEffect, useState } from 'react';
import {
  Backpack,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Droplets,
  FastForward,
  Flashlight,
  Heart,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Navigation,
  Pause,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Sun,
  Target,
  Users,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { BOSS_DEFS, STORY_MISSIONS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { CompanionCommand, WeatherType } from '../../types/game';
import {
  isFullscreenActive,
  requestAppFullscreen,
  tryLockLandscape,
  useViewportMetrics,
} from '../../utils/deviceDetector';
import { LandscapePromptOverlay } from './LandscapePromptOverlay';
import { MobileControlsOverlay } from './MobileControlsOverlay';
import { TacticalMinimap } from './TacticalMinimap';

interface MobileHUDProps {
  interactPrompt: string | null;
  reticleNode: React.ReactNode;
}

function formatClock24(timeOfDay: number): string {
  const totalMinutes = Math.floor(((timeOfDay + 0.25) % 1) * 1440);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatWeatherShort(weather: WeatherType): string {
  switch (weather) {
    case 'clear':
      return 'Clear';
    case 'cloudy':
      return 'Cloudy';
    case 'light_rain':
      return 'Rainy';
    case 'heavy_rain':
      return 'Heavy Rain';
    case 'fog':
      return 'Foggy';
    case 'thunderstorm':
      return 'Storm';
  }
}

/**
 * Free Fire / BGMI / CODM-inspired Glassmorphism Landscape HUD:
 * - Upper-Left: Single Active Mission Objective card + dismissible mission checklist
 * - Top-Center: Compact Glass Survival Strip (HP, Stamina, Hunger, Thirst, Day, Weather, Shelter, Torch)
 *               + quick Bag, Fullscreen, Pause & expandable Sector/Squad panel
 * - Upper-Right: Compact Collapsible Glass Minimap with directional heading indicator
 * - Unobstructed central combat viewport + Bottom ergonomic touch controls
 */
export const MobileHUD: React.FC<MobileHUDProps> = ({ interactPrompt, reticleNode }) => {
  const screen = useGameStore((s) => s.screen);
  const hp = useGameStore((s) => s.hp);
  const maxHp = useGameStore((s) => s.maxHp);
  const stamina = useGameStore((s) => s.stamina);
  const maxStamina = useGameStore((s) => s.maxStamina);
  const hunger = useGameStore((s) => s.hunger);
  const thirst = useGameStore((s) => s.thirst);
  const level = useGameStore((s) => s.level);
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
  const survivors = useGameStore((s) => s.survivors);
  const companionCommand = useGameStore((s) => s.companionCommand);
  const playerPos = useGameStore((s) => s.playerPos);
  const damageFlashId = useGameStore((s) => s.damageFlashId);
  const bannerMessage = useGameStore((s) => s.bannerMessage);
  const radioMessage = useGameStore((s) => s.radioMessage);
  const cutscene = useGameStore((s) => s.cutscene);
  const hudScale = useGameStore((s) => s.hudScale);
  const hasEnteredLandscape = useGameStore((s) => s.hasEnteredLandscape);
  const portraitPromptDismissed = useGameStore((s) => s.portraitPromptDismissed);

  const setScreen = useGameStore((s) => s.setScreen);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const cycleWeather = useGameStore((s) => s.cycleWeather);
  const setCompanionCommand = useGameStore((s) => s.setCompanionCommand);
  const skipCutscene = useGameStore((s) => s.skipCutscene);
  const dismissRadio = useGameStore((s) => s.dismissRadio);
  const markEnteredLandscape = useGameStore((s) => s.markEnteredLandscape);
  const dismissPortraitPrompt = useGameStore((s) => s.dismissPortraitPrompt);
  const setPortraitGateActive = useGameStore((s) => s.setPortraitGateActive);

  const viewport = useViewportMetrics();
  const [mapExpanded, setMapExpanded] = useState(true);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [statusDrawerOpen, setStatusDrawerOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(isFullscreenActive());

  useEffect(() => {
    const onFsChange = () => setFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Automatically dismiss orientation screen when rotated to landscape & mark session state
  useEffect(() => {
    if (screen === 'playing' && !viewport.isPortrait) {
      markEnteredLandscape();
    }
  }, [screen, viewport.isPortrait, markEnteredLandscape]);

  const showRotatePrompt =
    screen === 'playing' &&
    viewport.isPortrait &&
    !hasEnteredLandscape &&
    !portraitPromptDismissed;

  // Pause Physics simulation cleanly while Rotate Device screen blocks gameplay
  useEffect(() => {
    setPortraitGateActive(showRotatePrompt);
    return () => setPortraitGateActive(false);
  }, [showRotatePrompt, setPortraitGateActive]);

  const handleToggleFullscreen = async () => {
    const next = await requestAppFullscreen();
    if (next) {
      void tryLockLandscape();
    }
    setFullscreen(next);
  };

  const isNight = Math.sin(timeOfDay * Math.PI * 2) < -0.12;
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

  const px = playerPos[0];
  const pz = playerPos[2];
  const missionDef = STORY_MISSIONS[currentMissionIndex];
  const objDist =
    mode === 'story' && missionDef?.markerPos
      ? Math.round(Math.hypot(missionDef.markerPos[0] - px, missionDef.markerPos[2] - pz))
      : null;

  const activeObjective =
    missionSteps.find((st) => st.progress < st.target) ??
    missionSteps[missionSteps.length - 1] ??
    null;
  const completedStepsCount = missionSteps.filter((st) => st.progress >= st.target).length;

  const activeCompanions = survivors.filter(
    (sv) => sv.state === 'following' || sv.state === 'downed'
  );
  const activeBoss = runtimeState.zombies.find(
    (z) => z.type === 'boss' && z.state !== 'dead' && Math.hypot(px - z.x, pz - z.z) < 55
  );

  // Survival thresholds — calm indicators when healthy, alert colors only when low
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (stamina / Math.max(1, maxStamina)) * 100));
  const hungerPct = Math.max(0, Math.min(100, hunger));
  const thirstPct = Math.max(0, Math.min(100, thirst));

  const hpLow = hpPct < 30;
  const stamLow = stamPct < 25;
  const hungerLow = hungerPct < 30;
  const thirstLow = thirstPct < 30;
  const torchLow = flashlightBattery < 20;
  const inShelter = currentZone === 'shelter';

  if (cutscene?.active) {
    return (
      <>
        {showRotatePrompt && <LandscapePromptOverlay onContinue={dismissPortraitPrompt} />}
        <div className="fixed inset-0 z-20 pointer-events-auto flex flex-col justify-between safe-area-pad">
          <div className="hud-glass px-3.5 py-2 flex items-center justify-between gap-2 rounded-xl">
            <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-red-400 truncate">
              {cutscene.title}
            </div>
            <button
              type="button"
              onClick={skipCutscene}
              className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-zinc-900/90 active:bg-zinc-800 border border-white/15 text-xs font-bold uppercase text-zinc-100 shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" /> Skip
            </button>
          </div>
          <div className="hud-glass px-4 py-2.5 text-center rounded-xl">
            <div className="font-display text-lg font-bold uppercase tracking-wider text-white">
              {cutscene.subtitle}
            </div>
            {radioMessage && (
              <div className="text-[11px] text-zinc-300 mt-0.5 line-clamp-2">
                <span className="text-amber-400 font-semibold">{radioMessage.speaker}:</span>{' '}
                {radioMessage.text}
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between safe-area-pad touch-play-surface">
      {showRotatePrompt && <LandscapePromptOverlay onContinue={dismissPortraitPrompt} />}

      {damageFlashId > 0 && (
        <div
          key={damageFlashId}
          className="fixed inset-0 pointer-events-none damage-vignette-flash"
          style={{ boxShadow: 'inset 0 0 80px 32px rgba(220,38,38,0.68)' }}
        />
      )}

      {/* Touch Controls Layer */}
      <MobileControlsOverlay interactPrompt={interactPrompt} />

      {/* TOP LANDSCAPE GLASS HUD BAR (LEFT: MISSIONS | CENTER: SURVIVAL + CONTROLS | RIGHT: MINIMAP) */}
      <div
        className="relative z-20 w-full grid grid-cols-[auto,minmax(0,1fr),auto] items-start gap-2 origin-top"
        style={{
          transform: hudScale !== 1 ? `scale(${hudScale})` : undefined,
        }}
      >
        {/* A. UPPER-LEFT: Compact Glass Mission Panel (1 Active Objective + Expandable Checklist) */}
        <div className="relative pointer-events-auto">
          <div className="hud-glass rounded-xl px-2.5 py-1.5 w-[154px] sm:w-[196px] space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 min-w-0">
                <Target className="w-3 h-3 text-red-400 shrink-0" />
                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-red-400 truncate">
                  {mode === 'story' ? 'Mission Objective' : 'Endless Mode'}
                </span>
              </div>
              {mode === 'story' && missionDef && (
                <button
                  type="button"
                  onClick={() => {
                    setMissionsOpen((v) => !v);
                    setStatusDrawerOpen(false);
                  }}
                  className="p-0.5 rounded bg-white/10 hover:bg-white/20 text-zinc-200 shrink-0"
                  aria-expanded={missionsOpen}
                  aria-label="Expand mission objectives"
                >
                  {missionsOpen ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>

            {mode === 'story' && activeObjective ? (
              <div key={activeObjective.id} className="animate-objective-in space-y-0.5">
                <div className="text-[11px] font-semibold text-zinc-100 leading-tight line-clamp-2">
                  {activeObjective.label}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-amber-300 font-bold">
                    Progress: {activeObjective.progress}/{activeObjective.target}
                  </span>
                  {objDist !== null && (
                    <span className="flex items-center gap-0.5 text-zinc-300">
                      <Navigation className="w-2.5 h-2.5 text-amber-400" />
                      {objDist}m
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-[11px] font-semibold text-amber-300">
                Wave {endlessWave} • Survive
              </div>
            )}
          </div>

          {/* Dismissible Expanded Mission Checklist (non-blocking) */}
          {missionsOpen && mode === 'story' && missionDef && (
            <div className="mt-1.5 hud-glass rounded-xl p-2.5 w-[235px] sm:w-[275px] max-h-[42dvh] overflow-y-auto space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <div className="min-w-0">
                  <div className="font-display text-xs font-bold uppercase text-red-400 truncate">
                    {missionDef.title} ({completedStepsCount}/{missionSteps.length})
                  </div>
                  <div className="text-[9px] text-zinc-400 truncate">{missionDef.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMissionsOpen(false)}
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 shrink-0"
                  aria-label="Close missions panel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1">
                {missionSteps.map((st) => {
                  const done = st.progress >= st.target;
                  return (
                    <div
                      key={st.id}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[10px] ${
                        done ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/5 text-zinc-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {done ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 text-zinc-500 shrink-0" />
                        )}
                        <span className={`truncate ${done ? 'line-through opacity-80' : ''}`}>
                          {st.label}
                        </span>
                      </span>
                      <span className="font-mono font-bold shrink-0">
                        {st.progress}/{st.target}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* C. TOP-CENTER: Compact Survival Info Strip + Bag / Fullscreen / Pause */}
        <div className="flex flex-col items-center gap-1 min-w-0 pointer-events-none">
          <div className="pointer-events-auto hud-glass rounded-xl px-2.5 py-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 max-w-full">
            {/* Compact HP + Stamina bars */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1" title={`Health ${Math.round(hp)}/${maxHp}`}>
                <Heart
                  className={`w-3 h-3 shrink-0 ${
                    hpLow ? 'text-red-400 animate-pulse' : 'text-emerald-400'
                  }`}
                />
                <div className="w-11 sm:w-14 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hpLow ? 'bg-red-500' : hpPct < 55 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className={`font-mono text-[9px] font-bold ${hpLow ? 'text-red-300' : 'text-zinc-200'}`}>
                  {Math.round(hp)}
                </span>
              </div>

              <div className="flex items-center gap-1" title={`Stamina ${Math.round(stamina)}`}>
                <Zap className={`w-3 h-3 shrink-0 ${stamLow ? 'text-amber-400' : 'text-sky-400'}`} />
                <div className="w-9 sm:w-11 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      stamLow ? 'bg-amber-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${stamPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Compact Hunger & Thirst */}
            <div className="flex items-center gap-2 text-[9px] font-mono">
              <span className={`flex items-center gap-0.5 ${hungerLow ? 'text-amber-300 font-bold' : 'text-zinc-300'}`}>
                <Utensils className="w-2.5 h-2.5 text-zinc-400" />
                {Math.round(hunger)}%
              </span>
              <span className={`flex items-center gap-0.5 ${thirstLow ? 'text-red-300 font-bold' : 'text-zinc-300'}`}>
                <Droplets className="w-2.5 h-2.5 text-cyan-400" />
                {Math.round(thirst)}%
              </span>
            </div>

            <span className="text-white/15 hidden sm:inline">|</span>

            {/* Day, Weather, Shelter & Torch Status */}
            <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-semibold">
              <span className="flex items-center gap-0.5 text-zinc-200 font-mono">
                {isNight ? <Moon className="w-2.5 h-2.5 text-sky-300" /> : <Sun className="w-2.5 h-2.5 text-amber-300" />}
                D{survivalDay}
              </span>

              <button
                type="button"
                onClick={cycleWeather}
                className="flex items-center gap-0.5 text-sky-300 active:scale-95"
                title="Cycle weather"
              >
                <WeatherIcon className="w-3 h-3" />
                <span className="hidden md:inline">{formatWeatherShort(weather)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusDrawerOpen((v) => !v);
                  setMissionsOpen(false);
                }}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border transition ${
                  statusDrawerOpen
                    ? 'bg-sky-500/30 border-sky-400/60 text-white'
                    : torchLow
                    ? 'bg-red-500/20 border-red-400/60 text-red-200'
                    : 'bg-white/5 border-white/10 text-zinc-200'
                }`}
                aria-expanded={statusDrawerOpen}
                aria-label="Toggle survival details and torch"
              >
                {inShelter ? (
                  <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                ) : (
                  <Shield className="w-2.5 h-2.5 text-zinc-400" />
                )}
                <Flashlight className={`w-2.5 h-2.5 ${flashlightOn ? 'text-amber-300' : 'text-zinc-400'}`} />
                <span className="font-mono">{Math.round(flashlightBattery)}%</span>
              </button>
            </div>
          </div>

          {/* Small Secondary Action Bar: Bag/Crafting, Fullscreen Toggle, Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScreen('inventory')}
              className="hud-glass-btn px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-semibold uppercase text-amber-300 active:scale-95 transition"
              aria-label="Open Inventory and Crafting"
            >
              <Backpack className="w-3 h-3" />
              <span>Bag</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void handleToggleFullscreen();
              }}
              className="hud-glass-btn px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-semibold uppercase text-zinc-200 active:scale-95 transition"
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {fullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setScreen('paused')}
              className="hud-glass-btn px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-semibold uppercase text-zinc-200 active:scale-95 transition"
              aria-label="Pause game"
            >
              <Pause className="w-3 h-3" />
            </button>
          </div>

          {/* Expandable Survival & Squad Drawer (Shelter, Torch Toggle, Squad, Clock, Kills) */}
          {statusDrawerOpen && (
            <div className="pointer-events-auto hud-glass rounded-xl p-2.5 w-[250px] sm:w-[280px] max-h-[40dvh] overflow-y-auto space-y-2 text-[11px]">
              <div className="flex items-center justify-between border-b border-white/10 pb-1">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-sky-300">
                  Survival Status • Lv.{level}
                </span>
                <button
                  type="button"
                  onClick={() => setStatusDrawerOpen(false)}
                  className="p-1 rounded bg-white/10 text-zinc-200"
                  aria-label="Close survival panel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-[9px] text-zinc-400 uppercase">Shelter</div>
                  <div className={`font-semibold uppercase truncate ${inShelter ? 'text-emerald-400' : 'text-zinc-200'}`}>
                    {inShelter ? 'Safe Zone' : currentZone}
                  </div>
                </div>
                <div className="px-2 py-1 rounded-lg bg-white/5 border border-white/10">
                  <div className="text-[9px] text-zinc-400 uppercase">Time / Kills</div>
                  <div className="font-mono text-zinc-200 flex items-center justify-between">
                    <span>{formatClock24(timeOfDay)}</span>
                    <span className="text-red-400 flex items-center gap-0.5">
                      <Skull className="w-2.5 h-2.5" /> {killsTotal}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-zinc-300">Torch Battery</span>
                    <span className={`font-mono font-bold ${torchLow ? 'text-red-400' : 'text-zinc-200'}`}>
                      {Math.round(flashlightBattery)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full ${torchLow ? 'bg-red-500' : 'bg-amber-400'}`}
                      style={{ width: `${Math.max(0, Math.min(100, flashlightBattery))}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleFlashlight}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border ${
                    flashlightOn
                      ? 'bg-amber-500 border-amber-300 text-zinc-950'
                      : 'bg-white/10 border-white/15 text-zinc-200'
                  }`}
                >
                  {flashlightOn ? 'On' : 'Off'}
                </button>
              </div>

              {activeCompanions.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-white/10">
                  <div className="flex justify-between text-[10px] font-bold uppercase text-emerald-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> Companions ({activeCompanions.length})
                    </span>
                    <span className="text-zinc-400">{companionCommand}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['follow', 'Follow'],
                        ['hold', 'Hold'],
                        ['attack', 'Attack'],
                        ['return', 'Safe'],
                      ] as [CompanionCommand, string][]
                    ).map(([cmd, label]) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => setCompanionCommand(cmd)}
                        className={`py-1 rounded text-[9px] font-bold uppercase border ${
                          companionCommand === cmd
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Boss Bar / Brief Radio / Notification Toast (Strictly compact above center) */}
          {activeBoss && !statusDrawerOpen && (
            <div className="w-full max-w-[230px] hud-glass border-red-500/50 rounded-lg px-2.5 py-1">
              <div className="flex justify-between text-[9px] font-bold uppercase text-red-400 mb-0.5">
                <span className="flex items-center gap-1 truncate">
                  <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
                  {activeBoss.bossName || BOSS_DEFS.brute.name}
                </span>
                <span className="font-mono text-zinc-200">
                  {Math.ceil(activeBoss.hp)}/{activeBoss.maxHp}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-amber-400"
                  style={{ width: `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {!statusDrawerOpen && radioMessage && (
            <button
              type="button"
              onClick={dismissRadio}
              className="pointer-events-auto max-w-[260px] hud-glass rounded-lg px-2.5 py-1 text-left text-[10px]"
            >
              <span className="inline-flex items-center gap-1 text-sky-400 font-bold uppercase mr-1">
                <Radio className="w-2.5 h-2.5 animate-pulse" /> {radioMessage.speaker}:
              </span>
              <span className="text-zinc-200">{radioMessage.text}</span>
            </button>
          )}

          {!statusDrawerOpen && bannerMessage && (
            <div className="max-w-[240px] px-2.5 py-0.5 rounded-full hud-glass border-red-400/50 text-[10px] font-medium text-white truncate">
              {bannerMessage}
            </div>
          )}
        </div>

        {/* B. UPPER-RIGHT: Compact Glass Minimap with Collapse/Expand */}
        <div className="flex flex-col items-end pointer-events-auto">
          <div className="hud-glass rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setMapExpanded((v) => !v)}
              className="w-full flex items-center justify-between gap-1.5 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-zinc-200 hover:bg-white/5"
              aria-expanded={mapExpanded}
              aria-label={mapExpanded ? 'Collapse minimap' : 'Expand minimap'}
            >
              <span className="flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 text-red-400" />
                <span>Radar</span>
              </span>
              {mapExpanded ? (
                <ChevronUp className="w-3 h-3 text-zinc-400" />
              ) : (
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              )}
            </button>
            {mapExpanded && (
              <div className="p-1 pt-0">
                <TacticalMinimap
                  className={
                    viewport.isShortLandscape
                      ? 'w-[68px] h-[68px]'
                      : 'w-[78px] h-[78px] sm:w-[90px] sm:h-[90px]'
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* UNOBSTRUCTED CENTER CROSSHAIR + INTERACT HINT */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center z-10">
        {reticleNode}
        {interactPrompt && (
          <div className="mt-10 px-3 py-1 rounded-full hud-glass border-amber-400/60 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
            {interactPrompt.replace('[E] ', '')}
          </div>
        )}
      </div>
    </div>
  );
};
