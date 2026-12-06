import React, { useEffect, useRef } from 'react';
import { MAP_BUILDINGS, STORY_MISSIONS, WORLD_HALF_SIZE } from '../../data/gameData';
import { runtimeState } from '../../store/runtimeState';
import { useGameStore } from '../../store/useGameStore';

interface TacticalMinimapProps {
  className?: string;
}

/**
 * Real-time tactical radar canvas used by both Desktop HUD and Mobile HUD,
 * featuring a live camera-heading cone and directional player chevron.
 */
export const TacticalMinimap: React.FC<TacticalMinimapProps> = ({ className = 'w-32 h-32' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lootNodes = useGameStore((s) => s.lootNodes);
  const survivors = useGameStore((s) => s.survivors);
  const vehicleRepaired = useGameStore((s) => s.vehicleRepaired);
  const mode = useGameStore((s) => s.mode);
  const currentMissionIndex = useGameStore((s) => s.currentMissionIndex);

  const missionDef = STORY_MISSIONS[currentMissionIndex];

  useEffect(() => {
    let rafId = 0;
    let lastDraw = 0;

    const draw = (ts: number) => {
      rafId = requestAnimationFrame(draw);
      // Throttle radar repaint to ~20 FPS for crisp directional feedback with minimal CPU overhead
      if (ts - lastDraw < 50) return;
      lastDraw = ts;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = canvas.width;
      const scale = size / (WORLD_HALF_SIZE * 2);
      const toMap = (wx: number, wz: number): [number, number] => [
        size / 2 + wx * scale,
        size / 2 + wz * scale,
      ];

      ctx.fillStyle = '#080b12';
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let g = 24; g < size; g += 24) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, size);
        ctx.moveTo(0, g);
        ctx.lineTo(size, g);
        ctx.stroke();
      }

      ctx.fillStyle = '#272b35';
      const [rx] = toMap(-7, 0);
      ctx.fillRect(rx, 0, 14 * scale, size);
      const [, rz1] = toMap(0, -20.5);
      ctx.fillRect(0, rz1, size, 13 * scale);

      ctx.fillStyle = '#525866';
      for (const b of MAP_BUILDINGS) {
        const [bx, bz] = toMap(b.x - b.width / 2, b.z - b.depth / 2);
        ctx.fillRect(bx, bz, b.width * scale, b.depth * scale);
      }

      // Safe zone ring
      const [sx, sz] = toMap(0, 0);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sz, 9 * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Mission target marker
      if (mode === 'story' && missionDef?.markerPos) {
        const [ox, oz] = toMap(missionDef.markerPos[0], missionDef.markerPos[2]);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox, oz, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Loot nodes
      ctx.fillStyle = '#f59e0b';
      for (const l of lootNodes) {
        if (l.collected) continue;
        const [lx, lz] = toMap(l.x, l.z);
        ctx.fillRect(lx - 1.8, lz - 1.8, 3.6, 3.6);
      }

      // Survivors & Companions
      for (const sv of survivors) {
        if (sv.state === 'rescued') continue;
        const [svx, svz] = toMap(sv.x, sv.z);
        ctx.fillStyle = sv.state === 'trapped' ? '#fbbf24' : '#38bdf8';
        ctx.fillRect(svx - 2, svz - 2, 4, 4);
      }

      // Extraction chopper
      const [ex, ez] = toMap(40, 48);
      ctx.fillStyle = vehicleRepaired ? '#10b981' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(ex, ez, 4, 0, Math.PI * 2);
      ctx.fill();

      // Zombies
      ctx.fillStyle = '#ef4444';
      for (const z of runtimeState.zombies) {
        if (z.state === 'dead') continue;
        const [zx, zz] = toMap(z.x, z.z);
        ctx.beginPath();
        ctx.arc(zx, zz, z.type === 'boss' ? 4.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player position + live facing direction wedge & directional arrow
      const [mx, mz] = toMap(runtimeState.playerX, runtimeState.playerZ);
      const yaw = runtimeState.playerYaw;
      const fx = -Math.sin(yaw);
      const fy = -Math.cos(yaw);
      const rightX = -fy;
      const rightY = fx;
      const headingAngle = Math.atan2(fy, fx);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(mx, mz);
      ctx.arc(mx, mz, 16, headingAngle - 0.45, headingAngle + 0.45);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx + fx * 6.2, mz + fy * 6.2);
      ctx.lineTo(mx - fx * 3.5 - rightX * 3.8, mz - fy * 3.5 - rightY * 3.8);
      ctx.lineTo(mx - fx * 1.6, mz - fy * 1.6);
      ctx.lineTo(mx - fx * 3.5 + rightX * 3.8, mz - fy * 3.5 + rightY * 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [lootNodes, survivors, vehicleRepaired, mode, missionDef]);

  return (
    <canvas
      ref={canvasRef}
      width={148}
      height={148}
      className={`rounded-lg block ${className}`}
    />
  );
};
