import * as THREE from 'three';
import { drawPatternToCanvases, type PatternSlotInput } from '../../../three/patternDrawHelper';
import { loadTileImage } from '../../../three/tileTextureEngine';
import type { TileSpec } from '../../../types/tile';
import type { TileAssignment, TileMaterialStatus } from '../types';

export { loadTileImage };

export function validateTileMaterial(tile: TileSpec | undefined): TileMaterialStatus {
  if (!tile) {
    return {
      valid: false,
      status: 'needs_review',
      finish: 'matt',
      reason: 'Tile product not found in catalogue',
    };
  }
  if (!tile.albedoUrl) {
    return {
      valid: true,
      status: 'fallback_color',
      finish: tile.finish,
      reason: 'No seamless albedo texture; using calibrated base colour PBR material',
    };
  }
  return {
    valid: true,
    status: 'ready',
    finish: tile.finish,
  };
}

export interface CustomTileDrawInput {
  primaryTile: TileSpec | undefined;
  secondaryTile?: TileSpec | undefined;
  primaryImage: HTMLImageElement | null;
  secondaryImage?: HTMLImageElement | null;
  slotEntries?: PatternSlotInput[];
  assignment: TileAssignment;
  surfaceSizeM: [number, number];
}

export function renderCustomTileTexture(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  material: THREE.MeshPhysicalMaterial,
  input: CustomTileDrawInput,
  bumpCanvas?: HTMLCanvasElement,
  bumpTexture?: THREE.CanvasTexture
): void {
  const {
    primaryTile,
    secondaryTile,
    primaryImage,
    secondaryImage,
    slotEntries,
    assignment,
    surfaceSizeM,
  } = input;

  const baseColor = primaryTile?.baseColorHex ?? '#e7e5e4';
  const secondaryColor = secondaryTile?.baseColorHex ?? '#3b3a38';
  const finish = primaryTile?.finish ?? 'matt';

  const tileW = Math.max(50, assignment.tileWidthMm) * Math.max(0.25, assignment.scale || 1);
  const tileH = Math.max(50, assignment.tileHeightMm) * Math.max(0.25, assignment.scale || 1);
  const totalGroutMm = Math.max(0, assignment.groutWidthMm + (assignment.tileSpacingMm || 0));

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

  const slots: PatternSlotInput[] =
    slotEntries && slotEntries.length > 0
      ? slotEntries
      : [
          { image: primaryImage, colorHex: baseColor },
          { image: secondaryImage ?? primaryImage, colorHex: secondaryColor },
        ];

  const { repeatX, repeatY, rotationRad } = drawPatternToCanvases(ctx, bCtx, {
    targetSize,
    pattern: assignment.patternType,
    tileW,
    tileH,
    surfaceSizeM,
    groutWidthMm: totalGroutMm,
    groutColorHex: assignment.groutColorHex || '#6b6863',
    finish,
    slots,
    bookMatch: assignment.bookMatch,
    featureStripEnabled: assignment.featureStripEnabled,
  });

  // Optional cutting preview overlay (subtle cut-line indicator at cell edges)
  if (assignment.cutting.enabled && assignment.cutting.cutMode !== 'full') {
    const cellW = targetSize / 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    const ratio =
      assignment.cutting.cutMode === 'half'
        ? 0.5
        : assignment.cutting.cutMode === 'quarter'
          ? 0.25
          : Math.min(0.95, Math.max(0.1, assignment.cutting.cutWidthMm / tileW));
    ctx.beginPath();
    ctx.moveTo(cellW * ratio, 0);
    ctx.lineTo(cellW * ratio, targetSize);
    ctx.stroke();
    ctx.restore();
  }

  const baseRot = (assignment.rotationDeg * Math.PI) / 180;

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.center.set(0.5, 0.5);
  texture.rotation = baseRot + rotationRad;
  texture.offset.set(assignment.offsetX || 0, assignment.offsetY || 0);
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;

  if (bumpTexture) {
    bumpTexture.wrapS = THREE.RepeatWrapping;
    bumpTexture.wrapT = THREE.RepeatWrapping;
    bumpTexture.anisotropy = 16;
    bumpTexture.center.set(0.5, 0.5);
    bumpTexture.rotation = texture.rotation;
    bumpTexture.offset.copy(texture.offset);
    bumpTexture.repeat.set(repeatX, repeatY);
    bumpTexture.needsUpdate = true;
    material.bumpMap = bumpTexture;
    material.bumpScale = totalGroutMm > 0 ? 0.007 : 0.0015;
  }

  const isGlossy = finish === 'glossy';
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
