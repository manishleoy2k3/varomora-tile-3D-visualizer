import * as THREE from 'three';
import type { GroutConfig, TileFinish, TilePattern } from '../types/tile';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadTileImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

export interface TileTextureDrawParams {
  image: HTMLImageElement | null;
  baseColorHex: string;
  sizeMm: [number, number];
  grout: GroutConfig;
  pattern: TilePattern;
  surfaceSizeM: [number, number];
  finish: TileFinish;
}

/**
 * Draws a tileable texture (with grout lines & pattern baked into the canvas texture)
 * and updates the target CanvasTexture & MeshStandardMaterial in-place for zero-flicker updates.
 */
export function updateSurfaceTileTexture(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  material: THREE.MeshPhysicalMaterial,
  params: TileTextureDrawParams
): void {
  const { image, baseColorHex, sizeMm, grout, pattern, surfaceSizeM, finish } = params;

  const isBrick = pattern === 'brick';
  const tileW = Math.max(100, sizeMm[0]);
  const tileH = Math.max(100, sizeMm[1]);

  // HD canvas resolution: 1024px per tile (2048px for 2x2 brick) for razor-sharp veining & grout
  const cols = isBrick ? 2 : 1;
  const rows = isBrick ? 2 : 1;
  const targetSize = isBrick ? 1536 : 1024;

  if (canvas.width !== targetSize || canvas.height !== targetSize) {
    canvas.width = targetSize;
    canvas.height = targetSize;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Fill entire canvas with grout color first
  ctx.fillStyle = grout.colorHex;
  ctx.fillRect(0, 0, targetSize, targetSize);

  const cellW = targetSize / cols;
  const cellH = targetSize / rows;

  // Proportional grout thickness in canvas pixels (minimum 2px when grout > 0 so it stays crisp)
  const groutPxX =
    grout.widthMm <= 0 ? 0 : Math.max(2, Math.round((grout.widthMm / tileW) * cellW));
  const groutPxY =
    grout.widthMm <= 0 ? 0 : Math.max(2, Math.round((grout.widthMm / tileH) * cellH));

  const drawTileRect = (x: number, y: number, w: number, h: number) => {
    const innerX = x + groutPxX * 0.5;
    const innerY = y + groutPxY * 0.5;
    const innerW = Math.max(1, w - groutPxX);
    const innerH = Math.max(1, h - groutPxY);

    if (image) {
      ctx.drawImage(image, innerX, innerY, innerW, innerH);
    } else {
      ctx.fillStyle = baseColorHex;
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }
  };

  for (let r = 0; r < rows; r++) {
    const rowOffset = isBrick && r % 2 === 1 ? cellW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + rowOffset;
      const y = r * cellH;
      if (x + cellW <= 0 || x >= targetSize) continue;
      drawTileRect(x, y, cellW, cellH);
    }
  }

  // Real-world repeat: surface meters / (tile meters * pattern block count)
  const tileWM = (tileW / 1000) * cols;
  const tileHM = (tileH / 1000) * rows;
  const repeatX = surfaceSizeM[0] / tileWM;
  const repeatY = surfaceSizeM[1] / tileHM;

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.center.set(0.5, 0.5);
  texture.rotation = pattern === 'diagonal' ? Math.PI / 4 : 0;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;

  const isGlossy = finish === 'glossy';
  material.map = texture;
  material.roughness = isGlossy ? 0.08 : 0.72;
  material.metalness = isGlossy ? 0.03 : 0.01;
  material.clearcoat = isGlossy ? 1.0 : 0.06;
  material.clearcoatRoughness = isGlossy ? 0.04 : 0.55;
  material.ior = 1.55;
  material.reflectivity = isGlossy ? 0.95 : 0.35;
  material.envMapIntensity = isGlossy ? 1.85 : 0.65;
  material.needsUpdate = true;
}
