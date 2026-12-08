import { useMemo, useState } from 'react';
import { Check, ChevronLeft, Grid3X3, Layers, Plus, PlusSquare, Search, SlidersHorizontal } from 'lucide-react';
import { getPatternMeta, resolveSlotTileIds } from '../../constants/tilePatterns';
import { useTileStore } from '../../store/useTileStore';
import type { TileFinish, TilePattern, TileSpec } from '../../types/tile';
import { TilePatternSelector } from '../patterns/TilePatternSelector';
import { AddTileDialog } from './AddTileDialog';

const GROUT_COLORS = [
  { name: 'Warm Ivory', hex: '#e7e2d8' },
  { name: 'Ash Grey', hex: '#b5b1a8' },
  { name: 'Slate', hex: '#6b6863' },
  { name: 'Charcoal', hex: '#292826' },
  { name: 'Pure White', hex: '#f7f7f5' },
];

const GROUT_WIDTHS = [0, 1.5, 2, 3, 5];

export function TileCatalogueModal() {
  const catalogueOpen = useTileStore((s) => s.catalogueOpen);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);
  const activeTab = useTileStore((s) => s.catalogueTab);
  const setActiveTab = useTileStore((s) => s.setCatalogueTab);
  const activeSlotIndex = useTileStore((s) => s.activeSlotIndex);
  const setActiveSlotIndex = useTileStore((s) => s.setActiveSlotIndex);
  const catalogue = useTileStore((s) => s.catalogue);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const surfaceState = useTileStore((s) => s.surfaces[selectedSurface]);
  const quickDesignTileIds = useTileStore((s) => s.quickDesignTileIds);
  const applyTileToSurface = useTileStore((s) => s.applyTileToSurface);
  const toggleQuickDesignTile = useTileStore((s) => s.toggleQuickDesignTile);
  const updatePattern = useTileStore((s) => s.updatePattern);
  const updateGrout = useTileStore((s) => s.updateGrout);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [finishFilter, setFinishFilter] = useState<'all' | TileFinish>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');

  const companies = useMemo(() => {
    const set = new Set(catalogue.map((t) => t.company));
    return ['all', ...Array.from(set)];
  }, [catalogue]);

  const sizes = useMemo(() => {
    const set = new Set(catalogue.map((t) => `${t.sizeMm[0]}x${t.sizeMm[1]}`));
    return ['all', ...Array.from(set)];
  }, [catalogue]);

  const filteredTiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogue.filter((tile) => {
      if (q && !`${tile.name} ${tile.collection} ${tile.company}`.toLowerCase().includes(q)) {
        return false;
      }
      if (sizeFilter !== 'all' && `${tile.sizeMm[0]}x${tile.sizeMm[1]}` !== sizeFilter) {
        return false;
      }
      if (finishFilter !== 'all' && tile.finish !== finishFilter) {
        return false;
      }
      if (companyFilter !== 'all' && tile.company !== companyFilter) {
        return false;
      }
      return true;
    });
  }, [catalogue, query, sizeFilter, finishFilter, companyFilter]);

  const activePatternMeta = getPatternMeta(surfaceState.pattern);
  const resolvedSlots = useMemo(
    () =>
      resolveSlotTileIds(
        surfaceState.tileId,
        surfaceState.slotTileIds,
        activePatternMeta.slotCount,
        catalogue
      ),
    [surfaceState.tileId, surfaceState.slotTileIds, activePatternMeta.slotCount, catalogue]
  );

  if (!catalogueOpen) return null;

  const handleSelectAndApply = (tile: TileSpec) => {
    applyTileToSurface(selectedSurface, tile, activePatternMeta.slotCount > 1 ? activeSlotIndex : 0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Tile Catalogue"
      data-testid="tile-catalogue-modal"
    >
      {/* Header matching Visualez Quick Design */}
      <div className="border-b border-border bg-surface-elevated px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCatalogueOpen(false)}
            aria-label="Back to room"
            className="inline-flex items-center justify-center rounded-full p-2 text-ink hover:bg-surface-muted"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h2 className="text-base font-semibold text-ink sm:text-lg">Quick Design - Bathroom</h2>
            <p className="text-[11px] text-ink-muted">
              Editing: <span className="font-medium text-ink">{selectedSurface.replace('_', ' ')}</span>
            </p>
          </div>
          <div className="w-11" />
        </div>
      </div>

      {/* Search & Filter Row (visible on Tiles tab) */}
      {activeTab === 'tiles' && (
        <div className="border-b border-border bg-surface-elevated/90 px-3 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Products"
                  data-testid="catalogue-search-input"
                  className="min-h-[44px] w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setAddDialogOpen(true)}
                data-testid="open-add-new-tiles-btn"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-brand/30 bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft sm:text-sm"
              >
                <PlusSquare className="h-4 w-4 text-brand" />
                <span>Add New Tiles</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Filter by size"
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-ink sm:text-sm"
              >
                {sizes.map((s) => (
                  <option key={s} value={s}>
                    {s === 'all' ? 'Size' : `${s.replace('x', '×')} mm`}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by finish"
                value={finishFilter}
                onChange={(e) => setFinishFilter(e.target.value as 'all' | TileFinish)}
                className="min-h-[40px] rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-ink sm:text-sm"
              >
                <option value="all">Finish</option>
                <option value="glossy">Glossy</option>
                <option value="matt">Matt</option>
              </select>

              <select
                aria-label="Filter by company"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-ink sm:text-sm"
              >
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c === 'all' ? 'Company' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-6 sm:py-5">
        {activeTab === 'tiles' && (
          <div className="mx-auto max-w-5xl space-y-3">
            {activePatternMeta.slotCount > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface-elevated p-2.5">
                <span className="mr-1 text-xs font-semibold text-ink">
                  {activePatternMeta.label} Slot:
                </span>
                {resolvedSlots.map((slotTileId, idx) => {
                  const slotTile = catalogue.find((t) => t.id === slotTileId);
                  const isActive = activeSlotIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlotIndex(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-brand bg-brand text-white'
                          : 'border-border bg-surface text-ink hover:border-brand/50'
                      }`}
                    >
                      <span className="font-bold">{idx + 1}</span>
                      <span className="max-w-[90px] truncate">
                        {slotTile?.name ?? `Tile ${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredTiles.map((tile) => {
                const targetSlotTileId =
                  activePatternMeta.slotCount > 1
                    ? resolvedSlots[activeSlotIndex] ?? surfaceState.tileId
                    : surfaceState.tileId;
                const isApplied = targetSlotTileId === tile.id;
                const isAdded = quickDesignTileIds.includes(tile.id);
              return (
                <article
                  key={tile.id}
                  data-testid={`catalogue-tile-${tile.id}`}
                  className={`flex items-center justify-between gap-3 rounded-card border bg-surface-elevated p-3 shadow-sm transition-shadow ${
                    isApplied ? 'border-brand ring-2 ring-brand/20' : 'border-border'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-ink sm:text-base">
                      {tile.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-ink-muted">{tile.company}</p>
                    <p className="mt-1 text-xs capitalize text-ink-muted">
                      {tile.finish} | {tile.sizeMm[0] / 10}×{tile.sizeMm[1] / 10}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectAndApply(tile)}
                        data-testid={`apply-tile-${tile.id}`}
                        className="rounded-lg bg-brand px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-hover"
                      >
                        {isApplied ? 'Applied' : 'Apply'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleQuickDesignTile(tile.id)}
                        aria-label={
                          isAdded
                            ? `Remove ${tile.name} from quick design`
                            : `Add ${tile.name} to quick design`
                        }
                        data-testid={`add-tile-${tile.id}`}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          isAdded
                            ? 'border-brand bg-brand-soft text-ink'
                            : 'border-border bg-surface text-ink-muted hover:text-ink'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add +</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectAndApply(tile)}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-28 sm:w-28"
                  >
                    <img
                      src={tile.thumbnailUrl}
                      alt={tile.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </article>
              );
            })}
            </div>
          </div>
        )}

        {activeTab === 'patterns' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink">Layout Selection</h3>
                <p className="text-xs text-ink-muted">
                  Choose a tile layout pattern for {selectedSurface.replace('_', ' ')}
                </p>
              </div>
              {activePatternMeta.slotCount > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('tiles')}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
                >
                  Pick Tile for Slot {activeSlotIndex + 1}
                </button>
              )}
            </div>

            <TilePatternSelector
              mode="quickDesign"
              selectedPattern={surfaceState.pattern}
              onSelectPattern={(patternId) => updatePattern(selectedSurface, patternId as TilePattern)}
              primaryTileId={surfaceState.tileId}
              slotTileIds={surfaceState.slotTileIds}
              activeSlotIndex={activeSlotIndex}
              onSelectSlot={(idx) => setActiveSlotIndex(idx)}
              catalogue={catalogue}
            />
          </div>
        )}

        {activeTab === 'grout' && (
          <div className="mx-auto flex max-w-xl flex-col gap-5 rounded-card border border-border bg-surface-elevated p-5">
            <div>
              <div className="mb-2 text-sm font-semibold text-ink">Grout Width</div>
              <div className="flex flex-wrap gap-2">
                {GROUT_WIDTHS.map((w) => {
                  const active = surfaceState.grout.widthMm === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => updateGrout(selectedSurface, { widthMm: w })}
                      className={`rounded-pill px-4 py-2 text-xs font-medium ${
                        active ? 'bg-brand text-white' : 'bg-surface-muted text-ink'
                      }`}
                    >
                      {w === 0 ? 'None' : `${w} mm`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm font-semibold text-ink">Grout Colour</div>
              <div className="flex flex-wrap gap-3">
                {GROUT_COLORS.map((c) => {
                  const active = surfaceState.grout.colorHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateGrout(selectedSurface, { colorHex: c.hex })}
                      className={`flex items-center gap-2 rounded-pill border px-3 py-2 text-xs font-medium ${
                        active ? 'border-brand bg-brand-soft' : 'border-border bg-surface'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border border-border"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tabs (Patterns | Tiles | Grout) + Full-Width DONE Button */}
      <div className="safe-bottom border-t border-border bg-surface-elevated px-3 pb-3 pt-2 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('patterns')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium ${
                activeTab === 'patterns'
                  ? 'border-brand bg-brand-soft text-ink'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              <Grid3X3 className="h-4 w-4" />
              <span>Patterns</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tiles')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium ${
                activeTab === 'tiles'
                  ? 'border-brand bg-brand-soft text-ink'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Tiles</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grout')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium ${
                activeTab === 'grout'
                  ? 'border-brand bg-brand-soft text-ink'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Grout</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCatalogueOpen(false)}
            data-testid="catalogue-done-btn"
            className="w-full rounded-xl bg-brand py-3 text-sm font-semibold tracking-wide text-white transition-colors hover:bg-brand-hover"
          >
            DONE
          </button>
        </div>
      </div>

      <AddTileDialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} />
    </div>
  );
}
