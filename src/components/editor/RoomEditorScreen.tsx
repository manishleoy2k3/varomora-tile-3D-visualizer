import { Suspense, lazy, useState } from 'react';
import {
  BookmarkCheck,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Download,
  Grid2x2,
  Pencil,
  Play,
  Rotate3d,
  Save,
  Share2,
  Square,
  X,
} from 'lucide-react';
import { getPatternMeta } from '../../constants/tilePatterns';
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
  { id: 'straight', label: 'Single' },
  { id: 'brick', label: '1/2 Brick' },
  { id: 'brick_1_3', label: '1/3 Brick' },
  { id: 'herringbone', label: 'Herring Bone' },
  { id: 'alternate_row', label: 'Alternate Row' },
  { id: 'checkerboard', label: 'Checkerboard' },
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

type EditorPanel = 'style' | 'layouts' | null;

export function RoomEditorScreen() {
  const roomLayout = useTileStore((s) => s.roomLayout);
  const availableLayouts = useTileStore((s) => s.availableLayouts);
  const activeLayoutUrl = useTileStore((s) => s.activeLayoutUrl);
  const loadRoomLayout = useTileStore((s) => s.loadRoomLayout);
  const layoutLoading = useTileStore((s) => s.layoutLoading);
  const layoutError = useTileStore((s) => s.layoutError);
  const openRoom = useTileStore((s) => s.openRoom);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const surfaceState = useTileStore((s) => s.surfaces[selectedSurface]);
  const catalogue = useTileStore((s) => s.catalogue);
  const updateGrout = useTileStore((s) => s.updateGrout);
  const updatePattern = useTileStore((s) => s.updatePattern);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);
  const editTilesMode = useTileStore((s) => s.editTilesMode);
  const toggleEditTilesMode = useTileStore((s) => s.toggleEditTilesMode);
  const isPlayingVideo = useTileStore((s) => s.isPlayingVideo);
  const setPlayingVideo = useTileStore((s) => s.setPlayingVideo);
  const saveCurrentProject = useTileStore((s) => s.saveCurrentProject);

  const [openPanel, setOpenPanel] = useState<EditorPanel>(null);
  const [barCollapsed, setBarCollapsed] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [isViewing360, setIsViewing360] = useState(false);
  const [capturedShots, setCapturedShots] = useState<{ id: string; url: string; label: string }[]>([]);
  const [shotsModalOpen, setShotsModalOpen] = useState(false);
  const [shareToast, setShareToast] = useState(false);


  const handleSave = () => {
    saveCurrentProject();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  const handleCreateShots = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      try {
        const url = canvas.toDataURL('image/png');
        const shotNumber = capturedShots.length + 1;
        setCapturedShots((prev) => [
          { id: `${Date.now()}`, url, label: `Shot ${shotNumber}` },
          ...prev,
        ]);
      } catch {
        // Ignore canvas capture errors
      }
    }
    setShotsModalOpen(true);
  };

  const handleDownloadShot = (url: string, label: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(roomLayout?.name ?? 'room').replace(/\s+/g, '-').toLowerCase()}-${label.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  const handleShare = async () => {
    const shareData = {
      title: roomLayout?.name ?? '3D Tile Visualizer',
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const activeTile = catalogue.find((t) => t.id === surfaceState.tileId);
  const activeSurfaceLabel = SURFACES.find((s) => s.id === selectedSurface)?.label ?? 'Surface';

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#dfe3e8]">
      {/* Top Floating Bar (compact for mobile, full-bleed 3D) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-2.5 sm:p-4">
        <button
          type="button"
          onClick={() => openRoom(null)}
          data-testid="back-to-home-btn"
          aria-label="Back to rooms"
          className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-pill border border-white/15 bg-neutral-900/90 text-white shadow-md backdrop-blur-md transition-colors hover:bg-neutral-900 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="pointer-events-auto flex max-w-[46vw] items-center gap-1.5 truncate rounded-pill border border-white/15 bg-neutral-900/90 px-3 py-1.5 text-xs font-medium text-white shadow-md backdrop-blur-md">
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
            className="inline-flex items-center gap-1.5 rounded-pill border border-white/15 bg-blue-600 px-3 py-2 text-xs font-medium text-white shadow-md backdrop-blur-md transition-colors hover:bg-blue-700 sm:text-sm"
          >
            {savedToast ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-emerald-400" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save</span>
              </>
            )}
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
            <RoomViewerCanvas layout={roomLayout} isViewing360={isViewing360} />
          </Suspense>
        )}
      </div>

      {/* Edit Tiles Mode Hint Pill */}
      {editTilesMode && !openPanel && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[68px] z-20 flex justify-center">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-pill border border-border bg-surface-elevated/95 px-3.5 py-1.5 text-xs font-medium text-ink shadow-md backdrop-blur">
            <Pencil className="h-3.5 w-3.5 text-brand" />
            <span>Tap an edit icon on any wall or floor to change tiles</span>
          </div>
        </div>
      )}

      {/* Floating Dropdown Popover (only visible when user taps a bottom pill) */}
      {openPanel && (
        <div
          className="absolute inset-x-3 bottom-[68px] z-20 mx-auto max-w-2xl rounded-card border border-border bg-surface-elevated/95 p-3 shadow-lg backdrop-blur sm:inset-x-6"
          data-testid={`editor-popover-${openPanel}`}
        >
          {openPanel === 'style' && (
            <div className="flex flex-col gap-3">
              {/* Pattern */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-muted">
                    Pattern:{' '}
                    <strong className="text-ink">
                      {getPatternMeta(surfaceState.pattern).label}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      setCatalogueOpen(true, 'patterns');
                    }}
                    data-testid="open-all-patterns-btn"
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    All Patterns &amp; Slots
                  </button>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto rounded-pill bg-surface-muted p-1">
                  {PATTERNS.map((p) => {
                    const active = surfaceState.pattern === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updatePattern(selectedSurface, p.id)}
                        data-testid={`pattern-btn-${p.id}`}
                        className={`min-h-[34px] shrink-0 rounded-pill px-2.5 py-1 text-xs font-medium transition-colors ${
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
            <div className="flex flex-1 items-center justify-around gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  setIsViewing360(false);
                  setPlayingVideo(!isPlayingVideo);
                }}
                data-testid="play-video-btn"
                aria-pressed={isPlayingVideo}
                className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  isPlayingVideo
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                {isPlayingVideo ? (
                  <>
                    <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span className="whitespace-nowrap">Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span className="whitespace-nowrap">Play Video</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  if (isPlayingVideo) setPlayingVideo(false);
                  setIsViewing360((prev) => !prev);
                }}
                data-testid="view-360-btn"
                aria-pressed={isViewing360}
                className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  isViewing360
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <Rotate3d className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">View in 360</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  handleCreateShots();
                }}
                data-testid="create-shots-btn"
                className="flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-pill bg-surface-muted px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft"
              >
                <Camera className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Create shots</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  void handleShare();
                }}
                data-testid="share-btn"
                className="flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-pill bg-surface-muted px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft"
              >
                <Share2 className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{shareToast ? 'Copied!' : 'Share'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBarCollapsed(false);
                  setOpenPanel(null);
                  toggleEditTilesMode();
                }}
                data-testid="toggle-edit-tiles-btn"
                aria-pressed={editTilesMode}
                className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-pill px-2.5 py-2 text-xs font-medium transition-colors ${
                  editTilesMode
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-ink hover:bg-brand-soft'
                }`}
              >
                <Grid2x2 className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Replace Tiles</span>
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

      {shotsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-ink sm:text-base">
                Captured Shots ({capturedShots.length})
              </h2>
              <button
                type="button"
                onClick={() => setShotsModalOpen(false)}
                aria-label="Close shots"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
              {capturedShots.map((shot) => (
                <div
                  key={shot.id}
                  className="group relative overflow-hidden rounded-xl border border-border bg-surface"
                >
                  <img
                    src={shot.url}
                    alt={shot.label}
                    className="aspect-video w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleDownloadShot(shot.url, shot.label)}
                    aria-label={`Download ${shot.label}`}
                    title={`Download ${shot.label}`}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900/80 text-white shadow-md backdrop-blur transition-colors hover:bg-blue-600"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <div className="px-3 py-1.5 text-xs font-medium text-ink">{shot.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <TileCatalogueModal />
    </div>
  );
}
