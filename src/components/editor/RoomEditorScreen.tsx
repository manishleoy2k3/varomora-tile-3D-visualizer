import { Suspense, lazy } from 'react';
import { ArrowLeft, Grid3X3, Layers, Plus } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import type { SurfaceId, TilePattern } from '../../types/tile';
import { TileCatalogueModal } from '../catalog/TileCatalogueModal';

const RoomViewerCanvas = lazy(() => import('../../three/RoomViewerCanvas'));

const SURFACES: { id: SurfaceId; label: string }[] = [
  { id: 'floor', label: 'Floor' },
  { id: 'wall_back', label: 'Back Wall' },
  { id: 'wall_left', label: 'Left Wall' },
  { id: 'wall_right', label: 'Right Wall' },
];

const PATTERNS: { id: TilePattern; label: string }[] = [
  { id: 'straight', label: 'Straight' },
  { id: 'brick', label: 'Brick' },
  { id: 'diagonal', label: 'Diagonal' },
];

const GROUT_COLORS = [
  { name: 'Warm Ivory', hex: '#e7e2d8' },
  { name: 'Ash Grey', hex: '#b5b1a8' },
  { name: 'Slate', hex: '#6b6863' },
  { name: 'Charcoal', hex: '#292826' },
  { name: 'Pure White', hex: '#f7f7f5' },
];

const GROUT_WIDTHS = [0, 1.5, 2, 3, 5];

export function RoomEditorScreen() {
  const roomLayout = useTileStore((s) => s.roomLayout);
  const layoutLoading = useTileStore((s) => s.layoutLoading);
  const layoutError = useTileStore((s) => s.layoutError);
  const openRoom = useTileStore((s) => s.openRoom);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const selectSurface = useTileStore((s) => s.selectSurface);
  const surfaceState = useTileStore((s) => s.surfaces[selectedSurface]);
  const catalogue = useTileStore((s) => s.catalogue);
  const quickDesignTileIds = useTileStore((s) => s.quickDesignTileIds);
  const applyTileToSurface = useTileStore((s) => s.applyTileToSurface);
  const updateGrout = useTileStore((s) => s.updateGrout);
  const updatePattern = useTileStore((s) => s.updatePattern);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);

  const quickTiles = catalogue.filter((t) => quickDesignTileIds.includes(t.id));
  const activeTile = catalogue.find((t) => t.id === surfaceState.tileId);

  return (
    <div className="relative flex h-[calc(100dvh-61px)] w-full flex-col overflow-hidden bg-[#eae6df]">
      {/* Top Floating Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-3 sm:p-4">
        <button
          type="button"
          onClick={() => openRoom(null)}
          data-testid="back-to-home-btn"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-pill border border-border bg-surface-elevated/95 px-4 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur hover:bg-surface-elevated"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Rooms</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2 rounded-pill border border-border bg-surface-elevated/95 px-3.5 py-1.5 text-xs font-medium text-ink shadow-sm backdrop-blur">
          <Layers className="h-4 w-4 text-ink-muted" />
          <span data-testid="active-surface-label">
            {SURFACES.find((s) => s.id === selectedSurface)?.label}:{' '}
            <strong className="font-semibold">{activeTile?.name ?? 'Loading…'}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCatalogueOpen(true)}
          data-testid="open-catalogue-btn"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill bg-brand px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-hover"
        >
          <Grid3X3 className="h-4 w-4" />
          <span>Catalogue</span>
        </button>
      </div>

      {/* 3D Canvas Area */}
      <div className="relative flex-1">
        {layoutLoading && (
          <div className="flex h-full items-center justify-center text-sm font-medium text-ink-muted">
            Loading room layout…
          </div>
        )}
        {layoutError && (
          <div className="flex h-full items-center justify-center p-6 text-sm text-red-700">
            {layoutError}
          </div>
        )}
        {!layoutLoading && roomLayout && (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-sm font-medium text-ink-muted">
                Initializing 3D viewer…
              </div>
            }
          >
            <RoomViewerCanvas layout={roomLayout} />
          </Suspense>
        )}
      </div>

      {/* Bottom Editor Dock */}
      <div className="safe-bottom z-20 border-t border-border bg-surface-elevated/95 px-3 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3">
          {/* Row 1: Surface Selector + Pattern + Grout */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Room surfaces">
              {SURFACES.map((surface) => {
                const active = selectedSurface === surface.id;
                return (
                  <button
                    key={surface.id}
                    type="button"
                    onClick={() => selectSurface(surface.id)}
                    data-testid={`surface-pill-${surface.id}`}
                    className={`rounded-pill px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-brand text-white'
                        : 'bg-surface-muted text-ink-muted hover:text-ink'
                    }`}
                  >
                    {surface.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Pattern */}
              <div className="flex items-center gap-1 rounded-pill bg-surface-muted p-1">
                {PATTERNS.map((p) => {
                  const active = surfaceState.pattern === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updatePattern(selectedSurface, p.id)}
                      data-testid={`pattern-btn-${p.id}`}
                      className={`min-h-[36px] rounded-pill px-3 py-1 text-xs font-medium transition-colors ${
                        active ? 'bg-surface-elevated text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Grout Width */}
              <label className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span>Grout</span>
                <select
                  aria-label="Grout width"
                  value={surfaceState.grout.widthMm}
                  onChange={(e) =>
                    updateGrout(selectedSurface, { widthMm: Number(e.target.value) })
                  }
                  data-testid="grout-width-select"
                  className="min-h-[40px] rounded-lg border border-border bg-surface px-2 text-xs font-medium text-ink"
                >
                  {GROUT_WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w === 0 ? 'None' : `${w} mm`}
                    </option>
                  ))}
                </select>
              </label>

              {/* Grout Color Swatches */}
              <div className="flex items-center gap-1.5" role="group" aria-label="Grout colour">
                {GROUT_COLORS.map((c) => {
                  const active = surfaceState.grout.colorHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      aria-label={`Grout colour ${c.name}`}
                      onClick={() => updateGrout(selectedSurface, { colorHex: c.hex })}
                      className={`h-7 w-7 min-h-0 min-w-0 rounded-full border transition-transform ${
                        active ? 'scale-110 border-brand ring-2 ring-brand/30' : 'border-border'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Quick Design Tile Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCatalogueOpen(true)}
              className="flex h-14 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-border bg-surface text-[11px] font-medium text-ink-muted hover:border-brand hover:text-ink"
            >
              <Plus className="h-4 w-4" />
              <span>More</span>
            </button>

            {quickTiles.map((tile) => {
              const active = surfaceState.tileId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => applyTileToSurface(selectedSurface, tile)}
                  data-testid={`quick-tile-${tile.id}`}
                  className={`flex h-14 shrink-0 items-center gap-2 rounded-xl border p-1.5 pr-3 text-left transition-all ${
                    active
                      ? 'border-brand bg-brand-soft shadow-sm'
                      : 'border-border bg-surface hover:border-brand/40'
                  }`}
                >
                  <img
                    src={tile.thumbnailUrl}
                    alt={tile.name}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-ink">{tile.name}</div>
                    <div className="text-[11px] text-ink-muted">
                      {tile.sizeMm[0] / 10}×{tile.sizeMm[1] / 10} · {tile.finish}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <TileCatalogueModal />
    </div>
  );
}
