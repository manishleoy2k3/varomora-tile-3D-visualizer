import { Suspense, lazy, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Grid3X3,
  Layers,
  LayoutGrid,
  Palette,
  Play,
  Plus,
  Save,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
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

type EditorPanel = 'surface' | 'tiles' | 'style' | 'layouts' | null;

export function RoomEditorScreen() {
  const roomLayout = useTileStore((s) => s.roomLayout);
  const availableLayouts = useTileStore((s) => s.availableLayouts);
  const activeLayoutUrl = useTileStore((s) => s.activeLayoutUrl);
  const loadRoomLayout = useTileStore((s) => s.loadRoomLayout);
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
  const isPlayingVideo = useTileStore((s) => s.isPlayingVideo);
  const setPlayingVideo = useTileStore((s) => s.setPlayingVideo);
  const saveCurrentProject = useTileStore((s) => s.saveCurrentProject);

  const [openPanel, setOpenPanel] = useState<EditorPanel>(null);
  const [barCollapsed, setBarCollapsed] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const togglePanel = (panel: Exclude<EditorPanel, null>) => {
    setBarCollapsed(false);
    setOpenPanel((prev) => (prev === panel ? null : panel));
  };

  const handleSave = () => {
    saveCurrentProject();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  const quickTiles = catalogue.filter((t) => quickDesignTileIds.includes(t.id));
  const activeTile = catalogue.find((t) => t.id === surfaceState.tileId);
  const activeSurfaceLabel = SURFACES.find((s) => s.id === selectedSurface)?.label ?? 'Surface';

  return (
    <div className="relative flex h-[calc(100dvh-57px)] w-full flex-col overflow-hidden bg-[#dfe3e8]">
      {/* Top Floating Bar (compact for mobile, full-bleed 3D) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-2.5 sm:p-4">
        <button
          type="button"
          onClick={() => openRoom(null)}
          data-testid="back-to-home-btn"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-elevated/90 px-3.5 py-2 text-xs font-medium text-ink shadow-sm backdrop-blur hover:bg-surface-elevated sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Rooms</span>
        </button>

        <div className="pointer-events-auto flex max-w-[46vw] items-center gap-1.5 truncate rounded-pill border border-border bg-surface-elevated/90 px-3 py-1.5 text-xs font-medium text-ink shadow-sm backdrop-blur">
          <span className="truncate" data-testid="active-surface-label">
            {activeSurfaceLabel}:{' '}
            <strong className="font-semibold">{activeTile?.name ?? 'Loading…'}</strong>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSave}
            data-testid="save-project-btn"
            className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-elevated/95 px-3 py-2 text-xs font-medium text-ink shadow-sm backdrop-blur hover:bg-surface-elevated sm:text-sm"
          >
            {savedToast ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCatalogueOpen(true)}
            data-testid="open-catalogue-btn"
            className="inline-flex items-center gap-1.5 rounded-pill bg-brand px-3.5 py-2 text-xs font-medium text-white shadow-sm hover:bg-brand-hover sm:text-sm"
          >
            <Grid3X3 className="h-4 w-4" />
            <span className="hidden sm:inline">Catalogue</span>
            <span className="sm:hidden">Tiles</span>
          </button>
        </div>
      </div>

      {/* Full-bleed 3D Canvas Area */}
      <div className="relative flex-1" onPointerDown={() => openPanel && setOpenPanel(null)}>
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

      {/* Floating Dropdown Popover (only visible when user taps a bottom pill) */}
      {openPanel && (
        <div
          className="absolute inset-x-3 bottom-[68px] z-20 mx-auto max-w-2xl rounded-card border border-border bg-surface-elevated/95 p-3 shadow-lg backdrop-blur sm:inset-x-6"
          data-testid={`editor-popover-${openPanel}`}
        >
          {openPanel === 'surface' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Room surfaces">
              {SURFACES.map((surface) => {
                const active = selectedSurface === surface.id;
                return (
                  <button
                    key={surface.id}
                    type="button"
                    onClick={() => {
                      selectSurface(surface.id);
                      setOpenPanel(null);
                    }}
                    data-testid={`surface-pill-${surface.id}`}
                    className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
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
          )}

          {openPanel === 'tiles' && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  setCatalogueOpen(true);
                }}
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
          )}

          {openPanel === 'style' && (
            <div className="flex flex-col gap-3">
              {/* Pattern */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">Pattern</span>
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
                          active
                            ? 'bg-surface-elevated text-ink shadow-sm'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grout Width & Colour */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                  <span>Grout Width</span>
                  <select
                    aria-label="Grout width"
                    value={surfaceState.grout.widthMm}
                    onChange={(e) =>
                      updateGrout(selectedSurface, { widthMm: Number(e.target.value) })
                    }
                    data-testid="grout-width-select"
                    className="min-h-[40px] rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink"
                  >
                    {GROUT_WIDTHS.map((w) => (
                      <option key={w} value={w}>
                        {w === 0 ? 'None' : `${w} mm`}
                      </option>
                    ))}
                  </select>
                </label>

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
                        className={`h-8 w-8 min-h-0 min-w-0 rounded-full border transition-transform ${
                          active ? 'scale-110 border-brand ring-2 ring-brand/30' : 'border-border'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {openPanel === 'layouts' && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5">
              {availableLayouts.map((opt) => {
                const active = activeLayoutUrl === opt.layoutUrl;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      loadRoomLayout(opt.layoutUrl);
                      setOpenPanel(null);
                    }}
                    data-testid={`layout-option-${opt.id}`}
                    className={`flex w-44 shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-all ${
                      active
                        ? 'border-brand bg-brand-soft ring-2 ring-brand/20'
                        : 'border-border bg-surface hover:border-brand/40'
                    }`}
                  >
                    <img
                      src={opt.thumbnailUrl}
                      alt={opt.name}
                      className="h-20 w-full object-cover"
                    />
                    <div className="p-2">
                      <div className="truncate text-xs font-semibold text-ink">{opt.name}</div>
                      <div className="text-[11px] text-ink-muted">{opt.dimensionsLabel}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Slim Bottom Dropdown Bar (single compact row + collapse chevron so 3D gets maximum screen) */}
      <div className="safe-bottom z-20 border-t border-border bg-surface-elevated/95 px-2.5 py-2 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBarCollapsed((prev) => !prev);
              setOpenPanel(null);
            }}
            aria-label={barCollapsed ? 'Expand controls' : 'Collapse controls'}
            data-testid="toggle-collapse-bar"
            className="flex h-10 w-10 min-w-[40px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-ink transition-colors hover:bg-surface-muted"
          >
            {barCollapsed ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {!barCollapsed ? (
            <div className="flex flex-1 items-center justify-around gap-1.5">
              <button
                type="button"
                onClick={() => togglePanel('surface')}
                data-testid="toggle-surface-dropdown"
                aria-expanded={openPanel === 'surface'}
                className={`flex flex-1 items-center justify-center gap-1 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  openPanel === 'surface'
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <Layers className="h-4 w-4 shrink-0" />
                <span className="truncate">{activeSurfaceLabel}</span>
                {openPanel === 'surface' ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => togglePanel('tiles')}
                data-testid="toggle-tiles-dropdown"
                aria-expanded={openPanel === 'tiles'}
                className={`flex flex-1 items-center justify-center gap-1 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  openPanel === 'tiles'
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <Palette className="h-4 w-4 shrink-0" />
                <span>Tiles</span>
                {openPanel === 'tiles' ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => togglePanel('style')}
                data-testid="toggle-style-dropdown"
                aria-expanded={openPanel === 'style'}
                className={`flex flex-1 items-center justify-center gap-1 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  openPanel === 'style'
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                <span>Style</span>
                {openPanel === 'style' ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => togglePanel('layouts')}
                data-testid="toggle-layouts-dropdown"
                aria-expanded={openPanel === 'layouts'}
                className={`flex flex-1 items-center justify-center gap-1 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  openPanel === 'layouts'
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" />
                <span>Layouts</span>
                {openPanel === 'layouts' ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  setPlayingVideo(!isPlayingVideo);
                }}
                data-testid="play-video-btn"
                aria-pressed={isPlayingVideo}
                className={`flex flex-1 items-center justify-center gap-1 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  isPlayingVideo
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                {isPlayingVideo ? (
                  <>
                    <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span>Play video</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setBarCollapsed(false)}
              className="flex-1 text-left text-xs font-medium text-ink-muted"
            >
              Tap to show tile &amp; grout controls
            </button>
          )}
        </div>
      </div>

      <TileCatalogueModal />
    </div>
  );
}
