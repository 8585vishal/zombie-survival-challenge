import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';

const MAX_RAIN = 2000;

export const WeatherSystem: React.FC = () => {
  const weather = useGameStore((s) => s.weather);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const isRaining = weather === 'light_rain' || weather === 'heavy_rain' || weather === 'thunderstorm';
  const rainMult = weather === 'light_rain' ? 0.35 : 1.0;
  const rainCount = Math.round(GRAPHICS_PRESETS[graphicsQuality].rainCount * rainMult);

  const rainRef = useRef<THREE.InstancedMesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const embersRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const drops = useMemo(() => {
    const arr: { ox: number; oy: number; oz: number; speed: number }[] = [];
    for (let i = 0; i < MAX_RAIN; i++) {
      const a = ((i * 73.13) % 1) * 52 - 26;
      const b = ((i * 37.71) % 1) * 26;
      const c = ((i * 91.37) % 1) * 52 - 26;
      const spd = 21 + ((i * 19.3) % 1) * 11;
      arr.push({ ox: a, oy: b, oz: c, speed: spd });
    }
    return arr;
  }, []);

  const embers = useMemo(() => {
    const arr: { angle: number; radius: number; phase: number; speed: number }[] = [];
    for (let i = 0; i < 20; i++) {
      arr.push({
        angle: i * 1.37,
        radius: 0.15 + ((i * 0.29) % 0.45),
        phase: (i * 0.41) % 1,
        speed: 0.45 + ((i * 0.17) % 0.35),
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const windLean = weather === 'thunderstorm' || weather === 'heavy_rain' ? 0.14 : 0.05;

    if (rainRef.current && isRaining) {
      const px = runtimeState.playerX;
      const pz = runtimeState.playerZ;
      const active = Math.min(MAX_RAIN, rainCount);
      for (let i = 0; i < active; i++) {
        const d = drops[i];
        d.oy -= d.speed * delta;
        if (d.oy < 0.2) d.oy = 25;
        dummy.position.set(px + d.ox, d.oy, pz + d.oz);
        dummy.rotation.set(windLean, 0, -windLean * 0.8);
        dummy.scale.set(1, weather === 'light_rain' ? 0.72 : 1.0, 1);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.count = active;
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.03) * 28;
      cloudsRef.current.position.z = Math.cos(t * 0.025) * 24;
    }

    if (embersRef.current) {
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        const prog = (t * e.speed + e.phase) % 1;
        const y = 0.65 + prog * 3.4;
        const r = e.radius * (1 + prog * 1.4);
        dummy.position.set(
          Math.cos(e.angle + t * 1.2) * r,
          y,
          -1 + Math.sin(e.angle + t * 1.1) * r
        );
        const s = (1 - prog) * 0.85;
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        embersRef.current.setMatrixAt(i, dummy.matrix);
      }
      embersRef.current.instanceMatrix.needsUpdate = true;
    }

    if (runtimeState.lightningFlash > 0) {
      runtimeState.lightningFlash = Math.max(0, runtimeState.lightningFlash - delta * 2.6);
    }
  });

  const flashIntensity = runtimeState.lightningFlash;

  return (
    <group>
      {weather === 'thunderstorm' && flashIntensity > 0.02 && (
        <directionalLight position={[35, 80, -35]} color="#e0f2fe" intensity={flashIntensity * 4.5} />
      )}

      {isRaining && (
        <instancedMesh ref={rainRef} args={[undefined, undefined, MAX_RAIN]} frustumCulled={false}>
          <boxGeometry args={[0.02, 0.74, 0.02]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={weather === 'light_rain' ? 0.22 : 0.34} />
        </instancedMesh>
      )}

      <group ref={cloudsRef} position={[0, 44, 0]}>
        {[
          [-38, 0, -30, 32],
          [26, 3, -40, 38],
          [-22, -2, 28, 30],
          [34, 1, 24, 34],
          [0, 2, -5, 28],
        ].map(([cx, cy, cz, sz], idx) => (
          <mesh key={`cloud_${idx}`} position={[cx, cy, cz]} rotation={[-Math.PI / 2, 0, idx * 0.6]}>
            <circleGeometry args={[sz, 16]} />
            <meshBasicMaterial
              color={isRaining || weather === 'cloudy' ? '#1e293b' : '#334155'}
              transparent
              opacity={isRaining ? 0.36 : weather === 'cloudy' ? 0.25 : weather === 'fog' ? 0.38 : 0.14}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      <instancedMesh ref={embersRef} args={[undefined, undefined, embers.length]} frustumCulled={false}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshBasicMaterial color="#fb923c" />
      </instancedMesh>
    </group>
  );
};
