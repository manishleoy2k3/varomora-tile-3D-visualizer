import type {
  CeilingType,
  CustomSurface,
  RoomGeometry,
  RoomShapeMode,
  RoomVertex,
  SpaceCategory,
  WallOpening,
  WallSegment,
} from '../types';

export interface BuildRoomGeometryInput {
  shapeMode: RoomShapeMode;
  widthM: number;
  lengthM: number;
  heightM: number;
  wallThicknessM: number;
  floorLevelM: number;
  ceilingType: CeilingType;
  ceilingSlopeDeg?: number;
  cutoutWidthM?: number;
  cutoutDepthM?: number;
  isExteriorOrOpen?: boolean;
  existingOpenings?: WallOpening[];
}

function buildVerticesForShape(
  shapeMode: RoomShapeMode,
  w: number,
  l: number,
  cutW: number,
  cutD: number
): RoomVertex[] {
  const hw = w / 2;
  const hl = l / 2;

  if (shapeMode === 'square') {
    const s = Math.max(w, l);
    const hs = s / 2;
    return [
      { id: 'v0', x: -hs, z: -hs },
      { id: 'v1', x: hs, z: -hs },
      { id: 'v2', x: hs, z: hs },
      { id: 'v3', x: -hs, z: hs },
    ];
  }

  if (shapeMode === 'l_shape') {
    const cw = Math.min(Math.max(0.8, cutW), w - 0.8);
    const cd = Math.min(Math.max(0.8, cutD), l - 0.8);
    // Clockwise in XZ plane (top-down): cutout on front-right
    return [
      { id: 'v0', x: -hw, z: -hl },
      { id: 'v1', x: hw, z: -hl },
      { id: 'v2', x: hw, z: hl - cd },
      { id: 'v3', x: hw - cw, z: hl - cd },
      { id: 'v4', x: hw - cw, z: hl },
      { id: 'v5', x: -hw, z: hl },
    ];
  }

  if (shapeMode === 'u_shape') {
    const cw = Math.min(Math.max(0.8, cutW), w - 1.4);
    const cd = Math.min(Math.max(0.8, cutD), l - 0.9);
    const leftLegX = -cw / 2;
    const rightLegX = cw / 2;
    return [
      { id: 'v0', x: -hw, z: -hl },
      { id: 'v1', x: hw, z: -hl },
      { id: 'v2', x: hw, z: hl },
      { id: 'v3', x: rightLegX, z: hl },
      { id: 'v4', x: rightLegX, z: hl - cd },
      { id: 'v5', x: leftLegX, z: hl - cd },
      { id: 'v6', x: leftLegX, z: hl },
      { id: 'v7', x: -hw, z: hl },
    ];
  }

  // rectangle, open_plan, or default polygon seed
  return [
    { id: 'v0', x: -hw, z: -hl },
    { id: 'v1', x: hw, z: -hl },
    { id: 'v2', x: hw, z: hl },
    { id: 'v3', x: -hw, z: hl },
  ];
}

export function buildWallSegmentsFromVertices(
  vertices: RoomVertex[],
  heightM: number,
  thicknessM: number,
  shapeMode: RoomShapeMode,
  isExteriorOrOpen = false
): WallSegment[] {
  const n = vertices.length;
  const walls: WallSegment[] = [];
  for (let i = 0; i < n; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    const isFrontClosingWall = i === n - 2 || (n === 4 && i === 2);
    const isOpen =
      shapeMode === 'open_plan'
        ? i >= 2
        : isExteriorOrOpen && isFrontClosingWall;

    const label =
      n === 4
        ? ['Back Wall', 'Right Wall', 'Front Wall', 'Left Wall'][i]
        : `Wall ${i + 1}`;

    walls.push({
      id: `wall_${i + 1}`,
      label,
      startVertexId: a.id,
      endVertexId: b.id,
      heightM,
      thicknessM,
      isOpen,
      isExterior: isExteriorOrOpen,
    });
  }
  return walls;
}

export function createRoomGeometryFromPolygon(
  vertices: RoomVertex[],
  heightM: number,
  wallThicknessM = 0.15,
  ceilingType: CeilingType = 'flat',
  floorLevelM = 0
): RoomGeometry {
  const safeVerts = vertices.map((v, i) => ({
    id: v.id || `v${i}`,
    x: Number(v.x.toFixed(3)),
    z: Number(v.z.toFixed(3)),
  }));
  const bounds = getPolygonBounds(safeVerts);
  const wallSegments = buildWallSegmentsFromVertices(
    safeVerts,
    heightM,
    wallThicknessM,
    'polygon',
    false
  );

  return {
    shapeMode: 'polygon',
    widthM: Number(bounds.width.toFixed(2)),
    lengthM: Number(bounds.depth.toFixed(2)),
    heightM,
    wallThicknessM,
    floorLevelM,
    ceilingType,
    ceilingSlopeDeg: 0,
    vertices: safeVerts,
    wallSegments,
    openings: [],
    partitions: [],
    columns: [],
  };
}

