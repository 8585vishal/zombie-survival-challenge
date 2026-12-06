import React from 'react';
import { ArrowLeft, Shield, Heart, Wrench, Play } from 'lucide-react';
import { CHARACTERS } from '../../data/gameData';
import { soundEngine } from '../../audio/soundEngine';
import { useGameStore } from '../../store/useGameStore';
import { CharacterId } from '../../types/game';
import { requestEnterLandscapeFullscreen } from '../../utils/deviceDetector';

export const CharacterSelect: React.FC = () => {
  const mode = useGameStore((s) => s.mode);
  const characterId = useGameStore((s) => s.characterId);
  const setMode = useGameStore((s) => s.setMode);
  const setCharacter = useGameStore((s) => s.setCharacter);
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const mobileControls = useGameStore((s) => s.mobileControls);

  const chars = Object.values(CHARACTERS);

  const iconFor = (id: CharacterId) => {
    if (id === 'ranger') return <Shield className="w-6 h-6 text-red-400" />;
    if (id === 'medic') return <Heart className="w-6 h-6 text-emerald-400" />;
    return <Wrench className="w-6 h-6 text-amber-400" />;
  };

  return (
    <div className="fixed inset-0 w-full h-full z-20 flex justify-center p-3 sm:p-6 bg-zinc-950/85 backdrop-blur-md pointer-events-auto overflow-y-auto overflow-x-hidden safe-area-pad">
      <div className="w-full max-w-4xl my-auto bg-zinc-900/95 border border-zinc-800 rounded-xl p-4 sm:p-6 md:p-8 shadow-2xl space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-wider text-white">
              Select Survivor & Mode
            </h2>
            <p className="text-sm text-zinc-400">
              Choose your specialist load-out before entering the quarantine city.
            </p>
          </div>
          <button
            onClick={() => { soundEngine.play('uiClick'); setScreen('menu'); }}
            className="flex items-center gap-2 px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-xs uppercase font-semibold text-zinc-300"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => { soundEngine.play('uiClick'); setMode('story'); }}
            className={`p-3.5 rounded-lg border text-left transition ${
              mode === 'story'
                ? 'bg-red-950/60 border-red-600 text-white'
                : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div className="font-display text-lg font-bold uppercase">Story Mode (5 Missions)</div>
            <div className="text-xs opacity-80">Scavenge, clear Mercy Hospital, rescue survivors & escape.</div>
          </button>
          <button
            onClick={() => { soundEngine.play('uiClick'); setMode('endless'); }}
            className={`p-3.5 rounded-lg border text-left transition ${
              mode === 'endless'
                ? 'bg-amber-950/50 border-amber-500 text-white'
                : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div className="font-display text-lg font-bold uppercase">Endless Survival</div>
            <div className="text-xs opacity-80">Escalating infected waves & Boss spawns. Beat your survival record.</div>
          </button>
        </div>

        {/* Characters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {chars.map((c) => {
            const active = characterId === c.id;
            return (
              <button
                key={c.id}
                onClick={() => { soundEngine.play('uiClick'); setCharacter(c.id); }}
                className={`p-5 rounded-lg border text-left flex flex-col justify-between gap-4 transition ${
                  active
                    ? 'bg-zinc-800/90 border-red-500 ring-2 ring-red-500/30'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    {iconFor(c.id)}
                    <span className="text-[11px] uppercase tracking-widest px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-700">
                      {c.role}
                    </span>
                  </div>
                  <div className="font-display text-2xl font-bold text-white">{c.name}</div>
                  <p className="text-xs text-red-400 font-medium">{c.perk}</p>
                </div>

                <div className="space-y-1.5 text-xs text-zinc-400 border-t border-zinc-800 pt-3">
                  <div>Health: <span className="text-zinc-200 font-semibold">{100 + c.maxHpBonus}</span></div>
                  <div>Stamina: <span className="text-zinc-200 font-semibold">{100 + c.maxStaminaBonus}</span></div>
                  <div>Damage: <span className="text-zinc-200 font-semibold">{Math.round(c.damageMultiplier * 100)}%</span></div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={() => {
              soundEngine.play('uiClick');
              if (mobileControls) {
                void requestEnterLandscapeFullscreen();
              }
              startNewGame(mode, characterId);
            }}
            className="flex items-center gap-3 px-7 py-3.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-xl font-bold uppercase tracking-wider shadow-lg shadow-red-900/40 transition"
          >
            <Play className="w-5 h-5 fill-current" />
            Deploy to City
          </button>
        </div>
      </div>
    </div>
  );
};
