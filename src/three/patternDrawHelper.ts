import type { TileFinish } from '../types/tile';

export interface PatternSlotInput {
  image: HTMLImageElement | null;
  colorHex: string;
}

export interface PatternDrawConfig {
  targetSize: number;
  pattern: string;
  tileW: number;
  tileH: number;
  surfaceSizeM: [number, number];
  groutWidthMm: number;
  groutColorHex: string;
  finish: TileFinish;
  slots: PatternSlotInput[];
  bookMatch?: { enabled: boolean; sequence: string };
  featureStripEnabled?: boolean;
}

export interface PatternDrawResult {
  repeatX: number;
  repeatY: number;
  rotationRad: number;
}

const SHADE_OFFSETS = [1.0, 0.968, 0.985, 0.958];

export function drawPatternToCanvases(
  ctx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D | null,
  config: PatternDrawConfig
): PatternDrawResult {
  const {
    targetSize,
    pattern,
    tileW,
    tileH,
    surfaceSizeM,
    groutWidthMm,
    groutColorHex,
    finish,
    slots,
    bookMatch,
    featureStripEnabled,
  } = config;

  const safeSlots: PatternSlotInput[] =
    slots.length > 0 ? slots : [{ image: null, colorHex: '#e7e5e4' }];
  const getSlot = (idx: number): PatternSlotInput =>
    safeSlots[((idx % safeSlots.length) + safeSlots.length) % safeSlots.length];

  // Fill entire canvas with grout color + recessed bump
  ctx.fillStyle = groutColorHex || '#6b6863';
  ctx.fillRect(0, 0, targetSize, targetSize);
  if (bCtx) {
    bCtx.fillStyle = '#0c0c0c';
    bCtx.fillRect(0, 0, targetSize, targetSize);
  }

  const drawTileRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    groutPxX: number,
    groutPxY: number,
    variantIdx: number,
    slotIdx: number,
    extraRotRad = 0,
    drawBump = true
  ) => {
    const gx = Math.min(groutPxX, w * 0.2);
    const gy = Math.min(groutPxY, h * 0.2);
    const innerX = x + gx * 0.5;
    const innerY = y + gy * 0.5;
    const innerW = Math.max(1, w - gx);
    const innerH = Math.max(1, h - gy);
    const slot = getSlot(slotIdx);

    ctx.save();
    ctx.translate(innerX + innerW / 2, innerY + innerH / 2);
    if (extraRotRad !== 0) ctx.rotate(extraRotRad);

    let flipX = false;
    let flipY = false;
    if (pattern === 'book_match' || bookMatch?.enabled) {
      const seq = bookMatch?.sequence ?? 'AB';
      if (seq === 'mirror_h' || seq === 'AB') {
        flipX = variantIdx % 2 === 1;
      } else if (seq === 'mirror_v') {
        flipY = variantIdx >= 2;
      } else {
        flipX = variantIdx % 2 === 1;
        flipY = variantIdx >= 2;
      }
    }
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);

    if (slot.image) {
      ctx.drawImage(slot.image, -innerW / 2, -innerH / 2, innerW, innerH);
    } else {
      ctx.fillStyle = slot.colorHex;
      ctx.fillRect(-innerW / 2, -innerH / 2, innerW, innerH);
    }

    const shade = SHADE_OFFSETS[variantIdx % SHADE_OFFSETS.length];
    if (shade < 1 && pattern !== 'book_match') {
      ctx.fillStyle = `rgba(20, 18, 16, ${(1 - shade).toFixed(3)})`;
      ctx.fillRect(-innerW / 2, -innerH / 2, innerW, innerH);
    }
    ctx.restore();

    if (groutWidthMm > 0) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.lineWidth = Math.max(1.5, Math.round(targetSize * 0.0012));
      ctx.strokeRect(
        innerX + 0.5,
        innerY + 0.5,
        Math.max(1, innerW - 1),
        Math.max(1, innerH - 1)
      );
    }

    if (bCtx && drawBump) {
      bCtx.fillStyle = '#8a8a8a';
      bCtx.fillRect(innerX, innerY, innerW, innerH);
      const bevel = Math.max(2, Math.round(targetSize * 0.003));
      bCtx.fillStyle = finish === 'glossy' || finish === 'high_gloss' ? '#f8f8f8' : '#e0e0e0';
      bCtx.fillRect(
        innerX + bevel,
        innerY + bevel,
        Math.max(1, innerW - bevel * 2),
        Math.max(1, innerH - bevel * 2)
      );
    }
  };

  // Surface-spanning patterns (1:1 UV across the whole surface)
  if (
    pattern === '3_columns' ||
    pattern === '3_rows' ||
    pattern === '8_rows' ||
    pattern === '8_columns' ||
    pattern === 'border_4'
  ) {
    const numCols = Math.max(2, Math.min(20, Math.round(surfaceSizeM[0] / (tileW / 1000))));
    const numRows = Math.max(2, Math.min(20, Math.round(surfaceSizeM[1] / (tileH / 1000))));
    const cellW = targetSize / numCols;
    const cellH = targetSize / numRows;
    const groutPxX =
      groutWidthMm <= 0 ? 0 : Math.max(3, Math.round((groutWidthMm / tileW) * cellW));
    const groutPxY =
      groutWidthMm <= 0 ? 0 : Math.max(3, Math.round((groutWidthMm / tileH) * cellH));

    const drawGridWithSlot = (slotIdx: number, drawBump: boolean) => {
      for (let r = 0; r < numRows; r++) {
        for (let c = 0; c < numCols; c++) {
          drawTileRect(
            c * cellW,
            r * cellH,
            cellW,
            cellH,
            groutPxX,
            groutPxY,
            r * 2 + c,
            slotIdx,
            0,
            drawBump
          );
        }
      }
    };

    if (pattern === '3_columns' || pattern === '8_columns') {
      const bandCount = pattern === '3_columns' ? 3 : 8;
      const bandW = targetSize / bandCount;
      for (let b = 0; b < bandCount; b++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(b * bandW, 0, bandW, targetSize);
        ctx.clip();
        drawGridWithSlot(b, b === 0);
        ctx.restore();
        if (b > 0 && groutWidthMm > 0) {
          ctx.fillStyle = groutColorHex || '#6b6863';
          ctx.fillRect(b * bandW - Math.max(2, groutPxX * 0.5), 0, Math.max(4, groutPxX), targetSize);
        }
      }
      if (bCtx) {
        drawGridWithSlot(0, true);
      }
    } else if (pattern === '3_rows' || pattern === '8_rows') {
      const bandCount = pattern === '3_rows' ? 3 : 8;
      const bandH = targetSize / bandCount;
      for (let b = 0; b < bandCount; b++) {
        // 8_rows numbers 1 at bottom up to 8 at top; 3_rows numbers 1..3 top to bottom
        const slotIdx = pattern === '8_rows' ? bandCount - 1 - b : b;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, b * bandH, targetSize, bandH);
        ctx.clip();
        drawGridWithSlot(slotIdx, false);
        ctx.restore();
        if (b > 0 && groutWidthMm > 0) {
          ctx.fillStyle = groutColorHex || '#6b6863';
          ctx.fillRect(0, b * bandH - Math.max(2, groutPxY * 0.5), targetSize, Math.max(4, groutPxY));
        }
      }
      if (bCtx) {
        drawGridWithSlot(0, true);
      }
    } else {
      // border_4: 4 concentric rectangular frames
      const ringCount = 4;
      for (let ring = 0; ring < ringCount; ring++) {
        const inset = (ring / (ringCount * 2)) * targetSize * 0.88;
        const size = targetSize - inset * 2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(inset, inset, size, size);
        ctx.clip();
        drawGridWithSlot(ring, false);
        ctx.restore();
        if (ring > 0 && groutWidthMm > 0) {
          ctx.strokeStyle = groutColorHex || '#6b6863';
          ctx.lineWidth = Math.max(4, groutPxX);
          ctx.strokeRect(inset, inset, size, size);
        }
      }
      if (bCtx) {
        drawGridWithSlot(0, true);
      }
    }

    return { repeatX: 1, repeatY: 1, rotationRad: 0 };
  }

  // Repeating tile-block patterns
  const isOneThird = pattern === 'brick_1_3' || pattern === 'offset';
  const cols = isOneThird ? 3 : 2;
  const rows = isOneThird ? 3 : 2;
  const cellW = targetSize / cols;
  const cellH = targetSize / rows;
  const groutPxX =
    groutWidthMm <= 0 ? 0 : Math.max(4, Math.round((groutWidthMm / tileW) * cellW));
  const groutPxY =
    groutWidthMm <= 0 ? 0 : Math.max(4, Math.round((groutWidthMm / tileH) * cellH));

  if (pattern === 'herringbone' || pattern === 'chevron') {
    const plankW = targetSize / 2;
    const plankH = targetSize / 4;
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * plankW;
      const y = Math.floor(i / 2) * (targetSize / 2);
      drawTileRect(x, y, plankW, plankH, groutPxX, groutPxY, i, 0, pattern === 'chevron' ? 0.35 : 0);
      drawTileRect(
        x + plankW * 0.25,
        y + plankH,
        plankW,
        plankH,
        groutPxX,
        groutPxY,
        (i + 1) % 4,
        0,
        pattern === 'chevron' ? -0.35 : Math.PI / 2
      );
    }
  } else if (pattern === 'basket_weave') {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const bx = c * cellW;
        const by = r * cellH;
        const horizontal = (r + c) % 2 === 0;
        if (horizontal) {
          drawTileRect(bx, by, cellW, cellH / 2, groutPxX, groutPxY, r * 2 + c, 0);
          drawTileRect(bx, by + cellH / 2, cellW, cellH / 2, groutPxX, groutPxY, r * 2 + c + 1, 0);
        } else {
          drawTileRect(bx, by, cellW / 2, cellH, groutPxX, groutPxY, r * 2 + c, 0, Math.PI / 2);
          drawTileRect(
            bx + cellW / 2,
            by,
            cellW / 2,
            cellH,
            groutPxX,
            groutPxY,
            r * 2 + c + 1,
            0,
            Math.PI / 2
          );
        }
      }
    }
  } else {
    for (let r = 0; r < rows; r++) {
      const rowOffset =
        pattern === 'brick'
          ? r % 2 === 1
            ? cellW * 0.5
            : 0
          : isOneThird
            ? ((r % 3) * cellW) / 3
            : 0;

      for (let c = -1; c <= cols; c++) {
        const x = c * cellW + rowOffset;
        const y = r * cellH;
        if (x + cellW <= 0 || x >= targetSize) continue;
        const variantIdx = (r * 2 + (c & 1)) & 3;

        let slotIdx = 0;
        if (pattern === 'checkerboard') {
          slotIdx = (r + Math.abs(c)) % 2;
        } else if (pattern === 'alternate_row') {
          slotIdx = r % 2;
        } else if (featureStripEnabled && r === 1) {
          slotIdx = 1;
        }

        drawTileRect(x, y, cellW, cellH, groutPxX, groutPxY, variantIdx, slotIdx);
      }
    }
  }

  const tileWM = (tileW / 1000) * cols;
  const tileHM = (tileH / 1000) * rows;
  return {
    repeatX: Math.max(0.1, surfaceSizeM[0] / tileWM),
    repeatY: Math.max(0.1, surfaceSizeM[1] / tileHM),
    rotationRad: pattern === 'diagonal' ? Math.PI / 4 : 0,
  };
}
