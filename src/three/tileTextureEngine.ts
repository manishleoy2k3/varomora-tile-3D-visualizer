import * as THREE from 'three';
import type { GroutConfig, TileFinish, TilePattern } from '../types/tile';
import { drawPatternToCanvases, type PatternSlotInput } from './patternDrawHelper';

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
  slots?: PatternSlotInput[];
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
  const { image, baseColorHex, slots, sizeMm, grout, pattern, surfaceSizeM, finish } = params;

  const tileW = Math.max(100, sizeMm[0]);
  const tileH = Math.max(100, sizeMm[1]);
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

  const resolvedSlots: PatternSlotInput[] =
    slots && slots.length > 0 ? slots : [{ image, colorHex: baseColorHex }];

  const { repeatX, repeatY, rotationRad } = drawPatternToCanvases(ctx, bCtx, {
    targetSize,
    pattern,
    tileW,
    tileH,
    surfaceSizeM,
    groutWidthMm: grout.widthMm,
    groutColorHex: grout.colorHex,
    finish,
    slots: resolvedSlots,
  });

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.center.set(0.5, 0.5);
  texture.rotation = rotationRad;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;

  if (bumpTexture) {
    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;
    bumpTexture.anisotropy = 16;
    bumpTexture.center.set(0.5, 0.5);
    bumpTexture.rotation = rotationRad;
    bumpTexture.repeat.set(repeatX, repeatY);
    bumpTexture.needsUpdate = true;
    material.bumpMap = bumpTexture;
    material.bumpScale = grout.widthMm > 0 ? 0.0075 : 0.0015;
  }

  const isGlossy = finish === 'glossy' || finish === 'high_gloss';
  material.map = texture;
  material.roughness = isGlossy ? 0.1 : 0.85;
  material.metalness = isGlossy ? 0.02 : 0.0;
  material.clearcoat = isGlossy ? 0.85 : 0.0;
  material.clearcoatRoughness = isGlossy ? 0.05 : 0.65;
  material.ior = 1.5;
  material.reflectivity = isGlossy ? 0.85 : 0.15;
  material.envMapIntensity = isGlossy ? 1.15 : 0.35;
  material.needsUpdate = true;
}
