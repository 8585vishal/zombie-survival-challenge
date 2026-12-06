import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  BLOOD_DECALS,
  FOREST_TREES,
  MAP_BUILDINGS,
  MAP_VEHICLES,
  STORY_MISSIONS,
  STREET_LIGHTS,
  WORLD_HALF_SIZE,
} from '../../data/gameData';
import {
  getAsphaltMaps,
  getBloodDecalTexture,
  getConcreteMaps,
  getGroundTerrainMaps,
  getRustedMetalMaps,
} from '../../graphics/pbrTextures';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';
import { MapBuilding, MapVehicle, SurvivorNpc, WorldDoor } from '../../types/game';

// Shared static environment geometries & materials to eliminate redundant GPU objects
const TREE_TRUNK_GEO = new THREE.CylinderGeometry(0.26, 0.48, 3.3, 7);
const TREE_CONE_1_GEO = new THREE.ConeGeometry(2.3, 3.1, 7);
const TREE_CONE_2_GEO = new THREE.ConeGeometry(1.8, 2.8, 7);
const TREE_CONE_3_GEO = new THREE.ConeGeometry(1.15, 2.2, 7);
const TREE_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: '#3b2618', roughness: 0.96 });
const TREE_LEAF_1_MAT = new THREE.MeshStandardMaterial({ color: '#112a18', roughness: 0.92 });
const TREE_LEAF_2_MAT = new THREE.MeshStandardMaterial({ color: '#153820', roughness: 0.9 });
const TREE_LEAF_3_MAT = new THREE.MeshStandardMaterial({ color: '#1a4728', roughness: 0.88 });

const LOOT_BODY_GEO = new THREE.BoxGeometry(0.92, 0.68, 0.92);
const LOOT_LID_GEO = new THREE.BoxGeometry(0.96, 0.1, 0.96);
const LOOT_BAND_GEO = new THREE.BoxGeometry(0.96, 0.15, 0.96);
const LOOT_BODY_MAT = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.55, metalness: 0.45 });
const LOOT_LID_MAT = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
const LOOT_BAND_WEAPON_MAT = new THREE.MeshStandardMaterial({
  color: '#ef4444',
  emissive: '#ef4444',
  emissiveIntensity: 1.5,
});
const LOOT_BAND_SUPPLY_MAT = new THREE.MeshStandardMaterial({
  color: '#f59e0b',
  emissive: '#f59e0b',
  emissiveIntensity: 1.4,
});

const POLE_VERT_GEO = new THREE.CylinderGeometry(0.09, 0.14, 6.4, 7);
const POLE_ARM_GEO = new THREE.CylinderGeometry(0.06, 0.07, 2.0, 6);
const POLE_LAMP_GEO = new THREE.BoxGeometry(0.55, 0.14, 0.32);
const POLE_METAL_MAT = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.75 });
const POLE_LAMP_LIT_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', emissive: '#fef08a', emissiveIntensity: 2.2 });
const POLE_LAMP_DIM_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b', emissive: '#78350f', emissiveIntensity: 0.2 });
const POLE_LAMP_OFF_MAT = new THREE.MeshStandardMaterial({ color: '#1e293b' });

const VEHICLE_WHEEL_GEO = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 9);
const VEHICLE_WHEEL_MAT = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.9 });

