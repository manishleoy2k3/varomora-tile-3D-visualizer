import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  DoorOpen,
  Minus,
  Pencil,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { SPACE_PRESETS } from '../constants/spaces';
import {
  computePolygonAreaSqM,
  getPolygonBounds,
  getWallEndpoints,
  getWallLength,
} from '../geometry/roomGeometry';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type {
  MeasurementUnit,
  RoomShapeMode,
  RoomVertex,
  SpaceCategory,
} from '../types';
import { formatArea, formatLength, fromMeters, toMeters } from '../utils/units';

const UNITS: MeasurementUnit[] = ['ft_in', 'in', 'm', 'cm', 'mm'];

const SHAPE_CARDS: { id: RoomShapeMode; label: string }[] = [
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'square', label: 'Square' },
  { id: 'l_shape', label: 'L-Shape' },
  { id: 'u_shape', label: 'U-Shape' },
  { id: 'open_plan', label: 'Open-Sided' },
];

function ShapeThumbnailSvg({ shape }: { shape: RoomShapeMode }) {
  const path =
    shape === 'l_shape'
      ? 'M 14 14 L 86 14 L 86 42 L 54 42 L 54 70 L 14 70 Z'
      : shape === 'u_shape'
        ? 'M 14 14 L 86 14 L 86 70 L 62 70 L 62 38 L 38 38 L 38 70 L 14 70 Z'
        : shape === 'square'
          ? 'M 22 14 L 78 14 L 78 70 L 22 70 Z'
          : shape === 'open_plan'
            ? 'M 16 70 L 16 14 L 84 14 L 84 70'
            : 'M 14 16 L 86 16 L 86 68 L 14 68 Z';

  return (
    <svg viewBox="0 0 100 84" className="h-16 w-full">
      <path
        d={path}
        fill={shape === 'open_plan' ? 'none' : '#eff6ff'}
        stroke="#3b82f6"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {shape === 'open_plan' && (
        <line
          x1="16"
          y1="70"
          x2="84"
          y2="70"
          stroke="#93c5fd"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
      )}
    </svg>
  );
}

