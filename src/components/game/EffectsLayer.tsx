import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { ImpactBurst, ShellCasing } from '../../types/game';

// Shared static VFX geometries & materials to prevent per-shot GPU allocations & shader churn
const CASING_PISTOL_GEO = new THREE.CylinderGeometry(0.009, 0.009, 0.042, 6);
const CASING_SHOTGUN_GEO = new THREE.CylinderGeometry(0.015, 0.015, 0.065, 6);
const CASING_BRASS_MAT = new THREE.MeshStandardMaterial({
  color: '#d97706',
  metalness: 0.85,
  roughness: 0.28,
});
const CASING_RED_MAT = new THREE.MeshStandardMaterial({
  color: '#b91c1c',
  metalness: 0.85,
  roughness: 0.28,
});

const TRACER_UNIT_GEO = new THREE.CylinderGeometry(0.018, 0.03, 1, 5);
const TRACER_MAT_GOLD = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.78 });
const TRACER_MAT_SNIPER = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85 });
const TRACER_MAT_ALLY = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.75 });

const SPARK_CORE_GEO = new THREE.OctahedronGeometry(0.12, 0);
const SPARK_RAY_GEO = new THREE.BoxGeometry(0.05, 0.05, 0.2);
const SPARK_MAT_1 = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.9 });
const SPARK_MAT_2 = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.85 });

const DUST_GEO = new THREE.DodecahedronGeometry(0.18, 0);
const DUST_MAT_1 = new THREE.MeshBasicMaterial({ color: '#a8a29e', transparent: true, opacity: 0.48 });
const DUST_MAT_2 = new THREE.MeshBasicMaterial({ color: '#78716c', transparent: true, opacity: 0.38 });

const BLOOD_GEO_LG = new THREE.SphereGeometry(0.2, 6, 6);
const BLOOD_GEO_SM = new THREE.SphereGeometry(0.11, 5, 5);
const BLOOD_MAT_RED = new THREE.MeshBasicMaterial({ color: '#dc2626', transparent: true, opacity: 0.82 });
const BLOOD_MAT_DARK = new THREE.MeshBasicMaterial({ color: '#7f1d1d', transparent: true, opacity: 0.78 });
const BLOOD_MAT_CRIT = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.88 });

const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpDiff = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

export const EffectsLayer: React.FC = () => {
  const tracers = useGameStore((s) => s.tracers);
  const impactBursts = useGameStore((s) => s.impactBursts);
  const shellCasings = useGameStore((s) => s.shellCasings);
  const pruneEffects = useGameStore((s) => s.pruneEffects);

  useFrame(() => {
    if (tracers.length > 0 || impactBursts.length > 0 || shellCasings.length > 0) {
      pruneEffects(performance.now());
    }
  });

  return (
    <group>
      {tracers.map((t) => (
        <TracerBeam key={t.id} from={t.from} to={t.to} color={t.color} />
      ))}
      {impactBursts.map((b) => (
        <BurstEffect key={b.id} burst={b} />
      ))}
      {shellCasings.map((c) => (
        <ShellCasingMesh key={c.id} casing={c} />
      ))}
    </group>
  );
};

const ShellCasingMesh: React.FC<{ casing: ShellCasing }> = React.memo(({ casing }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!ref.current) return;
    const elapsed = Math.max(0, (performance.now() - casing.createdAt) / 1000);
    const g = 14.5;
    const rawY = casing.position[1] + casing.velocity[1] * elapsed - 0.5 * g * elapsed * elapsed;
    const y = rawY < 0.04 ? 0.04 + Math.abs(Math.sin(elapsed * 12)) * 0.05 * Math.max(0, 1 - elapsed) : rawY;
    const damp = elapsed > 0.35 ? 0.35 + (elapsed - 0.35) * 0.28 : elapsed;
    ref.current.position.set(
      casing.position[0] + casing.velocity[0] * damp,
      y,
      casing.position[2] + casing.velocity[2] * damp
    );
    if (rawY >= 0.04) {
      ref.current.rotation.set(
        casing.rotSpeed[0] * elapsed,
        casing.rotSpeed[1] * elapsed,
        casing.rotSpeed[2] * elapsed
      );
    }
  });

  const isShotgun = casing.caliber === 'shotgun';
  return (
    <mesh
      ref={ref}
      position={casing.position}
      geometry={isShotgun ? CASING_SHOTGUN_GEO : CASING_PISTOL_GEO}
      material={isShotgun ? CASING_RED_MAT : CASING_BRASS_MAT}
    />
  );
});

const BurstEffect: React.FC<{ burst: ImpactBurst }> = React.memo(({ burst }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    const age = Math.min(1, Math.max(0, (performance.now() - burst.createdAt) / 420));
    const s = burst.kind === 'dust' ? 0.8 + age * 1.4 : 0.85 + age * 0.55;
    groupRef.current.scale.set(s, s, s);
  });

  if (burst.kind === 'spark') {
    return (
      <group ref={groupRef} position={burst.position}>
        <mesh geometry={SPARK_CORE_GEO} material={SPARK_MAT_1} />
        <mesh position={[0.14, 0.1, 0]} geometry={SPARK_RAY_GEO} material={SPARK_MAT_2} />
        <mesh position={[-0.12, 0.08, 0.1]} geometry={SPARK_RAY_GEO} material={SPARK_MAT_1} />
      </group>
    );
  }

  if (burst.kind === 'dust') {
    return (
      <group ref={groupRef} position={burst.position}>
        <mesh geometry={DUST_GEO} material={DUST_MAT_1} />
        <mesh position={[0.12, 0.1, -0.08]} scale={0.7} geometry={DUST_GEO} material={DUST_MAT_2} />
      </group>
    );
  }

  const primaryMat = burst.color === '#facc15' ? BLOOD_MAT_CRIT : BLOOD_MAT_RED;
  return (
    <group ref={groupRef} position={burst.position}>
      <mesh geometry={BLOOD_GEO_LG} material={primaryMat} />
      <mesh position={[0.14, 0.08, -0.09]} geometry={BLOOD_GEO_SM} material={BLOOD_MAT_DARK} />
      <mesh position={[-0.12, 0.04, 0.1]} geometry={BLOOD_GEO_SM} material={primaryMat} />
    </group>
  );
});

const TracerBeam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  color: string;
}> = React.memo(({ from, to, color }) => {
  const { mid, length, quat } = useMemo(() => {
    _tmpA.set(from[0], from[1], from[2]);
    _tmpB.set(to[0], to[1], to[2]);
    _tmpDiff.subVectors(_tmpB, _tmpA);
    const len = Math.max(0.1, _tmpDiff.length());
    const m: [number, number, number] = [
      _tmpA.x + _tmpDiff.x * 0.5,
      _tmpA.y + _tmpDiff.y * 0.5,
      _tmpA.z + _tmpDiff.z * 0.5,
    ];
    const q = new THREE.Quaternion().setFromUnitVectors(_upAxis, _tmpDiff.normalize());
    return { mid: m, length: len, quat: q };
  }, [from, to]);

  const mat =
    color === '#38bdf8' ? TRACER_MAT_ALLY : color === '#fde047' ? TRACER_MAT_SNIPER : TRACER_MAT_GOLD;

  return (
    <mesh position={mid} quaternion={quat} scale={[1, length, 1]} geometry={TRACER_UNIT_GEO} material={mat} />
  );
});
