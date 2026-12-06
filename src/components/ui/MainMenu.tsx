import React, { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  Settings,
  BookOpen,
  Award,
  Skull,
  Flame,
  ClipboardList,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { DEVELOPER_CREDITS } from '../../data/developerConfig';
import { useGameStore } from '../../store/useGameStore';
import {
  isFullscreenActive,
  requestAppFullscreen,
  requestEnterLandscapeFullscreen,
  useViewportMetrics,
} from '../../utils/deviceDetector';

export const MainMenu: React.FC = () => {
  const hasSave = useGameStore((s) => s.hasSave);
  const mobileControls = useGameStore((s) => s.mobileControls);
  const setScreen = useGameStore((s) => s.setScreen);
  const setMode = useGameStore((s) => s.setMode);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const [isFullscreen, setIsFullscreen] = useState(isFullscreenActive());
  const viewport = useViewportMetrics();

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const isLandscapeCompact = !viewport.isPortrait && viewport.height < 520;
  const useSideBySide = !viewport.isPortrait && viewport.width >= 560;

  const click = (fn: () => void) => {
    soundEngine.play('uiClick');
    fn();
  };

  const onToggleFullscreen = async () => {
    soundEngine.play('uiClick');
    const fs = await requestAppFullscreen();
    setIsFullscreen(fs);
  };

  return (
    <div className="fixed inset-0 w-full h-full z-10 overflow-y-auto overflow-x-hidden bg-gradient-to-r from-zinc-950/92 via-zinc-950/72 to-zinc-950/35 pointer-events-auto safe-area-pad">
      <div
        className={`min-h-full w-full max-w-6xl mx-auto flex flex-col justify-between ${
          isLandscapeCompact ? 'px-3 py-2 gap-2' : 'px-3 py-3 sm:px-6 sm:py-6 lg:px-10 lg:py-10 gap-4 sm:gap-6'
        }`}
      >
        {/* Top Status Bar */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] text-red-400 font-semibold min-w-0">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
            <span className="truncate">Quarantine Sector 09 // Outbreak Protocol</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-zinc-400 tracking-wider uppercase hidden lg:block">
              Cross-Platform 3D Survival • {mobileControls ? 'Touch Ready' : 'Desktop PBR'}
            </span>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] sm:text-xs font-semibold uppercase min-h-[36px]"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        {/* Main Title & Responsive Action Layout (centered on mobile portrait, compact side-by-side in landscape) */}
        <div
          className={`w-full my-auto items-center ${
            useSideBySide
              ? `grid grid-cols-12 ${isLandscapeCompact ? 'gap-4' : 'gap-6 lg:gap-8'}`
              : 'flex flex-col text-center gap-5'
          }`}
        >
          <div
            className={`${
              useSideBySide
                ? 'col-span-6 lg:col-span-7 text-left space-y-2 sm:space-y-3'
                : 'w-full flex flex-col items-center text-center space-y-2.5'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-950/80 border border-red-800/60 text-red-300 text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase">
              <Skull className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span>Biohazard Containment Breach</span>
            </div>

            <h1
              className={`font-display font-bold tracking-tight text-white leading-none drop-shadow-[0_4px_24px_rgba(220,38,38,0.45)] ${
                isLandscapeCompact
                  ? 'text-3xl sm:text-4xl'
                  : 'text-4xl sm:text-5xl lg:text-7xl'
              }`}
            >
              ZOMBIE <span className="text-red-500">SURVIVAL</span>
              <br />
              CHALLENGE
            </h1>

            <p
              className={`text-zinc-300 leading-relaxed max-w-lg ${
                isLandscapeCompact
                  ? 'text-[11px] line-clamp-2'
                  : 'text-xs sm:text-sm md:text-base'
              }`}
            >
              Scavenge the abandoned city, customize weapons, command rescued companions, survive dynamic storms and night hordes, defeat three bosses, and extract before containment collapses.
            </p>
          </div>

          <div
            className={`flex flex-col w-full ${
              isLandscapeCompact ? 'gap-1.5' : 'gap-2 sm:gap-2.5'
            } ${
              useSideBySide
                ? 'col-span-6 lg:col-span-5 max-w-sm ml-auto'
                : 'max-w-xs sm:max-w-sm mx-auto'
            }`}
          >
            <button
              type="button"
              onClick={() => click(() => { setMode('story'); setScreen('character'); })}
              className={`flex items-center justify-between px-4 sm:px-5 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white font-display font-bold tracking-wider uppercase shadow-lg shadow-red-900/50 transition-all lg:hover:translate-x-1 ${
                isLandscapeCompact ? 'min-h-[40px] py-1.5 text-base' : 'min-h-[46px] sm:min-h-[50px] py-2.5 sm:py-3 text-lg sm:text-xl'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current shrink-0" />
                <span>New Game</span>
              </span>
              <span className="text-[11px] sm:text-xs font-sans font-normal opacity-85">6 Missions</span>
            </button>

            <button
              type="button"
              disabled={!hasSave}
              onClick={() =>
                click(() => {
                  if (mobileControls) {
                    void requestEnterLandscapeFullscreen();
                  }
                  continueSavedGame();
                })
              }
              className={`flex items-center justify-between px-4 sm:px-5 rounded-lg border font-display font-bold tracking-wider uppercase transition-all ${
                isLandscapeCompact ? 'min-h-[38px] py-1.5 text-sm sm:text-base' : 'min-h-[44px] py-2 sm:py-2.5 text-base sm:text-lg'
              } ${
                hasSave
                  ? 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700 text-zinc-100 lg:hover:translate-x-1'
                  : 'bg-zinc-900/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Continue Game</span>
              </span>
              <span className="text-[11px] sm:text-xs font-sans font-normal">{hasSave ? 'Local Save' : 'No Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => click(() => setScreen('missions'))}
              className={`flex items-center justify-between px-4 sm:px-5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-display font-bold tracking-wider uppercase transition-all lg:hover:translate-x-1 ${
                isLandscapeCompact ? 'min-h-[38px] py-1.5 text-sm sm:text-base' : 'min-h-[44px] py-2 sm:py-2.5 text-base sm:text-lg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Story Missions</span>
              </span>
              <span className="text-[11px] sm:text-xs font-sans font-normal text-zinc-400">Briefing</span>
            </button>

            <button
              type="button"
              onClick={() => click(() => { setMode('endless'); setScreen('character'); })}
              className={`flex items-center justify-between px-4 sm:px-5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-amber-800/50 text-amber-300 font-display font-bold tracking-wider uppercase transition-all lg:hover:translate-x-1 ${
                isLandscapeCompact ? 'min-h-[38px] py-1.5 text-sm sm:text-base' : 'min-h-[44px] py-2 sm:py-2.5 text-base sm:text-lg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Endless Survival</span>
              </span>
              <span className="text-[11px] sm:text-xs font-sans font-normal opacity-80">Waves</span>
            </button>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => click(() => setScreen('settings'))}
                className={`flex items-center justify-center gap-1 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition ${
                  isLandscapeCompact ? 'min-h-[36px] py-1' : 'min-h-[42px] py-2'
                }`}
              >
                <Settings className="w-3.5 h-3.5 shrink-0" /> <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => click(() => setScreen('howto'))}
                className={`flex items-center justify-center gap-1 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition ${
                  isLandscapeCompact ? 'min-h-[36px] py-1' : 'min-h-[42px] py-2'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" /> <span>Controls</span>
              </button>
              <button
                type="button"
                onClick={() => click(() => setScreen('credits'))}
                className={`flex items-center justify-center gap-1 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition ${
                  isLandscapeCompact ? 'min-h-[36px] py-1' : 'min-h-[42px] py-2'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" /> <span>Credits</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Controls Summary + Subtle Credit */}
        <div
          className={`flex flex-wrap items-center gap-2 text-[10px] sm:text-xs text-zinc-400 border-t border-zinc-900/70 pt-2 ${
            useSideBySide ? 'justify-between' : 'justify-center text-center'
          }`}
        >
          <div className={`flex flex-wrap gap-x-3 gap-y-1 ${useSideBySide ? '' : 'justify-center'}`}>
            {mobileControls ? (
              <>
                <span>Left Joystick: Move</span>
                <span>Right Swipe: Camera</span>
                <span>Touch Combat Cluster</span>
              </>
            ) : (
              <>
                <span>[WASD] Move</span>
                <span>[LMB / RMB] Shoot &amp; Aim</span>
                <span>[Q] Shoulder</span>
                <span>[F] Flashlight</span>
                <span>[I] Inventory</span>
              </>
            )}
          </div>
          <div className="text-zinc-500">
            By <span className="text-zinc-300 font-medium">{DEVELOPER_CREDITS.developerName}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
