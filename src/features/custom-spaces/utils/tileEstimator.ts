import type { TileSpec } from '../../../types/tile';
import type { CustomSurface, TileAssignment } from '../types';

export interface SurfaceTileEstimate {
  surfaceId: string;
  surfaceLabel: string;
  tileId: string;
  tileName: string;
  tileSizeLabel: string;
  grossAreaSqM: number;
  deductedAreaSqM: number;
  netAreaSqM: number;
  wastagePercent: number;
  requiredAreaSqM: number;
  estimatedTileCount: number;
  estimatedBoxes: number | null; // null when catalogue has no packaging metadata
}

export interface ProjectTileEstimateSummary {
  surfaces: SurfaceTileEstimate[];
  totalGrossSqM: number;
  totalDeductedSqM: number;
  totalNetSqM: number;
  totalRequiredSqM: number;
  totalTileCount: number;
}

export function getDefaultWastagePercent(patternType: TileAssignment['patternType']): number {
  switch (patternType) {
    case 'diagonal':
    case 'herringbone':
    case 'chevron':
      return 15;
    case 'brick':
    case 'offset':
    case 'book_match':
      return 10;
    default:
      return 8;
  }
}

export function calculateProjectTileEstimates(
  surfaces: CustomSurface[],
  assignments: Record<string, TileAssignment>,
  catalogue: TileSpec[]
): ProjectTileEstimateSummary {
  const rows: SurfaceTileEstimate[] = [];

  for (const surface of surfaces) {
    const assignment = assignments[surface.id];
    if (!assignment) continue;

    const tile = catalogue.find((t) => t.id === assignment.productId);
    const tileW = Math.max(50, assignment.tileWidthMm);
    const tileH = Math.max(50, assignment.tileHeightMm);
    const singleTileAreaSqM = (tileW / 1000) * (tileH / 1000);

    const wastagePercent =
      assignment.cutting.wastagePercent > 0
        ? assignment.cutting.wastagePercent
        : getDefaultWastagePercent(assignment.patternType);

    const requiredAreaSqM = surface.netAreaSqM * (1 + wastagePercent / 100);
    const estimatedTileCount =
      singleTileAreaSqM > 0 ? Math.ceil(requiredAreaSqM / singleTileAreaSqM) : 0;

    // Only compute boxes if catalogue metadata explicitly provides tilesPerBox
    const tilesPerBox = (tile as (TileSpec & { tilesPerBox?: number }) | undefined)?.tilesPerBox;
    const estimatedBoxes =
      typeof tilesPerBox === 'number' && tilesPerBox > 0
        ? Math.ceil(estimatedTileCount / tilesPerBox)
        : null;

    rows.push({
      surfaceId: surface.id,
      surfaceLabel: surface.label,
      tileId: assignment.productId,
      tileName: tile?.name ?? assignment.productId,
      tileSizeLabel: `${tileW} × ${tileH} mm`,
      grossAreaSqM: surface.areaSqM,
      deductedAreaSqM: surface.deductedAreaSqM,
      netAreaSqM: surface.netAreaSqM,
      wastagePercent,
      requiredAreaSqM,
      estimatedTileCount,
      estimatedBoxes,
    });
  }

  return {
    surfaces: rows,
    totalGrossSqM: rows.reduce((s, r) => s + r.grossAreaSqM, 0),
    totalDeductedSqM: rows.reduce((s, r) => s + r.deductedAreaSqM, 0),
    totalNetSqM: rows.reduce((s, r) => s + r.netAreaSqM, 0),
    totalRequiredSqM: rows.reduce((s, r) => s + r.requiredAreaSqM, 0),
    totalTileCount: rows.reduce((s, r) => s + r.estimatedTileCount, 0),
  };
}
