import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../../data/gameData';
import { useGameStore } from '../../store/useGameStore';
import { checkWebGLSupport } from '../../utils/webglDetector';
import { EffectsLayer } from './EffectsLayer';
import { EnvironmentMap } from './EnvironmentMap';
import { PlayerRig } from './PlayerRig';
import { WeatherSystem } from './WeatherSystem';
import { ZombieManager } from './ZombieManager';

export const GameWorld: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const [contextLost, setContextLost] = useState(false);

  const webglCheck = useMemo(() => checkWebGLSupport(), []);

  if (!webglCheck.supported || contextLost) {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="max-w-md bg-zinc-900 border border-red-800/70 rounded-xl p-6 space-y-4 shadow-2xl">
          <h2 className="font-display text-2xl font-bold uppercase text-red-400">
            {contextLost ? 'Graphics Context Interrupted' : 'WebGL Required'}
          </h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {contextLost
              ? 'Your GPU driver reset the WebGL 3D context. Reload the page or lower Graphics Quality in Settings.'
              : webglCheck.reason || 'Please enable hardware acceleration / WebGL in your browser to render the 3D world.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold uppercase text-white"
          >
            Reload Game
          </button>
        </div>
      </div>
    );
  }

  const showMenuBackdrop =
    screen === 'intro' ||
    screen === 'menu' ||
    screen === 'character' ||
    screen === 'settings' ||
    screen === 'howto' ||
    screen === 'credits';

  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        dpr={preset.dpr}
        shadows={preset.enableShadows}
        camera={{ position: [0, 6, 14], fov: 58, near: 0.2, far: 260 }}
        gl={{
          antialias: graphicsQuality !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <DayNightLighting shadowSize={preset.shadowSize} enableShadows={preset.enableShadows} />
        <WeatherSystem />
        <Physics gravity={[0, -20, 0]} paused={screen !== 'playing'}>
          <EnvironmentMap />
          {!showMenuBackdrop && <PlayerRig />}
          {!showMenuBackdrop && <ZombieManager />}
          {!showMenuBackdrop && <EffectsLayer />}
        </Physics>
        {showMenuBackdrop && <MenuApocalypseScene />}
        {preset.postProcessing && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={preset.bloom ? 0.2 : 0}
              luminanceThreshold={1.08}
              luminanceSmoothing={0.22}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.24} darkness={0.48} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

const DayNightLighting: React.FC<{ shadowSize: number; enableShadows: boolean }> = ({
  shadowSize,
  enableShadows,
}) => {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const screen = useGameStore((s) => s.screen);
  const sunRef = useRef<THREE.DirectionalLight>(null);

  const { bgColor, fogColor, fogNear, fogFar, sunIntensity, ambientIntensity, isNight } = useMemo(() => {
    const sunAngle = timeOfDay * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.2) / 1.2, 0, 1);

    const nightBg = new THREE.Color('#05070e');
    const duskBg = new THREE.Color('#1c1317');
    const dayBg = new THREE.Color('#1e293b');
    const stormBg = new THREE.Color('#0b111a');

    let bg =
      dayFactor < 0.35
        ? nightBg.clone().lerp(duskBg, dayFactor / 0.35)
        : duskBg.clone().lerp(dayBg, (dayFactor - 0.35) / 0.65);

    const stormy = weather === 'light_rain' || weather === 'heavy_rain' || weather === 'thunderstorm';
    const foggy = weather === 'fog';
    if (stormy || foggy) {
      bg = bg.clone().lerp(stormBg, foggy ? 0.65 : 0.52);
    }

    const isMenu = screen === 'menu';
    const nightPhase = dayFactor < 0.45;
    return {
      bgColor: isMenu ? '#07090f' : `#${bg.getHexString()}`,
      fogColor: isMenu ? '#0a0c14' : `#${bg.getHexString()}`,
      fogNear: foggy ? 6 : stormy ? 11 : 18,
      fogFar: foggy ? 44 : weather === 'heavy_rain' || weather === 'thunderstorm' ? 56 : nightPhase ? 68 : 98,
      sunIntensity: isMenu ? 0.5 : (0.3 + dayFactor * 1.35) * (stormy || foggy ? 0.56 : 1),
      ambientIntensity: isMenu ? 0.35 : (0.26 + dayFactor * 0.42) * (stormy ? 0.78 : 1),
      isNight: nightPhase,
    };
  }, [timeOfDay, weather, screen]);

  const angle = timeOfDay * Math.PI * 2;
  const sunX = Math.cos(angle) * 58;
  const sunY = Math.max(12, Math.sin(angle) * 58);

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />
      {!isNight && screen !== 'menu' && (
        <Sky
          distance={420}
          sunPosition={[sunX, sunY, 26]}
          inclination={0.49}
          azimuth={0.25}
          turbidity={weather === 'clear' ? 6 : 12}
          rayleigh={1.1}
        />
      )}
      <ambientLight intensity={ambientIntensity} color="#cbd5e1" />
      <hemisphereLight args={[isNight ? '#334155' : '#94a3b8', '#1c1917', 0.36]} />
      <directionalLight
        ref={sunRef}
        position={[sunX, sunY, 26]}
        intensity={sunIntensity}
        color={isNight ? '#93c5fd' : '#fde68a'}
        castShadow={enableShadows}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={5}
        shadow-camera-far={160}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-bias={-0.0005}
      />
      {(isNight || screen === 'menu') && weather === 'clear' && (
        <Stars radius={125} depth={42} count={950} factor={3.2} fade />
      )}
    </>
  );
};

