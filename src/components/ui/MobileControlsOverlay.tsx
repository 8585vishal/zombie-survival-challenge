import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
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
 * Free Fire / BGMI / CODM-style multitouch landscape control system:
 * - Bottom-left (or mirrored if left-handed): fixed-anchor transparent circular analog joystick
 * - Open center-right swipe surface: independent camera rotation tracked by pointerId
 * - Bottom-right (or mirrored if left-handed): enlarged primary circular FIRE button surrounded by
 *   compact circular glass secondary buttons (Aim, Jump, Reload, Sprint, Weapon Swap, Interact)
 */
export const MobileControlsOverlay: React.FC<MobileControlsOverlayProps> = ({ interactPrompt }) => {
  const touchSensitivity = useGameStore((s) => s.touchSensitivity);
  const joystickSize = useGameStore((s) => s.joystickSize);
  const buttonSize = useGameStore((s) => s.buttonSize);
  const touchHandedness = useGameStore((s) => s.touchHandedness);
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
  const isLeftHanded = touchHandedness === 'left';

  // Scaled pixel dimensions (never overlapping upper Mission/Map panels)
  const joyPx = Math.round((isCompact ? 96 : 112) * joystickSize);
  const knobPx = Math.round(joyPx * 0.38);
  const joyMaxRadius = Math.round(joyPx * 0.36);
  const firePx = Math.round((isCompact ? 64 : 72) * buttonSize);
  const secPx = Math.round((isCompact ? 42 : 46) * buttonSize);

  // Clean up every active pointer/button state on blur, visibility hide, orientation flip, or unmount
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
    window.addEventListener('orientationchange', handleReset);
    document.addEventListener('visibilitychange', handleReset);
    return () => {
      window.removeEventListener('blur', handleReset);
      window.removeEventListener('orientationchange', handleReset);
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

  // Virtual Analog Joystick (360-degree normalized vector with clean deadzone)
  const updateJoystick = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const deadzone = joyMaxRadius * 0.1;

    if (dist <= deadzone) {
      setStickOffset({ x: 0, y: 0 });
      runtimeState.touchMoveX = 0;
      runtimeState.touchMoveY = 0;
      return;
    }

    const effectiveDist = Math.min(joyMaxRadius, dist) - deadzone;
    const maxEffective = Math.max(1, joyMaxRadius - deadzone);
    const mag = Math.min(1, effectiveDist / maxEffective);
    const ang = Math.atan2(dy, dx);
    const clampVis = Math.min(joyMaxRadius, dist);

    setStickOffset({ x: Math.cos(ang) * clampVis, y: Math.sin(ang) * clampVis });
    runtimeState.touchMoveX = Math.cos(ang) * mag;
    runtimeState.touchMoveY = -Math.sin(ang) * mag;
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

  // Independent Multitouch Camera Rotation Surface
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

  return (
    <div className="fixed inset-0 z-15 pointer-events-none touch-play-surface">
      {/* Open Camera Aiming Swipe Pad (opposite joystick side so movement never interferes) */}
      <div
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={releaseLook}
        onPointerCancel={releaseLook}
        onLostPointerCapture={releaseLook}
        className={`fixed top-14 bottom-0 z-10 pointer-events-auto touch-play-surface ${
          isLeftHanded ? 'left-0 right-[30%]' : 'left-[30%] right-0'
        }`}
        aria-label="Touch camera look pad"
      />

      {/* MOVEMENT CLUSTER: Fixed Safe Corner Transparent Virtual Joystick */}
      <div
        className="fixed z-20 flex items-end pointer-events-auto touch-play-surface"
        style={{
          bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
          ...(isLeftHanded
            ? { right: 'max(0.85rem, env(safe-area-inset-right))' }
            : { left: 'max(0.85rem, env(safe-area-inset-left))' }),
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
          className="relative rounded-full border border-white/25 bg-black/25 backdrop-blur-sm flex items-center justify-center touch-play-surface shadow-xl"
          style={{ width: `${joyPx}px`, height: `${joyPx}px` }}
        >
          {/* Directional crosshair guides inside transparent base */}
          <div className="absolute inset-2 rounded-full border border-white/10 pointer-events-none" />
          <div className="w-2 h-2 rounded-full bg-white/35 pointer-events-none" />
          <div
            className="absolute rounded-full bg-white/85 border-2 border-red-500 shadow-lg pointer-events-none"
            style={{
              width: `${knobPx}px`,
              height: `${knobPx}px`,
              transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* COMBAT CLUSTER: Ergonomic Free Fire / CODM Circular Buttons */}
      <div
        className={`fixed z-20 flex flex-col gap-2 pointer-events-auto touch-play-surface ${
          isLeftHanded ? 'items-start' : 'items-end'
        }`}
        style={{
          bottom: 'max(0.85rem, env(safe-area-inset-bottom))',
          ...(isLeftHanded
            ? { left: 'max(0.85rem, env(safe-area-inset-left))' }
            : { right: 'max(0.85rem, env(safe-area-inset-right))' }),
        }}
      >
        {/* Top Row: Contextual Interact + Compact Weapon Switch Pill */}
        <div className={`flex items-center gap-2 ${isLeftHanded ? 'flex-row-reverse' : ''}`}>
          {interactPrompt && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                const msg = interactNearby();
                if (msg) pushBanner(msg);
              }}
              className="min-h-[40px] px-3 rounded-full bg-amber-500/90 active:bg-amber-400 border border-amber-200 text-zinc-950 font-bold text-[10px] uppercase flex items-center gap-1.5 shadow-lg active:scale-95 transition touch-play-surface"
              aria-label="Interact with nearby object"
            >
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span>Use</span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={cycleUnlockedWeapon}
            className="min-h-[38px] px-3 rounded-full hud-glass-btn text-zinc-100 text-[10px] font-bold uppercase flex items-center gap-1.5 active:scale-95 transition touch-play-surface"
            aria-label="Switch equipped weapon"
          >
            <RefreshCw className="w-3 h-3 text-red-400 shrink-0" />
            <span>{weaponCfg.name.split(' ').slice(-1)[0]}</span>
            <span className="font-mono text-red-400">
              {weaponCfg.isMelee ? '∞' : `${currentMag}/${reserveAmmo}`}
            </span>
          </button>
        </div>

        {/* Arc Row 1: Sprint + Reload + Jump (all cleanly smaller than Fire) */}
        <div className={`flex items-center gap-2 ${isLeftHanded ? 'flex-row-reverse' : ''}`}>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={toggleSprint}
            style={{ width: `${secPx}px`, height: `${secPx}px` }}
            className={`rounded-full font-bold text-[9px] uppercase flex flex-col items-center justify-center leading-none active:scale-95 transition touch-play-surface ${
              sprintActive
                ? 'bg-amber-500/90 border border-amber-200 text-zinc-950 shadow-lg'
                : 'hud-glass-btn text-zinc-200'
            }`}
            aria-pressed={sprintActive}
            aria-label="Toggle sprint"
          >
            <Zap className="w-3.5 h-3.5 mb-0.5" />
            <span>Run</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={startReload}
            style={{ width: `${secPx}px`, height: `${secPx}px` }}
            className={`rounded-full font-bold text-[9px] uppercase flex flex-col items-center justify-center leading-none active:scale-95 transition touch-play-surface ${
              isReloading
                ? 'bg-amber-600/85 border border-amber-300 text-zinc-950 animate-pulse'
                : currentMag === 0 && !weaponCfg.isMelee
                ? 'bg-red-900/85 border border-red-400 text-red-100 animate-pulse'
                : 'hud-glass-btn text-zinc-200'
            }`}
            aria-label="Reload weapon"
          >
            <RotateCw className={`w-3.5 h-3.5 mb-0.5 ${isReloading ? 'animate-spin' : ''}`} />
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
            style={{ width: `${secPx}px`, height: `${secPx}px` }}
            className="rounded-full hud-glass-btn text-sky-300 font-bold text-[9px] uppercase flex flex-col items-center justify-center leading-none active:scale-95 transition touch-play-surface"
            aria-label="Jump"
          >
            <ArrowUp className="w-3.5 h-3.5 mb-0.5" />
            <span>Jump</span>
          </button>
        </div>

        {/* Bottom Primary Combat Arc: Aim + Enlarged Primary FIRE */}
        <div className={`flex items-center gap-3 ${isLeftHanded ? 'flex-row-reverse' : ''}`}>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={toggleAim}
            style={{ width: `${secPx}px`, height: `${secPx}px` }}
            className={`rounded-full font-bold text-[9px] uppercase flex flex-col items-center justify-center leading-none active:scale-95 transition touch-play-surface ${
              aimActive
                ? 'bg-red-700/90 border border-red-300 text-white shadow-lg'
                : 'hud-glass-btn text-zinc-200'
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
            style={{ width: `${firePx}px`, height: `${firePx}px` }}
            className={`rounded-full border-2 font-display text-xs sm:text-sm font-bold uppercase tracking-wider shadow-2xl flex flex-col items-center justify-center leading-none touch-play-surface transition ${
              firingActive
                ? 'bg-red-500 border-white text-white scale-95'
                : 'bg-red-600/85 border-red-200/90 text-white'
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