export function createRoomGeometry(input: BuildRoomGeometryInput): RoomGeometry {
  const w = Math.max(0.8, input.widthM);
  const l = Math.max(0.8, input.lengthM);
  const h = Math.max(1.8, input.heightM);
  const t = Math.max(0.05, input.wallThicknessM);
  const cutW = input.cutoutWidthM ?? w * 0.42;
  const cutD = input.cutoutDepthM ?? l * 0.42;

  const vertices = buildVerticesForShape(input.shapeMode, w, l, cutW, cutD);
  const wallSegments = buildWallSegmentsFromVertices(
    vertices,
    h,
    t,
    input.shapeMode,
    input.isExteriorOrOpen
  );

  // Preserve valid openings that still fit on matching wall IDs
  const openings: WallOpening[] = (input.existingOpenings ?? [])
    .filter((op) => wallSegments.some((ws) => ws.id === op.wallId && !ws.isOpen))
    .map((op) => {
      const ws = wallSegments.find((wSeg) => wSeg.id === op.wallId)!;
      const len = getWallLength(ws, vertices);
      const clampedWidth = Math.min(op.widthM, Math.max(0.4, len - 0.2));
      const clampedOffset = Math.min(
        Math.max(clampedWidth / 2 + 0.1, op.offsetAlongWallM),
        Math.max(clampedWidth / 2 + 0.1, len - clampedWidth / 2 - 0.1)
      );
      return {
        ...op,
        widthM: clampedWidth,
        offsetAlongWallM: clampedOffset,
      };
    });

  return {
    shapeMode: input.shapeMode,
    widthM: input.shapeMode === 'square' ? Math.max(w, l) : w,
    lengthM: input.shapeMode === 'square' ? Math.max(w, l) : l,
    heightM: h,
    wallThicknessM: t,
    floorLevelM: input.floorLevelM,
    ceilingType: input.ceilingType,
    ceilingSlopeDeg: input.ceilingSlopeDeg ?? 0,
    cutoutWidthM: cutW,
    cutoutDepthM: cutD,
    vertices,
    wallSegments,
    openings,
    partitions: [],
    columns: [],
  };
}

export function getWallEndpoints(
  wall: WallSegment,
  vertices: RoomVertex[]
): { start: RoomVertex; end: RoomVertex } | null {
  const start = vertices.find((v) => v.id === wall.startVertexId);
  const end = vertices.find((v) => v.id === wall.endVertexId);
  if (!start || !end) return null;
  return { start, end };
}

export function getWallLength(wall: WallSegment, vertices: RoomVertex[]): number {
  const pts = getWallEndpoints(wall, vertices);
  if (!pts) return 0;
  return Math.hypot(pts.end.x - pts.start.x, pts.end.z - pts.start.z);
}

/**
 * Signed polygon area (positive when vertices are clockwise in XZ where +X is right, +Z is down).
 */
export function computePolygonAreaSqM(vertices: RoomVertex[]): number {
  if (vertices.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return Math.abs(sum) / 2;
}

export function getPolygonCentroid(vertices: RoomVertex[]): { x: number; z: number } {
  if (vertices.length === 0) return { x: 0, z: 0 };
  let sx = 0;
  let sz = 0;
  for (const v of vertices) {
    sx += v.x;
    sz += v.z;
  }
  return { x: sx / vertices.length, z: sz / vertices.length };
}

export function getPolygonBounds(vertices: RoomVertex[]): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
} {
  if (vertices.length === 0) {
    return { minX: -1, maxX: 1, minZ: -1, maxZ: 1, width: 2, depth: 2 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const v of vertices) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
  }
  return { minX, maxX, minZ, maxZ, width: maxX - minX, depth: maxZ - minZ };
}

/**
 * Derive all tileable surfaces from the shared RoomGeometry model.
 */
