import { Suspense, lazy, useRef, useState } from 'react';
import {
  Armchair,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Download,
  ExternalLink,
  Focus,
  Forward,
  Play,
  Plus,
  Replace,
  Rotate3d,
  Square,
  SquarePen,
  User,
  X,
} from 'lucide-react';
import { getPatternMeta } from '../../constants/tilePatterns';
import { useTileStore } from '../../store/useTileStore';
import type { SurfaceId, SurfaceTileState, TilePattern } from '../../types/tile';
import { TileCatalogueModal } from '../catalog/TileCatalogueModal';

import type { RoomViewerCanvasHandle } from '../../three/RoomViewerCanvas';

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
  const surfaces = useTileStore((s) => s.surfaces);
  const replaceAllSurfaces = useTileStore((s) => s.replaceAllSurfaces);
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
  const [designSlots, setDesignSlots] = useState<
    { id: string; label: string; surfaces: Record<SurfaceId, SurfaceTileState> | null }[]
  >([
    { id: 'D1', label: 'D1', surfaces: null },
    { id: 'D2', label: 'D2', surfaces: null },
    { id: 'D3', label: 'D3', surfaces: null },
    { id: 'D4', label: 'D4', surfaces: null },
  ]);
  const [activeSlotId, setActiveSlotId] = useState('D1');
  const [capturedShots, setCapturedShots] = useState<{ id: string; url: string; label: string }[]>([]);
  const [shotsModalOpen, setShotsModalOpen] = useState(false);
  const [activeShotIndex, setActiveShotIndex] = useState(0);
  const roomViewerRef = useRef<RoomViewerCanvasHandle>(null);
  const shotsCarouselRef = useRef<HTMLDivElement>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareStep, setShareStep] = useState<'form' | 'loading' | 'success'>('form');
  const [customerName, setCustomerName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [shareTileDetails, setShareTileDetails] = useState(true);
  const [shareError, setShareError] = useState<string | null>(null);
  const [designCodeCopied, setDesignCodeCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}${
    roomLayout?.id ? `?room=${encodeURIComponent(roomLayout.id)}` : ''
  }`;
  const designCode = '1261694';


  const handleSelectDesignSlot = (slotId: string) => {
    if (slotId === activeSlotId) return;
    const currentSnapshot = structuredClone(surfaces);
    let nextSurfaces: Record<SurfaceId, SurfaceTileState> | null = null;
    setDesignSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === activeSlotId) {
          return { ...slot, surfaces: currentSnapshot };
        }
        if (slot.id === slotId) {
          nextSurfaces = slot.surfaces;
        }
        return slot;
      })
    );
    if (nextSurfaces) {
      replaceAllSurfaces(structuredClone(nextSurfaces));
    }
    setActiveSlotId(slotId);
  };

  const handleAddDesignSlot = () => {
    const nextNum = designSlots.length + 1;
    const newId = `D${nextNum}`;
    const currentSnapshot = structuredClone(surfaces);
    setDesignSlots((prev) => [
      ...prev.map((slot) =>
        slot.id === activeSlotId ? { ...slot, surfaces: currentSnapshot } : slot
      ),
      { id: newId, label: newId, surfaces: structuredClone(currentSnapshot) },
    ]);
    setActiveSlotId(newId);
  };

  const handleSave = () => {
    saveCurrentProject();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3500);
  };

  const handleCreateShots = () => {
    const multiShots = roomViewerRef.current?.captureShots() ?? [];
    if (multiShots.length > 0) {
      setCapturedShots(multiShots);
      setActiveShotIndex(0);
      setShotsModalOpen(true);
      return;
    }

    const canvas = document.querySelector('canvas');
    if (canvas) {
      try {
        const url = canvas.toDataURL('image/png');
        setCapturedShots([{ id: `${Date.now()}`, url, label: 'Shot 1' }]);
        setActiveShotIndex(0);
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

  const handleShare = () => {
    setShareError(null);
    setShareStep('form');
    setShareModalOpen(true);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall back to execCommand below
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const handleCopyDesignCode = async () => {
    const copied = await copyTextToClipboard(designCode);
    if (copied) {
      setDesignCodeCopied(true);
      setTimeout(() => setDesignCodeCopied(false), 2000);
    }
  };

  const handleShareDesign = async () => {
    if (!customerName.trim() || !phoneNumber.trim()) {
      setShareError('Please enter both customer name and phone number.');
      return;
    }
    setShareError(null);
    setShareStep('loading');

    const digitsOnly = `${countryCode}${phoneNumber}`.replace(/\D/g, '');
    const tileInfo =
      shareTileDetails && activeTile
        ? `\n\nTile: ${activeTile.name}`
        : '';
    const shareText = `Hi ${customerName.trim()},\nGreetings of the day.\n\nYour 3D design is ready,\nKindly click on the link below\nto access the same 👇👇👇\n${shareUrl}${tileInfo}`;

    window.open(
      `https://wa.me/${digitsOnly}?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
    await copyTextToClipboard(shareText);

    setTimeout(() => {
      setShareStep('success');
    }, 900);
  };

  const handleCloseShareSuccess = () => {
    setShareModalOpen(false);
    setShareStep('form');
  };

  const activeTile = catalogue.find((t) => t.id === surfaceState.tileId);
  const activeSurfaceLabel = SURFACES.find((s) => s.id === selectedSurface)?.label ?? 'Surface';

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-white">
      {/* Top Header Bar */}
      <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2.5 text-neutral-900 sm:px-4 sm:py-3">
        <button
          type="button"
          onClick={() => openRoom(null)}
          data-testid="back-to-home-btn"
          aria-label="Back to rooms"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-800 transition-colors hover:bg-neutral-100"
        >
          <ChevronLeft className="h-6 w-6" strokeWidth={2.25} />
        </button>

        <h1 className="text-[15px] font-medium text-neutral-900 sm:text-base">
          Change Style
        </h1>

        <span className="sr-only" data-testid="active-surface-label">
          {activeSurfaceLabel}: {activeTile?.name ?? 'Loading…'}
        </span>

        <button
          type="button"
          onClick={handleSave}
          data-testid="save-project-btn"
          className="inline-flex items-center justify-center rounded-md bg-[#2B6BE6] px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
        >
          {savedToast ? 'Saved' : 'Save'}
        </button>
      </header>

      {/* Secondary Options Bar: Edit Tiles, Room Styles, Room layouts */}
      <div
        className="z-20 flex shrink-0 items-center justify-center gap-2 overflow-x-auto bg-[#F8F9FB] px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3"
        data-testid="editor-options-bar"
      >
        <button
          type="button"
          onClick={() => {
            setOpenPanel(null);
            toggleEditTilesMode();
          }}
          data-testid="edit-tiles-btn"
          aria-pressed={editTilesMode}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium shadow-sm transition-colors sm:px-4 sm:text-sm ${
            editTilesMode
              ? 'border-blue-200 bg-[#EBF3FF] text-[#2563EB]'
              : 'border-neutral-200/80 bg-white text-neutral-800 hover:bg-neutral-50'
          }`}
        >
          <SquarePen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">Edit Tiles</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenPanel((prev) => (prev === 'style' ? null : 'style'))}
          data-testid="room-styles-btn"
          aria-pressed={openPanel === 'style' || (!editTilesMode && openPanel !== 'layouts')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium shadow-sm transition-colors sm:px-4 sm:text-sm ${
            openPanel === 'style' || (!editTilesMode && openPanel !== 'layouts')
              ? 'border-blue-200 bg-[#EBF3FF] text-[#2563EB]'
              : 'border-neutral-200/80 bg-white text-neutral-800 hover:bg-neutral-50'
          }`}
        >
          <Armchair className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">Room Styles</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenPanel((prev) => (prev === 'layouts' ? null : 'layouts'))}
          data-testid="room-layouts-btn"
          aria-pressed={openPanel === 'layouts'}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium shadow-sm transition-colors sm:px-4 sm:text-sm ${
            openPanel === 'layouts'
              ? 'border-blue-200 bg-[#EBF3FF] text-[#2563EB]'
              : 'border-neutral-200/80 bg-white text-neutral-800 hover:bg-neutral-50'
          }`}
        >
          <Box className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="whitespace-nowrap">Room layouts</span>
        </button>
      </div>

      {/* Full-bleed 3D Canvas Area with Checkerboard Backdrop */}
      <div
        className="relative flex-1"
        onPointerDown={() => openPanel && setOpenPanel(null)}
        style={{
          backgroundColor: '#ececec',
          backgroundImage: [
            'linear-gradient(45deg, #dcdcdc 25%, transparent 25%)',
            'linear-gradient(-45deg, #dcdcdc 25%, transparent 25%)',
            'linear-gradient(45deg, transparent 75%, #dcdcdc 75%)',
            'linear-gradient(-45deg, transparent 75%, #dcdcdc 75%)',
          ].join(', '),
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
        }}
      >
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
            <RoomViewerCanvas ref={roomViewerRef} layout={roomLayout} isViewing360={isViewing360} />
          </Suspense>
        )}
      </div>

      {/* Floating Dropdown Popover (only visible when user taps a bottom pill) */}
      {openPanel && (
        <div
          className="absolute inset-x-3 bottom-[152px] z-20 mx-auto max-w-2xl rounded-card border border-border bg-surface-elevated/95 p-3 shadow-lg backdrop-blur sm:inset-x-6"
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

      {/* Design Variant Strip (D1, D2, D3, D4, +) */}
      <div
        className="z-20 shrink-0 border-t border-neutral-200 bg-white px-3 py-2.5"
        data-testid="design-variants-bar"
      >
        <div className="mx-auto flex max-w-2xl items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {designSlots.map((slot) => {
            const selected = slot.id === activeSlotId;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => handleSelectDesignSlot(slot.id)}
                data-testid={`design-slot-${slot.id}`}
                aria-pressed={selected}
                className={`relative flex h-16 min-w-[60px] flex-1 items-center justify-center rounded-md border text-sm font-medium transition-colors sm:max-w-[84px] ${
                  selected
                    ? 'border-[#3B82F6] bg-[#F1F5F9] text-neutral-900'
                    : 'border-neutral-200 bg-[#F4F5F7] text-neutral-800 hover:border-neutral-300'
                }`}
              >
                <span
                  className={`absolute left-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-[3px] border ${
                    selected
                      ? 'border-[#3B82F6] bg-[#E0ECFF] text-[#2563EB]'
                      : 'border-neutral-500 bg-transparent'
                  }`}
                >
                  {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span>{slot.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleAddDesignSlot}
            data-testid="add-design-slot-btn"
            aria-label="Add design variant"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-[#3B76E1] text-white shadow-sm transition-colors hover:bg-[#2563EB]"
          >
            <Plus className="h-6 w-6" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <footer className="safe-bottom z-20 border-t border-neutral-200 bg-white px-2.5 py-2 text-neutral-800 sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBarCollapsed((prev) => !prev);
              setOpenPanel(null);
            }}
            aria-label={barCollapsed ? 'Expand controls' : 'Collapse controls'}
            data-testid="toggle-collapse-bar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF1FC] text-[#2563EB] transition-colors hover:bg-[#DCE8FA]"
          >
            {barCollapsed ? (
              <ChevronUp className="h-4 w-4" strokeWidth={2.25} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={2.25} />
            )}
          </button>

          {!barCollapsed ? (
            <div className="flex min-w-0 flex-1 items-center justify-around gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  setIsViewing360(false);
                  setPlayingVideo(!isPlayingVideo);
                }}
                data-testid="play-video-btn"
                aria-pressed={isPlayingVideo}
                className={`flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                  isPlayingVideo
                    ? 'text-[#2563EB]'
                    : 'text-neutral-800 hover:text-[#2563EB]'
                }`}
              >
                {isPlayingVideo ? (
                  <>
                    <Square className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                    <span className="whitespace-nowrap leading-tight">Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                    <span className="whitespace-nowrap leading-tight">Play video</span>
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
                className={`flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                  isViewing360
                    ? 'text-[#2563EB]'
                    : 'text-neutral-800 hover:text-[#2563EB]'
                }`}
              >
                <Rotate3d className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                <span className="whitespace-nowrap leading-tight">View in360</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  handleCreateShots();
                }}
                data-testid="create-shots-btn"
                className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-neutral-800 transition-colors hover:text-[#2563EB]"
              >
                <Focus className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                <span className="whitespace-nowrap leading-tight">Creative Shots</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  handleShare();
                }}
                data-testid="share-btn"
                className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-neutral-800 transition-colors hover:text-[#2563EB]"
              >
                <Forward className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                <span className="whitespace-nowrap leading-tight">Share</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpenPanel(null);
                  setCatalogueOpen(true, 'tiles');
                }}
                data-testid="replace-tiles-btn"
                className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-neutral-800 transition-colors hover:text-[#2563EB]"
              >
                <Replace className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                <span className="whitespace-nowrap leading-tight">Replace Tiles</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setBarCollapsed(false)}
              className="flex-1 text-left text-xs font-medium text-neutral-500"
            >
              Tap to show controls
            </button>
          )}
        </div>
      </footer>

      {shotsModalOpen && (
        <div
          className="fixed inset-0 z-[100] h-dvh w-screen overflow-hidden bg-black"
          data-testid="shots-viewer-modal"
        >
          <button
            type="button"
            onClick={() => setShotsModalOpen(false)}
            aria-label="Close shots"
            className="absolute left-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-[3px] bg-white text-neutral-900 shadow-md transition-colors hover:bg-neutral-100 sm:left-4 sm:top-4"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
          </button>

          {capturedShots[activeShotIndex] && (
            <button
              type="button"
              onClick={() =>
                handleDownloadShot(
                  capturedShots[activeShotIndex].url,
                  capturedShots[activeShotIndex].label
                )
              }
              aria-label={`Download ${capturedShots[activeShotIndex].label}`}
              title={`Download ${capturedShots[activeShotIndex].label}`}
              className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-[3px] bg-white text-neutral-900 shadow-md transition-colors hover:bg-neutral-100 sm:right-4 sm:top-4"
            >
              <Download className="h-5 w-5" strokeWidth={2.25} />
            </button>
          )}

          <div
            ref={shotsCarouselRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollBy({
                  left: e.deltaY > 0 ? e.currentTarget.clientWidth : -e.currentTarget.clientWidth,
                  behavior: 'smooth',
                });
              }
            }}
            onScroll={(e) => {
              const el = e.currentTarget;
              if (el.clientWidth > 0) {
                const idx = Math.round(el.scrollLeft / el.clientWidth);
                if (idx !== activeShotIndex && idx >= 0 && idx < capturedShots.length) {
                  setActiveShotIndex(idx);
                }
              }
            }}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {capturedShots.map((shot) => (
              <div
                key={shot.id}
                className="h-full w-full shrink-0 snap-center"
              >
                <img
                  src={shot.url}
                  alt={shot.label}
                  draggable={false}
                  className="h-full w-full select-none object-cover"
                />
              </div>
            ))}
          </div>

          {capturedShots.length > 1 && (
            <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3.5">
              {capturedShots.map((shot, idx) => {
                const isActive = idx === activeShotIndex;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    aria-label={`View ${shot.label}`}
                    onClick={() => {
                      setActiveShotIndex(idx);
                      if (shotsCarouselRef.current) {
                        shotsCarouselRef.current.scrollTo({
                          left: idx * shotsCarouselRef.current.clientWidth,
                          behavior: 'smooth',
                        });
                      }
                    }}
                    className="flex items-center justify-center bg-transparent p-0.5 transition-transform active:scale-95"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className={`h-6 w-6 transition-colors ${
                        isActive ? 'text-[#1e40af]' : 'text-neutral-500/70 hover:text-neutral-400/90'
                      }`}
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="3.5" />
                      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {shareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          data-testid="share-modal"
        >
          {shareStep === 'loading' && (
            <div
              className="flex w-full max-w-xs flex-col items-center gap-4 rounded-xl bg-white px-6 py-8 text-center text-neutral-800 shadow-2xl"
              data-testid="share-loading-dialog"
            >
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-neutral-200 border-t-[#1976d2]" />
              <p className="text-sm font-semibold text-neutral-700">
                Sharing design...
              </p>
            </div>
          )}

          {shareStep === 'success' && (
            <div
              className="flex w-full max-w-sm flex-col items-center gap-5 rounded-xl bg-white px-7 py-8 text-center text-neutral-800 shadow-2xl"
              data-testid="share-success-dialog"
            >
              <p className="text-base font-medium text-neutral-700">
                your design has been sent seccessfully !
              </p>
              <button
                type="button"
                onClick={handleCloseShareSuccess}
                data-testid="share-success-okay-btn"
                className="w-full max-w-[160px] rounded-lg bg-[#1976d2] px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#1565c0]"
              >
                Okay
              </button>
            </div>
          )}

          {shareStep === 'form' && (
            <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-xl bg-white text-neutral-800 shadow-2xl">
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close share modal"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#0b57a4] transition-colors hover:bg-neutral-100"
              >
                <X className="h-6 w-6 stroke-[2]" />
              </button>

              <div className="px-8 pb-6 pt-10">
                <h2 className="mb-7 text-center text-2xl font-bold tracking-tight text-neutral-700">
                  Customer Information
                </h2>

                <div className="flex flex-col gap-5">
                  <div className="flex items-center gap-3 border-b border-neutral-300 pb-2 focus-within:border-[#1976d2]">
                    <User className="h-4 w-4 shrink-0 text-neutral-400" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (shareError) setShareError(null);
                      }}
                      placeholder="Enter Customer Name"
                      aria-label="Customer Name"
                      data-testid="share-customer-name"
                      className="w-full bg-transparent text-sm text-neutral-800 placeholder-neutral-400 outline-none"
                    />
                  </div>

                  <div className="flex items-center border-b border-neutral-300 pb-2 focus-within:border-[#1976d2]">
                    <div className="relative mr-3 flex items-center border-r border-neutral-300 pr-2">
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        aria-label="Country Code"
                        data-testid="share-country-code"
                        className="appearance-none bg-transparent pr-5 text-sm font-medium text-neutral-700 outline-none"
                      >
                        <option value="+91">🇮🇳 +91</option>
                        <option value="+1">🇺🇸 +1</option>
                        <option value="+44">🇬🇧 +44</option>
                        <option value="+971">🇦🇪 +971</option>
                        <option value="+61">🇦🇺 +61</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-neutral-500" />
                    </div>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value);
                        if (shareError) setShareError(null);
                      }}
                      placeholder="Phone Number"
                      aria-label="Phone Number"
                      data-testid="share-phone-number"
                      className="w-full bg-transparent text-sm text-neutral-800 placeholder-neutral-400 outline-none"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-neutral-600">
                    <input
                      type="checkbox"
                      checked={shareTileDetails}
                      onChange={(e) => setShareTileDetails(e.target.checked)}
                      data-testid="share-tile-details-checkbox"
                      className="h-4 w-4 rounded border-neutral-300 accent-[#1976d2]"
                    />
                    <span>Share Tile Details</span>
                  </label>

                  <p className="flex items-center gap-2 text-xs text-neutral-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" />
                    <span>All fields are mandatory...</span>
                  </p>

                  {shareError && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      {shareError}
                    </p>
                  )}

                  <div className="mt-2 flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => void handleShareDesign()}
                      data-testid="share-design-btn"
                      className="w-full rounded-lg bg-gradient-to-r from-[#2196f3] to-[#1976d2] py-3 text-sm font-bold uppercase tracking-wide text-white shadow-md transition-opacity hover:opacity-95 active:opacity-90"
                    >
                      SHARE DESIGN
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyDesignCode()}
                      data-testid="share-design-code-btn"
                      className="relative flex w-full items-center justify-center rounded-lg bg-slate-100 px-4 py-3 text-sm font-bold text-[#1976d2] transition-colors hover:bg-slate-200"
                    >
                      <span>{designCodeCopied ? 'Copied!' : designCode}</span>
                      <ExternalLink className="absolute right-4 h-4 w-4 text-[#1976d2]" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-100 bg-neutral-50 px-6 py-3 text-center">
                <p className="text-[11px] leading-relaxed text-neutral-600">
                  Styles come and go. Good design is a language, not a style -
                  <br />
                  Massimo, Designer
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <TileCatalogueModal />
    </div>
  );
}
