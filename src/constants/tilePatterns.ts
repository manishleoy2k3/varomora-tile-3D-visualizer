import type { TileSpec } from '../types/tile';

export type UnifiedTilePattern =
  | 'straight'
  | '3_columns'
  | '3_rows'
  | '8_rows'
  | 'herringbone'
  | 'border_4'
  | 'alternate_row'
  | 'brick_1_3'
  | 'brick'
  | 'checkerboard'
  | '8_columns'
  | 'diagonal'
  | 'offset'
  | 'chevron'
  | 'basket_weave'
  | 'book_match'
  | 'custom';

export interface TilePatternMeta {
  id: UnifiedTilePattern;
  label: string;
  description: string;
  slotCount: number;
  /** Whether this pattern spans the whole surface (1:1 UV) vs repeating per tile block */
  surfaceSpanning?: boolean;
  /** Available in pre-designed room editor */
  inQuickDesign?: boolean;
  /** Available in Create Your Own Space */
  inCustomSpace?: boolean;
}

export const UNIFIED_TILE_PATTERNS: TilePatternMeta[] = [
  {
    id: 'straight',
    label: 'Single',
    description: 'Classic aligned grid layout',
    slotCount: 1,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: '3_columns',
    label: '3 Columns',
    description: 'Three vertical tile bands',
    slotCount: 3,
    surfaceSpanning: true,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: '3_rows',
    label: '3 Rows',
    description: 'Three horizontal tile bands',
    slotCount: 3,
    surfaceSpanning: true,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: '8_rows',
    label: '8 Rows',
    description: 'Eight horizontal tile bands',
    slotCount: 8,
    surfaceSpanning: true,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'herringbone',
    label: 'Herring Bone',
    description: '90° interlocking zig-zag',
    slotCount: 1,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'border_4',
    label: 'Border 4',
    description: 'Four concentric nested borders',
    slotCount: 4,
    surfaceSpanning: true,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'alternate_row',
    label: 'Alternate Row',
    description: 'Alternating two-tile horizontal rows',
    slotCount: 2,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'brick_1_3',
    label: '1/3 Brick',
    description: '33% staggered running bond',
    slotCount: 1,
    inQuickDesign: true,
    inCustomSpace: false,
  },
  {
    id: 'offset',
    label: '1/3 Brick',
    description: '33% staggered running bond',
    slotCount: 1,
    inQuickDesign: false,
    inCustomSpace: true,
  },
  {
    id: 'checkerboard',
    label: 'Checkerboard',
    description: 'Alternating two-tile grid',
    slotCount: 2,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: '8_columns',
    label: '8 Columns',
    description: 'Eight vertical tile bands',
    slotCount: 8,
    surfaceSpanning: true,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'brick',
    label: '1/2 Brick',
    description: '50% running bond offset',
    slotCount: 1,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'diagonal',
    label: 'Diagonal 45°',
    description: 'Diamond 45° rotated grid',
    slotCount: 1,
    inQuickDesign: true,
    inCustomSpace: true,
  },
  {
    id: 'chevron',
    label: 'Chevron',
    description: '45° V-shaped mitered strips',
    slotCount: 1,
    inQuickDesign: false,
    inCustomSpace: true,
  },
  {
    id: 'basket_weave',
    label: 'Basket Weave',
    description: 'Alternating horizontal & vertical pairs',
    slotCount: 1,
    inQuickDesign: false,
    inCustomSpace: true,
  },
  {
    id: 'book_match',
    label: 'Book Match',
    description: 'Mirrored vein continuation',
    slotCount: 1,
    inQuickDesign: false,
    inCustomSpace: true,
  },
  {
    id: 'custom',
    label: 'Custom Repeat',
    description: 'Custom rotation, scale & offset',
    slotCount: 1,
    inQuickDesign: false,
    inCustomSpace: true,
  },
];

export function getPatternMeta(patternId: string): TilePatternMeta {
  return (
    UNIFIED_TILE_PATTERNS.find((p) => p.id === patternId) ??
    UNIFIED_TILE_PATTERNS[0]
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return [200, 200, 200];
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return [200, 200, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Resolves an array of `slotCount` tile IDs for a surface, falling back to
 * maximally contrasting tiles from the catalogue if a slot hasn't been explicitly set.
 */
export function resolveSlotTileIds(
  primaryTileId: string,
  explicitSlotIds: string[] | undefined,
  slotCount: number,
  catalogue: TileSpec[]
): string[] {
  const result: string[] = [];
  const chosenRgbs: [number, number, number][] = [];

  const getRgb = (id: string): [number, number, number] => {
    const spec = catalogue.find((t) => t.id === id);
    return hexToRgb(spec?.baseColorHex ?? '#e5e7eb');
  };

  for (let i = 0; i < slotCount; i++) {
    if (i === 0) {
      const id = explicitSlotIds?.[0] || primaryTileId;
      result.push(id);
      chosenRgbs.push(getRgb(id));
    } else if (explicitSlotIds?.[i]) {
      result.push(explicitSlotIds[i]);
      chosenRgbs.push(getRgb(explicitSlotIds[i]));
    } else {
      const candidates = catalogue.filter((t) => !result.includes(t.id));
      const pool = candidates.length > 0 ? candidates : catalogue.filter((t) => t.id !== primaryTileId);
      if (pool.length === 0) {
        result.push(primaryTileId);
        chosenRgbs.push(getRgb(primaryTileId));
      } else {
        let best = pool[0];
        let bestScore = -1;
        for (const cand of pool) {
          const rgb = hexToRgb(cand.baseColorHex);
          const minDist = Math.min(...chosenRgbs.map((c) => colorDistance(rgb, c)));
          if (minDist > bestScore) {
            bestScore = minDist;
            best = cand;
          }
        }
        result.push(best.id);
        chosenRgbs.push(hexToRgb(best.baseColorHex));
      }
    }
  }
  return result;
}
