import {
  getPatternMeta,
  resolveSlotTileIds,
  UNIFIED_TILE_PATTERNS,
  type TilePatternMeta,
  type UnifiedTilePattern,
} from '../../constants/tilePatterns';
import type { TileSpec } from '../../types/tile';
import { PatternThumbnailSvg } from './PatternThumbnailSvg';

interface TilePatternSelectorProps {
  selectedPattern: string;
  onSelectPattern: (patternId: UnifiedTilePattern) => void;
  /** Filter patterns for either 'quickDesign' (pre-designed layout) or 'customSpace' */
  mode: 'quickDesign' | 'customSpace';
  /** Optional multi-slot tile assignment UI */
  primaryTileId?: string;
  slotTileIds?: string[];
  activeSlotIndex?: number;
  onSelectSlot?: (slotIndex: number) => void;
  catalogue?: TileSpec[];
  compact?: boolean;
}

export function TilePatternSelector({
  selectedPattern,
  onSelectPattern,
  mode,
  primaryTileId,
  slotTileIds,
  activeSlotIndex = 0,
  onSelectSlot,
  catalogue = [],
  compact = false,
}: TilePatternSelectorProps) {
  const patterns: TilePatternMeta[] = UNIFIED_TILE_PATTERNS.filter((p) =>
    mode === 'quickDesign' ? p.inQuickDesign : p.inCustomSpace
  );

  const activeMeta = getPatternMeta(selectedPattern);
  const resolvedSlots =
    primaryTileId && activeMeta.slotCount > 1
      ? resolveSlotTileIds(primaryTileId, slotTileIds, activeMeta.slotCount, catalogue)
      : [];

  return (
    <div className="space-y-3">
      {/* Multi-slot tile bar when pattern uses 2+ tiles */}
      {activeMeta.slotCount > 1 && resolvedSlots.length > 0 && onSelectSlot && (
        <div
          className="rounded-xl border border-border bg-surface-elevated p-2.5"
          data-testid="pattern-slot-bar"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-ink">
              Pattern Tile Slots ({activeMeta.label})
            </span>
            <span className="text-[10px] text-ink-muted">
              Select a slot, then pick a tile
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {resolvedSlots.map((tileId, idx) => {
              const tile = catalogue.find((t) => t.id === tileId);
              const isActive = activeSlotIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  data-testid={`pattern-slot-${idx + 1}`}
                  className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition-all ${
                    isActive
                      ? 'border-brand bg-brand-soft ring-1 ring-brand/40'
                      : 'border-border bg-surface hover:border-brand/40'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'bg-surface-muted text-ink'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {tile?.thumbnailUrl || tile?.albedoUrl ? (
                    <img
                      src={tile.thumbnailUrl || tile.albedoUrl}
                      alt={tile.name}
                      className="h-7 w-7 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span
                      className="h-7 w-7 shrink-0 rounded border border-border"
                      style={{ backgroundColor: tile?.baseColorHex ?? '#e5e7eb' }}
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-ink">
                    {tile?.name ?? `Tile ${idx + 1}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Pattern Grid */}
      <div
        className={`grid gap-2.5 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
        }`}
        data-testid="tile-pattern-grid"
      >
        {patterns.map((p) => {
          const active = selectedPattern === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPattern(p.id)}
              data-testid={`pattern-card-${p.id}`}
              title={p.description}
              className={`group flex flex-col overflow-hidden rounded-xl border bg-surface-elevated p-2 text-center transition-all ${
                active
                  ? 'border-2 border-brand bg-brand-soft/40 shadow-sm ring-2 ring-brand/20'
                  : 'border-border hover:border-brand/50 hover:shadow-sm'
              }`}
            >
              <div className="aspect-[140/96] w-full overflow-hidden rounded-lg bg-surface-muted/60">
                <PatternThumbnailSvg patternId={p.id} />
              </div>
              <div className="mt-1.5 flex items-center justify-center gap-1">
                <span className="truncate text-xs font-semibold text-ink">
                  {p.label}
                </span>
                {p.slotCount > 1 && (
                  <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[9px] font-semibold text-ink-muted">
                    {p.slotCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
