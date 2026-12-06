import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Physics, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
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
  const portraitGateActive = useGameStore((s) => s.portraitGateActive);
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
    screen === 'menu' ||
    screen === 'character' ||
    screen === 'settings' ||
    screen === 'howto' ||
    screen === 'credits';

  return (
    <div className="fixed inset-0 w-full h-full z-0">
      <Canvas
        dpr={preset.dpr}
        shadows={preset.enableShadows}
        camera={{ position: [0, 6, 14], fov: 58, near: 0.2, far: 260 }}
        gl={{
          antialias: graphicsQuality !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.24,
        }}
        onCreated={({ gl }) => {
          gl.domElement.style.width = '100%';
          gl.domElement.style.height = '100%';
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <ViewportResizeSync />
        <DayNightLighting shadowSize={preset.shadowSize} enableShadows={preset.enableShadows} />
        <WeatherSystem />
        <Physics gravity={[0, -20, 0]} timeStep={1 / 60} paused={screen !== 'playing' || portraitGateActive}>
          <EnvironmentMap />
          {!showMenuBackdrop && <PlayerRig />}
          {!showMenuBackdrop && <ZombieManager />}
          {!showMenuBackdrop && <EffectsLayer />}
          {import.meta.env.DEV && <DevPerfSampler />}
        </Physics>
        {showMenuBackdrop && <MenuApocalypseScene />}
        {preset.postProcessing && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={preset.bloom ? 0.16 : 0}
              luminanceThreshold={1.15}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.28} darkness={0.28} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

const ViewportResizeSync: React.FC = () => {
  const { setSize, camera, gl } = useThree();

  useEffect(() => {
    let rafId = 0;
    const syncSize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const parent = gl.domElement.parentElement;
        const rect = parent?.getBoundingClientRect();
        const docEl = document.documentElement;
        const w = Math.max(
          1,
          Math.round(rect && rect.width > 0 ? rect.width : docEl?.clientWidth || window.innerWidth)
        );
        const h = Math.max(
          1,
          Math.round(rect && rect.height > 0 ? rect.height : docEl?.clientHeight || window.innerHeight)
        );
        setSize(w, h);
        gl.domElement.style.width = '100%';
        gl.domElement.style.height = '100%';
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
      });
    };

    window.addEventListener('resize', syncSize);
    window.addEventListener('orientationchange', syncSize);
    window.addEventListener('pageshow', syncSize);
    document.addEventListener('fullscreenchange', syncSize);
    window.visualViewport?.addEventListener('resize', syncSize);
    syncSize();
    const t1 = window.setTimeout(syncSize, 80);
    const t2 = window.setTimeout(syncSize, 280);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('orientationchange', syncSize);
      window.removeEventListener('pageshow', syncSize);
      document.removeEventListener('fullscreenchange', syncSize);
      window.visualViewport?.removeEventListener('resize', syncSize);
    };
  }, [setSize, camera, gl]);

  return null;
};

const DevPerfSampler: React.FC = () => {
  const { gl, scene } = useThree();
  const { world } = useRapier();
  const frameAccumRef = useRef(0);
  const frameCountRef = useRef(0);
  const fpsHistoryRef = useRef<number[]>([]);

  useFrame((_, delta) => {
    frameAccumRef.current += delta;
    frameCountRef.current += 1;
    if (frameAccumRef.current < 0.5) return;

    const elapsed = frameAccumRef.current;
    const count = frameCountRef.current;
    const fps = Math.round(count / Math.max(0.001, elapsed));
    const frameMs = (elapsed / Math.max(1, count)) * 1000;

    frameAccumRef.current = 0;
    frameCountRef.current = 0;

    const hist = fpsHistoryRef.current;
    hist.push(fps);
    if (hist.length > 20) hist.shift();
    const avgFps = Math.round(hist.reduce((a, b) => a + b, 0) / hist.length);

    let activeZombies = 0;
    for (let i = 0; i < runtimeState.zombies.length; i++) {
      if (runtimeState.zombies[i].state !== 'dead') activeZombies++;
    }

    let sceneObjects = 0;
    scene.traverse(() => {
      sceneObjects++;
    });

    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    runtimeState.perf = {
      fps,
      avgFps,
      frameMs,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      physicsBodies: world.bodies.len(),
      activeZombies,
      activeObjects: sceneObjects,
      heapMb: mem ? Math.round(mem.usedJSHeapSize / (1024 * 1024)) : null,
    };
  });

  return null;
};

