/**
 * Procedural textures for the Orbital City (canvas-generated, no external assets).
 *
 * Towers get a dark tech-panel diffuse map plus an emissive window map so the
 * cyberpunk skyline glows; the ground gets a panel grid with circuit dots.
 */
import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export interface FacadeTextures {
  readonly map: THREE.CanvasTexture;
  readonly emissiveMap: THREE.CanvasTexture;
}

/** Tower facade: panel seams and a grid of windows, half of them lit. */
export function createFacadeTextures(): FacadeTextures {
  const size = 128;
  const columns = 4;
  const rows = 8;
  const rng = seededRandom(1958);

  const base = document.createElement('canvas');
  base.width = size;
  base.height = size;
  const baseCtx = base.getContext('2d');
  const glow = document.createElement('canvas');
  glow.width = size;
  glow.height = size;
  const glowCtx = glow.getContext('2d');
  if (!baseCtx || !glowCtx) {
    throw new Error('canvas 2d context unavailable');
  }

  baseCtx.fillStyle = '#55505e';
  baseCtx.fillRect(0, 0, size, size);
  glowCtx.fillStyle = '#000000';
  glowCtx.fillRect(0, 0, size, size);

  // Horizontal floor seams.
  baseCtx.strokeStyle = '#3b3742';
  baseCtx.lineWidth = 2;
  for (let row = 0; row <= rows; row += 1) {
    const y = (row / rows) * size;
    baseCtx.beginPath();
    baseCtx.moveTo(0, y);
    baseCtx.lineTo(size, y);
    baseCtx.stroke();
  }

  const cellW = size / columns;
  const cellH = size / rows;
  const windowW = cellW * 0.52;
  const windowH = cellH * 0.44;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * cellW + (cellW - windowW) / 2;
      const y = row * cellH + (cellH - windowH) / 2;
      const lit = rng() > 0.42;
      baseCtx.fillStyle = lit ? '#ffe9a8' : '#1c1a22';
      baseCtx.fillRect(x, y, windowW, windowH);
      if (lit) {
        glowCtx.fillStyle = rng() > 0.82 ? '#7cfcff' : '#ffd86b';
        glowCtx.fillRect(x, y, windowW, windowH);
      }
    }
  }

  const map = new THREE.CanvasTexture(base);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const emissiveMap = new THREE.CanvasTexture(glow);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

/** Ground: dark panel grid with occasional circuit dots. */
export function createGroundTexture(): THREE.CanvasTexture {
  const size = 256;
  const rng = seededRandom(846);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('canvas 2d context unavailable');
  }
  ctx.fillStyle = '#8f8f8f';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#6e6e6e';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  for (let i = 0; i < 90; i += 1) {
    const x = Math.floor(rng() * (size / 32)) * 32;
    const y = Math.floor(rng() * (size / 32)) * 32;
    ctx.fillStyle = rng() > 0.6 ? '#b9c4ff' : '#575757';
    ctx.fillRect(x + 4, y + 4, 5, 5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 10);
  return texture;
}
