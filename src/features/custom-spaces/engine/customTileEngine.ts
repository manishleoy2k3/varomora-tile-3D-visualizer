import * as THREE from 'three';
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
  const { primaryTile, secondaryTile, primaryImage, secondaryImage, assignment, surfaceSizeM } =
    input;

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

  ctx.fillStyle = assignment.groutColorHex || '#6b6863';
  ctx.fillRect(0, 0, targetSize, targetSize);
  if (bCtx) {
    bCtx.fillStyle = '#0c0c0c';
    bCtx.fillRect(0, 0, targetSize, targetSize);
  }

  const cols = 2;
  const rows = 2;
  const cellW = targetSize / cols;
  const cellH = targetSize / rows;
  const groutPxX =
    totalGroutMm <= 0 ? 0 : Math.max(3, Math.round((totalGroutMm / tileW) * cellW));
  const groutPxY =
    totalGroutMm <= 0 ? 0 : Math.max(3, Math.round((totalGroutMm / tileH) * cellH));

  const shadeOffsets = [1.0, 0.968, 0.985, 0.958];

  const drawSingleTile = (
    x: number,
    y: number,
    w: number,
    h: number,
    variantIdx: number,
    useSecondary = false,
    extraRotRad = 0
  ) => {
    const gx = Math.min(groutPxX, w * 0.2);
    const gy = Math.min(groutPxY, h * 0.2);
    const innerX = x + gx * 0.5;
    const innerY = y + gy * 0.5;
    const innerW = Math.max(1, w - gx);
    const innerH = Math.max(1, h - gy);

    ctx.save();
    ctx.translate(innerX + innerW / 2, innerY + innerH / 2);
    if (extraRotRad !== 0) ctx.rotate(extraRotRad);

    // Only mirror tiles when Book-Match is explicitly enabled; all other layouts
    // preserve the true tile orientation matching the catalogue thumbnail.
    let flipX = false;
    let flipY = false;
    if (assignment.patternType === 'book_match' || assignment.bookMatch.enabled) {
      const seq = assignment.bookMatch.sequence;
      if (seq === 'mirror_h') {
        flipX = variantIdx % 2 === 1;
        flipY = false;
      } else if (seq === 'mirror_v') {
        flipX = false;
        flipY = variantIdx >= 2;
      } else if (seq === 'AB') {
        flipX = variantIdx % 2 === 1;
        flipY = false;
      } else {
        flipX = variantIdx % 2 === 1;
        flipY = variantIdx >= 2;
      }
    }
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

    const imgToDraw = useSecondary ? secondaryImage ?? primaryImage : primaryImage;
    const fillCol = useSecondary ? secondaryColor : baseColor;

    if (imgToDraw) {
      ctx.drawImage(imgToDraw, -innerW / 2, -innerH / 2, innerW, innerH);
    } else {
      ctx.fillStyle = fillCol;
      ctx.fillRect(-innerW / 2, -innerH / 2, innerW, innerH);
    }

    const shade = shadeOffsets[variantIdx % shadeOffsets.length];
    if (shade < 1 && assignment.patternType !== 'book_match') {
      ctx.fillStyle = `rgba(20, 18, 16, ${(1 - shade).toFixed(3)})`;
      ctx.fillRect(-innerW / 2, -innerH / 2, innerW, innerH);
    }
    ctx.restore();

    if (totalGroutMm > 0) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerX + 0.5, innerY + 0.5, Math.max(1, innerW - 1), Math.max(1, innerH - 1));
    }

    if (bCtx) {
      bCtx.fillStyle = '#8a8a8a';
      bCtx.fillRect(innerX, innerY, innerW, innerH);
      const bevel = Math.max(2, Math.round(targetSize * 0.003));
      bCtx.fillStyle = finish === 'glossy' ? '#f8f8f8' : '#e0e0e0';
      bCtx.fillRect(
        innerX + bevel,
        innerY + bevel,
        Math.max(1, innerW - bevel * 2),
        Math.max(1, innerH - bevel * 2)
      );
    }
  };

  const p = assignment.patternType;

  if (p === 'herringbone' || p === 'chevron') {
    // 2x2 interlocking plank block
    const plankW = targetSize / 2;
    const plankH = targetSize / 4;
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * plankW;
      const y = Math.floor(i / 2) * (targetSize / 2);
      drawSingleTile(x, y, plankW, plankH, i, false, p === 'chevron' ? 0.35 : 0);
      drawSingleTile(
        x + plankW * 0.25,
        y + plankH,
        plankW,
        plankH,
        (i + 1) % 4,
        false,
        p === 'chevron' ? -0.35 : Math.PI / 2
      );
    }
  } else if (p === 'basket_weave') {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const bx = c * cellW;
        const by = r * cellH;
        const horizontal = (r + c) % 2 === 0;
        if (horizontal) {
          drawSingleTile(bx, by, cellW, cellH / 2, r * 2 + c);
          drawSingleTile(bx, by + cellH / 2, cellW, cellH / 2, r * 2 + c + 1);
        } else {
          drawSingleTile(bx, by, cellW / 2, cellH, r * 2 + c, false, Math.PI / 2);
          drawSingleTile(bx + cellW / 2, by, cellW / 2, cellH, r * 2 + c + 1, false, Math.PI / 2);
        }
      }
    }
  } else {
    const rowShiftFraction = p === 'brick' ? 0.5 : p === 'offset' ? 0.333 : 0;
    for (let r = 0; r < rows; r++) {
      const rowOffset = r % 2 === 1 ? cellW * rowShiftFraction : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * cellW + rowOffset;
        const y = r * cellH;
        if (x + cellW <= 0 || x >= targetSize) continue;
        const variantIdx = (r * 2 + (c & 1)) & 3;
        const isSecondary =
          (p === 'checkerboard' && (r + Math.abs(c)) % 2 === 1) ||
          Boolean(assignment.featureStripEnabled && r === 1);
        drawSingleTile(x, y, cellW, cellH, variantIdx, isSecondary);
      }
    }
  }

  // Optional cutting preview overlay (subtle cut-line indicator at cell edges)
  if (assignment.cutting.enabled && assignment.cutting.cutMode !== 'full') {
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

  const tileWM = (tileW / 1000) * cols;
  const tileHM = (tileH / 1000) * rows;
  const repeatX = Math.max(0.1, surfaceSizeM[0] / tileWM);
  const repeatY = Math.max(0.1, surfaceSizeM[1] / tileHM);

  const baseRot = (assignment.rotationDeg * Math.PI) / 180;
  const diagRot = p === 'diagonal' ? Math.PI / 4 : 0;

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.center.set(0.5, 0.5);
  texture.rotation = baseRot + diagRot;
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
