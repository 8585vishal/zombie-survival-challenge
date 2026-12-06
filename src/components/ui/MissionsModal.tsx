import React from 'react';
import { CheckCircle2, Circle, Trophy, Target, BarChart3 } from 'lucide-react';
import { STORY_MISSIONS } from '../../data/gameData';
import { useGameStore } from '../../store/useGameStore';
import { ModalHeader } from './NavControls';

export const MissionsModal: React.FC = () => {
  const currentMissionIndex = useGameStore((s) => s.currentMissionIndex);
  const missionSteps = useGameStore((s) => s.missionSteps);
  const achievements = useGameStore((s) => s.achievements);
  const dailyChallenges = useGameStore((s) => s.dailyChallenges);
  const killsTotal = useGameStore((s) => s.killsTotal);
  const killsByType = useGameStore((s) => s.killsByType);
  const survivalSeconds = useGameStore((s) => s.survivalSeconds);
  const bestSurvivalSeconds = useGameStore((s) => s.bestSurvivalSeconds);
  const navigateBack = useGameStore((s) => s.navigateBack);

  const fmtTime = (sec: number) => `${Math.floor(sec / 60)}m ${Math.floor(sec % 60)}s`;

  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/80 backdrop-blur-md pointer-events-auto overflow-hidden safe-area-pad">
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-6 shadow-2xl gap-4">
        <ModalHeader
          title="Story Missions & Combat Record"
          subtitle="Outbreak Protocol Campaign • 6 Missions"
          onBack={navigateBack}
          onClose={navigateBack}
        />

        <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Story Campaign */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold uppercase text-red-400">
              <Target className="w-4 h-4" /> Outbreak Protocol (6 Missions)
            </div>
            {STORY_MISSIONS.map((m, idx) => {
              const isCompleted = idx < currentMissionIndex;
              const isActive = idx === currentMissionIndex;
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-lg border ${
                    isActive
                      ? 'bg-red-950/40 border-red-600'
                      : isCompleted
                      ? 'bg-emerald-950/30 border-emerald-800'
                      : 'bg-zinc-950/50 border-zinc-800 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-white">{m.title}</span>
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className={`w-4 h-4 ${isActive ? 'text-red-400' : 'text-zinc-600'}`} />
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{m.subtitle}</p>
                  {isActive && (
                    <div className="mt-2 pt-2 border-t border-zinc-800 space-y-1">
                      {missionSteps.map((st) => (
                        <div key={st.id} className="flex justify-between text-xs text-zinc-200">
                          <span>{st.label}</span>
                          <span className="font-mono">{st.progress}/{st.target}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Column: Stats, Dailies & Achievements */}
          <div className="space-y-5">
            <div className="bg-zinc-950/75 border border-zinc-800 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 font-display text-base font-bold uppercase text-sky-400">
                <BarChart3 className="w-4 h-4" /> Survival Statistics
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-zinc-300">
                <div>Current Run: <span className="font-bold text-white">{fmtTime(survivalSeconds)}</span></div>
                <div>Best Time: <span className="font-bold text-amber-300">{fmtTime(bestSurvivalSeconds)}</span></div>
                <div>Total Kills: <span className="font-bold text-red-400">{killsTotal}</span></div>
                <div>Walkers: <span className="font-bold">{killsByType.walker}</span></div>
                <div>Runners: <span className="font-bold">{killsByType.runner}</span></div>
                <div>Tanks / Boss: <span className="font-bold">{killsByType.tank + killsByType.boss}</span></div>
              </div>
            </div>

            <div className="bg-zinc-950/75 border border-zinc-800 rounded-lg p-4 space-y-2">
              <div className="font-display text-base font-bold uppercase text-amber-400">
                Daily Challenges
              </div>
              {dailyChallenges.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-xs">
                  <span className={d.completed ? 'text-emerald-400 line-through' : 'text-zinc-200'}>
                    {d.title} (+{d.rewardXp} XP)
                  </span>
                  <span className="font-mono">{d.progress}/{d.target}</span>
                </div>
              ))}
            </div>

            <div className="bg-zinc-950/75 border border-zinc-800 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 font-display text-base font-bold uppercase text-emerald-400">
                <Trophy className="w-4 h-4" /> Achievements
              </div>
              {achievements.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs">
                  <div>
                    <div className={a.unlocked ? 'text-emerald-300 font-semibold' : 'text-zinc-400'}>
                      {a.title}
                    </div>
                    <div className="text-[11px] text-zinc-500">{a.description}</div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded ${a.unlocked ? 'bg-emerald-900 text-emerald-300' : 'bg-zinc-900 text-zinc-600'}`}>
                    {a.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
