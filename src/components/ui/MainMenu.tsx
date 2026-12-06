import React, { useState } from 'react';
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
import { requestAppFullscreen, requestEnterLandscapeFullscreen } from '../../utils/deviceDetector';

export const MainMenu: React.FC = () => {
  const hasSave = useGameStore((s) => s.hasSave);
  const mobileControls = useGameStore((s) => s.mobileControls);
  const setScreen = useGameStore((s) => s.setScreen);
  const setMode = useGameStore((s) => s.setMode);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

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
    <div className="fixed inset-0 z-10 overflow-y-auto bg-gradient-to-r from-zinc-950/92 via-zinc-950/72 to-zinc-950/35 pointer-events-auto safe-area-pad">
      <div className="min-h-full flex flex-col justify-between p-4 sm:p-8 md:p-12 gap-6">
        {/* Top Status Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[10px] sm:text-xs uppercase tracking-[0.2em] text-red-400 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
            <span className="truncate">Quarantine Sector 09 // Outbreak Protocol</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-zinc-400 tracking-wider uppercase hidden lg:block">
              Cross-Platform 3D Survival • {mobileControls ? 'Touch Ready' : 'Desktop PBR'}
            </span>
            <button
              onClick={onToggleFullscreen}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase min-h-[38px]"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          </div>
        </div>

        {/* Main Title & Responsive Action Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center my-auto">
          <div className="md:col-span-7 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-red-950/80 border border-red-800/60 text-red-300 text-[11px] font-semibold tracking-widest uppercase">
              <Skull className="w-3.5 h-3.5 text-red-500" />
              Biohazard Containment Breach
            </div>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white leading-none drop-shadow-[0_4px_24px_rgba(220,38,38,0.45)]">
              ZOMBIE <span className="text-red-500">SURVIVAL</span>
              <br />
              CHALLENGE
            </h1>
            <p className="text-zinc-300 text-xs sm:text-sm md:text-base max-w-lg leading-relaxed">
              Scavenge the abandoned city, customize weapons, command rescued companions, survive dynamic storms and night hordes, defeat three bosses, and extract before containment collapses.
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col gap-2.5 w-full max-w-sm md:ml-auto">
            <button
              onClick={() => click(() => { setMode('story'); setScreen('character'); })}
              className="flex items-center justify-between px-5 min-h-[50px] py-3 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white font-display text-lg sm:text-xl font-bold tracking-wider uppercase shadow-lg shadow-red-900/50 transition-all md:hover:translate-x-1"
            >
              <span className="flex items-center gap-3">
                <Play className="w-5 h-5 fill-current" />
                New Game
              </span>
              <span className="text-xs font-sans font-normal opacity-85">6 Missions</span>
            </button>

            <button
              disabled={!hasSave}
              onClick={() =>
                click(() => {
                  if (mobileControls) {
                    void requestEnterLandscapeFullscreen();
                  }
                  continueSavedGame();
                })
              }
              className={`flex items-center justify-between px-5 min-h-[46px] py-2.5 rounded-lg border font-display text-base sm:text-lg font-bold tracking-wider uppercase transition-all ${
                hasSave
                  ? 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-700 text-zinc-100 md:hover:translate-x-1'
                  : 'bg-zinc-900/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-3">
                <RotateCcw className="w-4 h-4" />
                Continue Game
              </span>
              <span className="text-xs font-sans font-normal">{hasSave ? 'Local Save' : 'No Save'}</span>
            </button>

            <button
              onClick={() => click(() => setScreen('missions'))}
              className="flex items-center justify-between px-5 min-h-[46px] py-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-display text-base sm:text-lg font-bold tracking-wider uppercase transition-all md:hover:translate-x-1"
            >
              <span className="flex items-center gap-3">
                <ClipboardList className="w-4 h-4 text-sky-400" />
                Story Missions
              </span>
              <span className="text-xs font-sans font-normal text-zinc-400">Briefing</span>
            </button>

            <button
              onClick={() => click(() => { setMode('endless'); setScreen('character'); })}
              className="flex items-center justify-between px-5 min-h-[46px] py-2.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-amber-800/50 text-amber-300 font-display text-base sm:text-lg font-bold tracking-wider uppercase transition-all md:hover:translate-x-1"
            >
              <span className="flex items-center gap-3">
                <Flame className="w-4 h-4 text-amber-400" />
                Endless Survival
              </span>
              <span className="text-xs font-sans font-normal opacity-80">Waves</span>
            </button>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => click(() => setScreen('settings'))}
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition"
              >
                <Settings className="w-3.5 h-3.5" /> Settings
              </button>
              <button
                onClick={() => click(() => setScreen('howto'))}
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition"
              >
                <BookOpen className="w-3.5 h-3.5" /> Controls
              </button>
              <button
                onClick={() => click(() => setScreen('credits'))}
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-2 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition"
              >
                <Award className="w-3.5 h-3.5" /> Credits
              </button>
            </div>
          </div>
        </div>

        {/* Footer Controls Summary + Subtle Credit */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs text-zinc-400 border-t border-zinc-900/70 pt-3">
          <div className="flex flex-wrap gap-4">
            {mobileControls ? (
              <>
                <span>Left Pad: Move</span>
                <span>Right Swipe: Camera</span>
                <span>Fire / Aim / Jump / Reload Touch Pads</span>
              </>
            ) : (
              <>
                <span>[WASD] Move</span>
                <span>[LMB / RMB] Shoot & Aim</span>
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
