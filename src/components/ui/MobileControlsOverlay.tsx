import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Backpack,
  Crosshair,
  Flame,
  Hand,
  RefreshCw,
  RotateCw,
  Zap,
} from 'lucide-react';
import { WEAPONS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { getEffectiveWeaponStats } from '../../store/weaponUtils';
import { WeaponId } from '../../types/game';
import { useViewportMetrics } from '../../utils/deviceDetector';

interface MobileControlsOverlayProps {
  interactPrompt: string | null;
}

function resetTouchActionState(): void {
  runtimeState.touchMoveX = 0;
  runtimeState.touchMoveY = 0;
  runtimeState.touchFire = false;
  runtimeState.touchJump = false;
  runtimeState.touchSprint = false;
  runtimeState.aiming = false;
}

/**
 * Landscape-optimized mobile touch control layout:
 * - Open center-right swipe surface for responsive camera rotation
 * - Bottom-left smooth 360-degree virtual joystick + Sprint & Bag triggers
 * - Bottom-right ergonomic circular Fire, Aim, Reload, Jump, Weapon & Interact buttons
 */
export const MobileControlsOverlay: React.FC<MobileControlsOverlayProps> = ({ interactPrompt }) => {
  const touchSensitivity = useGameStore((s) => s.touchSensitivity);
  const touchLayout = useGameStore((s) => s.touchLayout);
  const equippedWeapon = useGameStore((s) => s.equippedWeapon);
  const unlockedWeapons = useGameStore((s) => s.unlockedWeapons);
  const magAmmo = useGameStore((s) => s.magAmmo);
  const weaponLevels = useGameStore((s) => s.weaponLevels);
  const weaponDurability = useGameStore((s) => s.weaponDurability);
  const weaponAttachments = useGameStore((s) => s.weaponAttachments);
  const reloadingUntil = useGameStore((s) => s.reloadingUntil);

  const interactNearby = useGameStore((s) => s.interactNearby);
  const startReload = useGameStore((s) => s.startReload);
  const switchWeapon = useGameStore((s) => s.switchWeapon);
  const getItemCount = useGameStore((s) => s.getItemCount);
  const setScreen = useGameStore((s) => s.setScreen);
  const pushBanner = useGameStore((s) => s.pushBanner);

  const viewport = useViewportMetrics();
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);
  const [aimActive, setAimActive] = useState(false);
  const [firingActive, setFiringActive] = useState(false);

  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);

  const isCompact = touchLayout === 'compact' || viewport.isShortLandscape;
  const joyMaxRadius = isCompact ? 32 : 40;

  // Ensure released/reset touch state if window loses focus or overlay unmounts
  useEffect(() => {
    const handleReset = () => {
      joyPointerId.current = null;
      lookPointerId.current = null;
      firePointerId.current = null;
      jumpPointerId.current = null;
      setStickOffset({ x: 0, y: 0 });
      setSprintActive(false);
      setAimActive(false);
      setFiringActive(false);
      resetTouchActionState();
    };

    window.addEventListener('blur', handleReset);
    document.addEventListener('visibilitychange', handleReset);
    return () => {
      window.removeEventListener('blur', handleReset);
      document.removeEventListener('visibilitychange', handleReset);
      resetTouchActionState();
    };
  }, []);

  const weaponCfg = WEAPONS[equippedWeapon];
  const equippedAtts = weaponAttachments[equippedWeapon] ?? [];
  const effStats = getEffectiveWeaponStats(
    equippedWeapon,
    weaponLevels[equippedWeapon],
    weaponDurability[equippedWeapon],
    equippedAtts
  );
  const reserveAmmo = weaponCfg.ammoType ? getItemCount(weaponCfg.ammoType) : 0;
  const currentMag = magAmmo[equippedWeapon] ?? 0;
  const isReloading = reloadingUntil > performance.now();

  // Virtual Analog Joystick Handlers
  const updateJoystick = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const deadzone = 4;
    if (dist <= deadzone) {
      setStickOffset({ x: 0, y: 0 });
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      return;
    }
    const clamped = Math.min(joyMaxRadius, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setStickOffset({ x: kx, y: ky });
    runtimeState.touchMoveX = kx / joyMaxRadius;
    runtimeState.touchMoveY = -ky / joyMaxRadius;
  };

  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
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

  const releaseJoystick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    runtimeState.touchMoveX = 0;
    runtimeState.touchMoveY = 0;
  };

  // Right-Side Touch Camera Rotation Area
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
  };

  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    const sens = 0.0045 * touchSensitivity * (runtimeState.aiming ? 0.62 : 1.0);
    runtimeState.playerYaw -= dx * sens;
    runtimeState.playerPitch = Math.max(-0.55, Math.min(0.95, runtimeState.playerPitch + dy * sens));
  };

  const releaseLook = (e: React.PointerEvent<HTMLDivElement>) => {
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

  const smallBtnSize = isCompact ? 'w-12 h-12 text-[9px]' : 'w-[52px] h-[52px] text-[10px]';
  const fireBtnSize = isCompact ? 'w-[60px] h-[60px] text-xs' : 'w-16 h-16 text-sm';

  return (
    <div className="fixed inset-0 z-15 pointer-events-none touch-play-surface">
      {/* Open Center-Right Touch Camera Swipe Pad */}
      <div
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={releaseLook}
        onPointerCancel={releaseLook}
        onLostPointerCapture={releaseLook}
        className="fixed top-14 right-0 bottom-0 left-[32%] z-10 pointer-events-auto touch-play-surface"
        aria-label="Touch camera look pad"
      />

      {/* BOTTOM-LEFT: Virtual 360-degree Movement Joystick + Sprint & Bag */}
      <div
        className="fixed z-20 flex items-end gap-2.5 pointer-events-auto touch-play-surface"
        style={{
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          left: 'max(0.75rem, env(safe-area-inset-left))',
        }}
      >
        <div
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={releaseJoystick}
          onPointerCancel={releaseJoystick}
          onLostPointerCapture={releaseJoystick}
          role="slider"
          aria-label="Movement joystick"
          aria-valuetext={`${Math.round(runtimeState.touchMoveX * 100)}, ${Math.round(runtimeState.touchMoveY * 100)}`}
          className={`relative rounded-full bg-zinc-950/55 border-2 border-zinc-600/75 backdrop-blur-sm flex items-center justify-center touch-play-surface shadow-xl ${
            isCompact ? 'w-24 h-24' : 'w-28 h-28'
          }`}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-500/60 pointer-events-none" />
          <div
            className={`absolute rounded-full bg-zinc-100/90 border-2 border-red-500 shadow-lg pointer-events-none transition-transform duration-75 ${
              isCompact ? 'w-10 h-10' : 'w-11 h-11'
            }`}
            style={{
              transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
            }}
          />
        </div>

        {/* Left Auxiliary Controls: Sprint Toggle & Bag/Crafting */}
        <div className="flex flex-col gap-2 pb-0.5">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={toggleSprint}
            className={`rounded-full border backdrop-blur-sm font-bold uppercase flex flex-col items-center justify-center leading-tight active:scale-95 transition touch-play-surface ${smallBtnSize} ${
              sprintActive
                ? 'bg-amber-500 border-amber-200 text-zinc-950 shadow-lg shadow-amber-900/40'
                : 'bg-zinc-950/75 border-zinc-700/85 text-zinc-200'
            }`}
            aria-pressed={sprintActive}
            aria-label="Toggle sprint"
          >
            <Zap className="w-4 h-4 mb-0.5" />
            <span>Run</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setScreen('inventory')}
            className={`rounded-full bg-zinc-950/75 border border-zinc-700/85 backdrop-blur-sm text-amber-300 font-bold uppercase flex flex-col items-center justify-center leading-tight active:scale-95 transition touch-play-surface ${smallBtnSize}`}
            aria-label="Open inventory and crafting"
          >
            <Backpack className="w-4 h-4 mb-0.5" />
            <span>Bag</span>
          </button>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Ergonomic Circular Combat & Action Cluster */}
      <div
        className="fixed z-20 flex flex-col items-end gap-2 pointer-events-auto touch-play-surface"
        style={{
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          right: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        {/* Top Context Row: Interact (when near) + Compact Weapon Switcher Pill */}
        <div className="flex items-center gap-2">
          {interactPrompt && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                const msg = interactNearby();
                if (msg) pushBanner(msg);
              }}
              className="min-h-[44px] px-3.5 rounded-full bg-amber-500 active:bg-amber-400 border-2 border-amber-200 text-zinc-950 font-bold text-[11px] uppercase flex items-center gap-1.5 shadow-lg active:scale-95 transition touch-play-surface"
              aria-label="Interact with nearby object"
            >
              <Hand className="w-4 h-4 shrink-0" />
              <span>Loot / Use</span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={cycleUnlockedWeapon}
            className="min-h-[40px] px-3 rounded-full bg-zinc-950/80 border border-zinc-700/85 backdrop-blur-sm text-zinc-100 text-[10px] font-bold uppercase flex items-center gap-1.5 active:scale-95 transition shadow touch-play-surface"
            aria-label="Switch equipped weapon"
          >
            <RefreshCw className="w-3 h-3 text-red-400 shrink-0" />
            <span>{weaponCfg.name.split(' ').slice(-1)[0]}</span>
            <span className="font-mono text-red-400">
              {weaponCfg.isMelee ? '∞' : `${currentMag}/${reserveAmmo}`}
            </span>
          </button>
        </div>

        {/* Middle Arc Row: Reload + Jump */}
        <div className="flex items-center gap-2.5 pr-1">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={startReload}
            className={`rounded-full border backdrop-blur-sm font-bold uppercase flex flex-col items-center justify-center leading-tight active:scale-95 transition touch-play-surface ${smallBtnSize} ${
              isReloading
                ? 'bg-amber-600/85 border-amber-300 text-zinc-950 animate-pulse'
                : currentMag === 0 && !weaponCfg.isMelee
                ? 'bg-red-950/85 border-red-400 text-red-200 animate-pulse'
                : 'bg-zinc-950/78 border-zinc-700/85 text-zinc-200'
            }`}
            aria-label="Reload weapon"
          >
            <RotateCw className={`w-4 h-4 mb-0.5 ${isReloading ? 'animate-spin' : ''}`} />
            <span>{isReloading ? '...' : 'Rld'}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              jumpPointerId.current = e.pointerId;
              runtimeState.touchJump = true;
            }}
            onPointerUp={(e) => {
              if (jumpPointerId.current === e.pointerId) {
                jumpPointerId.current = null;
                runtimeState.touchJump = false;
              }
            }}
            onPointerCancel={(e) => {
              if (jumpPointerId.current === e.pointerId) {
                jumpPointerId.current = null;
                runtimeState.touchJump = false;
              }
            }}
            onLostPointerCapture={(e) => {
              if (jumpPointerId.current === e.pointerId) {
                jumpPointerId.current = null;
                runtimeState.touchJump = false;
              }
            }}
            className={`rounded-full bg-zinc-950/78 border border-zinc-700/85 backdrop-blur-sm text-sky-300 font-bold uppercase flex flex-col items-center justify-center leading-tight active:scale-95 transition touch-play-surface ${smallBtnSize}`}
            aria-label="Jump"
          >
            <ArrowUp className="w-4 h-4 mb-0.5" />
            <span>Jump</span>
          </button>
        </div>

        {/* Bottom Primary Row: Aim + Primary Circular FIRE */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={toggleAim}
            className={`rounded-full border backdrop-blur-sm font-bold uppercase flex flex-col items-center justify-center leading-tight active:scale-95 transition touch-play-surface ${smallBtnSize} ${
              aimActive
                ? 'bg-red-700 border-red-300 text-white shadow-lg shadow-red-950/60'
                : 'bg-zinc-950/78 border-zinc-700/85 text-zinc-200'
            }`}
            aria-pressed={aimActive}
            aria-label="Toggle shoulder aim"
          >
            <Crosshair className="w-4 h-4 mb-0.5" />
            <span>Aim</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              firePointerId.current = e.pointerId;
              runtimeState.touchFire = true;
              setFiringActive(true);
            }}
            onPointerUp={(e) => {
              if (firePointerId.current === e.pointerId) {
                firePointerId.current = null;
                runtimeState.touchFire = false;
                setFiringActive(false);
              }
            }}
            onPointerCancel={(e) => {
              if (firePointerId.current === e.pointerId) {
                firePointerId.current = null;
                runtimeState.touchFire = false;
                setFiringActive(false);
              }
            }}
            onLostPointerCapture={(e) => {
              if (firePointerId.current === e.pointerId) {
                firePointerId.current = null;
                runtimeState.touchFire = false;
                setFiringActive(false);
              }
            }}
            className={`rounded-full border-2 font-display font-bold uppercase tracking-wider shadow-2xl flex flex-col items-center justify-center leading-none touch-play-surface transition ${fireBtnSize} ${
              firingActive
                ? 'bg-red-500 border-white text-white scale-95'
                : 'bg-red-600/90 border-red-200 text-white'
            }`}
            aria-label={`Fire ${weaponCfg.name} (${effStats.magSize} round capacity)`}
          >
            <Flame className="w-5 h-5 mb-0.5 fill-current" />
            <span>FIRE</span>
          </button>
        </div>
      </div>
    </div>
  );
};
