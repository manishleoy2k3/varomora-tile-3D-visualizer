import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Layers,
  Maximize2,
  Plus,
  PlusSquare,
  Search,
  Trash2,
  Check,
} from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import { AddTileDialog } from './AddTileDialog';

const ROOM_TITLES: Record<string, string> = {
  bathroom: 'Bathroom',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  living: 'Living',
  balcony: 'Balcony',
  elevation: 'Elevation',
  parking: 'Parking',
};

export function QuickDesignScreen() {
  const activeRoomId = useTileStore((s) => s.activeRoomId);
  const catalogue = useTileStore((s) => s.catalogue);
  const catalogueLoading = useTileStore((s) => s.catalogueLoading);
  const quickDesignTileIds = useTileStore((s) => s.quickDesignTileIds);
  const toggleQuickDesignTile = useTileStore((s) => s.toggleQuickDesignTile);
  const setQuickDesignOpen = useTileStore((s) => s.setQuickDesignOpen);
  const openRoom = useTileStore((s) => s.openRoom);

  const [search, setSearch] = useState('');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [finishFilter, setFinishFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [hiddenTileIds, setHiddenTileIds] = useState<string[]>([]);
  const [addTileOpen, setAddTileOpen] = useState(false);
  const [trayExpanded, setTrayExpanded] = useState(false);

  const roomTitle = (activeRoomId && ROOM_TITLES[activeRoomId]) || 'Room';

  const formatSizeMm = (sizeMm: [number, number]) => `${sizeMm[0]}x${sizeMm[1]} mm`;
  const formatSizeCm = (sizeMm: [number, number]) => `${sizeMm[0] / 10}X${sizeMm[1] / 10}`;

  const sizes = useMemo(
    () => Array.from(new Set(catalogue.map((t) => formatSizeMm(t.sizeMm)))),
    [catalogue]
  );
  const finishes = useMemo(() => {
    const set = new Set<string>(['glossy', 'high_gloss', 'matt']);
    for (const t of catalogue) {
      if (t.finish) set.add(t.finish);
    }
    return Array.from(set);
  }, [catalogue]);
  const companies = useMemo(
    () => Array.from(new Set(catalogue.map((t) => t.company).filter(Boolean))),
    [catalogue]
  );

  const filteredTiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogue.filter((tile) => {
      const tileSizeMm = formatSizeMm(tile.sizeMm);
      const tileSizeCm = formatSizeCm(tile.sizeMm);
      if (hiddenTileIds.includes(tile.id)) return false;
      if (sizeFilter !== 'all' && tileSizeMm !== sizeFilter) return false;
      if (finishFilter !== 'all' && tile.finish !== finishFilter) return false;
      if (companyFilter !== 'all' && tile.company !== companyFilter) return false;
      if (q) {
        const hay = `${tile.id} ${tile.name} ${tile.company} ${tile.collection} ${tileSizeMm} ${tileSizeCm} ${tile.finish}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalogue, hiddenTileIds, sizeFilter, finishFilter, companyFilter, search]);

  const selectedTiles = useMemo(
    () => catalogue.filter((t) => quickDesignTileIds.includes(t.id)),
    [catalogue, quickDesignTileIds]
  );

  const handleBack = () => {
    setQuickDesignOpen(false);
    openRoom(null);
  };

  const handleDone = () => {
    setQuickDesignOpen(false);
  };

  const handleRemoveTile = (tileId: string) => {
    setHiddenTileIds((prev) => (prev.includes(tileId) ? prev : [...prev, tileId]));
    if (quickDesignTileIds.includes(tileId)) {
      toggleQuickDesignTile(tileId);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-100 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5 shadow-sm">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Back to Home"
          data-testid="quick-design-back-btn"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
          Quick Design - {roomTitle}
        </h1>
        <div className="w-9" />
      </header>

      {/* Search & Filter Controls */}
      <div className="mx-auto w-full max-w-2xl px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Products"
              data-testid="quick-design-search"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setAddTileOpen(true)}
            data-testid="quick-design-add-new-btn"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-600 bg-white px-3 py-2.5 text-xs font-semibold text-blue-600 shadow-sm hover:bg-blue-50 transition sm:text-sm"
          >
            <PlusSquare className="h-4 w-4" />
            Add New Tiles
          </button>
        </div>

        {/* 3 Filter Dropdowns: Size, Finish, Company */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="relative flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
            <Maximize2 className="mr-1.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              aria-label="Filter by Size"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="w-full appearance-none bg-transparent pr-4 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Size</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
          </div>

          <div className="relative flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
            <Layers className="mr-1.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              aria-label="Filter by Finish"
              value={finishFilter}
              onChange={(e) => setFinishFilter(e.target.value)}
              className="w-full appearance-none bg-transparent pr-4 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Finish</option>
              {finishes.map((f) => (
                <option key={f} value={f}>
                  {f === 'high_gloss' ? 'High gloss' : f.charAt(0).toUpperCase() + f.slice(1)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
          </div>

          <div className="relative flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
            <Layers className="mr-1.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              aria-label="Filter by Company"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full appearance-none bg-transparent pr-4 text-xs font-medium text-slate-700 focus:outline-none"
            >
              <option value="all">Company</option>
              {companies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>

        <div className="mt-4 mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-600">Tiles</span>
          <span className="text-xs text-slate-400">{filteredTiles.length} products</span>
        </div>
      </div>

      {/* Tile List */}
      <div className="mx-auto w-full max-w-2xl flex-1 space-y-3 overflow-y-auto px-4 pb-36">
        {catalogueLoading && catalogue.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading tiles...</div>
        ) : filteredTiles.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            No tiles match your filters.
          </div>
        ) : (
          filteredTiles.map((tile) => {
            const isAdded = quickDesignTileIds.includes(tile.id);
            return (
              <div
                key={tile.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-slate-900">{tile.name}</h3>
                  <p className="mt-0.5 truncate text-sm text-slate-600">{tile.company}</p>
                  <p className="mt-1 text-xs capitalize text-slate-500">
                    {tile.finish} | {formatSizeCm(tile.sizeMm)} ({formatSizeMm(tile.sizeMm)})
                  </p>
                </div>

                <div className="relative flex w-28 shrink-0 flex-col items-center">
                  <div className="relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <img
                      src={tile.thumbnailUrl || tile.albedoUrl}
                      alt={tile.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveTile(tile.id)}
                      aria-label={`Remove ${tile.name}`}
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-red-500 shadow hover:bg-red-50 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleQuickDesignTile(tile.id)}
                    data-testid={`quick-design-toggle-${tile.id}`}
                    className={`-mt-3 z-10 inline-flex w-24 items-center justify-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold text-white shadow transition ${
                      isAdded
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        Added <Check className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Add <Plus className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sticky Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-4 pb-4 pt-2">
          <button
            type="button"
            onClick={() => setTrayExpanded((prev) => !prev)}
            className="mb-2 flex w-full flex-col items-center justify-center text-xs text-slate-500 hover:text-slate-700"
          >
            {trayExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
            <span>
              Tap to {trayExpanded ? 'collapse' : 'expand'} ({selectedTiles.length} selected)
            </span>
          </button>

          {trayExpanded && selectedTiles.length > 0 && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {selectedTiles.map((tile) => (
                <div
                  key={tile.id}
                  className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"
                >
                  <img
                    src={tile.thumbnailUrl || tile.albedoUrl}
                    alt={tile.name}
                    className="h-8 w-8 rounded object-cover"
                  />
                  <span className="max-w-[100px] truncate text-xs font-medium text-slate-700">
                    {tile.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleDone}
            data-testid="quick-design-done-btn"
            className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold tracking-wide text-white shadow-md hover:bg-blue-700 transition"
          >
            DONE
          </button>
        </div>
      </div>

      <AddTileDialog open={addTileOpen} onClose={() => setAddTileOpen(false)} />
    </div>
  );
}
