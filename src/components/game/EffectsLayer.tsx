import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { ImpactBurst, ShellCasing } from '../../types/game';

export const EffectsLayer: React.FC = () => {
  const tracers = useGameStore((s) => s.tracers);
  const impactBursts = useGameStore((s) => s.impactBursts);
  const shellCasings = useGameStore((s) => s.shellCasings);
  const pruneEffects = useGameStore((s) => s.pruneEffects);

  useFrame(() => {
    pruneEffects(performance.now());
  });

  return (
    <group>
      {tracers.map((t) => (
        <TracerBeam key={t.id} from={t.from} to={t.to} color={t.color} createdAt={t.createdAt} />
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

const ShellCasingMesh: React.FC<{ casing: ShellCasing }> = ({ casing }) => {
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
    <mesh ref={ref} position={casing.position}>
      <cylinderGeometry args={[isShotgun ? 0.015 : 0.009, isShotgun ? 0.015 : 0.009, isShotgun ? 0.065 : 0.042, 6]} />
      <meshStandardMaterial
        color={isShotgun ? '#b91c1c' : '#d97706'}
        metalness={0.85}
        roughness={0.28}
      />
    </mesh>
  );
};

const BurstEffect: React.FC<{ burst: ImpactBurst }> = ({ burst }) => {
  const groupRef = useRef<THREE.Group>(null);
  const spreadRef = useRef(0.24);

  useFrame(() => {
    if (!groupRef.current) return;
    const age = Math.min(1, Math.max(0, (performance.now() - burst.createdAt) / 420));
    spreadRef.current = 0.2 + age * 0.55;
    const s = burst.kind === 'dust' ? 0.8 + age * 1.4 : 0.85 + age * 0.55;
    groupRef.current.scale.set(s, s, s);
  });

  if (burst.kind === 'spark') {
    return (
      <group ref={groupRef} position={burst.position}>
        <mesh>
          <octahedronGeometry args={[0.12, 0]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.14, 0.1, 0]}>
          <boxGeometry args={[0.05, 0.05, 0.2]} />
          <meshBasicMaterial color="#fb923c" transparent opacity={0.85} />
        </mesh>
        <mesh position={[-0.12, 0.08, 0.1]}>
          <boxGeometry args={[0.045, 0.045, 0.18]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.85} />
        </mesh>
      </group>
    );
  }

  if (burst.kind === 'dust') {
    return (
      <group ref={groupRef} position={burst.position}>
        <mesh>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshBasicMaterial color={burst.color || '#a8a29e'} transparent opacity={0.48} />
        </mesh>
        <mesh position={[0.12, 0.1, -0.08]} scale={0.7}>
          <dodecahedronGeometry args={[0.14, 0]} />
          <meshBasicMaterial color="#78716c" transparent opacity={0.38} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef} position={burst.position}>
      <mesh>
        <sphereGeometry args={[0.2, 6, 6]} />
        <meshBasicMaterial color={burst.color || '#dc2626'} transparent opacity={0.82} />
      </mesh>
      <mesh position={[0.14, 0.08, -0.09]}>
        <sphereGeometry args={[0.11, 5, 5]} />
        <meshBasicMaterial color="#7f1d1d" transparent opacity={0.78} />
      </mesh>
      <mesh position={[-0.12, 0.04, 0.1]}>
        <sphereGeometry args={[0.1, 5, 5]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.78} />
      </mesh>
    </group>
  );
};

const TracerBeam: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  createdAt: number;
}> = ({ from, to, color, createdAt }) => {
  const { mid, length, quat } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const diff = b.clone().sub(a);
    const len = Math.max(0.1, diff.length());
    const m = a.clone().addScaledVector(diff, 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
    return { mid: m, length: len, quat: q };
  }, [from, to]);

  const fade = Math.max(0.2, 1 - (performance.now() - createdAt) / 120);

  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[0.018, 0.03, length, 5]} />
      <meshBasicMaterial color={color} transparent opacity={0.78 * fade} />
    </mesh>
  );
};
