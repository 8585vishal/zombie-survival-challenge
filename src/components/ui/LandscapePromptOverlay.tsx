import React, { useEffect } from 'react';
import { Maximize2, Play, RotateCw, Smartphone } from 'lucide-react';
import { runtimeState } from '../../store/runtimeState';
import { requestEnterLandscapeFullscreen } from '../../utils/deviceDetector';

interface LandscapePromptOverlayProps {
  onContinue: () => void;
}

/**
 * Mobile pre-gameplay portrait notification prompting landscape orientation
 * with optional Fullscreen + Screen Orientation lock and auto-transition.
 */
export const LandscapePromptOverlay: React.FC<LandscapePromptOverlayProps> = ({
  onContinue,
}) => {
  useEffect(() => {
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    runtimeState.touchFire = false;
    runtimeState.touchJump = false;
    runtimeState.touchSprint = false;
    runtimeState.aiming = false;
  }, []);

  const handleFullscreenAndContinue = async () => {
    await requestEnterLandscapeFullscreen();
    onContinue();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-5 bg-zinc-950/94 backdrop-blur-lg pointer-events-auto safe-area-pad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-device-title"
    >
      <div className="w-full max-w-sm rounded-2xl hud-glass p-6 text-center space-y-5">
        {/* Animated Phone Rotation + Landscape Layout Graphic */}
        <div className="flex items-center justify-center gap-5 py-1">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div className="relative flex items-center justify-center animate-phone-rotate">
              <div className="w-10 h-16 rounded-lg border-2 border-red-400 bg-zinc-950/90 shadow-lg flex flex-col items-center justify-between p-1">
                <div className="w-3 h-0.5 rounded-full bg-zinc-600" />
                <Smartphone className="w-4 h-4 text-red-400" />
                <div className="w-2 h-2 rounded-full border border-zinc-600" />
              </div>
            </div>
            <RotateCw className="absolute right-0 bottom-0 w-5 h-5 text-amber-400" />
          </div>

          <div className="text-zinc-500 font-bold text-lg">&rarr;</div>

          {/* Target Landscape Schematic Graphic */}
          <div className="w-28 h-16 rounded-lg border-2 border-emerald-400/80 bg-zinc-950/90 p-1.5 flex flex-col justify-between">
            <div className="flex justify-between gap-1">
              <div className="w-6 h-2 rounded-sm bg-red-500/70" />
              <div className="w-9 h-2 rounded-sm bg-zinc-600/80" />
              <div className="w-4 h-4 rounded-sm bg-emerald-500/50 border border-emerald-400/60" />
            </div>
            <div className="text-[7px] font-mono uppercase tracking-wider text-emerald-300/90">
              LANDSCAPE
            </div>
            <div className="flex justify-between items-end">
              <div className="w-4 h-4 rounded-full border border-zinc-400/70 bg-zinc-800/70" />
              <div className="flex gap-1 items-end">
                <div className="w-2.5 h-2.5 rounded-full border border-zinc-400/70" />
                <div className="w-4 h-4 rounded-full bg-red-500/85" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <h2
            id="rotate-device-title"
            className="font-display text-2xl font-bold uppercase tracking-wider text-white"
          >
            ROTATE YOUR DEVICE
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Turn your phone horizontally for the best Zombie Survival Challenge experience.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              void handleFullscreenAndContinue();
            }}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white font-display text-base font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Enter Fullscreen &amp; Continue</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 active:scale-[0.98] border border-white/15 text-zinc-200 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Continue Anyway</span>
          </button>
        </div>

        <p className="text-[11px] text-zinc-500">
          Automatically continues when landscape orientation is detected.
        </p>
      </div>
    </div>
  );
};
