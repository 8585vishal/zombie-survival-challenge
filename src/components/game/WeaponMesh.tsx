import React from 'react';
import { AttachmentId, WeaponId } from '../../types/game';

interface WeaponMeshProps {
  weaponId: WeaponId;
  muzzleFlash?: boolean;
  isReloading?: boolean;
  attachments?: AttachmentId[];
}

/**
 * Multi-part weapon assemblies with physically mounted optical, muzzle,
 * magazine, and underbarrel attachments.
 */
export const WeaponMesh: React.FC<WeaponMeshProps> = ({
  weaponId,
  muzzleFlash = false,
  isReloading = false,
  attachments = [],
}) => {
  const hasRedDot = attachments.includes('red_dot');
  const hasScope = attachments.includes('scope');
  const hasSuppressor = attachments.includes('suppressor');
  const hasExtMag = attachments.includes('ext_mag');
  const hasLight = attachments.includes('tactical_light');
  const hasForegrip = attachments.includes('foregrip');

  if (weaponId === 'knife') {
    return (
      <group rotation={[Math.PI * 0.44, 0, 0]}>
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.026, 0.14, 8]} />
          <meshStandardMaterial color="#1f2937" roughness={0.85} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[0.078, 0.018, 0.03]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.032, 0.24, 0.009]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.26} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.315, 0]} castShadow>
          <coneGeometry args={[0.018, 0.065, 4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.92} />
        </mesh>
      </group>
    );
  }

  if (weaponId === 'pistol') {
    return (
      <group>
        <mesh position={[0, 0.045, 0.095]} castShadow>
          <boxGeometry args={[0.042, 0.048, 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.012, 0.09]} castShadow>
          <boxGeometry args={[0.036, 0.026, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.78} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.045, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.03, 8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh position={[0, hasExtMag ? -0.065 : -0.05, 0.01]} rotation={[-0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.035, hasExtMag ? 0.165 : 0.125, 0.055]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} metalness={0.15} />
        </mesh>
        {hasRedDot && (
          <mesh position={[0, 0.082, 0.07]}>
            <boxGeometry args={[0.032, 0.03, 0.055]} />
            <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.8} />
          </mesh>
        )}
        {hasSuppressor && (
          <mesh position={[0, 0.045, 0.31]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.15, 10]} />
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.85} />
          </mesh>
        )}
        {hasLight && (
          <mesh position={[0, -0.008, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.07, 8]} />
            <meshStandardMaterial color="#27272a" metalness={0.7} />
          </mesh>
        )}
        {muzzleFlash && !hasSuppressor && <MuzzleFlash pos={[0, 0.045, 0.28]} scale={0.85} />}
      </group>
    );
  }

  if (weaponId === 'shotgun') {
    return (
      <group>
        <mesh position={[0, 0.025, 0.12]} castShadow>
          <boxGeometry args={[0.058, 0.072, 0.24]} />
          <meshStandardMaterial color="#27272a" roughness={0.48} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.042, 0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.02, 0.48, 10]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.35} metalness={0.86} />
        </mesh>
        <mesh position={[0, 0.006, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, hasExtMag ? 0.46 : 0.36, 8]} />
          <meshStandardMaterial color="#18181b" roughness={0.55} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.002, isReloading ? 0.28 : 0.34]} castShadow>
          <boxGeometry args={[0.052, 0.044, 0.17]} />
          <meshStandardMaterial color="#78350f" roughness={0.82} metalness={0.08} />
        </mesh>
        <mesh position={[0, -0.015, -0.09]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.048, 0.095, 0.25]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.78} metalness={0.08} />
        </mesh>
        {hasRedDot && (
          <mesh position={[0, 0.078, 0.12]}>
            <boxGeometry args={[0.038, 0.036, 0.068]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.8} />
          </mesh>
        )}
        {hasForegrip && (
          <mesh position={[0, -0.045, 0.36]}>
            <boxGeometry args={[0.032, 0.08, 0.042]} />
            <meshStandardMaterial color="#1f2937" roughness={0.8} />
          </mesh>
        )}
        {hasLight && (
          <mesh position={[0.032, 0.02, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.1, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
        )}
        {muzzleFlash && <MuzzleFlash pos={[0, 0.042, 0.7]} scale={1.45} />}
      </group>
    );
  }

  if (weaponId === 'rifle') {
    return (
      <group>
        <mesh position={[0, 0.03, 0.14]} castShadow>
          <boxGeometry args={[0.056, 0.08, 0.28]} />
          <meshStandardMaterial color="#1f2937" roughness={0.46} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0.038, 0.38]} castShadow>
          <boxGeometry args={[0.052, 0.056, 0.24]} />
          <meshStandardMaterial color="#111827" roughness={0.58} metalness={0.68} />
        </mesh>
        <mesh position={[0, 0.038, 0.56]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.016, 0.2, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.88} />
        </mesh>
        <mesh
          position={[0, isReloading ? -0.15 : hasExtMag ? -0.105 : -0.08, 0.18]}
          rotation={[0.18, 0, 0]}
          castShadow
        >
          <boxGeometry args={[0.036, hasExtMag ? 0.21 : 0.16, 0.068]} />
          <meshStandardMaterial color="#374151" roughness={0.65} metalness={0.45} />
        </mesh>
        <mesh position={[0, -0.05, 0.04]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.036, 0.11, 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.88} metalness={0.12} />
        </mesh>
        {/* Optic slot */}
        {hasScope ? (
          <mesh position={[0, 0.095, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.02, 0.18, 10]} />
            <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.82} />
          </mesh>
        ) : (
          <mesh position={[0, 0.09, 0.15]}>
            <boxGeometry args={[0.042, hasRedDot ? 0.048 : 0.038, 0.085]} />
            <meshStandardMaterial color={hasRedDot ? '#1e293b' : '#0f172a'} roughness={0.4} metalness={0.75} />
          </mesh>
        )}
        {hasSuppressor && (
          <mesh position={[0, 0.038, 0.72]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.19, 10]} />
            <meshStandardMaterial color="#09090b" roughness={0.42} metalness={0.85} />
          </mesh>
        )}
        {hasForegrip && (
          <mesh position={[0, -0.035, 0.36]}>
            <boxGeometry args={[0.034, 0.09, 0.042]} />
            <meshStandardMaterial color="#1f2937" roughness={0.82} />
          </mesh>
        )}
        {hasLight && (
          <mesh position={[0.034, 0.036, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.013, 0.013, 0.09, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
        )}
        <mesh position={[0, 0.01, -0.1]} castShadow>
          <boxGeometry args={[0.046, 0.095, 0.22]} />
          <meshStandardMaterial color="#111827" roughness={0.8} metalness={0.22} />
        </mesh>
        {muzzleFlash && !hasSuppressor && <MuzzleFlash pos={[0, 0.038, 0.7]} scale={1.15} />}
      </group>
    );
  }

  // Sniper rifle
  return (
    <group>
      <mesh position={[0, 0.025, 0.16]} castShadow>
        <boxGeometry args={[0.062, 0.076, 0.34]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0.04, 0.56]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.021, 0.54, 10]} />
        <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.9} />
      </mesh>
      {hasSuppressor ? (
        <mesh position={[0, 0.04, 0.92]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, 0.24, 10]} />
          <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.85} />
        </mesh>
      ) : (
        <mesh position={[0, 0.04, 0.85]} castShadow>
          <boxGeometry args={[0.044, 0.042, 0.075]} />
          <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.88} />
        </mesh>
      )}
      <mesh position={[0, 0.102, 0.19]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.024, hasScope ? 0.34 : 0.28, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.102, 0.335]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.026, 0.05, 12]} />
        <meshStandardMaterial color="#0284c7" roughness={0.18} metalness={0.85} />
      </mesh>
      <mesh position={[0, isReloading ? -0.14 : hasExtMag ? -0.08 : -0.06, 0.22]}>
        <boxGeometry args={[0.042, hasExtMag ? 0.15 : 0.11, 0.085]} />
        <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.5} />
      </mesh>
      {hasForegrip && (
        <mesh position={[0, -0.03, 0.4]}>
          <boxGeometry args={[0.035, 0.09, 0.045]} />
          <meshStandardMaterial color="#1f2937" roughness={0.8} />
        </mesh>
      )}
      <mesh position={[0, 0, -0.14]} castShadow>
        <boxGeometry args={[0.05, 0.1, 0.28]} />
        <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.25} />
      </mesh>
      {muzzleFlash && !hasSuppressor && <MuzzleFlash pos={[0, 0.04, 0.92]} scale={1.55} />}
    </group>
  );
};

const MuzzleFlash: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh>
      <octahedronGeometry args={[0.08, 0]} />
      <meshBasicMaterial color="#fde047" transparent opacity={0.95} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.22, 0.045, 0.045]} />
      <meshBasicMaterial color="#fb923c" transparent opacity={0.88} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.045, 0.22, 0.045]} />
      <meshBasicMaterial color="#fef08a" transparent opacity={0.88} />
    </mesh>
  </group>
);