const DayNightLighting: React.FC<{ shadowSize: number; enableShadows: boolean }> = ({
  shadowSize,
  enableShadows,
}) => {
  // Quantize to ~240 discrete solar buckets so React recalculates only ~1x/sec instead of 60x/sec
  const timeBucket = useGameStore((s) => Math.floor(s.timeOfDay * 240));
  const quantizedTod = timeBucket / 240;
  const weather = useGameStore((s) => s.weather);
  const screen = useGameStore((s) => s.screen);
  const sunRef = useRef<THREE.DirectionalLight>(null);

  const {
    bgColor,
    fogColor,
    fogNear,
    fogFar,
    sunIntensity,
    ambientIntensity,
    hemiIntensity,
    hemiSkyColor,
    hemiGroundColor,
    sunColor,
    isNight,
  } = useMemo(() => {
    const sunAngle = quantizedTod * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.25) / 0.85, 0, 1);

    const nightBg = new THREE.Color('#162134');
    const duskBg = new THREE.Color('#70514a');
    const dayBg = new THREE.Color('#7a95b3');
    const cloudyTint = new THREE.Color('#64748b');
    const stormTint = new THREE.Color('#475569');
    const fogTint = new THREE.Color('#788292');

    let bg =
      dayFactor < 0.4
        ? nightBg.clone().lerp(duskBg, dayFactor / 0.4)
        : duskBg.clone().lerp(dayBg, (dayFactor - 0.4) / 0.6);

    const isCloudy = weather === 'cloudy';
    const stormy = weather === 'light_rain' || weather === 'heavy_rain' || weather === 'thunderstorm';
    const foggy = weather === 'fog';
    if (foggy) {
      bg = bg.clone().lerp(fogTint, 0.58);
    } else if (stormy) {
      bg = bg.clone().lerp(stormTint, 0.46);
    } else if (isCloudy) {
      bg = bg.clone().lerp(cloudyTint, 0.32);
    }

    const isMenu = screen === 'menu';
    const nightPhase = sunHeight < -0.12;
    const isDusk = sunHeight >= -0.12 && sunHeight < 0.18;

    const weatherSunScale = stormy ? 0.62 : foggy ? 0.66 : isCloudy ? 0.78 : 1.0;
    const weatherAmbBoost = stormy ? 0.08 : foggy ? 0.12 : isCloudy ? 0.06 : 0;

    return {
      bgColor: isMenu ? '#0c121e' : `#${bg.getHexString()}`,
      fogColor: isMenu ? '#111827' : `#${bg.getHexString()}`,
      fogNear: foggy ? 12 : stormy ? 18 : 26,
      fogFar: foggy
        ? 64
        : weather === 'heavy_rain' || weather === 'thunderstorm'
        ? 78
        : nightPhase
        ? 94
        : 132,
      sunIntensity: isMenu
        ? 0.95
        : (0.85 + dayFactor * 1.4) * weatherSunScale,
      ambientIntensity: isMenu
        ? 0.58
        : 0.46 + dayFactor * 0.42 + weatherAmbBoost,
      hemiIntensity: isMenu ? 0.52 : 0.48 + dayFactor * 0.38,
      hemiSkyColor: nightPhase ? '#475569' : isDusk ? '#fda4af' : '#cde6ff',
      hemiGroundColor: nightPhase ? '#27272a' : '#57534e',
      sunColor: nightPhase ? '#bfdbfe' : isDusk ? '#fdba74' : '#fffbeb',
      isNight: nightPhase,
    };
  }, [quantizedTod, weather, screen]);

  const angle = quantizedTod * Math.PI * 2;
  const sunX = Math.cos(angle) * 58;
  const sunY = Math.max(16, Math.abs(Math.sin(angle)) * 58);

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />
      {!isNight && screen !== 'menu' && (
        <Sky
          distance={420}
          sunPosition={[sunX, sunY, 26]}
          inclination={0.48}
          azimuth={0.25}
          turbidity={weather === 'clear' ? 4.5 : 9}
          rayleigh={weather === 'clear' ? 1.4 : 0.85}
        />
      )}
      <ambientLight intensity={ambientIntensity} color="#e2e8f0" />
      <hemisphereLight args={[hemiSkyColor, hemiGroundColor, hemiIntensity]} />
      <directionalLight
        ref={sunRef}
        position={[sunX, sunY, 26]}
        intensity={sunIntensity}
        color={sunColor}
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
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime * 0.14;
    camera.position.set(Math.sin(t) * 26, 7.5 + Math.sin(t * 0.7) * 1.4, Math.cos(t) * 26);
    camera.lookAt(0, 2.2, -4);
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