export const EnvironmentMap: React.FC = () => {
  const lootNodes = useGameStore((s) => s.lootNodes);
  const survivors = useGameStore((s) => s.survivors);
  const doors = useGameStore((s) => s.doors);
  const weather = useGameStore((s) => s.weather);
  const vehicleRepaired = useGameStore((s) => s.vehicleRepaired);
  const gameMode = useGameStore((s) => s.mode);
  const currentMissionIndex = useGameStore((s) => s.currentMissionIndex);
  // Only re-render EnvironmentMap when crossing dusk/dawn threshold, NOT 60 times/sec!
  const isNight = useGameStore((s) => Math.sin(s.timeOfDay * Math.PI * 2) < -0.05);

  const groundMaps = useMemo(() => getGroundTerrainMaps(), []);
  const roadNSMaps = useMemo(() => getAsphaltMaps(2, 18), []);
  const roadEWMaps = useMemo(() => getAsphaltMaps(14, 2), []);
  const concreteShelterMaps = useMemo(() => getConcreteMaps('#545a63', 3, 3), []);
  const rustedBusMaps = useMemo(() => getRustedMetalMaps('#854d16'), []);
  const bloodTex = useMemo(() => getBloodDecalTexture(), []);

  const isWet = weather === 'light_rain' || weather === 'heavy_rain' || weather === 'thunderstorm';
  const roadRoughness = isWet ? 0.28 : 0.84;
  const roadMetalness = isWet ? 0.26 : 0.08;
  const windForce = weather === 'thunderstorm' || weather === 'heavy_rain' ? 0.045 : 0.015;
  const activeMarker = gameMode === 'story' ? STORY_MISSIONS[currentMissionIndex]?.markerPos : undefined;

  return (
    <group>
      {/* Ground Terrain Collider + PBR Surface */}
      <RigidBody type="fixed" friction={1}>
        <CuboidCollider args={[WORLD_HALF_SIZE + 4, 0.5, WORLD_HALF_SIZE + 4]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[WORLD_HALF_SIZE * 2, WORLD_HALF_SIZE * 2]} />
          <meshStandardMaterial
            map={groundMaps.map}
            bumpMap={groundMaps.bumpMap}
            bumpScale={0.14}
            roughnessMap={groundMaps.roughnessMap}
            roughness={isWet ? 0.56 : 0.94}
            metalness={isWet ? 0.14 : 0.04}
          />
        </mesh>
      </RigidBody>

      {/* Broken Asphalt City Roads */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[14, WORLD_HALF_SIZE * 1.92]} />
        <meshStandardMaterial
          map={roadNSMaps.map}
          bumpMap={roadNSMaps.bumpMap}
          bumpScale={0.08}
          roughnessMap={roadNSMaps.roughnessMap}
          roughness={roadRoughness}
          metalness={roadMetalness}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, -14]} receiveShadow>
        <planeGeometry args={[112, 13]} />
        <meshStandardMaterial
          map={roadEWMaps.map}
          bumpMap={roadEWMaps.bumpMap}
          bumpScale={0.08}
          roughnessMap={roadEWMaps.roughnessMap}
          roughness={roadRoughness}
          metalness={roadMetalness}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 34]} receiveShadow>
        <planeGeometry args={[96, 11]} />
        <meshStandardMaterial
          map={roadEWMaps.map}
          bumpMap={roadEWMaps.bumpMap}
          bumpScale={0.08}
          roughnessMap={roadEWMaps.roughnessMap}
          roughness={roadRoughness}
          metalness={roadMetalness}
        />
      </mesh>

      {/* Road Sidewalks & Dashed Markings */}
      {Array.from({ length: 24 }, (_, i) => {
        const z = -88 + i * 7.5;
        return (
          <mesh key={`dash_ns_${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, z]}>
            <planeGeometry args={[0.32, 3.2]} />
            <meshStandardMaterial color="#ca8a04" roughness={0.75} />
          </mesh>
        );
      })}
      {Array.from({ length: 14 }, (_, i) => {
        const x = -50 + i * 7.8;
        return (
          <mesh key={`dash_ew_${i}`} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[x, 0.036, -14]}>
            <planeGeometry args={[0.28, 3.1]} />
            <meshStandardMaterial color="#ca8a04" roughness={0.75} />
          </mesh>
        );
      })}

      {/* Underground Parking Deck Floor & Canopy Structure */}
      <group position={[-21, 0, 24]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow>
          <planeGeometry args={[12, 15]} />
          <meshStandardMaterial
            map={concreteShelterMaps.map}
            bumpMap={concreteShelterMaps.bumpMap}
            bumpScale={0.06}
            roughness={0.85}
          />
        </mesh>
        {/* Overhead concrete slab roof with hazard striping */}
        <mesh position={[0, 3.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 0.45, 14]} />
          <meshStandardMaterial color="#27272a" roughness={0.88} metalness={0.12} />
        </mesh>
        {/* Fluorescent Flicker Strips inside Parking Bay */}
        <mesh position={[0, 3.28, -3]}>
          <boxGeometry args={[4.5, 0.08, 0.25]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 3.28, 3]}>
          <boxGeometry args={[4.5, 0.08, 0.25]} />
          <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.2} />
        </mesh>
        <pointLight position={[0, 2.9, 0]} color="#bae6fd" intensity={7} distance={16} />
      </group>

      {/* Survival Shelter Concrete Pad & Campfire */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -1]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial
          map={concreteShelterMaps.map}
          bumpMap={concreteShelterMaps.bumpMap}
          bumpScale={0.07}
          roughness={0.85}
        />
      </mesh>
      <ShelterCampfire />

      {/* Blood Decals & Infection Scars */}
      {BLOOD_DECALS.map((d, idx) => (
        <mesh
          key={`blood_decal_${idx}`}
          rotation={[-Math.PI / 2, 0, d.rot]}
          position={[d.x, 0.042, d.z]}
        >
          <planeGeometry args={[d.size, d.size]} />
          <meshStandardMaterial
            map={bloodTex}
            transparent
            opacity={0.82}
            roughness={0.28}
            metalness={0.08}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Street Lights */}
      {STREET_LIGHTS.map((sl) => (
        <StreetLightProp
          key={sl.id}
          x={sl.x}
          z={sl.z}
          rotY={sl.rotY}
          working={sl.working}
          lit={sl.working && isNight}
        />
      ))}

      {/* Military Barricades & Burning Oil Drums */}
      <BarricadeProp position={[-4.5, 0, -40]} rotY={0.12} rustedMaps={rustedBusMaps} burning />
      <BarricadeProp position={[4.5, 0, -40]} rotY={-0.12} rustedMaps={rustedBusMaps} />
      <BarricadeProp position={[4.2, 0, 8]} rotY={0.45} rustedMaps={rustedBusMaps} burning />
      <BarricadeProp position={[-12, 0, -10]} rotY={-0.3} rustedMaps={rustedBusMaps} />

      {/* Outer Perimeter Walls */}
      <RigidBody type="fixed">
        <CuboidCollider args={[WORLD_HALF_SIZE, 4, 1]} position={[0, 3, -WORLD_HALF_SIZE]} />
        <CuboidCollider args={[WORLD_HALF_SIZE, 4, 1]} position={[0, 3, WORLD_HALF_SIZE]} />
        <CuboidCollider args={[1, 4, WORLD_HALF_SIZE]} position={[-WORLD_HALF_SIZE, 3, 0]} />
        <CuboidCollider args={[1, 4, WORLD_HALF_SIZE]} position={[WORLD_HALF_SIZE, 3, 0]} />
      </RigidBody>

      {/* Detailed PBR Buildings, Abandoned Shops & Parking Structures */}
      {MAP_BUILDINGS.map((b) => (
        <BuildingBlock key={b.id} building={b} />
      ))}

      {/* Detailed Vehicles & Extraction Helicopter */}
      {MAP_VEHICLES.map((v) => (
        <VehicleBlock key={v.id} vehicle={v} vehicleRepaired={vehicleRepaired} />
      ))}

      {/* Interactive & Breakable Doors */}
      {doors.map((d) => (
        <WorldDoorProp key={d.id} door={d} />
      ))}

      {/* Wind-Animated Forest Pine Trees */}
      {FOREST_TREES.map((t) => (
        <WindTreeProp key={t.id} x={t.x} z={t.z} scale={t.scale} windForce={windForce} />
      ))}

      {/* Loot Crates */}
      {lootNodes.map((node) =>
        node.collected ? null : (
          <LootCrateMesh key={node.id} x={node.x} y={node.y} z={node.z} hasWeapon={Boolean(node.grantWeapon)} />
        )
      )}

      {/* Trapped / Following Survivors (smooth 60 FPS transforms driven via runtimeState ref) */}
      {survivors.map((sv) =>
        sv.state === 'rescued' ? null : <SurvivorActor key={sv.id} sv={sv} />
      )}

      {/* Active Story Mission Waypoint Beacon */}
      {activeMarker && <MissionBeacon pos={activeMarker} />}
    </group>
  );
};

const ShelterCampfire: React.FC = () => {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flameRef.current) {
      flameRef.current.scale.set(1 + Math.sin(t * 9) * 0.1, 1 + Math.cos(t * 11) * 0.18, 1 + Math.sin(t * 8) * 0.1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 13 + Math.sin(t * 13) * 2.5;
    }
  });

  return (
    <group position={[0, 0, -1]}>
      <pointLight ref={lightRef} position={[0, 2.2, 0]} color="#fb923c" intensity={14} distance={24} decay={1.6} />
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.72, 0.92, 0.36, 10]} />
        <meshStandardMaterial color="#57534e" roughness={0.92} />
      </mesh>
      {/* Crossed charred logs */}
      <mesh position={[0, 0.34, 0]} rotation={[0.4, 0.5, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.1, 1.1, 6]} />
        <meshStandardMaterial color="#292524" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[-0.4, -0.6, Math.PI / 2]}>
        <cylinderGeometry args={[0.09, 0.1, 1.1, 6]} />
        <meshStandardMaterial color="#1c1917" roughness={0.95} />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.7, 0]}>
        <coneGeometry args={[0.42, 0.9, 7]} />
        <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={2.5} roughness={0.4} />
      </mesh>
    </group>
  );
};

const SurvivorActor: React.FC<{ sv: SurvivorNpc }> = React.memo(({ sv }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!groupRef.current) return;
    const live = runtimeState.survivorTransforms[sv.id];
    if (live && sv.state === 'following') {
      groupRef.current.position.set(live.x, 0, live.z);
      groupRef.current.rotation.y = live.rotY;
    } else {
      groupRef.current.position.set(sv.x, 0, sv.z);
      groupRef.current.rotation.y = 0;
    }
  });

  return (
    <group ref={groupRef} position={[sv.x, 0, sv.z]}>
      <mesh position={[-0.12, 0.38, 0]}>
        <capsuleGeometry args={[0.09, 0.52, 4, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      <mesh position={[0.12, 0.38, 0]}>
        <capsuleGeometry args={[0.09, 0.52, 4, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.04, 0]} castShadow>
        <boxGeometry args={[0.48, 0.62, 0.28]} />
        <meshStandardMaterial color={sv.state === 'following' ? '#059669' : '#d97706'} roughness={0.7} />
      </mesh>
      <mesh position={[-0.32, 1.02, 0]}>
        <capsuleGeometry args={[0.07, 0.45, 4, 8]} />
        <meshStandardMaterial color={sv.state === 'following' ? '#047857' : '#b45309'} roughness={0.7} />
      </mesh>
      <mesh position={[0.32, 1.02, 0]}>
        <capsuleGeometry args={[0.07, 0.45, 4, 8]} />
        <meshStandardMaterial color={sv.state === 'following' ? '#047857' : '#b45309'} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.56, 0]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.68} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[0.68, 0.9, 20]} />
        <meshBasicMaterial
          color={sv.state === 'downed' ? '#ef4444' : sv.state === 'following' ? '#34d399' : '#fbbf24'}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Text
        position={[0, 2.2, 0]}
        fontSize={0.34}
        color={sv.state === 'downed' ? '#fca5a5' : '#fef08a'}
        anchorX="center"
        outlineWidth={0.03}
        outlineColor="#000000"
      >
        {sv.state === 'trapped'
          ? `${sv.name} [E] Rescue`
          : sv.state === 'downed'
          ? `${sv.name} [E] REVIVE`
          : `${sv.name} (${sv.command.toUpperCase()})`}
      </Text>
    </group>
  );
});

const StreetLightProp: React.FC<{ x: number; z: number; rotY: number; working: boolean; lit: boolean }> = React.memo(({
  x,
  z,
  rotY,
  working,
  lit,
}) => (
  <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
    <mesh position={[0, 3.2, 0]} geometry={POLE_VERT_GEO} material={POLE_METAL_MAT} />
    <mesh position={[0.9, 6.3, 0]} rotation={[0, 0, -0.15]} geometry={POLE_ARM_GEO} material={POLE_METAL_MAT} />
    <mesh
      position={[1.75, 6.42, 0]}
      geometry={POLE_LAMP_GEO}
      material={lit ? POLE_LAMP_LIT_MAT : working ? POLE_LAMP_DIM_MAT : POLE_LAMP_OFF_MAT}
    />
    {lit && Math.hypot(x, z) < 42 && (
      <pointLight position={[1.75, 5.9, 0]} color="#fde68a" intensity={10} distance={20} decay={1.7} />
    )}
  </group>
));

const BarricadeProp: React.FC<{
  position: [number, number, number];
  rotY: number;
  rustedMaps: ReturnType<typeof getRustedMetalMaps>;
  burning?: boolean;
}> = React.memo(({ position, rotY, rustedMaps, burning }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.8, 0.84, 0.55]} />
      <meshStandardMaterial color="#57534e" roughness={0.94} />
    </mesh>
    <mesh position={[1.85, 0.52, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.38, 0.38, 1.04, 10]} />
      <meshStandardMaterial
        map={rustedMaps.map}
        bumpMap={rustedMaps.bumpMap}
        bumpScale={0.05}
        roughnessMap={rustedMaps.roughnessMap}
        roughness={0.75}
        metalness={0.55}
      />
    </mesh>
    {burning && (
      <group position={[1.85, 1.15, 0]}>
        <mesh>
          <coneGeometry args={[0.3, 0.6, 6]} />
          <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={2.3} />
        </mesh>
      </group>
    )}
  </group>
));

const BuildingBlock: React.FC<{ building: MapBuilding }> = React.memo(({ building: b }) => {
  const concreteMaps = useMemo(
    () => getConcreteMaps(b.color, Math.max(1, Math.round(b.width / 6)), Math.max(1, Math.round(b.height / 4))),
    [b.color, b.width, b.height]
  );

  return (
    <RigidBody type="fixed" position={[b.x, b.height / 2, b.z]}>
      <CuboidCollider args={[b.width / 2, b.height / 2, b.depth / 2]} />
      {/* Main Structural Concrete Shell */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[b.width, b.height, b.depth]} />
        <meshStandardMaterial
          map={concreteMaps.map}
          bumpMap={concreteMaps.bumpMap}
          bumpScale={0.12}
          roughnessMap={concreteMaps.roughnessMap}
          roughness={0.86}
          metalness={0.08}
        />
      </mesh>
      {/* Roof Parapet & Trim */}
      <mesh position={[0, b.height / 2 - 0.22, 0]} castShadow>
        <boxGeometry args={[b.width + 0.38, 0.45, b.depth + 0.38]} />
        <meshStandardMaterial color={b.trimColor} roughness={0.68} metalness={0.18} />
      </mesh>
      {/* Rooftop HVAC Unit */}
      {b.height >= 4.5 && (
        <mesh position={[b.width * 0.2, b.height / 2 + 0.42, -b.depth * 0.15]} castShadow>
          <boxGeometry args={[1.6, 0.85, 1.4]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.55} metalness={0.55} />
        </mesh>
      )}
      {/* Broken Dark Glass Windows for Multi-Story Structures */}
      {b.height >= 6 && (
        <>
          <mesh position={[0, 0.4, b.depth / 2 + 0.03]}>
            <planeGeometry args={[b.width * 0.72, b.height * 0.44]} />
            <meshStandardMaterial color="#090d16" roughness={0.18} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.4, -b.depth / 2 - 0.03]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[b.width * 0.72, b.height * 0.44]} />
            <meshStandardMaterial color="#090d16" roughness={0.18} metalness={0.68} />
          </mesh>
        </>
      )}
      {/* Abandoned Shop Awning + Shuttered Doorway */}
      {b.kind === 'shop' && (
        <group position={[0, -b.height * 0.15, b.depth / 2 + 0.65]}>
          <mesh rotation={[0.26, 0, 0]} castShadow>
            <boxGeometry args={[b.width * 0.85, 0.14, 1.5]} />
            <meshStandardMaterial color={b.trimColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.75, -0.62]}>
            <planeGeometry args={[2.6, 2.2]} />
            <meshStandardMaterial color="#18181b" roughness={0.5} metalness={0.5} />
          </mesh>
        </group>
      )}
      {b.kind === 'lab' && (
        <mesh position={[0, 0.2, b.depth / 2 + 0.06]}>
          <planeGeometry args={[b.width * 0.68, 1.4]} />
          <meshStandardMaterial color="#083344" emissive="#06b6d4" emissiveIntensity={1.25} roughness={0.2} />
        </mesh>
      )}
      {b.kind === 'village' && (
        <mesh position={[0, b.height / 2 + 1.1, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[Math.max(b.width, b.depth) * 0.72, 2.4, 4]} />
          <meshStandardMaterial color="#451a03" roughness={0.9} />
        </mesh>
      )}
      {b.signText && (
        <group position={[0, b.height * 0.28, b.depth / 2 + 0.16]}>
          <Text
            fontSize={0.86}
            color={b.signColor || '#ef4444'}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.05}
            outlineColor="#000000"
          >
            {b.signText}
          </Text>
        </group>
      )}
    </RigidBody>
  );
});

const VehicleBlock: React.FC<{ vehicle: MapVehicle; vehicleRepaired: boolean }> = React.memo(({
  vehicle: v,
  vehicleRepaired,
}) => {
  const metalMaps = useMemo(() => getRustedMetalMaps(v.color), [v.color]);
  const rotorRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (v.kind === 'helicopter' && rotorRef.current) {
      rotorRef.current.rotation.y += (vehicleRepaired ? 12 : 0.4) * delta;
    }
  });

  if (v.kind === 'helicopter') {
    return (
      <RigidBody type="fixed" position={[v.x, v.height / 2, v.z]} rotation={[0, v.rotY, 0]}>
        <CuboidCollider args={[v.width / 2, v.height / 2, v.depth / 2]} />
        {/* Fuselage Hull */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[v.width * 0.85, v.height * 0.56, v.depth * 0.66]} />
          <meshStandardMaterial
            map={metalMaps.map}
            bumpMap={metalMaps.bumpMap}
            bumpScale={0.06}
            roughnessMap={metalMaps.roughnessMap}
            roughness={0.58}
            metalness={0.5}
          />
        </mesh>
        {/* Nose Cockpit Glass */}
        <mesh position={[0, -0.05, v.depth * 0.36]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[v.width * 0.72, v.height * 0.42, 1.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.14} metalness={0.85} />
        </mesh>
        {/* Tail Boom & Fin */}
        <mesh position={[0, 0.2, -v.depth * 0.56]} castShadow>
          <boxGeometry args={[0.48, 0.48, 3.2]} />
          <meshStandardMaterial color={v.color} roughness={0.62} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.85, -v.depth * 0.76]} castShadow>
          <boxGeometry args={[0.14, 1.2, 0.7]} />
          <meshStandardMaterial color="#ca8a04" roughness={0.55} />
        </mesh>
        {/* Landing Skids */}
        <mesh position={[-v.width * 0.42, -v.height * 0.42, 0]}>
          <boxGeometry args={[0.14, 0.14, v.depth * 0.75]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[v.width * 0.42, -v.height * 0.42, 0]}>
          <boxGeometry args={[0.14, 0.14, v.depth * 0.75]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.4} />
        </mesh>
        {/* Main Rotor Assembly */}
        <group ref={rotorRef} position={[0, v.height * 0.44, 0]}>
          <mesh castShadow>
            <boxGeometry args={[7.8, 0.08, 0.36]} />
            <meshStandardMaterial color="#18181b" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.08, 7.8]} />
            <meshStandardMaterial color="#18181b" metalness={0.78} roughness={0.35} />
          </mesh>
        </group>
        <pointLight
          position={[0, 2.7, 0]}
          color={vehicleRepaired ? '#10b981' : '#f59e0b'}
          intensity={14}
          distance={26}
        />
      </RigidBody>
    );
  }

  // Sedans, Buses & Jeeps with Cabins + Tires
  return (
    <RigidBody type="fixed" position={[v.x, v.height / 2, v.z]} rotation={[0, v.rotY, 0]}>
      <CuboidCollider args={[v.width / 2, v.height / 2, v.depth / 2]} />
      <mesh position={[0, -v.height * 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[v.width, v.height * 0.56, v.depth]} />
        <meshStandardMaterial
          map={metalMaps.map}
          bumpMap={metalMaps.bumpMap}
          bumpScale={0.07}
          roughnessMap={metalMaps.roughnessMap}
          roughness={0.62}
          metalness={0.45}
        />
      </mesh>
      <mesh position={[0, v.height * 0.3, -v.depth * 0.04]} castShadow>
        <boxGeometry args={[v.width * 0.84, v.height * 0.44, v.depth * 0.54]} />
        <meshStandardMaterial color="#090d16" roughness={0.2} metalness={0.7} />
      </mesh>
      {/* 4 Wheels */}
      {[
        [-v.width * 0.48, -v.height * 0.32, v.depth * 0.3],
        [v.width * 0.48, -v.height * 0.32, v.depth * 0.3],
        [-v.width * 0.48, -v.height * 0.32, -v.depth * 0.3],
        [v.width * 0.48, -v.height * 0.32, -v.depth * 0.3],
      ].map((pos, idx) => (
        <mesh
          key={idx}
          position={pos as [number, number, number]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={VEHICLE_WHEEL_GEO}
          material={VEHICLE_WHEEL_MAT}
        />
      ))}
    </RigidBody>
  );
});

const LootCrateMesh: React.FC<{ x: number; y: number; z: number; hasWeapon: boolean }> = React.memo(({
  x,
  y,
  z,
  hasWeapon,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const dx = x - runtimeState.playerX;
    const dz = z - runtimeState.playerZ;
    if (dx * dx + dz * dz < 1600) {
      ref.current.position.y = y + Math.sin(clock.elapsedTime * 2.5 + x) * 0.09;
      ref.current.rotation.y += 0.012;
    }
  });

  return (
    <group ref={ref} position={[x, y, z]}>
      <mesh geometry={LOOT_BODY_GEO} material={LOOT_BODY_MAT} />
      <mesh position={[0, 0.36, 0]} geometry={LOOT_LID_GEO} material={LOOT_LID_MAT} />
      <mesh
        position={[0, 0.05, 0]}
        geometry={LOOT_BAND_GEO}
        material={hasWeapon ? LOOT_BAND_WEAPON_MAT : LOOT_BAND_SUPPLY_MAT}
      />
    </group>
  );
});

const MissionBeacon: React.FC<{ pos: [number, number, number] }> = ({ pos }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 3) * 0.18;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[pos[0], 0.08, pos[2]]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.3, 1.65, 28]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 12, 0]}>
        <cylinderGeometry args={[0.14, 0.55, 24, 12, 1, true]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

const WorldDoorProp: React.FC<{ door: WorldDoor }> = React.memo(({ door }) => {
  const leafRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (leafRef.current && !door.broken) {
      const targetRot = door.isOpen ? 1.48 : 0;
      if (Math.abs(leafRef.current.rotation.y - targetRot) > 0.004) {
        leafRef.current.rotation.y = THREE.MathUtils.damp(leafRef.current.rotation.y, targetRot, 10, delta);
      }
    }
  });

  if (door.broken) {
    return (
      <group position={[door.x, 0.08, door.z]} rotation={[0, door.rotY, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.35]} position={[0.4, 0.04, 0.5]}>
          <boxGeometry args={[door.width * 0.75, 0.14, door.height * 0.5]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.85} metalness={0.3} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[door.x, 0, door.z]} rotation={[0, door.rotY, 0]}>
      <group ref={leafRef} position={[-door.width / 2, 0, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            args={[door.width / 2, door.height / 2, 0.09]}
            position={[door.width / 2, door.height / 2, 0]}
            sensor={door.isOpen}
          />
          <mesh position={[door.width / 2, door.height / 2, 0]}>
            <boxGeometry args={[door.width, door.height, 0.18]} />
            <meshStandardMaterial
              color={door.hp < door.maxHp * 0.5 ? '#7c2d12' : '#334155'}
              roughness={0.62}
              metalness={0.45}
            />
          </mesh>
        </RigidBody>
      </group>
    </group>
  );
});

const WindTreeProp: React.FC<{ x: number; z: number; scale: number; windForce: number }> = React.memo(({
  x,
  z,
  scale,
  windForce,
}) => {
  const crownRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const dx = x - runtimeState.playerX;
    const dz = z - runtimeState.playerZ;
    if (dx * dx + dz * dz < 2500) {
      crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.4 + x * 0.3) * windForce;
    }
  });

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[0.45 * scale, 2.5 * scale, 0.45 * scale]} position={[0, 2.5 * scale, 0]} />
      <group scale={[scale, scale, scale]}>
        <mesh position={[0, 1.65, 0]} geometry={TREE_TRUNK_GEO} material={TREE_TRUNK_MAT} castShadow />
        <group ref={crownRef}>
          <mesh position={[0, 3.5, 0]} geometry={TREE_CONE_1_GEO} material={TREE_LEAF_1_MAT} />
          <mesh position={[0, 5.1, 0]} geometry={TREE_CONE_2_GEO} material={TREE_LEAF_2_MAT} />
          <mesh position={[0, 6.5, 0]} geometry={TREE_CONE_3_GEO} material={TREE_LEAF_3_MAT} />
        </group>
      </group>
    </RigidBody>
  );
});
