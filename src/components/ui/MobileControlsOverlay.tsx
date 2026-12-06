import React, { useRef, useState } from 'react';
import { Backpack, Crosshair, Flashlight, Hand, RotateCw } from 'lucide-react';
import { WEAPONS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { WeaponId } from '../../types/game';

interface MobileControlsOverlayProps {
  interactPrompt: string | null;
}

/**
 * Full multi-touch control overlay for Android & iOS phones/tablets:
 * - Left virtual analog joystick (tracked by pointerId)
 * - Right-side touch swipe surface for camera look rotation (tracked by pointerId)
 * - Large comfortable Fire, Aim, Jump, Sprint, Reload, Interact, Inventory & Weapon switch pads
 */
export const MobileControlsOverlay: React.FC<MobileControlsOverlayProps> = ({ interactPrompt }) => {
  const touchSensitivity = useGameStore((s) => s.touchSensitivity);
  const touchLayout = useGameStore((s) => s.touchLayout);
  const equippedWeapon = useGameStore((s) => s.equippedWeapon);
  const unlockedWeapons = useGameStore((s) => s.unlockedWeapons);
  const flashlightOn = useGameStore((s) => s.flashlightOn);

  const interactNearby = useGameStore((s) => s.interactNearby);
  const startReload = useGameStore((s) => s.startReload);
  const switchWeapon = useGameStore((s) => s.switchWeapon);
  const toggleFlashlight = useGameStore((s) => s.toggleFlashlight);
  const setScreen = useGameStore((s) => s.setScreen);
  const pushBanner = useGameStore((s) => s.pushBanner);

  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);
  const [aimActive, setAimActive] = useState(false);

  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const isCompact = touchLayout === 'compact';
  const joyMaxRadius = isCompact ? 34 : 44;

  // Virtual Analog Joystick Handlers
  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
  };

  const updateJoystick = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(joyMaxRadius, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 2 ? Math.sin(ang) * clamped : 0;
    setStickOffset({ x: kx, y: ky });
    runtimeState.touchMoveX = kx / joyMaxRadius;
    runtimeState.touchMoveY = -ky / joyMaxRadius;
  };

  // Right-Side Touch Camera Rotation Area
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    const sens = 0.0045 * touchSensitivity * (runtimeState.aiming ? 0.65 : 1.0);
    runtimeState.playerYaw -= dx * sens;
    runtimeState.playerPitch = Math.max(-0.55, Math.min(0.95, runtimeState.playerPitch + dy * sens));
  };

  const onLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current === e.pointerId) {
      lookPointerId.current = null;
    }
  };

  const toggleSprint = () => {
    const next = !sprintActive;
    setSprintActive(next);
    runtimeState.touchSprint = next;
  };

  const toggleAim = () => {
    const next = !aimActive;
    setAimActive(next);
    runtimeState.aiming = next;
  };

  const cycleUnlockedWeapon = () => {
    if (unlockedWeapons.length <= 1) return;
    const idx = unlockedWeapons.indexOf(equippedWeapon);
    const next = unlockedWeapons[(idx + 1) % unlockedWeapons.length] as WeaponId;
    switchWeapon(next);
  };

  return (
    <div className="fixed inset-0 z-15 pointer-events-none touch-play-surface safe-area-pad">
      {/* Right-Side Dedicated Swipe Look Surface */}
      <div
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
        className="fixed top-20 right-0 bottom-0 left-[42%] pointer-events-auto touch-play-surface"
        aria-label="Touch camera look pad"
      />

      {/* Left Bottom Virtual Analog Joystick + Sprint + Flashlight */}
      <div
        className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 flex items-end gap-3 pointer-events-auto"
        style={{
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          left: 'max(1rem, env(safe-area-inset-left))',
        }}
      >
        <div
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
          className={`relative rounded-full bg-zinc-950/60 border-2 border-zinc-700/70 backdrop-blur-sm flex items-center justify-center touch-play-surface ${
            isCompact ? 'w-28 h-28' : 'w-32 h-32'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-zinc-600/50" />
          <div
            className={`absolute rounded-full bg-zinc-200/85 border-2 border-red-500 shadow-lg pointer-events-none ${
              isCompact ? 'w-11 h-11' : 'w-12 h-12'
            }`}
            style={{
              transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
            }}
          />
        </div>

        <div className="flex flex-col gap-2 pb-1">
          <button
            onClick={toggleSprint}
            className={`min-w-[52px] min-h-[44px] px-3 rounded-xl font-bold text-xs uppercase border transition ${
              sprintActive
                ? 'bg-amber-600 border-amber-300 text-zinc-950 shadow-lg'
                : 'bg-zinc-950/75 border-zinc-700 text-zinc-200'
            }`}
          >
            Sprint
          </button>
          <button
            onClick={() => setScreen('inventory')}
            className="min-w-[52px] min-h-[44px] px-3 rounded-xl bg-zinc-950/75 border border-zinc-700 text-amber-300 flex items-center justify-center gap-1 text-xs font-bold uppercase"
          >
            <Backpack className="w-4 h-4" /> Bag
          </button>
        </div>
      </div>

      {/* Right Bottom Tactical Combat Buttons */}
      <div
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-col items-end gap-2.5 pointer-events-auto"
        style={{
          bottom: 'max(1rem, env(safe-area-inset-bottom))',
          right: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Top Row: Weapon Switch, Flashlight, Contextual Interact */}
        <div className="flex items-center gap-2">
          {interactPrompt && (
            <button
              onClick={() => {
                const msg = interactNearby();
                if (msg) pushBanner(msg);
              }}
              className="min-h-[48px] px-4 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs uppercase flex items-center gap-1.5 shadow-lg animate-pulse"
            >
              <Hand className="w-4 h-4" /> Interact
            </button>
          )}
          <button
            onClick={toggleFlashlight}
            className={`min-w-[48px] min-h-[48px] rounded-xl border flex items-center justify-center ${
              flashlightOn
                ? 'bg-amber-950/90 border-amber-400 text-amber-300'
                : 'bg-zinc-950/75 border-zinc-700 text-zinc-300'
            }`}
            aria-label="Flashlight"
          >
            <Flashlight className="w-5 h-5" />
          </button>
          <button
            onClick={cycleUnlockedWeapon}
            className="min-h-[48px] px-3 rounded-xl bg-zinc-950/80 border border-zinc-700 text-zinc-200 text-[11px] font-bold uppercase"
          >
            {WEAPONS[equippedWeapon].slotKey}: {equippedWeapon}
          </button>
        </div>

        {/* Middle Row: Aim + Reload + Jump */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleAim}
            className={`min-w-[56px] min-h-[52px] px-3 rounded-xl border font-bold text-xs uppercase flex items-center justify-center gap-1 ${
              aimActive
                ? 'bg-red-700 border-red-300 text-white'
                : 'bg-zinc-950/80 border-zinc-700 text-zinc-200'
            }`}
          >
            <Crosshair className="w-4 h-4" /> Aim
          </button>
          <button
            onClick={startReload}
            className="min-w-[56px] min-h-[52px] px-3 rounded-xl bg-zinc-950/80 border border-zinc-700 text-zinc-200 font-bold text-xs uppercase flex items-center justify-center gap-1"
          >
            <RotateCw className="w-4 h-4" /> Reload
          </button>
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              runtimeState.touchJump = true;
            }}
            onPointerUp={() => {
              runtimeState.touchJump = false;
            }}
            onPointerCancel={() => {
              runtimeState.touchJump = false;
            }}
            className="min-w-[58px] min-h-[52px] px-3 rounded-xl bg-zinc-950/80 border border-zinc-700 text-sky-300 font-bold text-xs uppercase active:scale-95"
          >
            Jump
          </button>
        </div>

        {/* Primary Fire Button */}
        <button
          onPointerDown={(e) => {
            e.stopPropagation();
            runtimeState.touchFire = true;
          }}
          onPointerUp={() => {
            runtimeState.touchFire = false;
          }}
          onPointerCancel={() => {
            runtimeState.touchFire = false;
          }}
          className={`rounded-full bg-red-600/90 active:bg-red-500 border-2 border-red-300 text-white font-display font-bold uppercase tracking-wider shadow-xl flex items-center justify-center touch-play-surface active:scale-95 transition ${
            isCompact ? 'w-16 h-16 text-sm' : 'w-20 h-20 text-base'
          }`}
        >
          FIRE
        </button>
      </div>
    </div>
  );
};
