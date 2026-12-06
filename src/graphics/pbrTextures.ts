import * as THREE from 'three';

export interface PbrMaterialMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const cache: Record<string, PbrMaterialMaps> = {};

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getAsphaltMaps(repeatX = 4, repeatY = 24): PbrMaterialMaps {
  const key = `asphalt_${repeatX}_${repeatY}`;
  if (cache[key]) return cache[key];

  const sz = 256;
  const [cCol, ctxCol] = makeCanvas(sz);
  const [cBump, ctxBump] = makeCanvas(sz);
  const [cRough, ctxRough] = makeCanvas(sz);
  const rnd = seededRand(101);

  ctxCol.fillStyle = '#1b1d21';
  ctxCol.fillRect(0, 0, sz, sz);
  ctxBump.fillStyle = '#808080';
  ctxBump.fillRect(0, 0, sz, sz);
  ctxRough.fillStyle = '#d4d4d4';
  ctxRough.fillRect(0, 0, sz, sz);

  // Aggregate grit + cracks
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const v = Math.floor(20 + rnd() * 34);
    ctxCol.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctxCol.fillRect(x, y, 2, 2);
    const bv = Math.floor(95 + rnd() * 65);
    ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxBump.fillRect(x, y, 2, 2);
  }

  // Cracks & worn damp patches
  ctxCol.strokeStyle = '#0d0e11';
  ctxBump.strokeStyle = '#252525';
  ctxCol.lineWidth = 1.6;
  ctxBump.lineWidth = 2.2;
  for (let c = 0; c < 6; c++) {
    let cx = rnd() * sz;
    let cy = rnd() * sz;
    ctxCol.beginPath();
    ctxBump.beginPath();
    ctxCol.moveTo(cx, cy);
    ctxBump.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rnd() - 0.5) * 42;
      cy += (rnd() - 0.5) * 42;
      ctxCol.lineTo(cx, cy);
      ctxBump.lineTo(cx, cy);
    }
    ctxCol.stroke();
    ctxBump.stroke();
  }

  // Wet rain puddle low-roughness regions
  for (let p = 0; p < 5; p++) {
    const px = rnd() * sz;
    const py = rnd() * sz;
    const pr = 18 + rnd() * 28;
    const g = ctxRough.createRadialGradient(px, py, 2, px, py, pr);
    g.addColorStop(0, '#2a2a2a');
    g.addColorStop(1, 'rgba(212,212,212,0)');
    ctxRough.fillStyle = g;
    ctxRough.beginPath();
    ctxRough.arc(px, py, pr, 0, Math.PI * 2);
    ctxRough.fill();
  }

  cache[key] = {
    map: toTex(cCol, repeatX, repeatY, true),
    bumpMap: toTex(cBump, repeatX, repeatY, false),
    roughnessMap: toTex(cRough, repeatX, repeatY, false),
  };
  return cache[key];
}

export function getConcreteMaps(tint = '#3b3f46', repeatX = 2, repeatY = 2): PbrMaterialMaps {
  const key = `concrete_${tint}_${repeatX}_${repeatY}`;
  if (cache[key]) return cache[key];

  const sz = 256;
  const [cCol, ctxCol] = makeCanvas(sz);
  const [cBump, ctxBump] = makeCanvas(sz);
  const [cRough, ctxRough] = makeCanvas(sz);
  const rnd = seededRand(202 + tint.length * 17);

  ctxCol.fillStyle = tint;
  ctxCol.fillRect(0, 0, sz, sz);
  ctxBump.fillStyle = '#888888';
  ctxBump.fillRect(0, 0, sz, sz);
  ctxRough.fillStyle = '#c8c8c8';
  ctxRough.fillRect(0, 0, sz, sz);

  // Grime & panel seams
  for (let i = 0; i < 1800; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const dark = rnd() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.06)';
    ctxCol.fillStyle = dark;
    ctxCol.fillRect(x, y, 3, 3);
    const bv = Math.floor(110 + rnd() * 45);
    ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxBump.fillRect(x, y, 2, 2);
  }

  ctxCol.strokeStyle = 'rgba(0,0,0,0.28)';
  ctxBump.strokeStyle = '#404040';
  ctxCol.lineWidth = 2;
  ctxBump.lineWidth = 2;
  for (let g = 64; g < sz; g += 64) {
    ctxCol.beginPath();
    ctxCol.moveTo(0, g);
    ctxCol.lineTo(sz, g);
    ctxCol.stroke();
    ctxBump.beginPath();
    ctxBump.moveTo(0, g);
    ctxBump.lineTo(sz, g);
    ctxBump.stroke();
  }

  cache[key] = {
    map: toTex(cCol, repeatX, repeatY, true),
    bumpMap: toTex(cBump, repeatX, repeatY, false),
    roughnessMap: toTex(cRough, repeatX, repeatY, false),
  };
  return cache[key];
}

