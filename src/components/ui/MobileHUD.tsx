import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Droplets,
  FastForward,
  Flashlight,
  Heart,
  MapPin,
  Moon,
  Navigation,
  Pause,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Sun,
  Users,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { BOSS_DEFS, STORY_MISSIONS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { CompanionCommand, WeatherType } from '../../types/game';
import { useViewportMetrics } from '../../utils/deviceDetector';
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
 * Dedicated responsive landscape HUD for mobile & tablet touch devices:
 * - Top-left: collapsible compact tactical minimap
 * - Top-center: mission title, day/level, weather, active objective + collapsible Missions & Shelter/Torch panels
 * - Top-right: compact HP/Stamina/Hunger/Thirst status (warning accents only when low) + Pause
 * - Unobstructed center gameplay viewport + Bottom touch controls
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

  const viewport = useViewportMetrics();
  const [mapExpanded, setMapExpanded] = useState(true);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [statusDrawerOpen, setStatusDrawerOpen] = useState(false);

  // Automatically dismiss orientation prompt when rotated to landscape and remember it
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

  const px = playerPos[0];
  const pz = playerPos[2];
  const missionDef = STORY_MISSIONS[currentMissionIndex];
  const objDist =
    mode === 'story' && missionDef?.markerPos
      ? Math.round(Math.hypot(missionDef.markerPos[0] - px, missionDef.markerPos[2] - pz))
      : null;

  const activeObjective = missionSteps.find((st) => st.progress < st.target) ?? missionSteps[0] ?? null;
  const completedStepsCount = missionSteps.filter((st) => st.progress >= st.target).length;

  const activeCompanions = survivors.filter(
    (sv) => sv.state === 'following' || sv.state === 'downed'
  );
  const activeBoss = runtimeState.zombies.find(
    (z) => z.type === 'boss' && z.state !== 'dead' && Math.hypot(px - z.x, pz - z.z) < 55
  );

  // Survival stat thresholds (warning colors shown ONLY when low)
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
        {showRotatePrompt && <LandscapePromptOverlay onContinueAnyway={dismissPortraitPrompt} />}
        <div className="fixed inset-0 z-20 pointer-events-auto flex flex-col justify-between safe-area-pad">
          <div className="bg-zinc-950/90 border-b border-zinc-800 px-3 py-2 flex items-center justify-between gap-2 rounded-lg">
            <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-red-400 truncate">
              {cutscene.title}
            </div>
            <button
              onClick={skipCutscene}
              className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-zinc-900 active:bg-zinc-800 border border-zinc-700 text-xs font-bold uppercase text-zinc-100 shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" /> Skip
            </button>
          </div>
          <div className="bg-zinc-950/90 border-t border-zinc-800 px-4 py-2.5 text-center rounded-lg">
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
      {showRotatePrompt && <LandscapePromptOverlay onContinueAnyway={dismissPortraitPrompt} />}

      {damageFlashId > 0 && (
        <div
          key={damageFlashId}
          className="fixed inset-0 pointer-events-none damage-vignette-flash"
          style={{ boxShadow: 'inset 0 0 90px 36px rgba(220,38,38,0.72)' }}
        />
      )}

      {/* Touch Controls Layer (z-15) */}
      <MobileControlsOverlay interactPrompt={interactPrompt} />

      {/* ORGANIZED TOP LANDSCAPE HUD GRID (z-20) — zero overlap with center aiming view */}
      <div className="relative z-20 w-full grid grid-cols-[auto,minmax(0,1fr),auto] items-start gap-2">
        {/* A. TOP-LEFT: Compact Collapsible Minimap */}
        <div className="flex flex-col items-start gap-1 pointer-events-auto">
          <div className="bg-zinc-950/75 border border-zinc-800/85 rounded-lg backdrop-blur-md shadow-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setMapExpanded((v) => !v)}
              className="w-full flex items-center justify-between gap-1.5 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-200 hover:bg-zinc-900/70"
              aria-expanded={mapExpanded}
              aria-label={mapExpanded ? 'Collapse minimap' : 'Expand minimap'}
            >
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-red-400 shrink-0" />
                <span>Map</span>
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
                      ? 'w-[70px] h-[70px]'
                      : 'w-[82px] h-[82px] sm:w-[96px] sm:h-[96px]'
                  }
                />
              </div>
            )}
          </div>
        </div>

        {/* B. TOP-CENTER: Mission Name, Day/Level, Weather, Active Objective & Collapsible Drawers */}
        <div className="flex flex-col items-center gap-1 min-w-0 pointer-events-none">
          {/* Primary Compact Header Strip */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-2.5 py-1 rounded-full bg-zinc-950/80 border border-zinc-800/85 backdrop-blur-md text-[10px] font-semibold uppercase tracking-wide shadow-lg max-w-full">
            <span className="font-display font-bold text-[11px] text-red-400 truncate max-w-[115px] sm:max-w-[170px]">
              {mode === 'story' && missionDef ? missionDef.title : `Endless W${endlessWave}`}
            </span>
            <span className="text-zinc-700">|</span>
            <span className="flex items-center gap-1 text-zinc-200 font-mono shrink-0">
              {isNight ? (
                <Moon className="w-3 h-3 text-sky-300" />
              ) : (
                <Sun className="w-3 h-3 text-amber-400" />
              )}
              <span>D{survivalDay}</span>
              <span className="text-zinc-500">•</span>
              <span className="text-emerald-300">Lv.{level}</span>
            </span>
            <span className="text-zinc-700">|</span>
            <button
              type="button"
              onClick={cycleWeather}
              className="flex items-center gap-1 text-sky-300 active:scale-95 shrink-0"
              aria-label="Cycle weather"
            >
              <WeatherIcon className="w-3 h-3 shrink-0" />
              <span>{formatWeatherShort(weather)}</span>
            </button>
          </div>

          {/* Secondary Action Strip: Current Objective Only + Missions Button + Shelter/Torch Info Button */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 max-w-full">
            {mode === 'story' && activeObjective && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-950/78 border border-zinc-800/80 backdrop-blur-md text-[10px] text-zinc-200 shadow max-w-[235px] sm:max-w-[300px]">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                <span className="truncate font-medium">{activeObjective.label}</span>
                <span className="font-mono font-bold text-amber-300 shrink-0">
                  {activeObjective.progress}/{activeObjective.target}
                </span>
                {objDist !== null && (
                  <span className="flex items-center gap-0.5 font-mono text-zinc-400 shrink-0">
                    <Navigation className="w-2.5 h-2.5 text-amber-400" />
                    {objDist}m
                  </span>
                )}
              </div>
            )}

            {/* Toggle Compact Mission Objectives Panel (does NOT pause gameplay) */}
            {mode === 'story' && missionDef && (
              <button
                type="button"
                onClick={() => {
                  setMissionsOpen((v) => !v);
                  setStatusDrawerOpen(false);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition active:scale-95 ${
                  missionsOpen
                    ? 'bg-red-600 border-red-400 text-white'
                    : 'bg-zinc-950/80 border-zinc-700/80 text-zinc-200'
                }`}
                aria-expanded={missionsOpen}
              >
                <ClipboardList className="w-3 h-3 text-red-400" />
                <span>
                  Missions ({completedStepsCount}/{missionSteps.length})
                </span>
              </button>
            )}

            {/* Toggle Secondary Shelter & Torch Drawer */}
            <button
              type="button"
              onClick={() => {
                setStatusDrawerOpen((v) => !v);
                setMissionsOpen(false);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition active:scale-95 ${
                statusDrawerOpen
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : torchLow
                  ? 'bg-red-950/85 border-red-600/80 text-red-200'
                  : 'bg-zinc-950/80 border-zinc-700/80 text-zinc-200'
              }`}
              aria-expanded={statusDrawerOpen}
              aria-label="Shelter and torch information"
            >
              {inShelter ? (
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
              ) : (
                <Shield className="w-3 h-3 text-zinc-400" />
              )}
              <span className="truncate max-w-[56px]">{inShelter ? 'Shelter' : currentZone}</span>
              <span className="text-zinc-600">•</span>
              <Flashlight className={`w-3 h-3 ${flashlightOn ? 'text-amber-300' : 'text-zinc-400'}`} />
              <span className="font-mono">{Math.round(flashlightBattery)}%</span>
            </button>
          </div>

          {/* Dedicated Boss Encounter Bar (Compact when active) */}
          {activeBoss && (
            <div className="w-full max-w-[260px] bg-zinc-950/90 border border-red-600/80 rounded-lg px-2.5 py-1 shadow-xl">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-red-400 mb-0.5">
                <span className="flex items-center gap-1 truncate">
                  <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0" />
                  {activeBoss.bossName || BOSS_DEFS.brute.name}
                </span>
                <span className="font-mono text-zinc-200 shrink-0">
                  {Math.ceil(activeBoss.hp)}/{activeBoss.maxHp}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-100"
                  style={{ width: `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Collapsible Compact Mission Objectives Panel (Non-Blocking Gameplay) */}
          {missionsOpen && mode === 'story' && missionDef && (
            <div className="pointer-events-auto w-[265px] sm:w-[320px] max-h-[42dvh] overflow-y-auto bg-zinc-950/92 border border-zinc-700/90 rounded-xl p-2.5 shadow-2xl backdrop-blur-md space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-1.5">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold uppercase text-red-400 truncate">
                    {missionDef.title}
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">{missionDef.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMissionsOpen(false)}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 shrink-0"
                  aria-label="Close mission panel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                {missionSteps.map((st) => {
                  const done = st.progress >= st.target;
                  return (
                    <div
                      key={st.id}
                      className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[11px] ${
                        done
                          ? 'bg-emerald-950/35 border-emerald-800/50 text-emerald-300'
                          : 'bg-zinc-900/75 border-zinc-800 text-zinc-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        )}
                        <span className={`truncate ${done ? 'line-through opacity-85' : ''}`}>
                          {st.label}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-[10px] shrink-0">
                        {st.progress}/{st.target}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible Shelter, Torch & Squad Secondary Information Drawer */}
          {statusDrawerOpen && (
            <div className="pointer-events-auto w-[250px] sm:w-[285px] max-h-[42dvh] overflow-y-auto bg-zinc-950/92 border border-zinc-700/90 rounded-xl p-2.5 shadow-2xl backdrop-blur-md space-y-2 text-[11px]">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-sky-300">
                  Sector & Gear Status
                </span>
                <button
                  type="button"
                  onClick={() => setStatusDrawerOpen(false)}
                  className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                  aria-label="Close sector info"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="px-2 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
                  <div className="text-[9px] uppercase text-zinc-400">Location</div>
                  <div
                    className={`font-semibold uppercase flex items-center gap-1 truncate ${
                      inShelter ? 'text-emerald-400' : 'text-zinc-200'
                    }`}
                  >
                    {inShelter ? (
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                    ) : (
                      <Shield className="w-3 h-3 shrink-0 text-zinc-400" />
                    )}
                    <span className="truncate">{inShelter ? 'Shelter (Safe)' : currentZone}</span>
                  </div>
                </div>

                <div className="px-2 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800">
                  <div className="text-[9px] uppercase text-zinc-400">Time & Kills</div>
                  <div className="font-mono font-semibold text-zinc-200 flex items-center justify-between">
                    <span>{formatClock24(timeOfDay)}</span>
                    <span className="flex items-center gap-0.5 text-red-400">
                      <Skull className="w-3 h-3" /> {killsTotal}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-2 py-1.5 rounded-lg bg-zinc-900/80 border border-zinc-800 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-zinc-300 font-semibold flex items-center gap-1">
                      <Flashlight className="w-3 h-3 text-amber-400" /> Torch Battery
                    </span>
                    <span className={`font-mono font-bold ${torchLow ? 'text-red-400' : 'text-zinc-200'}`}>
                      {Math.round(flashlightBattery)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-800 mt-1 overflow-hidden">
                    <div
                      className={`h-full transition-all ${torchLow ? 'bg-red-500' : 'bg-amber-400'}`}
                      style={{ width: `${Math.max(0, Math.min(100, flashlightBattery))}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleFlashlight}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase border shrink-0 ${
                    flashlightOn
                      ? 'bg-amber-500 border-amber-300 text-zinc-950'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-200'
                  }`}
                >
                  {flashlightOn ? 'On' : 'Off'}
                </button>
              </div>

              {activeCompanions.length > 0 && (
                <div className="pt-1 border-t border-zinc-800 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> Squad ({activeCompanions.length})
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
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300'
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

          {/* Slim Non-Obstructive Radio & Banner Toasts (always above center crosshair) */}
          {!missionsOpen && !statusDrawerOpen && radioMessage && (
            <button
              type="button"
              onClick={dismissRadio}
              className="pointer-events-auto max-w-[270px] sm:max-w-xs bg-zinc-950/88 border border-sky-700/60 rounded-lg px-2.5 py-1 text-left text-[10px] shadow-lg"
            >
              <span className="inline-flex items-center gap-1 text-sky-400 font-bold uppercase mr-1.5">
                <Radio className="w-2.5 h-2.5 animate-pulse" /> {radioMessage.speaker}:
              </span>
              <span className="text-zinc-200">{radioMessage.text}</span>
            </button>
          )}

          {!missionsOpen && !statusDrawerOpen && bannerMessage && (
            <div className="max-w-[260px] px-2.5 py-1 rounded-full bg-red-950/88 border border-red-500/70 text-[10px] font-medium text-white shadow text-center truncate">
              {bannerMessage}
            </div>
          )}
        </div>

        {/* C. TOP-RIGHT: Compact Survival Status + Accessible Pause */}
        <div className="flex items-start gap-1.5 pointer-events-auto">
          <div className="w-[126px] sm:w-[148px] bg-zinc-950/80 border border-zinc-800/85 rounded-lg px-2 py-1.5 backdrop-blur-md shadow-xl space-y-1">
            {/* HP Bar */}
            <CompactVitalBar
              icon={<Heart className={`w-3 h-3 shrink-0 ${hpLow ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`} />}
              value={Math.round(hp)}
              pct={hpPct}
              barClass={
                hpLow
                  ? 'bg-red-500 animate-pulse'
                  : hpPct < 55
                  ? 'bg-amber-400'
                  : 'bg-emerald-500'
              }
              low={hpLow}
            />
            {/* Stamina Bar */}
            <CompactVitalBar
              icon={<Zap className={`w-3 h-3 shrink-0 ${stamLow ? 'text-amber-400' : 'text-sky-400'}`} />}
              value={Math.round(stamina)}
              pct={stamPct}
              barClass={stamLow ? 'bg-amber-500' : 'bg-sky-400'}
              low={stamLow}
            />
            {/* Hunger & Thirst Sub-Row */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px] font-mono">
                  <Utensils className={`w-2.5 h-2.5 ${hungerLow ? 'text-amber-400 animate-pulse' : 'text-zinc-400'}`} />
                  <span className={hungerLow ? 'text-amber-300 font-bold' : 'text-zinc-300'}>
                    {Math.round(hunger)}%
                  </span>
                </div>
                <div className="w-full h-1 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full ${hungerLow ? 'bg-amber-500' : 'bg-zinc-300'}`}
                    style={{ width: `${hungerPct}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px] font-mono">
                  <Droplets className={`w-2.5 h-2.5 ${thirstLow ? 'text-red-400 animate-pulse' : 'text-cyan-400'}`} />
                  <span className={thirstLow ? 'text-red-300 font-bold' : 'text-zinc-300'}>
                    {Math.round(thirst)}%
                  </span>
                </div>
                <div className="w-full h-1 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full ${thirstLow ? 'bg-red-500' : 'bg-cyan-400'}`}
                    style={{ width: `${thirstPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setScreen('paused')}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-zinc-950/85 hover:bg-zinc-900 active:scale-95 border border-zinc-700/85 text-zinc-100 flex items-center justify-center backdrop-blur-md shadow-lg"
            aria-label="Pause game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* UNOBSTRUCTED CENTER CROSSHAIR + INTERACT PROMPT */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center z-10">
        {reticleNode}
        {interactPrompt && (
          <div className="mt-10 px-3 py-1 rounded-full bg-zinc-950/88 border border-amber-500/80 text-amber-300 text-[10px] font-bold uppercase tracking-wider shadow-lg">
            {interactPrompt.replace('[E] ', '')}
          </div>
        )}
      </div>
    </div>
  );
};

const CompactVitalBar: React.FC<{
  icon: React.ReactNode;
  value: number;
  pct: number;
  barClass: string;
  low: boolean;
}> = ({ icon, value, pct, barClass, low }) => (
  <div className="flex items-center gap-1.5">
    {icon}
    <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
      <div className={`h-full transition-all duration-150 ${barClass}`} style={{ width: `${pct}%` }} />
    </div>
    <span className={`w-6 text-right font-mono text-[9px] font-bold ${low ? 'text-red-300' : 'text-zinc-300'}`}>
      {value}
    </span>
  </div>
);
