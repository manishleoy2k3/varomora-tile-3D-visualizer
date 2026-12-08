import { useMemo, useState } from 'react';
import { AlertCircle, Calculator, CheckCircle2, Search } from 'lucide-react';
import { useTileStore } from '../../../store/useTileStore';
import type { TileFinish, TileSpec } from '../../../types/tile';
import {
  GROUT_COLOR_PRESETS,
  GROUT_WIDTH_PRESETS,
  TILE_PATTERN_OPTIONS,
} from '../constants/spaces';
import { validateTileMaterial } from '../engine/customTileEngine';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { TilePatternType } from '../types';
import { calculateProjectTileEstimates } from '../utils/tileEstimator';
import { formatArea } from '../utils/units';

export function TileDesignPanel() {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const selectedSurfaceId = useCustomSpaceStore((s) => s.selectedSurfaceId);
  const selectSurface = useCustomSpaceStore((s) => s.selectSurface);
  const applyTileToSurface = useCustomSpaceStore((s) => s.applyTileToSurface);
  const applyTileToAllWalls = useCustomSpaceStore((s) => s.applyTileToAllWalls);
  const updateTileAssignment = useCustomSpaceStore((s) => s.updateTileAssignment);

  const catalogue = useTileStore((s) => s.catalogue);

  const [query, setQuery] = useState('');
  const [finishFilter, setFinishFilter] = useState<'all' | TileFinish>('all');
  const [showEstimator, setShowEstimator] = useState(false);

  const filteredTiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogue.filter((t) => {
      if (finishFilter !== 'all' && t.finish !== finishFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.collection.toLowerCase().includes(q) ||
        t.company.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [catalogue, query, finishFilter]);

  const estimates = useMemo(() => {
    if (!project) return null;
    return calculateProjectTileEstimates(
      project.surfaces,
      project.tileAssignments,
      catalogue
    );
  }, [project, catalogue]);

  if (!project) return null;

  const activeSurfaceId = selectedSurfaceId ?? project.surfaces[0]?.id ?? 'floor';
  const assignment = project.tileAssignments[activeSurfaceId];
  const activeTile = catalogue.find((t) => t.id === assignment?.productId);
  const matStatus = validateTileMaterial(activeTile);

  const handleApplyTile = (tile: TileSpec) => {
    applyTileToSurface(activeSurfaceId, tile);
  };

  return (
    <div className="space-y-4">
      {/* Surface selector */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Select Surface
          </span>
          <button
            type="button"
            onClick={() => setShowEstimator((v) => !v)}
            data-testid="toggle-tile-estimator"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
          >
            <Calculator className="h-3.5 w-3.5" />
            {showEstimator ? 'Hide Estimate' : 'Tile Estimator'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {project.surfaces.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => selectSurface(s.id)}
              data-testid={`surface-pill-${s.id}`}
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                activeSurfaceId === s.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {activeTile && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px]">
            <div className="flex items-center gap-1.5 truncate">
              {matStatus.status === 'ready' ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              )}
              <span className="truncate font-medium text-ink">{activeTile.name}</span>
            </div>
            <button
              type="button"
              onClick={() => applyTileToAllWalls(activeTile)}
              className="shrink-0 rounded bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand hover:bg-brand/20"
            >
              Apply to All Walls
            </button>
          </div>
        )}
      </div>

      {/* Quantity & Wastage Estimator */}
      {showEstimator && estimates && (
        <div
          className="space-y-2 rounded-xl border border-brand/30 bg-brand/5 p-3 text-[11px]"
          data-testid="tile-estimator-panel"
        >
          <div className="flex items-center justify-between font-semibold text-ink">
            <span>Estimated Tile Quantity</span>
            <span>{estimates.totalTileCount} tiles</span>
          </div>
          <div className="text-[10px] text-ink-muted">
            Net Area: {formatArea(estimates.totalNetSqM, project.measurementUnit)} • Required (with
            wastage): {formatArea(estimates.totalRequiredSqM, project.measurementUnit)}
          </div>
          <div className="max-h-36 space-y-1 overflow-y-auto pt-1">
            {estimates.surfaces.map((row) => (
              <div
                key={row.surfaceId}
                className="flex items-center justify-between rounded bg-surface-elevated px-2 py-1"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-medium text-ink">{row.surfaceLabel}</p>
                  <p className="truncate text-[10px] text-ink-muted">
                    {row.tileName} ({row.tileSizeLabel}) • +{row.wastagePercent}% cut
                  </p>
                </div>
                <div className="shrink-0 text-right font-semibold text-ink">
                  {row.estimatedTileCount} pcs
                  {row.estimatedBoxes !== null && (
                    <span className="block text-[10px] font-normal text-ink-muted">
                      ~{row.estimatedBoxes} boxes
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Catalogue Search & Filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Varmora tiles, collections, SKU…"
            data-testid="custom-tile-search"
            className="w-full rounded-lg border border-border bg-surface py-1.5 pl-8 pr-2.5 text-xs text-ink focus:border-brand focus:outline-none"
          />
        </div>
        <div className="flex gap-1">
          {(['all', 'glossy', 'matt'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFinishFilter(f)}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium capitalize ${
                finishFilter === f
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Tile Grid */}
      <div className="grid max-h-52 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
        {filteredTiles.map((tile) => {
          const isSelected = assignment?.productId === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handleApplyTile(tile)}
              data-testid={`custom-tile-${tile.id}`}
              className={`flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                isSelected
                  ? 'border-brand ring-2 ring-brand/30'
                  : 'border-border bg-surface hover:border-brand/50'
              }`}
            >
              <div className="aspect-square w-full bg-surface-muted">
                <img
                  src={tile.thumbnailUrl || tile.albedoUrl}
                  alt={tile.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-1.5">
                <p className="truncate text-[10px] font-semibold text-ink">{tile.name}</p>
                <p className="truncate text-[9px] text-ink-muted">
                  {tile.sizeMm[0]}×{tile.sizeMm[1]} • {tile.finish}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pattern, Rotation, Grout & Cutting Controls */}
      {assignment && (
        <div className="space-y-3 rounded-xl border border-border bg-surface p-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">Tile Pattern</label>
            <select
              value={assignment.patternType}
              data-testid="custom-pattern-select"
              onChange={(e) =>
                updateTileAssignment(activeSurfaceId, {
                  patternType: e.target.value as TilePatternType,
                })
              }
              className="w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
            >
              {TILE_PATTERN_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.description}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink">
                Rotation ({assignment.rotationDeg}°)
              </label>
              <div className="flex gap-1">
                {[0, 90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => updateTileAssignment(activeSurfaceId, { rotationDeg: deg })}
                    className={`flex-1 rounded border py-1 text-[10px] font-medium ${
                      assignment.rotationDeg === deg
                        ? 'border-brand bg-brand text-white'
                        : 'border-border bg-surface-elevated text-ink'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink">
                Scale ({assignment.scale.toFixed(2)}×)
              </label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.05"
                value={assignment.scale}
                onChange={(e) =>
                  updateTileAssignment(activeSurfaceId, { scale: Number(e.target.value) })
                }
                className="w-full accent-brand"
              />
            </div>
          </div>

          {/* Grout width & color */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-medium text-ink">Grout</label>
              <div className="flex gap-1">
                {GROUT_WIDTH_PRESETS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateTileAssignment(activeSurfaceId, { groutWidthMm: w })}
                    className={`rounded border px-1.5 py-0.5 text-[10px] ${
                      assignment.groutWidthMm === w
                        ? 'border-brand bg-brand text-white'
                        : 'border-border bg-surface-elevated text-ink'
                    }`}
                  >
                    {w}mm
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              {GROUT_COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => updateTileAssignment(activeSurfaceId, { groutColorHex: c.hex })}
                  className={`h-6 w-6 rounded-full border-2 ${
                    assignment.groutColorHex === c.hex
                      ? 'border-brand scale-110'
                      : 'border-border'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Cutting & Book Match */}
          <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink">Edge Cutting</label>
              <select
                value={assignment.cutting.cutMode}
                onChange={(e) => {
                  const cutMode = e.target.value as 'full' | 'half' | 'quarter' | 'custom';
                  updateTileAssignment(activeSurfaceId, {
                    cutting: {
                      ...assignment.cutting,
                      enabled: cutMode !== 'full',
                      cutMode,
                    },
                  });
                }}
                className="w-full rounded-lg border border-border bg-surface-elevated px-2 py-1 text-[11px] text-ink"
              >
                <option value="full">Full Tiles</option>
                <option value="half">Half Cut (1/2)</option>
                <option value="quarter">Quarter Cut (1/4)</option>
                <option value="custom">Custom Cut</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink">
                Wastage ({assignment.cutting.wastagePercent}%)
              </label>
              <input
                type="number"
                min={0}
                max={35}
                value={assignment.cutting.wastagePercent}
                onChange={(e) =>
                  updateTileAssignment(activeSurfaceId, {
                    cutting: {
                      ...assignment.cutting,
                      wastagePercent: Math.max(0, Math.min(35, Number(e.target.value) || 0)),
                    },
                  })
                }
                className="w-full rounded-lg border border-border bg-surface-elevated px-2 py-1 text-[11px] text-ink"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
