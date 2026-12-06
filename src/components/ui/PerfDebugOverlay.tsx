import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';

/**
 * Development-only real-time performance diagnostic panel (never rendered in production builds).
 * Toggle expanded metrics with F3 or click the compact FPS pill.
 */
export const PerfDebugOverlay: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const [expanded, setExpanded] = useState(false);
  const [stats, setStats] = useState(() => ({ ...runtimeState.perf }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'F3') {
        e.preventDefault();
        setExpanded((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    const id = window.setInterval(() => {
      setStats({ ...runtimeState.perf });
    }, 500);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearInterval(id);
    };
  }, []);

  if (screen !== 'playing') return null;

  return (
    <div className="fixed bottom-2 left-1/2 -translate-x-1/2 z-40 pointer-events-auto">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-950/80 border border-zinc-700 text-[10px] font-mono text-emerald-300 hover:bg-zinc-900 shadow"
          title="Press F3 or click for full performance diagnostics"
        >
          <Activity className="w-3 h-3" />
          <span>{stats.fps} FPS</span>
          <span className="text-zinc-500">|</span>
          <span className="text-zinc-300">{stats.frameMs.toFixed(1)}ms</span>
        </button>
      ) : (
        <div
          onClick={() => setExpanded(false)}
          className="cursor-pointer bg-zinc-950/92 border border-zinc-700 rounded-lg px-3 py-2 text-[10px] font-mono text-zinc-200 shadow-2xl space-y-1 min-w-[240px]"
        >
          <div className="flex items-center justify-between text-emerald-400 font-bold border-b border-zinc-800 pb-1">
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3" /> PERF MONITOR [F3]
            </span>
            <span>
              {stats.fps} FPS (avg {stats.avgFps})
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-zinc-300">
            <span>Frame Time: {stats.frameMs.toFixed(1)} ms</span>
            <span>Active Zombies: {stats.activeZombies}</span>
            <span>Draw Calls: {stats.drawCalls}</span>
            <span>Triangles: {stats.triangles.toLocaleString()}</span>
            <span>Physics Bodies: {stats.physicsBodies}</span>
            <span>Scene Objects: {stats.activeObjects}</span>
            <span>Geo / Tex: {stats.geometries}/{stats.textures}</span>
            <span>Heap: {stats.heapMb !== null ? `${stats.heapMb} MB` : 'N/A'}</span>
          </div>
        </div>
      )}
    </div>
  );
};
