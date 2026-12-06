import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, Skull } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { DEVELOPER_CREDITS } from '../../data/developerConfig';
import {
  getAsphaltMaps,
  getBloodDecalTexture,
  getConcreteMaps,
  getGroundTerrainMaps,
  getRustedMetalMaps,
} from '../../graphics/pbrTextures';
import { checkWebGLSupport } from '../../utils/webglDetector';

interface LoadingScreenProps {
  onReady: () => void;
}

/**
 * Verifies WebGL hardware support and pre-warms procedural PBR texture maps,
 * navigation grids, and synthesized audio before showing the Main Menu.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onReady }) => {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('Initializing engine...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const runPreload = useCallback(() => {
    let cancelled = false;
    setErrorMsg(null);
    setProgress(8);
    setStatus('Checking WebGL 3D capabilities...');

    const steps: { pct: number; label: string; task: () => void }[] = [
      {
        pct: 24,
        label: 'Validating WebGL context...',
        task: () => {
          const res = checkWebGLSupport();
          if (!res.supported) {
            throw new Error(res.reason || 'WebGL graphics context unavailable.');
          }
        },
      },
      {
        pct: 48,
        label: 'Generating PBR terrain & asphalt maps...',
        task: () => {
          getGroundTerrainMaps();
          getAsphaltMaps(2, 18);
          getAsphaltMaps(14, 2);
        },
      },
      {
        pct: 72,
        label: 'Generating architectural concrete, rust & decals...',
        task: () => {
          getConcreteMaps('#3f3f46', 3, 3);
          getRustedMetalMaps('#713f12');
          getBloodDecalTexture();
        },
      },
      {
        pct: 90,
        label: 'Preparing tactical audio engine & navigation mesh...',
        task: () => {
          soundEngine.init();
        },
      },
      {
        pct: 100,
        label: 'Quarantine Sector 09 ready.',
        task: () => {},
      },
    ];

    let idx = 0;
    const runNext = () => {
      if (cancelled) return;
      const step = steps[idx];
      if (!step) {
        onReady();
        return;
      }
      try {
        setStatus(step.label);
        step.task();
        setProgress(step.pct);
        idx += 1;
        window.setTimeout(runNext, 90);
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Asset initialization failed. Please check graphics drivers or browser settings.';
        setErrorMsg(msg);
      }
    };

    const startTimer = window.setTimeout(runNext, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
    };
  }, [onReady]);

  useEffect(() => {
    const cleanup = runPreload();
    return cleanup;
  }, [runPreload, attempt]);

  return (
    <div className="fixed inset-0 w-full h-full z-50 overflow-y-auto overflow-x-hidden flex flex-col items-center p-4 sm:p-6 bg-zinc-950 text-zinc-100 safe-area-pad">
      <div className="w-full max-w-md my-auto space-y-4 sm:space-y-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/75 border border-red-800/70 text-red-300 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em]">
          <Skull className="w-3.5 h-3.5 text-red-500" />
          Outbreak Protocol
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-wider text-white leading-none">
          ZOMBIE <span className="text-red-500">SURVIVAL</span>
          <br />
          CHALLENGE
        </h1>

        {errorMsg ? (
          <div className="bg-red-950/50 border border-red-700/80 rounded-xl p-5 space-y-4 text-left">
            <div className="flex items-center gap-2 text-red-300 font-bold text-sm uppercase">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
              Engine Initialization Failed
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{errorMsg}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setAttempt((a) => a + 1)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold uppercase text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Loading
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold uppercase text-zinc-200"
              >
                Reload Page
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="w-full h-2.5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
              <span className="flex items-center gap-1.5 truncate">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {status}
              </span>
              <span className="text-zinc-200 font-bold ml-3">{progress}%</span>
            </div>
          </div>
        )}

        <div className="pt-4 text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Developed by {DEVELOPER_CREDITS.developerName}
        </div>
      </div>
    </div>
  );
};
