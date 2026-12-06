import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  CHARACTERS,
  GRAPHICS_PRESETS,
  WEAPONS,
  getSurfaceAtPosition,
} from '../../data/gameData';
import { soundEngine } from '../../audio/soundEngine';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { getEffectiveWeaponStats } from '../../store/weaponUtils';
import { WeaponId } from '../../types/game';
import { clampCameraPosition, computeCameraAimPoint } from './collisionUtils';
import { findNearestInteractable } from './interactionRegistry';
import { WeaponMesh } from './WeaponMesh';

const WEAPON_KEYS: Record<string, WeaponId> = {
  Digit1: 'knife',
  Digit2: 'pistol',
  Digit3: 'shotgun',
  Digit4: 'rifle',
  Digit5: 'sniper',
};

const MUZZLE_LOCAL_OFFSETS: Record<WeaponId, [number, number, number]> = {
  knife: [0, 0.04, 0.34],
  pistol: [0, 0.045, 0.27],
  shotgun: [0, 0.042, 0.68],
  rifle: [0, 0.038, 0.68],
  sniper: [0, 0.04, 0.9],
};

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export const PlayerRig: React.FC = () => {
  const rbRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const thighLRef = useRef<THREE.Group>(null);
  const shinLRef = useRef<THREE.Group>(null);
  const thighRRef = useRef<THREE.Group>(null);
  const shinRRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const forearmLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const forearmRRef = useRef<THREE.Group>(null);
  const handSocketRef = useRef<THREE.Group>(null);
  const muzzleSocketRef = useRef<THREE.Object3D>(null);
  const muzzleLightRef = useRef<THREE.PointLight>(null);
  const flashSpotRef = useRef<THREE.SpotLight>(null);

  const [showMuzzleMesh, setShowMuzzleMesh] = useState(false);

  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const keysRef = useRef<Record<string, boolean>>({});
  const mouseDownLeftRef = useRef(false);
  const mouseDownRightRef = useRef(false);
  const semiTriggerConsumedRef = useRef(false);
  const velSmoothRef = useRef({ vx: 0, vz: 0 });
  const wasGroundedRef = useRef(true);
  const coyoteTimerRef = useRef(0);
  const deathProgressRef = useRef(0);
  const shoulderSmoothRef = useRef(1);
  const syncAccumRef = useRef(0);
  const interactAccumRef = useRef(0);
  const staminaFlushAccumRef = useRef(0);
  const lastInteractCheckPosRef = useRef({ x: 0, z: 0 });
  const stepAccumRef = useRef(0);
  const walkCycleRef = useRef(0);
  const camPosSmooth = useRef(new THREE.Vector3(0.7, 2.5, 5.2));
  const camLookSmooth = useRef(new THREE.Vector3(0, 1.4, -12));
  const tmpVecA = useMemo(() => new THREE.Vector3(), []);
  const tmpVecB = useMemo(() => new THREE.Vector3(), []);

  const { camera, gl } = useThree();

  const screen = useGameStore((s) => s.screen);
  const hp = useGameStore((s) => s.hp);
  const characterId = useGameStore((s) => s.characterId);
  const equippedWeapon = useGameStore((s) => s.equippedWeapon);
  const weaponAttachments = useGameStore((s) => s.weaponAttachments);
  const reloadingUntil = useGameStore((s) => s.reloadingUntil);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const speedRank = useGameStore((s) => s.upgrades.speedRank);
  const staminaRank = useGameStore((s) => s.upgrades.staminaRank);
  const enableShadows = GRAPHICS_PRESETS[graphicsQuality].enableShadows;
  const isReloading = reloadingUntil > performance.now();
  const equippedAttachments = weaponAttachments[equippedWeapon] ?? [];
  const hasTacticalLight = equippedAttachments.includes('tactical_light');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      const store = useGameStore.getState();

      if (e.code === 'KeyI' && (store.screen === 'playing' || store.screen === 'inventory')) {
        if (store.screen === 'playing' && document.pointerLockElement) document.exitPointerLock();
        if (store.screen === 'playing') store.setScreen('inventory');
        else store.navigateBack();
        return;
      }

      if (e.code === 'KeyM' && (store.screen === 'playing' || store.screen === 'missions')) {
        if (store.screen === 'playing' && document.pointerLockElement) document.exitPointerLock();
        if (store.screen === 'playing') store.setScreen('missions');
        else store.navigateBack();
        return;
      }

      if (store.screen !== 'playing' || store.hp <= 0) return;

      if (store.cutscene?.active && (e.code === 'Enter' || e.code === 'Space')) {
        store.skipCutscene();
        return;
      }

      if (e.code === 'F1') { store.setCompanionCommand('follow'); return; }
      if (e.code === 'F2') { store.setCompanionCommand('hold'); return; }
      if (e.code === 'F3') { store.setCompanionCommand('attack'); return; }
      if (e.code === 'F4') { store.setCompanionCommand('return'); return; }

      if (e.code === 'KeyC' || e.code === 'ControlLeft') {
        runtimeState.crouching = !runtimeState.crouching;
      } else if (e.code === 'KeyQ') {
        runtimeState.cameraShoulder = runtimeState.cameraShoulder === 1 ? -1 : 1;
      } else if (e.code === 'KeyF') {
        store.toggleFlashlight();
      } else if (e.code === 'KeyR') {
        store.startReload();
      } else if (e.code === 'KeyE') {
        if (e.repeat) return;
        const msg = store.interactNearby();
        if (msg) store.pushBanner(msg);
      } else if (WEAPON_KEYS[e.code]) {
        store.switchWeapon(WEAPON_KEYS[e.code]);
        semiTriggerConsumedRef.current = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const lastTouchTimeRef = { current: 0 };

    const onPointerDownTrackTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        lastTouchTimeRef.current = performance.now();
      }
    };

    const isSyntheticMouseFromTouch = () => performance.now() - lastTouchTimeRef.current < 700;

    const onMouseMove = (e: MouseEvent) => {
      if (isSyntheticMouseFromTouch()) return;
      const st = useGameStore.getState();
      if (st.screen !== 'playing' || st.hp <= 0) return;
      const locked = document.pointerLockElement === gl.domElement;
      if (!locked && !mouseDownRightRef.current && !mouseDownLeftRef.current) return;
      const sens = 0.0023 * st.mouseSensitivity * (runtimeState.aiming ? 0.68 : 1.0);
      runtimeState.playerYaw -= e.movementX * sens;
      runtimeState.playerPitch = Math.max(-0.55, Math.min(0.95, runtimeState.playerPitch + e.movementY * sens));
    };

    const onMouseDown = (e: MouseEvent) => {
      if (isSyntheticMouseFromTouch()) return;
      const st = useGameStore.getState();
      if (st.screen !== 'playing' || st.hp <= 0 || st.mobileControls) return;
      if (e.target !== gl.domElement) return;
      if (e.button === 0) {
        mouseDownLeftRef.current = true;
        semiTriggerConsumedRef.current = false;
        if (document.pointerLockElement !== gl.domElement) {
          gl.domElement.requestPointerLock?.();
        }
      } else if (e.button === 2) {
        mouseDownRightRef.current = true;
        runtimeState.aiming = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        mouseDownLeftRef.current = false;
        semiTriggerConsumedRef.current = false;
      }
      if (e.button === 2) {
        mouseDownRightRef.current = false;
        runtimeState.aiming = false;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (useGameStore.getState().screen === 'playing') e.preventDefault();
    };

    const clearHeldInputs = () => {
      keysRef.current = {};
      mouseDownLeftRef.current = false;
      mouseDownRightRef.current = false;
      semiTriggerConsumedRef.current = false;
      runtimeState.aiming = false;
    };

    window.addEventListener('blur', clearHeldInputs);
    document.addEventListener('visibilitychange', clearHeldInputs);
    window.addEventListener('pointerdown', onPointerDownTrackTouch, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('blur', clearHeldInputs);
      document.removeEventListener('visibilitychange', clearHeldInputs);
      window.removeEventListener('pointerdown', onPointerDownTrackTouch);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl.domElement]);

  // Reset physics body & animation state when starting or respawning
  useEffect(() => {
    if (screen !== 'playing') {
      keysRef.current = {};
      mouseDownLeftRef.current = false;
      mouseDownRightRef.current = false;
      runtimeState.aiming = false;
      return;
    }
    if (rbRef.current) {
      deathProgressRef.current = 0;
      const pos = useGameStore.getState().playerPos;
      const cur = rbRef.current.translation();
      if (Math.hypot(cur.x - pos[0], cur.z - pos[2]) > 4 || cur.y < 0.2) {
        rbRef.current.setTranslation({ x: pos[0], y: 1.2, z: pos[2] }, true);
        rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
        velSmoothRef.current = { vx: 0, vz: 0 };
      }
    }
  }, [screen]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const isDead = store.hp <= 0 || store.screen === 'gameover';

    if ((store.screen !== 'playing' && store.screen !== 'gameover') || !rbRef.current) return;

    const now = performance.now();
    const pos = rbRef.current.translation();
    const curVel = rbRef.current.linvel();

    // Anti-void safety clamp
    if (pos.y < -1.5) {
      rbRef.current.setTranslation({ x: pos.x, y: 1.5, z: pos.z }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    // Handle Death Animation Pose even behind GameOver overlay
    if (isDead) {
      rbRef.current.setLinvel({ x: 0, y: Math.min(0, curVel.y), z: 0 }, true);
      deathProgressRef.current = Math.min(1, deathProgressRef.current + dt * 2.2);
      if (visualRef.current) {
        visualRef.current.position.set(pos.x, Math.max(0.15, pos.y - 0.9 - deathProgressRef.current * 0.45), pos.z);
        visualRef.current.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, deathProgressRef.current);
      }
      return;
    }

    if (visualRef.current) {
      visualRef.current.rotation.x = 0;
    }

    store.finishReloadIfReady(now);
    store.tickSurvival(dt);

    // Cutscene cinematic camera pan (skippable via Enter/Space or UI button)
    if (store.cutscene?.active) {
      rbRef.current.setLinvel({ x: 0, y: Math.min(0, curVel.y), z: 0 }, true);
      const cs = store.cutscene;
      camPosSmooth.current.lerp(tmpVecA.set(cs.camPos[0], cs.camPos[1], cs.camPos[2]), 1 - Math.exp(-3.5 * dt));
      camLookSmooth.current.lerp(tmpVecB.set(cs.lookAt[0], cs.lookAt[1], cs.lookAt[2]), 1 - Math.exp(-4.5 * dt));
      camera.position.copy(camPosSmooth.current);
      camera.lookAt(camLookSmooth.current);
      return;
    }

    store.updateSurvivors(dt);

    // Camera-relative movement input
    const k = keysRef.current;
    let moveF = 0;
    let moveR = 0;
    if (k.KeyW || k.ArrowUp) moveF += 1;
    if (k.KeyS || k.ArrowDown) moveF -= 1;
    if (k.KeyD || k.ArrowRight) moveR += 1;
    if (k.KeyA || k.ArrowLeft) moveR -= 1;

    const touchForward =
      runtimeState.touchAutoLock && runtimeState.touchMoveY >= -0.05
        ? Math.max(runtimeState.touchMoveY, 1)
        : runtimeState.touchMoveY;
    moveF += touchForward;
    moveR += runtimeState.touchMoveX;

    const inputLen = Math.hypot(moveF, moveR);
    if (inputLen > 1) {
      moveF /= inputLen;
      moveR /= inputLen;
    }

    const reloadingNow = store.reloadingUntil > now;
    const wantsSprint =
      (k.ShiftLeft || k.ShiftRight || runtimeState.touchSprint) &&
      inputLen > 0.15 &&
      !runtimeState.crouching &&
      !runtimeState.aiming;
    const canSprint = wantsSprint && runtimeState.stamina > 2;
    runtimeState.sprinting = canSprint;

    if (canSprint) {
      runtimeState.stamina = Math.max(0, runtimeState.stamina - 17 * dt);
    } else if (runtimeState.stamina < store.maxStamina) {
      runtimeState.stamina = Math.min(store.maxStamina, runtimeState.stamina + (15 + staminaRank * 4) * dt);
    }
    staminaFlushAccumRef.current += dt;
    if (
      staminaFlushAccumRef.current >= 0.16 &&
      Math.abs(runtimeState.stamina - store.stamina) >= 0.35
    ) {
      staminaFlushAccumRef.current = 0;
      if (runtimeState.stamina < store.stamina) {
        store.consumeStamina(store.stamina - runtimeState.stamina);
      } else {
        store.regenStamina(runtimeState.stamina - store.stamina);
      }
    }

    const baseSpeed =
      (runtimeState.crouching ? 3.4 : canSprint ? 10.2 : runtimeState.aiming ? 4.2 : 6.4) *
      (1 + speedRank * 0.07);

    const yaw = runtimeState.playerYaw;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const targetVx = (fwdX * moveF + rightX * moveR) * baseSpeed;
    const targetVz = (fwdZ * moveF + rightZ * moveR) * baseSpeed;

    // Ground & coyote-time detection
    const grounded = Math.abs(curVel.y) < 0.4 && pos.y < 1.85;
    if (grounded) {
      coyoteTimerRef.current = 0.12;
      if (!wasGroundedRef.current && curVel.y < -2.2) {
        runtimeState.landingTimer = 0.22;
        soundEngine.play('landThud');
      }
    } else {
      coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt);
    }
    wasGroundedRef.current = grounded;
    runtimeState.grounded = grounded;

    // Smooth acceleration & deceleration curves
    const accelRate = inputLen > 0.05 ? (grounded ? 13.5 : 4.5) : grounded ? 16.0 : 1.5;
    velSmoothRef.current.vx = THREE.MathUtils.damp(velSmoothRef.current.vx, targetVx, accelRate, dt);
    velSmoothRef.current.vz = THREE.MathUtils.damp(velSmoothRef.current.vz, targetVz, accelRate, dt);

    let vy = curVel.y;
    if ((k.Space || runtimeState.touchJump) && coyoteTimerRef.current > 0 && store.stamina >= 8) {
      vy = 7.4;
      coyoteTimerRef.current = 0;
      runtimeState.touchJump = false;
      store.consumeStamina(8);
    }

    rbRef.current.setLinvel({ x: velSmoothRef.current.vx, y: vy, z: velSmoothRef.current.vz }, true);

    const planarSpeed = Math.hypot(velSmoothRef.current.vx, velSmoothRef.current.vz);
    runtimeState.playerX = pos.x;
    runtimeState.playerY = pos.y;
    runtimeState.playerZ = pos.z;
    runtimeState.playerVx = velSmoothRef.current.vx;
    runtimeState.playerVz = velSmoothRef.current.vz;
    runtimeState.playerSpeed = planarSpeed;

    // Update 3D spatial audio listener
    soundEngine.updateListener(pos.x, pos.y + 0.6, pos.z, yaw);

    // Surface-specific footsteps
    if (grounded && planarSpeed > 0.7) {
      stepAccumRef.current += dt * (canSprint ? 2.6 : runtimeState.crouching ? 1.2 : 1.75);
      if (stepAccumRef.current >= 1) {
        stepAccumRef.current = 0;
        soundEngine.playFootstep(getSurfaceAtPosition(pos.x, pos.z));
      }
    }

    // Decay transient combat/recovery timers
    if (runtimeState.recoilPitch > 0) runtimeState.recoilPitch = Math.max(0, runtimeState.recoilPitch - dt * 0.62);
    if (runtimeState.recoilSpread > 0) runtimeState.recoilSpread = Math.max(0, runtimeState.recoilSpread - dt * 0.24);
    if (runtimeState.shootAnimTimer > 0) runtimeState.shootAnimTimer = Math.max(0, runtimeState.shootAnimTimer - dt);
    if (runtimeState.hurtAnimTimer > 0) runtimeState.hurtAnimTimer = Math.max(0, runtimeState.hurtAnimTimer - dt);
    if (runtimeState.landingTimer > 0) runtimeState.landingTimer = Math.max(0, runtimeState.landingTimer - dt);
    if (runtimeState.cameraShake > 0) runtimeState.cameraShake = Math.max(0, runtimeState.cameraShake - dt * 1.8);

    // Character Facing Yaw: lock smoothly to camera aim while aiming/shooting/reloading,
    // otherwise turn smoothly toward camera-relative movement vector.
    const aimingOrFiring = runtimeState.aiming || runtimeState.shootAnimTimer > 0 || reloadingNow;
    const prevFacing = runtimeState.charFacingYaw;
    const moveTargetYaw =
      planarSpeed > 0.65
        ? Math.atan2(-velSmoothRef.current.vx, -velSmoothRef.current.vz)
        : runtimeState.charFacingYaw;
    const targetFacingYaw = aimingOrFiring ? yaw : moveTargetYaw;
    runtimeState.charFacingYaw = dampAngle(
      runtimeState.charFacingYaw,
      targetFacingYaw,
      aimingOrFiring ? 18 : 11,
      dt
    );
    let angDiff = ((runtimeState.charFacingYaw - prevFacing + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (angDiff < -Math.PI) angDiff += Math.PI * 2;
    runtimeState.turnRate = THREE.MathUtils.clamp(angDiff / Math.max(0.001, dt), -8, 8);

    // Multi-joint Hierarchical Skeletal Animation Blending
    const speedRatio = THREE.MathUtils.clamp(planarSpeed / 9.8, 0, 1);
    const freq = canSprint ? 13 : runtimeState.crouching ? 6.2 : 9.2;
    if (speedRatio > 0.05 && grounded) {
      walkCycleRef.current += dt * freq;
    }
    const gSin = Math.sin(walkCycleRef.current) * speedRatio;
    const gCos = Math.cos(walkCycleRef.current) * speedRatio;
    const breath = Math.sin(clock.elapsedTime * 2.1) * 0.018;
    const crouchFactor = runtimeState.crouching ? 1 : 0;
    const landDip = runtimeState.landingTimer > 0 ? Math.sin((runtimeState.landingTimer / 0.22) * Math.PI) * 0.18 : 0;

    if (visualRef.current) {
      visualRef.current.position.set(pos.x, pos.y - 0.92, pos.z);
      // +Z is forward on our local humanoid mesh -> rotation.y = charFacingYaw + PI points local +Z along forward
      visualRef.current.rotation.y = runtimeState.charFacingYaw + Math.PI;
    }

    if (pelvisRef.current) {
      const targetHipY = 0.88 - crouchFactor * 0.28 + Math.abs(gSin) * 0.04 - landDip + (grounded ? 0 : 0.08);
      pelvisRef.current.position.y = THREE.MathUtils.damp(pelvisRef.current.position.y, targetHipY, 15, dt);
      pelvisRef.current.rotation.z = THREE.MathUtils.damp(
        pelvisRef.current.rotation.z,
        -runtimeState.turnRate * 0.025,
        10,
        dt
      );
    }

    if (spineRef.current) {
      const aimLean = aimingOrFiring ? 0.05 : 0;
      const moveLean = canSprint ? 0.24 : crouchFactor * 0.34 + speedRatio * 0.08;
      const hurtKick = runtimeState.hurtAnimTimer > 0 ? -0.34 : 0;
      const shootKick = runtimeState.shootAnimTimer > 0 ? -0.1 : 0;
      spineRef.current.rotation.x = THREE.MathUtils.damp(
        spineRef.current.rotation.x,
        aimLean + moveLean + hurtKick + shootKick + breath,
        15,
        dt
      );
      // Shoulder twist toward camera yaw when strafing/aiming
      let yawDelta = ((yaw - runtimeState.charFacingYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      spineRef.current.rotation.y = THREE.MathUtils.damp(
        spineRef.current.rotation.y,
        THREE.MathUtils.clamp(yawDelta, -0.5, 0.5),
        14,
        dt
      );
    }

    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.damp(
        headRef.current.rotation.x,
        runtimeState.playerPitch * 0.55 + (runtimeState.hurtAnimTimer > 0 ? -0.25 : 0),
        14,
        dt
      );
    }

    // Thighs & Shins (knees bend naturally!)
    if (thighLRef.current && shinLRef.current && thighRRef.current && shinRRef.current) {
      const amp = canSprint ? 0.86 : crouchFactor ? 0.45 : 0.62;
      const targetThighL = grounded ? -gSin * amp - crouchFactor * 0.42 : -0.55;
      const targetThighR = grounded ? gSin * amp - crouchFactor * 0.42 : 0.25;
      const targetShinL = grounded
        ? Math.max(0.08, gCos * 0.55 + 0.15) + crouchFactor * 0.72 + landDip * 2.2
        : 0.95;
      const targetShinR = grounded
        ? Math.max(0.08, -gCos * 0.55 + 0.15) + crouchFactor * 0.72 + landDip * 2.2
        : 0.45;

      thighLRef.current.rotation.x = THREE.MathUtils.damp(thighLRef.current.rotation.x, targetThighL, 14, dt);
      thighRRef.current.rotation.x = THREE.MathUtils.damp(thighRRef.current.rotation.x, targetThighR, 14, dt);
      shinLRef.current.rotation.x = THREE.MathUtils.damp(shinLRef.current.rotation.x, targetShinL, 14, dt);
      shinRRef.current.rotation.x = THREE.MathUtils.damp(shinRRef.current.rotation.x, targetShinR, 14, dt);
    }

    // Right Weapon Arm + Left Support Arm (Note: on +Z-facing mesh, -X is anatomical Right Arm!)
    const isTwoHanded = equippedWeapon === 'rifle' || equippedWeapon === 'shotgun' || equippedWeapon === 'sniper';
    const pitchAim = runtimeState.playerPitch;
    if (armRRef.current && forearmRRef.current && armLRef.current && forearmLRef.current && handSocketRef.current) {
      let rShoulderX = -0.35;
      let rForearmX = -0.55;
      let lShoulderX = gSin * 0.48 - 0.1;
      let lForearmX = -0.45;
      let handRotX = 0;

      if (reloadingNow) {
        const reloadPulse = Math.sin(clock.elapsedTime * 11) * 0.22;
        rShoulderX = -0.78;
        rForearmX = -0.82 + reloadPulse * 0.3;
        lShoulderX = -0.95;
        lForearmX = -1.1 + reloadPulse;
        handRotX = -0.25;
      } else if (equippedWeapon === 'knife') {
        const slash = runtimeState.shootAnimTimer > 0 ? Math.sin((runtimeState.shootAnimTimer / 0.24) * Math.PI) : 0;
        rShoulderX = aimingOrFiring ? -1.05 - slash * 1.15 : gSin * 0.45 - 0.25;
        rForearmX = aimingOrFiring ? -0.45 : -0.55;
        lShoulderX = -gSin * 0.48 - 0.15;
        lForearmX = -0.4;
      } else if (aimingOrFiring || !canSprint) {
        // Aim / Tactical Ready Pose synced with vertical pitch + recoil
        const recoilLift = runtimeState.shootAnimTimer > 0 ? (runtimeState.aiming ? -0.18 : -0.28) : 0;
        rShoulderX = -1.18 + pitchAim * 0.65 + recoilLift;
        rForearmX = -0.36;
        if (isTwoHanded) {
          lShoulderX = -1.12 + pitchAim * 0.6 + recoilLift * 0.8;
          lForearmX = -0.62;
        } else if (runtimeState.aiming) {
          // Two-handed Weaver pistol stance
          lShoulderX = -1.15 + pitchAim * 0.65 + recoilLift * 0.8;
          lForearmX = -0.52;
        } else {
          lShoulderX = -gSin * 0.45 - 0.2;
          lForearmX = -0.5;
        }
      } else {
        // Sprinting low-ready weapon carry
        rShoulderX = -0.52 + gSin * 0.28;
        rForearmX = -0.95;
        lShoulderX = -gSin * 0.55 - 0.2;
        lForearmX = -0.85;
      }

      armRRef.current.rotation.x = THREE.MathUtils.damp(armRRef.current.rotation.x, rShoulderX, 18, dt);
      forearmRRef.current.rotation.x = THREE.MathUtils.damp(forearmRRef.current.rotation.x, rForearmX, 18, dt);
      armLRef.current.rotation.x = THREE.MathUtils.damp(armLRef.current.rotation.x, lShoulderX, 16, dt);
      forearmLRef.current.rotation.x = THREE.MathUtils.damp(forearmLRef.current.rotation.x, lForearmX, 16, dt);
      handSocketRef.current.rotation.x = THREE.MathUtils.damp(handSocketRef.current.rotation.x, handRotX, 16, dt);
    }

    // Over-the-Shoulder Camera with Shoulder Switching, Smooth Zoom & Anti-Clip Clamp
    shoulderSmoothRef.current = THREE.MathUtils.damp(
      shoulderSmoothRef.current,
      runtimeState.cameraShoulder,
      12,
      dt
    );
    const camDist = runtimeState.aiming ? (equippedWeapon === 'sniper' ? 2.15 : 2.65) : 4.9;
    const shoulderOffset = (runtimeState.aiming ? 0.78 : 0.68) * shoulderSmoothRef.current;
    const camHeight = runtimeState.crouching ? 1.24 : 1.72;
    const effPitch = Math.max(-0.58, Math.min(0.95, runtimeState.playerPitch - runtimeState.recoilPitch));

    const shake = runtimeState.cameraShake;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    // Pivot sits near character upper back/shoulder so camera collision ray starts cleanly outside body
    const pivotX = pos.x + rightX * shoulderOffset * 0.35;
    const pivotY = pos.y + (runtimeState.crouching ? 0.45 : 0.78);
    const pivotZ = pos.z + rightZ * shoulderOffset * 0.35;

    const rawCamX =
      pos.x + Math.sin(yaw) * Math.cos(effPitch) * camDist + rightX * shoulderOffset + sx;
    const rawCamY = Math.max(0.65, pos.y + camHeight + Math.sin(effPitch) * camDist + sy);
    const rawCamZ =
      pos.z + Math.cos(yaw) * Math.cos(effPitch) * camDist + rightZ * shoulderOffset;

    const [safeCamX, safeCamY, safeCamZ] = clampCameraPosition(pivotX, pivotY, pivotZ, rawCamX, rawCamY, rawCamZ);
    camPosSmooth.current.lerp(tmpVecA.set(safeCamX, safeCamY, safeCamZ), 1 - Math.exp(-20 * dt));
    // Re-clamp smoothed position so fast camera pans never clip geometry mid-lerp
    const [finalCamX, finalCamY, finalCamZ] = clampCameraPosition(
      pivotX,
      pivotY,
      pivotZ,
      camPosSmooth.current.x,
      camPosSmooth.current.y,
      camPosSmooth.current.z
    );
    camera.position.set(finalCamX, finalCamY, finalCamZ);

    // Camera look point straight down the view ray from shoulder pivot
    const camFwdX = -Math.sin(yaw) * Math.cos(effPitch);
    const camFwdY = -Math.sin(effPitch);
    const camFwdZ = -Math.cos(yaw) * Math.cos(effPitch);
    const lookTarget = tmpVecB.set(
      pivotX + rightX * shoulderOffset * 0.65 + camFwdX * 26,
      pivotY + 0.1 + camFwdY * 26,
      pivotZ + rightZ * shoulderOffset * 0.65 + camFwdZ * 26
    );
    camLookSmooth.current.lerp(lookTarget, 1 - Math.exp(-24 * dt));
    camera.lookAt(camLookSmooth.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const effStats = getEffectiveWeaponStats(
        store.equippedWeapon,
        store.weaponLevels[store.equippedWeapon],
        store.weaponDurability[store.equippedWeapon],
        store.weaponAttachments[store.equippedWeapon]
      );
      const baseAimFov = (equippedWeapon === 'sniper' ? 30 : 42) + effStats.adsFovDelta;
      const targetFov = runtimeState.aiming ? Math.max(18, baseAimFov) : canSprint ? 67 : 58;
      if (Math.abs(camera.fov - targetFov) > 0.08) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-12 * dt));
        camera.updateProjectionMatrix();
      }
    }

    // Aim Raycast for Flashlight + True Muzzle Ballistic Convergence
    const rayDir = tmpVecA.copy(camLookSmooth.current).sub(camera.position).normalize();
    if (flashSpotRef.current) {
      const hasLightMod = (store.weaponAttachments[store.equippedWeapon] ?? []).includes('tactical_light');
      spotTarget.position.set(
        pos.x + rayDir.x * 16,
        Math.max(0.2, pos.y + 0.4 + rayDir.y * 14),
        pos.z + rayDir.z * 16
      );
      flashSpotRef.current.intensity = store.flashlightOn ? (hasLightMod ? 46 : 34) : 0;
      flashSpotRef.current.distance = hasLightMod ? 56 : 44;
    }

    // Firing with Semi-Auto vs Full-Auto & Reload Lock
    const weaponCfg = WEAPONS[store.equippedWeapon];
    const triggerHeld = mouseDownLeftRef.current || runtimeState.touchFire;
    if (!triggerHeld) {
      semiTriggerConsumedRef.current = false;
    }
    const canPullTrigger =
      triggerHeld &&
      !reloadingNow &&
      (weaponCfg.fireMode === 'auto' || !semiTriggerConsumedRef.current);

    if (canPullTrigger) {
      const camToPlayer = Math.hypot(
        pos.x - camera.position.x,
        pos.y + 0.5 - camera.position.y,
        pos.z - camera.position.z
      );
      const aimTargetPoint = computeCameraAimPoint(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        rayDir.x,
        rayDir.y,
        rayDir.z,
        camToPlayer + 0.35,
        weaponCfg.range + 8,
        runtimeState.zombies
      );

      // Compute exact world position of gun barrel muzzle socket
      let muzzleOrigin: [number, number, number] = [
        pos.x + rightX * 0.32 + fwdX * 0.72,
        pos.y + (runtimeState.crouching ? 0.14 : 0.44),
        pos.z + rightZ * 0.32 + fwdZ * 0.72,
      ];
      if (muzzleSocketRef.current) {
        muzzleSocketRef.current.getWorldPosition(tmpVecB);
        muzzleOrigin = [tmpVecB.x, tmpVecB.y, tmpVecB.z];
      }

      const fireVecX = aimTargetPoint[0] - muzzleOrigin[0];
      const fireVecY = aimTargetPoint[1] - muzzleOrigin[1];
      const fireVecZ = aimTargetPoint[2] - muzzleOrigin[2];
      const fLen = Math.hypot(fireVecX, fireVecY, fireVecZ) || 1;

      const fired = store.fireWeapon(muzzleOrigin, [fireVecX / fLen, fireVecY / fLen, fireVecZ / fLen], now);
      if (weaponCfg.fireMode !== 'auto') {
        semiTriggerConsumedRef.current = true;
      }
      void fired;
    }

    // Muzzle flash light
    const flashOn = runtimeState.muzzleFlashTimer > 0;
    if (flashOn) runtimeState.muzzleFlashTimer = Math.max(0, runtimeState.muzzleFlashTimer - dt);
    if (flashOn !== showMuzzleMesh) setShowMuzzleMesh(flashOn);
    if (muzzleLightRef.current) {
      muzzleLightRef.current.intensity = flashOn ? 11 : 0;
    }

    // Instant spatial interaction lookup (~20 Hz or >0.15m displacement, only writes Zustand on change)
    interactAccumRef.current += dt;
    const movedSinceCheck =
      Math.hypot(pos.x - lastInteractCheckPosRef.current.x, pos.z - lastInteractCheckPosRef.current.z) > 0.15;
    if (movedSinceCheck || interactAccumRef.current >= 0.08) {
      interactAccumRef.current = 0;
      lastInteractCheckPosRef.current.x = pos.x;
      lastInteractCheckPosRef.current.z = pos.z;
      const cand = findNearestInteractable(
        pos.x,
        pos.z,
        store.lootNodes,
        store.survivors,
        store.doors,
        store.vehicleRepaired
      );
      const nextPrompt = cand?.prompt ?? null;
      if (nextPrompt !== runtimeState.activeInteractPrompt) {
        runtimeState.activeInteractPrompt = nextPrompt;
        runtimeState.activeInteractId = cand?.id ?? null;
        store.setInteractPrompt(nextPrompt);
      }
    }

    // Throttled store position & zone checkpoint sync (~2.5 Hz)
    syncAccumRef.current += dt;
    if (syncAccumRef.current >= 0.4) {
      syncAccumRef.current = 0;
      store.syncPlayerPosition(pos.x, pos.y, pos.z);
    }
  });

  const charColor = CHARACTERS[characterId].accentColor;
  const muzzleOffset = MUZZLE_LOCAL_OFFSETS[equippedWeapon];

  return (
    <>
      <primitive object={spotTarget} />
      <RigidBody
        ref={rbRef}
        colliders={false}
        mass={1}
        type="dynamic"
        position={[0, 1.2, 0]}
        enabledRotations={[false, false, false]}
        linearDamping={0.35}
        friction={0}
      >
        <CapsuleCollider args={[0.52, 0.36]} />
      </RigidBody>

      {/* Hierarchical Articulated Humanoid Survivor Rig (local +Z forward, -X = Right Side) */}
      <group ref={visualRef} position={[0, 0.3, 0]}>
        <spotLight
          ref={flashSpotRef}
          position={[-0.32, 1.28, 0.26]}
          target={spotTarget}
          angle={0.46}
          penumbra={0.55}
          distance={hasTacticalLight ? 56 : 44}
          decay={1.45}
          color="#f8fafc"
          intensity={flashlightOn ? (hasTacticalLight ? 46 : 34) : 0}
          castShadow={enableShadows}
        />

        <group ref={pelvisRef} position={[0, 0.88, 0]}>
          {/* Pelvis Core */}
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.18, 0.26]} />
            <meshStandardMaterial color="#18181b" roughness={0.85} />
          </mesh>

          {/* Anatomical Right Leg (-X) */}
          <group ref={thighRRef} position={[-0.14, -0.04, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.095, 0.26, 4, 8]} />
              <meshStandardMaterial color="#1f2937" roughness={0.86} />
            </mesh>
            <group ref={shinRRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow>
                <capsuleGeometry args={[0.08, 0.26, 4, 8]} />
                <meshStandardMaterial color="#18181b" roughness={0.88} />
              </mesh>
              <mesh position={[0, -0.4, 0.05]} castShadow>
                <boxGeometry args={[0.15, 0.12, 0.27]} />
                <meshStandardMaterial color="#09090b" roughness={0.92} />
              </mesh>
            </group>
          </group>

          {/* Anatomical Left Leg (+X) */}
          <group ref={thighLRef} position={[0.14, -0.04, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.095, 0.26, 4, 8]} />
              <meshStandardMaterial color="#1f2937" roughness={0.86} />
            </mesh>
            <group ref={shinLRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow>
                <capsuleGeometry args={[0.08, 0.26, 4, 8]} />
                <meshStandardMaterial color="#18181b" roughness={0.88} />
              </mesh>
              <mesh position={[0, -0.4, 0.05]} castShadow>
                <boxGeometry args={[0.15, 0.12, 0.27]} />
                <meshStandardMaterial color="#09090b" roughness={0.92} />
              </mesh>
            </group>
          </group>

          {/* Upper Spine, Torso, Armor Vest, Backpack, Arms & Head */}
          <group ref={spineRef} position={[0, 0.08, 0]}>
            <mesh position={[0, 0.3, 0]} castShadow>
              <boxGeometry args={[0.52, 0.6, 0.3]} />
              <meshStandardMaterial color={charColor} roughness={0.74} metalness={0.08} />
            </mesh>
            {/* Tactical Plate Carrier */}
            <mesh position={[0, 0.33, 0]} castShadow>
              <boxGeometry args={[0.44, 0.42, 0.34]} />
              <meshStandardMaterial color="#18181b" roughness={0.82} metalness={0.18} />
            </mesh>
            {/* Backpack + Bedroll */}
            <mesh position={[0, 0.33, -0.24]} castShadow>
              <boxGeometry args={[0.4, 0.5, 0.2]} />
              <meshStandardMaterial color="#3f3f46" roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.6, -0.24]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 0.36, 8]} />
              <meshStandardMaterial color="#57534e" roughness={0.9} />
            </mesh>

            {/* Neck & Head */}
            <group ref={headRef} position={[0, 0.68, 0]}>
              <mesh position={[0, 0.14, 0]} castShadow>
                <sphereGeometry args={[0.2, 12, 12]} />
                <meshStandardMaterial color="#fed7aa" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.26, -0.02]} castShadow>
                <cylinderGeometry args={[0.21, 0.22, 0.11, 10]} />
                <meshStandardMaterial color="#1f2937" roughness={0.86} />
              </mesh>
              <mesh position={[0, 0.22, 0.16]}>
                <boxGeometry args={[0.26, 0.035, 0.13]} />
                <meshStandardMaterial color="#111827" roughness={0.82} />
              </mesh>
            </group>

            {/* Anatomical Left Support Arm (+X) */}
            <group ref={armLRef} position={[0.33, 0.52, 0.02]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <capsuleGeometry args={[0.072, 0.2, 4, 8]} />
                <meshStandardMaterial color="#27272a" roughness={0.8} />
              </mesh>
              <group ref={forearmLRef} position={[0, -0.29, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.062, 0.2, 4, 8]} />
                  <meshStandardMaterial color="#3f3f46" roughness={0.78} />
                </mesh>
                <mesh position={[0, -0.28, 0]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              </group>
            </group>

            {/* Anatomical Right Dominant Weapon Arm (-X) -> aligned with Screen Right! */}
            <group ref={armRRef} position={[-0.33, 0.52, 0.02]}>
              <mesh position={[0, -0.15, 0]} castShadow>
                <capsuleGeometry args={[0.072, 0.2, 4, 8]} />
                <meshStandardMaterial color="#27272a" roughness={0.8} />
              </mesh>
              <group ref={forearmRRef} position={[0, -0.29, 0]}>
                <mesh position={[0, -0.14, 0]} castShadow>
                  <capsuleGeometry args={[0.062, 0.2, 4, 8]} />
                  <meshStandardMaterial color="#3f3f46" roughness={0.78} />
                </mesh>
                {/* Hand Socket oriented +Z forward when forearm raises (-90 deg pitch) */}
                <group ref={handSocketRef} position={[0, -0.29, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                  <mesh position={[0, 0, 0]}>
                    <sphereGeometry args={[0.055, 8, 8]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.9} />
                  </mesh>
                  <WeaponMesh
                    weaponId={equippedWeapon}
                    muzzleFlash={showMuzzleMesh}
                    isReloading={isReloading}
                    attachments={equippedAttachments}
                  />
                  <object3D ref={muzzleSocketRef} position={muzzleOffset} />
                  <pointLight
                    ref={muzzleLightRef}
                    position={muzzleOffset}
                    color="#fbbf24"
                    intensity={0}
                    distance={9}
                  />
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </>
  );
};