export function getGroundTerrainMaps(): PbrMaterialMaps {
  const key = 'terrain_ground';
  if (cache[key]) return cache[key];

  const sz = 256;
  const [cCol, ctxCol] = makeCanvas(sz);
  const [cBump, ctxBump] = makeCanvas(sz);
  const [cRough, ctxRough] = makeCanvas(sz);
  const rnd = seededRand(309);

  ctxCol.fillStyle = '#20261e';
  ctxCol.fillRect(0, 0, sz, sz);
  ctxBump.fillStyle = '#808080';
  ctxBump.fillRect(0, 0, sz, sz);
  ctxRough.fillStyle = '#e5e5e5';
  ctxRough.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 3000; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const moss = rnd() > 0.65;
    ctxCol.fillStyle = moss ? 'rgba(42, 61, 36, 0.35)' : 'rgba(24, 21, 18, 0.32)';
    ctxCol.fillRect(x, y, 3, 3);
    const bv = Math.floor(85 + rnd() * 85);
    ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxBump.fillRect(x, y, 2, 2);
  }

  cache[key] = {
    map: toTex(cCol, 28, 28, true),
    bumpMap: toTex(cBump, 28, 28, false),
    roughnessMap: toTex(cRough, 28, 28, false),
  };
  return cache[key];
}

export function getRustedMetalMaps(baseHex = '#52525b'): PbrMaterialMaps {
  const key = `metal_${baseHex}`;
  if (cache[key]) return cache[key];

  const sz = 256;
  const [cCol, ctxCol] = makeCanvas(sz);
  const [cBump, ctxBump] = makeCanvas(sz);
  const [cRough, ctxRough] = makeCanvas(sz);
  const rnd = seededRand(415 + baseHex.length * 13);

  ctxCol.fillStyle = baseHex;
  ctxCol.fillRect(0, 0, sz, sz);
  ctxBump.fillStyle = '#909090';
  ctxBump.fillRect(0, 0, sz, sz);
  ctxRough.fillStyle = '#6e6e6e'; // metallic shine
  ctxRough.fillRect(0, 0, sz, sz);

  // Rust streaks & scratches
  for (let i = 0; i < 45; i++) {
    const x = rnd() * sz;
    const y = rnd() * sz;
    const w = 8 + rnd() * 26;
    const h = 4 + rnd() * 14;
    ctxCol.fillStyle = 'rgba(120, 53, 15, 0.45)';
    ctxCol.fillRect(x, y, w, h);
    ctxRough.fillStyle = '#e0e0e0'; // rust is rough
    ctxRough.fillRect(x, y, w, h);
  }

  cache[key] = {
    map: toTex(cCol, 1, 1, true),
    bumpMap: toTex(cBump, 1, 1, false),
    roughnessMap: toTex(cRough, 1, 1, false),
  };
  return cache[key];
}

export function getBloodDecalTexture(): THREE.CanvasTexture {
  const key = 'blood_decal_tex';
  if (cache[key]) return cache[key].map;

  const sz = 128;
  const [c, ctx] = makeCanvas(sz);
  const rnd = seededRand(777);
  ctx.clearRect(0, 0, sz, sz);

  for (let i = 0; i < 16; i++) {
    const ang = rnd() * Math.PI * 2;
    const dist = rnd() * 28;
    const r = 8 + rnd() * 22;
    const cx = 64 + Math.cos(ang) * dist;
    const cy = 64 + Math.sin(ang) * dist;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, 'rgba(95, 8, 12, 0.92)');
    g.addColorStop(0.65, 'rgba(69, 6, 9, 0.65)');
    g.addColorStop(1, 'rgba(50, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache[key] = { map: tex, bumpMap: tex, roughnessMap: tex };
  return tex;
}
