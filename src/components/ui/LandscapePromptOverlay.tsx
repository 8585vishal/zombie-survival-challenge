import React, { useEffect } from 'react';
import { RotateCw, Smartphone } from 'lucide-react';
import { runtimeState } from '../../store/runtimeState';
import { tryLockLandscape } from '../../utils/deviceDetector';

interface LandscapePromptOverlayProps {
  onContinueAnyway: () => void;
}

/**
 * Full-screen mobile portrait orientation prompt shown on entering gameplay
 * until the player rotates to landscape mode or chooses "Continue Anyway".
 */
export const LandscapePromptOverlay: React.FC<LandscapePromptOverlayProps> = ({
  onContinueAnyway,
}) => {
  // Ensure held touch movement/fire state cannot get stuck while overlay is visible
  useEffect(() => {
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
    runtimeState.touchFire = false;
    runtimeState.touchJump = false;
    runtimeState.touchSprint = false;
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-5 bg-zinc-950/92 backdrop-blur-md pointer-events-auto safe-area-pad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-device-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-zinc-900/95 border border-zinc-700/80 p-6 text-center shadow-2xl space-y-5">
        {/* Visual animated phone rotation illustration */}
        <div className="relative mx-auto w-28 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-red-600/10 blur-xl pointer-events-none" />
          <div className="relative flex items-center justify-center animate-phone-rotate">
            <div className="w-12 h-20 rounded-xl border-2 border-red-400 bg-zinc-950 shadow-[0_0_24px_rgba(239,68,68,0.28)] flex flex-col items-center justify-between p-1.5">
              <div className="w-4 h-0.5 rounded-full bg-zinc-600" />
              <Smartphone className="w-5 h-5 text-red-400/90" />
              <div className="w-2.5 h-2.5 rounded-full border border-zinc-600" />
            </div>
          </div>
          <RotateCw className="absolute -right-1 bottom-2 w-6 h-6 text-amber-400 drop-shadow" />
        </div>

        <div className="space-y-2">
          <h2
            id="rotate-device-title"
            className="font-display text-2xl font-bold uppercase tracking-wider text-white"
          >
            Rotate Your Device
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            For the best survival experience, please rotate your phone to landscape mode.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              void tryLockLandscape();
            }}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white font-display text-base font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 transition"
          >
            Switch to Landscape
          </button>
          <button
            type="button"
            onClick={onContinueAnyway}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] border border-zinc-700 text-zinc-200 text-xs font-semibold uppercase tracking-wider transition"
          >
            Continue Anyway
          </button>
        </div>

        <p className="text-[11px] text-zinc-500">
          This prompt closes automatically when rotated to landscape.
        </p>
      </div>
    </div>
  );
};
