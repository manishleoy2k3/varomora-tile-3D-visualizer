import { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import type { TileFinish, TileSpec } from '../../types/tile';

export function TileCatalogueModal() {
  const catalogueOpen = useTileStore((s) => s.catalogueOpen);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);
  const catalogue = useTileStore((s) => s.catalogue);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const surfaceState = useTileStore((s) => s.surfaces[selectedSurface]);
  const quickDesignTileIds = useTileStore((s) => s.quickDesignTileIds);
  const applyTileToSurface = useTileStore((s) => s.applyTileToSurface);
  const toggleQuickDesignTile = useTileStore((s) => s.toggleQuickDesignTile);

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

  if (!catalogueOpen) return null;

  const handleSelectAndApply = (tile: TileSpec) => {
    applyTileToSurface(selectedSurface, tile);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Tile Catalogue"
      data-testid="tile-catalogue-modal"
    >
      {/* Header */}
      <div className="border-b border-border bg-surface-elevated px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Tile Catalogue</h2>
            <p className="text-xs text-ink-muted">
              Applying to <span className="font-medium text-ink">{selectedSurface.replace('_', ' ')}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCatalogueOpen(false)}
              data-testid="catalogue-done-btn"
              className="inline-flex items-center justify-center rounded-pill bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => setCatalogueOpen(false)}
              aria-label="Close catalogue"
              className="inline-flex items-center justify-center rounded-full border border-border bg-surface-elevated p-2 text-ink-muted hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="border-b border-border bg-surface-elevated/70 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tiles, collections, brands..."
              data-testid="catalogue-search-input"
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-elevated pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by size"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink"
            >
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All sizes' : `${s} mm`}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by finish"
              value={finishFilter}
              onChange={(e) => setFinishFilter(e.target.value as 'all' | TileFinish)}
              className="min-h-[44px] rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink"
            >
              <option value="all">All finishes</option>
              <option value="glossy">Glossy</option>
              <option value="matt">Matt</option>
            </select>

            <select
              aria-label="Filter by company"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border bg-surface-elevated px-3 text-sm text-ink"
            >
              {companies.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All companies' : c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filteredTiles.map((tile) => {
            const isApplied = surfaceState.tileId === tile.id;
            const isAdded = quickDesignTileIds.includes(tile.id);
            return (
              <article
                key={tile.id}
                data-testid={`catalogue-tile-${tile.id}`}
                className={`flex flex-col overflow-hidden rounded-card border bg-surface-elevated transition-shadow ${
                  isApplied ? 'border-brand ring-2 ring-brand/20' : 'border-border'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectAndApply(tile)}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-surface-muted text-left"
                >
                  <img
                    src={tile.thumbnailUrl}
                    alt={tile.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-surface-elevated/90 px-2 py-0.5 text-[11px] font-medium capitalize text-ink backdrop-blur">
                    {tile.finish}
                  </span>
                  {isApplied && (
                    <span className="absolute right-2 top-2 rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-white">
                      Applied
                    </span>
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3 className="line-clamp-1 text-sm font-semibold text-ink">{tile.name}</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {tile.sizeMm[0] / 10}×{tile.sizeMm[1] / 10} cm · {tile.company}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectAndApply(tile)}
                      data-testid={`apply-tile-${tile.id}`}
                      className="flex-1 rounded-lg bg-brand px-2.5 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-hover"
                    >
                      {isApplied ? 'Applied' : 'Apply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleQuickDesignTile(tile.id)}
                      aria-label={isAdded ? `Remove ${tile.name} from quick design` : `Add ${tile.name} to quick design`}
                      data-testid={`add-tile-${tile.id}`}
                      className={`inline-flex items-center justify-center rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                        isAdded
                          ? 'border-brand bg-brand-soft text-ink'
                          : 'border-border bg-surface text-ink-muted hover:text-ink'
                      }`}
                    >
                      {isAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
