import React, { useState } from 'react';
import {
  Volume2,
  RotateCcw,
  Home,
  Play,
  Save,
  Trophy,
  Skull,
  Monitor,
  Smartphone,
  Mail,
  Maximize2,
  BookOpen,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { DEVELOPER_CREDITS } from '../../data/developerConfig';
import { GRAPHICS_PRESETS } from '../../data/gameData';
import { useGameStore } from '../../store/useGameStore';
import { GraphicsQuality, TouchHandedness, TouchLayout } from '../../types/game';
import { requestAppFullscreen } from '../../utils/deviceDetector';
import { BackButton, CloseButton, ModalHeader } from './NavControls';

export const PauseMenu: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const saveGame = useGameStore((s) => s.saveGame);
  const pushBanner = useGameStore((s) => s.pushBanner);
  const [confirmExit, setConfirmExit] = useState(false);

  const resumeGame = () => {
    soundEngine.play('uiClick');
    setScreen('playing');
  };

  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-md pointer-events-auto safe-area-pad">
      <div className="w-full max-w-xs sm:max-w-sm max-h-[90dvh] overflow-y-auto bg-zinc-900 border border-zinc-800 rounded-xl p-5 sm:p-6 shadow-2xl space-y-3 text-center">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
          <span className="w-10" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-red-500 tracking-wider">
            {confirmExit ? 'Confirm Exit' : 'Game Paused'}
          </h2>
          <CloseButton onClick={resumeGame} ariaLabel="Resume gameplay" />
        </div>

        {confirmExit ? (
          <div className="space-y-3 pt-1">
            <div className="p-3 rounded-lg bg-red-950/35 border border-red-800/60 text-xs text-zinc-200 flex items-start gap-2 text-left">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Return to the Main Menu? Save your current progress first so you do not lose mission progress.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('uiClick');
                saveGame();
                soundEngine.stopAmbience();
                setScreen('menu');
              }}
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-bold uppercase text-white flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Save className="w-4 h-4" /> Save &amp; Main Menu
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('uiClick');
                soundEngine.stopAmbience();
                setScreen('menu');
              }}
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-red-700 hover:bg-red-600 text-sm font-bold uppercase text-white flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Home className="w-4 h-4" /> Leave Without Saving
            </button>
            <BackButton
              onClick={() => setConfirmExit(false)}
              label="Cancel"
              className="w-full py-2.5"
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={resumeGame}
              className="w-full min-h-[46px] py-3 rounded-lg bg-red-600 hover:bg-red-500 font-display text-lg font-bold uppercase text-white flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" /> Resume
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('uiClick');
                saveGame();
                pushBanner('Progress saved locally.');
                setScreen('playing');
              }}
              className="w-full min-h-[42px] py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-semibold text-zinc-200 flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Save className="w-4 h-4 text-emerald-400" /> Save Progress
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { soundEngine.play('uiClick'); setScreen('settings'); }}
                className="min-h-[42px] py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <Settings className="w-4 h-4 text-sky-400" /> Settings
              </button>
              <button
                type="button"
                onClick={() => { soundEngine.play('uiClick'); setScreen('howto'); }}
                className="min-h-[42px] py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <BookOpen className="w-4 h-4 text-amber-400" /> Controls
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('uiClick');
                setConfirmExit(true);
              }}
              className="w-full min-h-[42px] py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-sm font-semibold text-zinc-300 flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Home className="w-4 h-4" /> Main Menu
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const SettingsModal: React.FC = () => {
  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const muted = useGameStore((s) => s.muted);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const touchSensitivity = useGameStore((s) => s.touchSensitivity);
  const joystickSize = useGameStore((s) => s.joystickSize);
  const buttonSize = useGameStore((s) => s.buttonSize);
  const hudScale = useGameStore((s) => s.hudScale);
  const touchHandedness = useGameStore((s) => s.touchHandedness);
  const touchLayout = useGameStore((s) => s.touchLayout);
  const mobileControls = useGameStore((s) => s.mobileControls);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const dayDurationSeconds = useGameStore((s) => s.dayDurationSeconds);
  const [fsActive, setFsActive] = useState(
    typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );

  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetMobileControlSettings = useGameStore((s) => s.resetMobileControlSettings);
  const navigateBack = useGameStore((s) => s.navigateBack);

  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/85 backdrop-blur-md pointer-events-auto safe-area-pad">
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-6 shadow-2xl gap-4">
        <ModalHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-red-500 shrink-0" />
              <span>Settings &amp; Controls</span>
            </span>
          }
          onBack={navigateBack}
          onClose={navigateBack}
        />

        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4 text-sm">
          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-300">
              <span>Horror Music Volume</span>
              <span>{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
              className="w-full accent-red-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-300">
              <span>Weapons & Zombie SFX</span>
              <span>{Math.round(sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sfxVolume}
              onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
              className="w-full accent-red-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-300">
              <span>Mouse Sensitivity</span>
              <span>{mouseSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={mouseSensitivity}
              onChange={(e) => updateSettings({ mouseSensitivity: parseFloat(e.target.value) })}
              className="w-full accent-red-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-300">
              <span>24h Day/Night Cycle Duration</span>
              <span>{dayDurationSeconds}s</span>
            </div>
            <input
              type="range"
              min={60}
              max={360}
              step={30}
              value={dayDurationSeconds}
              onChange={(e) => updateSettings({ dayDurationSeconds: parseInt(e.target.value, 10) })}
              className="w-full accent-red-600"
            />
          </label>

          <div className="space-y-1.5 pt-1 border-t border-zinc-800">
            <div className="flex items-center justify-between text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-red-400" /> Graphics Quality
              </span>
              <span className="text-xs uppercase font-bold text-amber-400">{GRAPHICS_PRESETS[graphicsQuality].label}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => { soundEngine.play('uiClick'); updateSettings({ graphicsQuality: q }); }}
                  className={`py-1.5 rounded text-xs font-bold uppercase border transition ${
                    graphicsQuality === q
                      ? 'bg-red-600 border-red-400 text-white shadow shadow-red-900/40'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                  }`}
                >
                  {GRAPHICS_PRESETS[q].label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-zinc-300">Mute All Audio</span>
            <input
              type="checkbox"
              checked={muted}
              onChange={(e) => updateSettings({ muted: e.target.checked })}
              className="w-4 h-4 accent-red-600"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" /> Mobile Controls &amp; HUD
              </span>
              <button
                type="button"
                onClick={() => { soundEngine.play('uiClick'); resetMobileControlSettings(); }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold uppercase text-zinc-200"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Mobile Touch Controls Overlay</span>
              <input
                type="checkbox"
                checked={mobileControls}
                onChange={(e) => updateSettings({ mobileControls: e.target.checked })}
                className="w-5 h-5 accent-red-600"
              />
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-zinc-300">
                <span>Touch &amp; Camera Sensitivity</span>
                <span>{touchSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.1}
                value={touchSensitivity}
                onChange={(e) => updateSettings({ touchSensitivity: parseFloat(e.target.value) })}
                className="w-full accent-red-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-zinc-300">
                <span>Joystick Size</span>
                <span>{Math.round(joystickSize * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.05}
                value={joystickSize}
                onChange={(e) => updateSettings({ joystickSize: parseFloat(e.target.value) })}
                className="w-full accent-red-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-zinc-300">
                <span>Combat Button Size</span>
                <span>{Math.round(buttonSize * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.05}
                value={buttonSize}
                onChange={(e) => updateSettings({ buttonSize: parseFloat(e.target.value) })}
                className="w-full accent-red-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-zinc-300">
                <span>Top HUD Scale</span>
                <span>{Math.round(hudScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.2}
                step={0.05}
                value={hudScale}
                onChange={(e) => updateSettings({ hudScale: parseFloat(e.target.value) })}
                className="w-full accent-red-600"
              />
            </label>

            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Control Handedness</span>
              <div className="flex gap-1.5">
                {(['right', 'left'] as TouchHandedness[]).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    onClick={() => updateSettings({ touchHandedness: hand })}
                    className={`px-3 py-1.5 rounded text-xs font-bold uppercase border ${
                      touchHandedness === hand
                        ? 'bg-red-600 border-red-400 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {hand}-Handed
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-300">Touch Density</span>
              <div className="flex gap-1.5">
                {(['standard', 'compact'] as TouchLayout[]).map((layout) => (
                  <button
                    key={layout}
                    type="button"
                    onClick={() => updateSettings({ touchLayout: layout })}
                    className={`px-3 py-1.5 rounded text-xs font-bold uppercase border ${
                      touchLayout === layout
                        ? 'bg-red-600 border-red-400 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {layout}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-zinc-800">
            <span className="text-zinc-300">Fullscreen Display Mode</span>
            <button
              onClick={async () => setFsActive(await requestAppFullscreen())}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold uppercase text-white"
            >
              <Maximize2 className="w-3.5 h-3.5" /> {fsActive ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => { soundEngine.play('uiClick'); navigateBack(); }}
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-red-600 hover:bg-red-500 font-display text-lg font-bold uppercase text-white shrink-0 transition active:scale-95"
        >
          Done &amp; Return
        </button>
      </div>
    </div>
  );
};

export const HowToPlayModal: React.FC = () => {
  const navigateBack = useGameStore((s) => s.navigateBack);
  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/85 backdrop-blur-md pointer-events-auto safe-area-pad">
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-6 shadow-2xl gap-4">
        <ModalHeader
          title="Desktop & Mobile Controls"
          onBack={navigateBack}
          onClose={navigateBack}
        />
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs text-zinc-300">
            <div className="space-y-1.5">
              <div className="font-display text-sm font-bold uppercase text-red-400 border-b border-zinc-800 pb-1">
                Desktop Keyboard &amp; Mouse
              </div>
              <div><strong className="text-red-400">W A S D / Arrows:</strong> Move</div>
              <div><strong className="text-red-400">Mouse:</strong> Lock &amp; rotate camera</div>
              <div><strong className="text-red-400">Left Click:</strong> Shoot / Attack</div>
              <div><strong className="text-red-400">Right Click:</strong> Over-Shoulder Aim</div>
              <div><strong className="text-red-400">Q:</strong> Switch Camera Shoulder (L/R)</div>
              <div><strong className="text-red-400">Space / Shift / C:</strong> Jump / Sprint / Crouch</div>
              <div><strong className="text-red-400">E / F / R:</strong> Interact / Flashlight / Reload</div>
              <div><strong className="text-red-400">F1 - F4:</strong> Companion Commands</div>
              <div><strong className="text-red-400">1-5 / I / M:</strong> Weapons / Bag / Missions</div>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-sm font-bold uppercase text-sky-400 border-b border-zinc-800 pb-1">
                Mobile Touch Controls (Landscape Recommended)
              </div>
              <div><strong className="text-sky-400">Left Virtual Joystick:</strong> Walk &amp; Run</div>
              <div><strong className="text-sky-400">Right-Side Swipe:</strong> Smooth Camera Aim</div>
              <div><strong className="text-sky-400">Fire Button:</strong> Shoot / Hold Auto Rifle</div>
              <div><strong className="text-sky-400">Aim / Jump / Sprint:</strong> Dedicated Touch Pads</div>
              <div><strong className="text-sky-400">Interact / Bag / Reload:</strong> Instant Access</div>
            </div>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed border-t border-zinc-800 pt-3">
            Gunshots alert nearby infected unless suppressed. Clear zombies near trapped survivors before rescuing them, customize attachments at the Workbench, and complete all 6 Outbreak Protocol missions to escape.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { soundEngine.play('uiClick'); navigateBack(); }}
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-red-600 hover:bg-red-500 font-display text-lg font-bold uppercase text-white shrink-0 transition active:scale-95"
        >
          Back
        </button>
      </div>
    </div>
  );
};

export const CreditsModal: React.FC = () => {
  const navigateBack = useGameStore((s) => s.navigateBack);
  return (
    <div className="fixed inset-0 w-full h-full z-30 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/90 backdrop-blur-lg pointer-events-auto safe-area-pad">
      <div className="credits-fade-up w-full max-w-lg max-h-[90dvh] flex flex-col bg-gradient-to-b from-zinc-900 to-zinc-950 border border-red-900/50 rounded-2xl p-4 sm:p-6 text-center shadow-2xl gap-4">
        <ModalHeader
          title="Credits"
          onBack={navigateBack}
          onClose={navigateBack}
        />
        <div className="flex-1 min-h-0 overflow-y-auto space-y-5 py-1">
          <div className="space-y-2 border-b border-zinc-800 pb-4">
            <div className="text-[11px] font-mono uppercase tracking-[0.3em] text-red-400">
              Official Game Credits
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">
              {DEVELOPER_CREDITS.gameTitle}
            </h2>
          </div>

          <div className="space-y-2 py-1">
            <div className="text-xs font-mono uppercase tracking-[0.3em] text-zinc-400">
              DEVELOPED BY
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold uppercase text-white tracking-wide">
              {DEVELOPER_CREDITS.developerName}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-red-400">
              {DEVELOPER_CREDITS.bioLine}
            </div>
          </div>

          <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-4 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Developer Contact Email
            </div>
            <a
              href={`mailto:${DEVELOPER_CREDITS.email}`}
              className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-sky-400 hover:text-sky-300 underline-offset-4 hover:underline break-all"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{DEVELOPER_CREDITS.email}</span>
            </a>
          </div>

          <p className="text-xs italic text-zinc-400 pt-1">
            {DEVELOPER_CREDITS.tagline}
          </p>
        </div>

        <button
          type="button"
          onClick={() => { soundEngine.play('uiClick'); navigateBack(); }}
          className="w-full min-h-[44px] py-2.5 rounded-lg bg-red-600 hover:bg-red-500 font-display text-base font-bold uppercase tracking-wider text-white shadow-lg shadow-red-950/50 shrink-0 transition active:scale-95"
        >
          Back to Menu
        </button>
      </div>
    </div>
  );
};

export const GameOverModal: React.FC = () => {
  const killsTotal = useGameStore((s) => s.killsTotal);
  const survivalDay = useGameStore((s) => s.survivalDay);
  const survivalSeconds = useGameStore((s) => s.survivalSeconds);
  const respawnPlayer = useGameStore((s) => s.respawnPlayer);
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-red-950/70 backdrop-blur-md pointer-events-auto">
      <div className="w-full max-w-md bg-zinc-950 border border-red-800 rounded-xl p-8 text-center shadow-2xl space-y-5">
        <Skull className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="font-display text-4xl font-bold uppercase text-red-500">You Died</h2>
        <p className="text-sm text-zinc-300">
          Survived {Math.floor(survivalSeconds)}s (Day {survivalDay}) • Eliminated {killsTotal} Infected
        </p>
        <div className="space-y-2.5 pt-2">
          <button
            onClick={() => { soundEngine.play('uiClick'); respawnPlayer(); }}
            className="w-full py-3 rounded bg-red-600 hover:bg-red-500 font-display text-xl font-bold uppercase text-white flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" /> Respawn at Shelter
          </button>
          <button
            onClick={() => { soundEngine.play('uiClick'); setScreen('menu'); }}
            className="w-full py-2.5 rounded bg-zinc-800 hover:bg-zinc-700 text-sm font-semibold text-zinc-200"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

export const VictoryModal: React.FC = () => {
  const killsTotal = useGameStore((s) => s.killsTotal);
  const survivalDay = useGameStore((s) => s.survivalDay);
  const survivalSeconds = useGameStore((s) => s.survivalSeconds);
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const characterId = useGameStore((s) => s.characterId);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-zinc-950/85 backdrop-blur-md pointer-events-auto">
      <div className="w-full max-w-md bg-zinc-900 border border-emerald-600 rounded-xl p-8 text-center shadow-2xl space-y-5">
        <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
        <h2 className="font-display text-4xl font-bold uppercase text-emerald-400">City Escaped!</h2>
        <p className="text-sm text-zinc-300">
          You fueled the extraction chopper, eliminated the outbreak bosses, and escaped Sector 09 in {Math.floor(survivalSeconds)}s (Day {survivalDay}) with {killsTotal} kills!
        </p>
        <div className="space-y-2.5 pt-2">
          <button
            onClick={() => { soundEngine.play('uiClick'); startNewGame('endless', characterId); }}
            className="w-full py-3 rounded bg-amber-600 hover:bg-amber-500 font-display text-xl font-bold uppercase text-zinc-950"
          >
            Play Endless Survival
          </button>
          <button
            onClick={() => { soundEngine.play('uiClick'); setScreen('menu'); }}
            className="w-full py-2.5 rounded bg-zinc-800 hover:bg-zinc-700 text-sm font-semibold text-zinc-200"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