export function RoomDraftingStudio({
  onBuild3D,
  onBackHome,
}: {
  onBuild3D: () => void;
  onBackHome: () => void;
}) {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const selectedWallId = useCustomSpaceStore((s) => s.selectedWallId);
  const past = useCustomSpaceStore((s) => s.past);
  const future = useCustomSpaceStore((s) => s.future);

  const setProjectName = useCustomSpaceStore((s) => s.setProjectName);
  const setSpaceType = useCustomSpaceStore((s) => s.setSpaceType);
  const setMeasurementUnit = useCustomSpaceStore((s) => s.setMeasurementUnit);
  const updateDimensions = useCustomSpaceStore((s) => s.updateDimensions);
  const setCustomPolygon = useCustomSpaceStore((s) => s.setCustomPolygon);
  const moveVertex = useCustomSpaceStore((s) => s.moveVertex);
  const addVertexOnWall = useCustomSpaceStore((s) => s.addVertexOnWall);
  const removeVertex = useCustomSpaceStore((s) => s.removeVertex);
  const selectWall = useCustomSpaceStore((s) => s.selectWall);
  const updateWallSegment = useCustomSpaceStore((s) => s.updateWallSegment);
  const addOpening = useCustomSpaceStore((s) => s.addOpening);
  const removeOpening = useCustomSpaceStore((s) => s.removeOpening);
  const undo = useCustomSpaceStore((s) => s.undo);
  const redo = useCustomSpaceStore((s) => s.redo);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drawingMode, setDrawingMode] = useState(false);
  const [draftVertices, setDraftVertices] = useState<RoomVertex[]>([]);
  const [cursorPt, setCursorPt] = useState<{ x: number; z: number } | null>(null);
  const [draggingVertexId, setDraggingVertexId] = useState<string | null>(null);

  const geometry = project?.roomGeometry;
  const bounds = useMemo(
    () =>
      geometry
        ? getPolygonBounds(geometry.vertices)
        : { minX: -3, maxX: 3, minZ: -3, maxZ: 3, width: 6, depth: 6 },
    [geometry]
  );

  const viewMinX = drawingMode ? -5 : bounds.minX - 1.8;
  const viewMinZ = drawingMode ? -4 : bounds.minZ - 1.8;
  const viewW = drawingMode ? 10 : Math.max(6, bounds.width + 3.6);
  const viewH = drawingMode ? 8 : Math.max(5, bounds.depth + 3.6);

  if (!project || !geometry) return null;

  const unit = project.measurementUnit;
  const floorAreaSqM = computePolygonAreaSqM(geometry.vertices);
  const activeWall =
    geometry.wallSegments.find((w) => w.id === selectedWallId) ??
    geometry.wallSegments[0] ??
    null;

  const clientToWorld = (clientX: number, clientY: number, orthoRef?: RoomVertex) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = Math.min(rect.width / viewW, rect.height / viewH);
    const drawnW = viewW * scale;
    const drawnH = viewH * scale;
    const offsetX = (rect.width - drawnW) / 2;
    const offsetY = (rect.height - drawnH) / 2;
    let wx = viewMinX + (clientX - rect.left - offsetX) / scale;
    let wz = viewMinZ + (clientY - rect.top - offsetY) / scale;

    // Snap to 0.1m (10 cm) grid
    wx = Math.round(wx * 10) / 10;
    wz = Math.round(wz * 10) / 10;

    // Gentle orthogonal snap when drawing near horizontal/vertical
    if (orthoRef) {
      if (Math.abs(wx - orthoRef.x) < 0.25) wx = orthoRef.x;
      if (Math.abs(wz - orthoRef.z) < 0.25) wz = orthoRef.z;
    }

    return { x: Number(wx.toFixed(2)), z: Number(wz.toFixed(2)) };
  };

  const startDrawNewRoom = () => {
    setDrawingMode(true);
    setDraftVertices([]);
    setCursorPt(null);
  };

  const finishDrawing = (pts: RoomVertex[]) => {
    if (pts.length < 3) return;
    // Center polygon around origin so 3D camera frames it cleanly
    const b = getPolygonBounds(pts);
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const centered = pts.map((v, i) => ({
      id: `v${i}`,
      x: Number((v.x - cx).toFixed(2)),
      z: Number((v.z - cz).toFixed(2)),
    }));
    setCustomPolygon(centered);
    setDrawingMode(false);
    setDraftVertices([]);
    setCursorPt(null);
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!drawingMode) return;
    const last = draftVertices[draftVertices.length - 1];
    const pt = clientToWorld(e.clientX, e.clientY, last);
    if (!pt) return;

    // Close loop if clicking near the first vertex with 3+ vertices
    if (draftVertices.length >= 3) {
      const first = draftVertices[0];
      if (Math.hypot(pt.x - first.x, pt.z - first.z) < 0.38) {
        finishDrawing(draftVertices);
        return;
      }
    }

    if (last && Math.hypot(pt.x - last.x, pt.z - last.z) < 0.15) {
      return;
    }

    setDraftVertices((prev) => [
      ...prev,
      { id: `dv_${prev.length}`, x: pt.x, z: pt.z },
    ]);
  };

  const { primary: heightPrimary } = fromMeters(geometry.heightM, unit);
  const stepHeightDelta = unit === 'm' ? 0.25 : unit === 'cm' ? 25 : unit === 'mm' ? 250 : 1;

  const adjustHeight = (dir: 1 | -1) => {
    const nextPrimary = Math.max(1, heightPrimary + dir * stepHeightDelta);
    const nextM = Math.max(1.8, Math.min(12, toMeters(nextPrimary, unit)));
    updateDimensions({ heightM: nextM });
  };

  return (
    <div className="flex h-dvh flex-col bg-[#f3f5f8]" data-testid="room-drafting-studio">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-border bg-white px-3 py-2 shadow-sm sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            data-testid="custom-space-back-home"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </button>
          <button
            type="button"
            disabled={past.length === 0}
            onClick={undo}
            title="Undo"
            data-testid="draft-undo-btn"
            className="rounded-lg border border-border bg-surface p-1.5 text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo"
            data-testid="draft-redo-btn"
            className="rounded-lg border border-border bg-surface p-1.5 text-ink disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="hidden items-center gap-1 rounded-xl border border-border bg-surface p-0.5 sm:flex">
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setMeasurementUnit(u)}
              data-testid={`unit-${u}`}
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                unit === u ? 'bg-brand text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {u === 'ft_in' ? 'ft / in' : u}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onBuild3D}
          disabled={drawingMode}
          data-testid="build-3d-space-btn"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1d4ed8] disabled:opacity-50 sm:text-sm"
        >
          <span>Build 3D Space</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Main Drafting Layout */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Sidebar (matching reference Image 1) */}
        <aside className="z-10 flex max-h-[42vh] w-full flex-col gap-4 overflow-y-auto border-t border-border bg-white p-3.5 md:max-h-none md:w-72 md:border-r md:border-t-0 lg:w-80">
          {/* Room / Project Name */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-ink-muted">
              Room / Project Name
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={project.name}
                onChange={(e) => setProjectName(e.target.value)}
                data-testid="draft-project-name"
                className="w-full rounded-lg border border-border bg-surface py-1.5 pl-2.5 pr-8 text-xs font-medium text-ink focus:border-[#2563eb] focus:outline-none"
              />
              <Pencil className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-ink-muted" />
            </div>
          </div>

          {/* Set Height */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-ink-muted">
              Set Height ({formatLength(geometry.heightM, unit)})
            </label>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2 py-1">
              <button
                type="button"
                onClick={() => adjustHeight(-1)}
                aria-label="Decrease height"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-white text-ink hover:bg-surface-muted"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-semibold text-ink">
                {formatLength(geometry.heightM, unit)}
              </span>
              <button
                type="button"
                onClick={() => adjustHeight(1)}
                aria-label="Increase height"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-white text-ink hover:bg-surface-muted"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Custom Room: Draw New Room */}
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink-muted">
              Custom Room
            </label>
            <button
              type="button"
              onClick={startDrawNewRoom}
              data-testid="draw-new-room-btn"
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold shadow-sm transition-colors ${
                drawingMode
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{drawingMode ? 'Drawing on Grid…' : 'Draw New Room'}</span>
            </button>
            <p className="mt-1 text-[10px] text-ink-muted">
              Click on the grid to plot walls of any custom size & shape.
            </p>
          </div>

          {/* Room Shapes */}
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-ink-muted">
              Room Shapes
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SHAPE_CARDS.map((card) => {
                const active = !drawingMode && geometry.shapeMode === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setDrawingMode(false);
                      updateDimensions({ shapeMode: card.id });
                    }}
                    data-testid={`shape-${card.id}`}
                    className={`flex flex-col items-center rounded-xl border p-2 transition-all ${
                      active
                        ? 'border-[#2563eb] bg-blue-50/60 ring-1 ring-[#2563eb]'
                        : 'border-border bg-white hover:border-blue-300'
                    }`}
                  >
                    <ShapeThumbnailSvg shape={card.id} />
                    <span className="mt-1 text-[11px] font-medium text-ink">{card.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Space Category Tag (does not control geometry) */}
          <div className="border-t border-border/70 pt-3">
            <label className="mb-1 block text-[11px] font-medium text-ink-muted">
              Space Tag (for asset suggestions)
            </label>
            <select
              value={project.spaceType}
              onChange={(e) => setSpaceType(e.target.value as SpaceCategory)}
              data-testid="space-tag-select"
              className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-ink"
            >
              {SPACE_PRESETS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.title}
                </option>
              ))}
            </select>
          </div>

          {/* Selected Wall & Openings quick inspector */}
          {!drawingMode && activeWall && (
            <div className="space-y-2 rounded-xl border border-border bg-surface p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-ink">
                  {activeWall.label} ({formatLength(getWallLength(activeWall, geometry.vertices), unit)})
                </span>
                <label className="flex items-center gap-1 text-[10px] text-ink-muted">
                  <input
                    type="checkbox"
                    checked={Boolean(activeWall.isOpen)}
                    onChange={(e) =>
                      updateWallSegment(activeWall.id, { isOpen: e.target.checked })
                    }
                  />
                  Open side
                </label>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  data-testid="add-door-btn"
                  onClick={() => {
                    const len = getWallLength(activeWall, geometry.vertices);
                    addOpening({
                      wallId: activeWall.id,
                      type: 'door',
                      label: 'Door',
                      offsetAlongWallM: Number((len / 2).toFixed(2)),
                      sillHeightM: 0,
                      widthM: Math.min(0.9, Math.max(0.4, len - 0.3)),
                      heightM: Math.min(2.1, activeWall.heightM - 0.1),
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-ink hover:border-[#2563eb]"
                >
                  <DoorOpen className="h-3 w-3" /> + Door
                </button>
                <button
                  type="button"
                  data-testid="add-window-btn"
                  onClick={() => {
                    const len = getWallLength(activeWall, geometry.vertices);
                    addOpening({
                      wallId: activeWall.id,
                      type: 'window',
                      label: 'Window',
                      offsetAlongWallM: Number((len / 2).toFixed(2)),
                      sillHeightM: 0.9,
                      widthM: Math.min(1.2, Math.max(0.4, len - 0.3)),
                      heightM: 1.1,
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-ink hover:border-[#2563eb]"
                >
                  <Plus className="h-3 w-3" /> Window
                </button>
              </div>

              {geometry.openings
                .filter((o) => o.wallId === activeWall.id)
                .map((op) => (
                  <div
                    key={op.id}
                    className="flex items-center justify-between rounded bg-white px-2 py-1 text-[10px]"
                  >
                    <span>
                      {op.label} ({formatLength(op.widthM, unit)})
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOpening(op.id)}
                      className="text-ink-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </aside>

        {/* Main Full-Screen Graph-Paper 2D Drafting Canvas */}
        <main className="relative flex-1 overflow-hidden bg-white">
          {/* Status / Drawing Controls Pill */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-3">
            {drawingMode ? (
              <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-blue-200 bg-white/95 px-4 py-1.5 text-xs shadow-md backdrop-blur">
                <span className="font-medium text-ink">
                  {draftVertices.length === 0
                    ? 'Click anywhere on the grid to place first corner'
                    : draftVertices.length < 3
                      ? `Placed ${draftVertices.length} corner(s) — click to add walls`
                      : `${draftVertices.length} corners — click first circle to close room`}
                </span>
                {draftVertices.length >= 3 && (
                  <button
                    type="button"
                    onClick={() => finishDrawing(draftVertices)}
                    data-testid="finish-draw-room-btn"
                    className="inline-flex items-center gap-1 rounded-full bg-[#2563eb] px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    <Check className="h-3 w-3" /> Close Room
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDrawingMode(false);
                    setDraftVertices([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] text-ink-muted hover:text-ink"
                >
                  <X className="h-3 w-3" /> Cancel
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-border bg-white/90 px-4 py-1 text-[11px] text-ink-muted shadow-sm backdrop-blur">
                <span>
                  Area: <strong className="text-ink">{formatArea(floorAreaSqM, unit)}</strong>
                </span>
                <span>•</span>
                <span>Drag corners to resize • Click + on any wall to add a corner</span>
              </div>
            )}
          </div>

          <svg
            ref={svgRef}
            viewBox={`${viewMinX} ${viewMinZ} ${viewW} ${viewH}`}
            className={`h-full w-full touch-none select-none ${
              drawingMode ? 'cursor-crosshair' : 'cursor-default'
            }`}
            data-testid="drafting-canvas-svg"
            onClick={handleCanvasClick}
            onPointerMove={(e) => {
              if (drawingMode) {
                const last = draftVertices[draftVertices.length - 1];
                const pt = clientToWorld(e.clientX, e.clientY, last);
                if (pt) setCursorPt(pt);
              } else if (draggingVertexId) {
                const pt = clientToWorld(e.clientX, e.clientY);
                if (pt) moveVertex(draggingVertexId, pt.x, pt.z);
              }
            }}
            onPointerUp={() => setDraggingVertexId(null)}
            onPointerLeave={() => setDraggingVertexId(null)}
          >
            <defs>
              <pattern id="draft-minor" width="0.25" height="0.25" patternUnits="userSpaceOnUse">
                <path
                  d="M 0.25 0 L 0 0 0 0.25"
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="0.012"
                />
              </pattern>
              <pattern id="draft-major" width="1" height="1" patternUnits="userSpaceOnUse">
                <rect width="1" height="1" fill="url(#draft-minor)" />
                <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#e2e8f0" strokeWidth="0.02" />
              </pattern>
            </defs>

            <rect
              x={viewMinX - 20}
              y={viewMinZ - 20}
              width={viewW + 40}
              height={viewH + 40}
              fill="url(#draft-major)"
            />

            {/* Existing Room Mode */}
            {!drawingMode && (
              <>
                <polygon
                  points={geometry.vertices.map((v) => `${v.x},${v.z}`).join(' ')}
                  fill="rgba(239, 246, 255, 0.45)"
                />

                {geometry.wallSegments.map((wall) => {
                  const pts = getWallEndpoints(wall, geometry.vertices);
                  if (!pts) return null;
                  const len = getWallLength(wall, geometry.vertices);
                  if (len < 0.05) return null;
                  const dx = (pts.end.x - pts.start.x) / len;
                  const dz = (pts.end.z - pts.start.z) / len;
                  const nx = dz;
                  const nz = -dx;
                  const mx = (pts.start.x + pts.end.x) / 2;
                  const mz = (pts.start.z + pts.end.z) / 2;
                  const isSel = selectedWallId === wall.id;

                  return (
                    <g key={wall.id}>
                      <line
                        x1={pts.start.x}
                        y1={pts.start.z}
                        x2={pts.end.x}
                        y2={pts.end.z}
                        stroke={wall.isOpen ? '#93c5fd' : isSel ? '#1d4ed8' : '#3b82f6'}
                        strokeWidth={wall.isOpen ? 0.04 : 0.09}
                        strokeDasharray={wall.isOpen ? '0.16 0.12' : undefined}
                        strokeLinecap="round"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectWall(wall.id);
                        }}
                      />

                      {/* Openings */}
                      {geometry.openings
                        .filter((o) => o.wallId === wall.id)
                        .map((op) => {
                          const ox = pts.start.x + dx * op.offsetAlongWallM;
                          const oz = pts.start.z + dz * op.offsetAlongWallM;
                          const half = op.widthM / 2;
                          return (
                            <line
                              key={op.id}
                              x1={ox - dx * half}
                              y1={oz - dz * half}
                              x2={ox + dx * half}
                              y2={oz + dz * half}
                              stroke={op.type === 'door' ? '#f59e0b' : '#06b6d4'}
                              strokeWidth={0.11}
                            />
                          );
                        })}

                      {/* Dimension label */}
                      <g transform={`translate(${mx + nx * 0.34}, ${mz + nz * 0.34})`}>
                        <rect
                          x={-0.48}
                          y={-0.14}
                          width={0.96}
                          height={0.28}
                          rx={0.06}
                          fill="#ffffff"
                          stroke={isSel ? '#2563eb' : '#cbd5e1'}
                          strokeWidth={0.015}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="0.16"
                          fontWeight="700"
                          fill="#0f172a"
                        >
                          {formatLength(len, unit)}
                        </text>
                      </g>

                      {/* Split wall button */}
                      <g
                        transform={`translate(${mx}, ${mz})`}
                        className="cursor-pointer opacity-75 hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          addVertexOnWall(wall.id);
                        }}
                      >
                        <circle r={0.1} fill="#2563eb" stroke="#ffffff" strokeWidth={0.025} />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="0.15"
                          fontWeight="700"
                          fill="#ffffff"
                        >
                          +
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Corner vertices (matching Image 1 hollow ring + center dot) */}
                {geometry.vertices.map((v) => (
                  <g
                    key={v.id}
                    transform={`translate(${v.x}, ${v.z})`}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDraggingVertexId(v.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (geometry.vertices.length > 3) removeVertex(v.id);
                    }}
                  >
                    <circle r={0.14} fill="#ffffff" stroke="#0f172a" strokeWidth={0.045} />
                    <circle r={0.04} fill="#3b82f6" />
                  </g>
                ))}
              </>
            )}

            {/* Freehand Draw New Room Mode */}
            {drawingMode && (
              <>
                {draftVertices.map((v, i) => {
                  const next = draftVertices[i + 1];
                  if (!next) return null;
                  const len = Math.hypot(next.x - v.x, next.z - v.z);
                  const mx = (v.x + next.x) / 2;
                  const mz = (v.z + next.z) / 2;
                  return (
                    <g key={v.id}>
                      <line
                        x1={v.x}
                        y1={v.z}
                        x2={next.x}
                        y2={next.z}
                        stroke="#3b82f6"
                        strokeWidth={0.08}
                        strokeLinecap="round"
                      />
                      <text
                        x={mx}
                        y={mz - 0.2}
                        textAnchor="middle"
                        fontSize="0.18"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {formatLength(len, unit)}
                      </text>
                    </g>
                  );
                })}

                {/* Rubber-band preview line to cursor */}
                {draftVertices.length > 0 && cursorPt && (
                  <>
                    <line
                      x1={draftVertices[draftVertices.length - 1].x}
                      y1={draftVertices[draftVertices.length - 1].z}
                      x2={cursorPt.x}
                      y2={cursorPt.z}
                      stroke="#60a5fa"
                      strokeWidth={0.06}
                      strokeDasharray="0.14 0.1"
                    />
                    <text
                      x={(draftVertices[draftVertices.length - 1].x + cursorPt.x) / 2}
                      y={(draftVertices[draftVertices.length - 1].z + cursorPt.z) / 2 - 0.2}
                      textAnchor="middle"
                      fontSize="0.17"
                      fontWeight="700"
                      fill="#1d4ed8"
                    >
                      {formatLength(
                        Math.hypot(
                          cursorPt.x - draftVertices[draftVertices.length - 1].x,
                          cursorPt.z - draftVertices[draftVertices.length - 1].z
                        ),
                        unit
                      )}
                    </text>
                  </>
                )}

                {draftVertices.map((v, idx) => (
                  <g key={v.id} transform={`translate(${v.x}, ${v.z})`}>
                    <circle
                      r={idx === 0 && draftVertices.length >= 3 ? 0.18 : 0.13}
                      fill="#ffffff"
                      stroke={idx === 0 && draftVertices.length >= 3 ? '#2563eb' : '#0f172a'}
                      strokeWidth={0.045}
                    />
                    <circle r={0.04} fill="#3b82f6" />
                  </g>
                ))}
              </>
            )}
          </svg>
        </main>
      </div>
    </div>
  );
}