const MenuApocalypseScene: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const groupRef = useRef<THREE.Group>(null);
  const introStartRef = useRef<number | null>(null);

  useFrame(({ camera, clock }) => {
    if (screen === 'intro') {
      if (introStartRef.current === null) introStartRef.current = clock.elapsedTime;
      const elapsed = clock.elapsedTime - introStartRef.current;
      // Dramatic city flyover descending over broken streets toward infected horde
      const t = Math.min(1, elapsed / 7.5);
      camera.position.set(
        THREE.MathUtils.lerp(-14, 4, t),
        THREE.MathUtils.lerp(18, 5.2, t),
        THREE.MathUtils.lerp(44, 15, t)
      );
      camera.lookAt(0, 1.8, 4);
    } else {
      introStartRef.current = null;
      const t = clock.elapsedTime * 0.14;
      camera.position.set(Math.sin(t) * 26, 7.5 + Math.sin(t * 0.7) * 1.4, Math.cos(t) * 26);
      camera.lookAt(0, 2.2, -4);
    }
  });

  return (
    <group ref={groupRef}>
      <pointLight position={[0, 3.5, 4]} color="#dc2626" intensity={22} distance={26} />
      {[-5.5, -2.5, 0.5, 3.2, 6.2].map((x, idx) => (
        <group key={idx} position={[x, 0, 8 + (idx % 2) * 3.5]} rotation={[0, Math.PI + (idx - 2) * 0.1, 0]}>
          <mesh position={[-0.14, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
            <meshStandardMaterial color="#1f2937" roughness={0.9} />
          </mesh>
          <mesh position={[0.14, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
            <meshStandardMaterial color="#1f2937" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[0.55, 0.68, 0.34]} />
            <meshStandardMaterial color="#3f4d3b" roughness={0.88} />
          </mesh>
          <mesh position={[-0.35, 1.18, 0.25]} rotation={[1.25, 0, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.46, 4, 8]} />
            <meshStandardMaterial color="#586c52" roughness={0.85} />
          </mesh>
          <mesh position={[0.35, 1.18, 0.25]} rotation={[1.25, 0, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.46, 4, 8]} />
            <meshStandardMaterial color="#586c52" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.62, 0.05]} castShadow>
            <sphereGeometry args={[0.21, 10, 10]} />
            <meshStandardMaterial color="#586c52" roughness={0.84} />
          </mesh>
          <mesh position={[-0.08, 1.65, 0.24]}>
            <sphereGeometry args={[0.04, 6, 6]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh position={[0.08, 1.65, 0.24]}>
            <sphereGeometry args={[0.04, 6, 6]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}
    </group>
  );
};
