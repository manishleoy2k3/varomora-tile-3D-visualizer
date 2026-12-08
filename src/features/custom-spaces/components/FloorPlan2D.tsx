import { useMemo, useRef, useState } from 'react';
import { formatLength } from '../utils/units';
import {
  getPolygonBounds,
  getWallEndpoints,
  getWallLength,
} from '../geometry/roomGeometry';
import type {
  MeasurementUnit,
  PlacedAsset,
  RoomGeometry,
  WallSegment,
} from '../types';

interface FloorPlan2DProps {
  geometry: RoomGeometry;
  unit: MeasurementUnit;
  selectedSurfaceId: string | null;
  selectedAssetInstanceId: string | null;
  assets: PlacedAsset[];
  editableVertices?: boolean;
  onSelectWall?: (wallId: string) => void;
  onSelectAsset?: (instanceId: string) => void;
  onMoveVertex?: (vertexId: string, x: number, z: number) => void;
  onAddVertexOnWall?: (wallId: string) => void;
  onRemoveVertex?: (vertexId: string) => void;
}

export function FloorPlan2D({
  geometry,
  unit,
  selectedSurfaceId,
  selectedAssetInstanceId,
  assets,
  editableVertices = false,
  onSelectWall,
  onSelectAsset,
  onMoveVertex,
  onAddVertexOnWall,
  onRemoveVertex,
}: FloorPlan2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingVertexId, setDraggingVertexId] = useState<string | null>(null);

  const bounds = useMemo(() => getPolygonBounds(geometry.vertices), [geometry.vertices]);
  const pad = 1.1;
  const viewMinX = bounds.minX - pad;
  const viewMinZ = bounds.minZ - pad;
  const viewW = Math.max(3, bounds.width + pad * 2);
  const viewH = Math.max(3, bounds.depth + pad * 2);

  const polygonPoints = useMemo(
    () => geometry.vertices.map((v) => `${v.x},${v.z}`).join(' '),
    [geometry.vertices]
  );

  const clientToWorld = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = Math.min(rect.width / viewW, rect.height / viewH);
    const drawnW = viewW * scale;
    const drawnH = viewH * scale;
    const offsetX = (rect.width - drawnW) / 2;
    const offsetY = (rect.height - drawnH) / 2;
    const wx = viewMinX + (clientX - rect.left - offsetX) / scale;
    const wz = viewMinZ + (clientY - rect.top - offsetY) / scale;
    // Snap to 0.05m (5 cm)
    return {
      x: Math.round(wx * 20) / 20,
      z: Math.round(wz * 20) / 20,
    };
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-[#f8f9fb]">
      <div className="flex items-center justify-between border-b border-border/70 bg-surface-elevated px-3 py-1.5 text-[11px] text-ink-muted">
        <span className="font-medium text-ink">Live 2D Floor Plan</span>
        <span>
          {editableVertices
            ? 'Drag corners to reshape • Tap wall to select'
            : 'Tap any wall or asset to inspect'}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${viewMinX} ${viewMinZ} ${viewW} ${viewH}`}
        className="h-full w-full touch-none select-none"
        data-testid="floor-plan-2d-svg"
        onPointerMove={(e) => {
          if (!draggingVertexId || !onMoveVertex) return;
          const pt = clientToWorld(e.clientX, e.clientY);
          if (pt) onMoveVertex(draggingVertexId, pt.x, pt.z);
        }}
        onPointerUp={() => setDraggingVertexId(null)}
        onPointerLeave={() => setDraggingVertexId(null)}
      >
        <defs>
          <pattern
            id="fp-grid"
            width="0.5"
            height="0.5"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0.5 0 L 0 0 0 0.5"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="0.015"
            />
          </pattern>
        </defs>

        <rect
          x={viewMinX - 10}
          y={viewMinZ - 10}
          width={viewW + 20}
          height={viewH + 20}
          fill="url(#fp-grid)"
        />

        {/* Floor polygon */}
        <polygon
          points={polygonPoints}
          fill={selectedSurfaceId === 'floor' ? '#e0f2fe' : '#ffffff'}
          stroke="none"
        />

        {/* Placed assets footprints */}
        {assets.map((asset) => {
          const isSel = selectedAssetInstanceId === asset.instanceId;
          const w = Math.max(0.25, asset.sizeM[0] * asset.scale[0]);
          const d = Math.max(0.25, asset.sizeM[2] * asset.scale[2]);
          const rotDeg = (asset.rotation[1] * 180) / Math.PI;
          return (
            <g
              key={asset.instanceId}
              transform={`translate(${asset.position[0]}, ${asset.position[2]}) rotate(${-rotDeg})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectAsset?.(asset.instanceId);
              }}
            >
              <rect
                x={-w / 2}
                y={-d / 2}
                width={w}
                height={d}
                rx={0.04}
                fill={isSel ? '#bfdbfe' : '#e2e8f0'}
                stroke={isSel ? '#2563eb' : '#64748b'}
                strokeWidth={isSel ? 0.04 : 0.02}
              />
            </g>
          );
        })}

        {/* Partitions */}
        {geometry.partitions.map((part) => (
          <line
            key={part.id}
            x1={part.x1}
            y1={part.z1}
            x2={part.x2}
            y2={part.z2}
            stroke={selectedSurfaceId === part.id ? '#2563eb' : '#475569'}
            strokeWidth={Math.max(0.08, part.thicknessM)}
            strokeLinecap="round"
            className="cursor-pointer"
            onClick={() => onSelectWall?.(part.id)}
          />
        ))}

        {/* Columns */}
        {geometry.columns.map((col) => (
          <rect
            key={col.id}
            x={col.x - col.widthM / 2}
            y={col.z - col.depthM / 2}
            width={col.widthM}
            height={col.depthM}
            fill="#334155"
          />
        ))}

        {/* Wall segments + openings + dimension labels */}
        {geometry.wallSegments.map((wall: WallSegment) => {
          const pts = getWallEndpoints(wall, geometry.vertices);
          if (!pts) return null;
          const { start, end } = pts;
          const len = getWallLength(wall, geometry.vertices);
          if (len < 0.05) return null;
          const dx = (end.x - start.x) / len;
          const dz = (end.z - start.z) / len;
          // Outward normal (for clockwise polygon in XZ)
          const nx = dz;
          const nz = -dx;
          const mx = (start.x + end.x) / 2;
          const mz = (start.z + end.z) / 2;
          const isSelected = selectedSurfaceId === wall.id;
          const wallOpenings = geometry.openings.filter((o) => o.wallId === wall.id);

          return (
            <g key={wall.id}>
              <line
                x1={start.x}
                y1={start.z}
                x2={end.x}
                y2={end.z}
                stroke={
                  wall.isOpen
                    ? '#94a3b8'
                    : isSelected
                      ? '#2563eb'
                      : '#1e293b'
                }
                strokeWidth={wall.isOpen ? 0.04 : Math.max(0.1, wall.thicknessM)}
                strokeDasharray={wall.isOpen ? '0.14 0.12' : undefined}
                strokeLinecap="square"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectWall?.(wall.id);
                }}
              />

              {/* Openings on wall */}
              {wallOpenings.map((op) => {
                const ox = start.x + dx * op.offsetAlongWallM;
                const oz = start.z + dz * op.offsetAlongWallM;
                const half = op.widthM / 2;
                const ax = ox - dx * half;
                const az = oz - dz * half;
                const bx = ox + dx * half;
                const bz = oz + dz * half;
                return (
                  <g key={op.id}>
                    <line
                      x1={ax}
                      y1={az}
                      x2={bx}
                      y2={bz}
                      stroke={op.type === 'door' ? '#f59e0b' : '#0ea5e9'}
                      strokeWidth={Math.max(0.11, wall.thicknessM + 0.02)}
                    />
                    {op.type === 'door' && (
                      <path
                        d={`M ${ax} ${az} A ${op.widthM} ${op.widthM} 0 0 1 ${ax - nx * op.widthM} ${az - nz * op.widthM}`}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth={0.02}
                        strokeDasharray="0.06 0.05"
                      />
                    )}
                  </g>
                );
              })}

              {/* Dimension label */}
              <g transform={`translate(${mx + nx * 0.34}, ${mz + nz * 0.34})`}>
                <rect
                  x={-0.46}
                  y={-0.14}
                  width={0.92}
                  height={0.28}
                  rx={0.06}
                  fill={isSelected ? '#2563eb' : '#ffffff'}
                  stroke={isSelected ? '#1d4ed8' : '#cbd5e1'}
                  strokeWidth={0.015}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="0.16"
                  fontWeight="600"
                  fill={isSelected ? '#ffffff' : '#0f172a'}
                >
                  {formatLength(len, unit)}
                </text>
              </g>

              {/* Split wall button in polygon edit mode */}
              {editableVertices && onAddVertexOnWall && (
                <g
                  transform={`translate(${mx}, ${mz})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddVertexOnWall(wall.id);
                  }}
                >
                  <circle r={0.11} fill="#2563eb" stroke="#ffffff" strokeWidth={0.025} />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="0.16"
                    fontWeight="700"
                    fill="#ffffff"
                  >
                    +
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Editable vertices */}
        {editableVertices &&
          geometry.vertices.map((v) => (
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
                if (geometry.vertices.length > 3) {
                  onRemoveVertex?.(v.id);
                }
              }}
            >
              <circle r={0.14} fill="#0f172a" stroke="#ffffff" strokeWidth={0.03} />
            </g>
          ))}
      </svg>
    </div>
  );
}