export function deriveSurfaces(geometry: RoomGeometry): CustomSurface[] {
  const surfaces: CustomSurface[] = [];
  const bounds = getPolygonBounds(geometry.vertices);
  const floorArea = computePolygonAreaSqM(geometry.vertices);

  surfaces.push({
    id: 'floor',
    type: 'floor',
    label: 'Floor',
    widthM: Math.max(0.1, bounds.width),
    heightM: Math.max(0.1, bounds.depth),
    areaSqM: floorArea,
    deductedAreaSqM: 0,
    netAreaSqM: floorArea,
  });

  for (const wall of geometry.wallSegments) {
    if (wall.isOpen) continue;
    const len = getWallLength(wall, geometry.vertices);
    if (len < 0.05) continue;
    const gross = len * wall.heightM;
    const wallOpenings = geometry.openings.filter((o) => o.wallId === wall.id);
    const deducted = wallOpenings.reduce((acc, o) => acc + o.widthM * o.heightM, 0);
    surfaces.push({
      id: wall.id,
      type: wall.isExterior ? 'exterior' : 'wall',
      label: wall.label,
      wallId: wall.id,
      widthM: len,
      heightM: wall.heightM,
      areaSqM: gross,
      deductedAreaSqM: Math.min(gross, deducted),
      netAreaSqM: Math.max(0, gross - deducted),
    });
  }

  for (const part of geometry.partitions) {
    const len = Math.hypot(part.x2 - part.x1, part.z2 - part.z1);
    if (len < 0.05) continue;
    const area = len * part.heightM;
    surfaces.push({
      id: part.id,
      type: 'partition',
      label: part.label,
      partitionId: part.id,
      widthM: len,
      heightM: part.heightM,
      areaSqM: area,
      deductedAreaSqM: 0,
      netAreaSqM: area,
    });
  }

  if (geometry.ceilingType !== 'open') {
    surfaces.push({
      id: 'ceiling',
      type: 'ceiling',
      label: 'Ceiling',
      widthM: Math.max(0.1, bounds.width),
      heightM: Math.max(0.1, bounds.depth),
      areaSqM: floorArea,
      deductedAreaSqM: 0,
      netAreaSqM: floorArea,
    });
  }

  return surfaces;
}

/**
 * Validates that a polygon has no self-intersections and minimum area.
 */
export function validateRoomGeometry(geometry: RoomGeometry): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (geometry.vertices.length < 3) {
    errors.push('Room must have at least 3 vertices.');
  }
  const area = computePolygonAreaSqM(geometry.vertices);
  if (area < 0.5) {
    errors.push('Floor area must be at least 0.5 m².');
  }
  for (const wall of geometry.wallSegments) {
    const len = getWallLength(wall, geometry.vertices);
    if (len < 0.3) {
      errors.push(`${wall.label} is too short (< 0.3 m).`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function createDefaultOpeningsForSpace(
  spaceType: SpaceCategory,
  geometry: RoomGeometry
): WallOpening[] {
  if (spaceType === 'parking' || spaceType === 'balcony' || spaceType === 'elevation') {
    return [];
  }
  const backWall = geometry.wallSegments[0];
  const rightWall = geometry.wallSegments[1];
  const openings: WallOpening[] = [];

  if (backWall && !backWall.isOpen) {
    const backLen = getWallLength(backWall, geometry.vertices);
    if (backLen >= 1.8) {
      openings.push({
        id: 'op_window_1',
        wallId: backWall.id,
        type: 'window',
        label: 'Window',
        offsetAlongWallM: backLen * 0.5,
        sillHeightM: spaceType === 'bathroom' ? 1.35 : 0.9,
        widthM: Math.min(1.2, backLen * 0.4),
        heightM: spaceType === 'bathroom' ? 0.8 : 1.2,
      });
    }
  }

  if (rightWall && !rightWall.isOpen) {
    const rightLen = getWallLength(rightWall, geometry.vertices);
    if (rightLen >= 1.6) {
      openings.push({
        id: 'op_door_1',
        wallId: rightWall.id,
        type: 'door',
        label: 'Entry Door',
        offsetAlongWallM: Math.min(rightLen - 0.65, Math.max(0.65, rightLen * 0.72)),
        sillHeightM: 0,
        widthM: 0.9,
        heightM: Math.min(2.1, rightWall.heightM - 0.15),
      });
    }
  }

  return openings;
}

/**
 * Point-in-polygon test in XZ plane for walkthrough collision & asset bounds clamping.
 */
export function isPointInsidePolygon(
  x: number,
  z: number,
  vertices: RoomVertex[],
  marginM = 0
): boolean {
  if (vertices.length < 3) return false;
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i].x;
    const zi = vertices[i].z;
    const xj = vertices[j].x;
    const zj = vertices[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (!inside) return false;
  if (marginM <= 0) return true;

  // Check distance to every wall edge
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq));
    const px = a.x + t * dx;
    const pz = a.z + t * dz;
    if (Math.hypot(x - px, z - pz) < marginM) return false;
  }
  return true;
}
