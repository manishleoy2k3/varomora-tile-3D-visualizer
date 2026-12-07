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
 * plus a matching bump/relief map for 3D grout depth, and updates the target material in-place.
 */
export function updateSurfaceTileTexture(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  material: THREE.MeshPhysicalMaterial,
  params: TileTextureDrawParams,
  bumpCanvas?: HTMLCanvasElement,
  bumpTexture?: THREE.CanvasTexture
): void {
  const { image, baseColorHex, sizeMm, grout, pattern, surfaceSizeM, finish } = params;

  const isBrick = pattern === 'brick';
  const tileW = Math.max(100, sizeMm[0]);
  const tileH = Math.max(100, sizeMm[1]);

  // Always use a 2x2 tile block (2048x2048) so adjacent tiles have natural variation & crisp grout
  const cols = 2;
  const rows = 2;
  const targetSize = 2048;

  if (canvas.width !== targetSize || canvas.height !== targetSize) {
    canvas.width = targetSize;
    canvas.height = targetSize;
  }
  if (bumpCanvas && (bumpCanvas.width !== targetSize || bumpCanvas.height !== targetSize)) {
    bumpCanvas.width = targetSize;
    bumpCanvas.height = targetSize;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const bCtx = bumpCanvas?.getContext('2d') ?? null;

  // Fill entire canvas with grout color first (and deep recessed grout in bump map)
  ctx.fillStyle = grout.colorHex;
  ctx.fillRect(0, 0, targetSize, targetSize);
  if (bCtx) {
    bCtx.fillStyle = '#0c0c0c';
    bCtx.fillRect(0, 0, targetSize, targetSize);
  }

  const cellW = targetSize / cols;
  const cellH = targetSize / rows;

  // Crisp proportional grout thickness (minimum 5px on 2048px canvas when grout > 0 so joints stay sharp)
  const groutPxX =
    grout.widthMm <= 0 ? 0 : Math.max(5, Math.round((grout.widthMm / tileW) * cellW));
  const groutPxY =
    grout.widthMm <= 0 ? 0 : Math.max(5, Math.round((grout.widthMm / tileH) * cellH));

  // Subtle per-tile tonal variation so tiled walls/floors never look like a flat painted sheet
  const tileShadeOffsets = [1.0, 0.965, 0.985, 0.955];

  const drawTileRect = (x: number, y: number, w: number, h: number, variantIdx: number) => {
    const innerX = x + groutPxX * 0.5;
    const innerY = y + groutPxY * 0.5;
    const innerW = Math.max(1, w - groutPxX);
    const innerH = Math.max(1, h - groutPxY);

    ctx.save();
    // Flip/mirror alternate tiles for natural stone/marble batch variation
    const flipX = variantIdx % 2 === 1;
    const flipY = variantIdx >= 2;
    ctx.translate(innerX + (flipX ? innerW : 0), innerY + (flipY ? innerH : 0));
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

    if (image) {
      ctx.drawImage(image, 0, 0, innerW, innerH);
    } else {
      ctx.fillStyle = baseColorHex;
      ctx.fillRect(0, 0, innerW, innerH);
    }

    // Apply subtle per-tile brightness variation
    const shade = tileShadeOffsets[variantIdx % tileShadeOffsets.length];
    if (shade < 1.0) {
      ctx.fillStyle = `rgba(20, 18, 16, ${(1 - shade).toFixed(3)})`;
      ctx.fillRect(0, 0, innerW, innerH);
    }
    ctx.restore();

    // Subtle rectified-tile edge shadow bevel so every tile boundary reads clearly even with light grout
    if (grout.widthMm > 0) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = Math.max(2, Math.round(targetSize * 0.0015));
      ctx.strokeRect(innerX + 1, innerY + 1, Math.max(1, innerW - 2), Math.max(1, innerH - 2));
    }

    if (bCtx) {
      // Chamfered bevel + raised tile face for realistic 3D grout depth & specular edge glint
      bCtx.fillStyle = '#8a8a8a';
      bCtx.fillRect(innerX, innerY, innerW, innerH);
      const bevel = Math.max(3, Math.round(targetSize * 0.0035));
      bCtx.fillStyle = finish === 'glossy' ? '#f8f8f8' : '#e0e0e0';
      bCtx.fillRect(
        innerX + bevel,
        innerY + bevel,
        Math.max(1, innerW - bevel * 2),
        Math.max(1, innerH - bevel * 2)
      );
    }
  };

  for (let r = 0; r < rows; r++) {
    const rowOffset = isBrick && r % 2 === 1 ? cellW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + rowOffset;
      const y = r * cellH;
      if (x + cellW <= 0 || x >= targetSize) continue;
      const variantIdx = ((r * 2 + (c & 1)) & 3);
      drawTileRect(x, y, cellW, cellH, variantIdx);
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

  if (bumpTexture) {
    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;
    bumpTexture.anisotropy = 16;
    bumpTexture.center.set(0.5, 0.5);
    bumpTexture.rotation = texture.rotation;
    bumpTexture.repeat.set(repeatX, repeatY);
    bumpTexture.needsUpdate = true;
    material.bumpMap = bumpTexture;
    material.bumpScale = grout.widthMm > 0 ? 0.0075 : 0.0015;
  }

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
