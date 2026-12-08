import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { Pencil } from 'lucide-react';
import * as THREE from 'three';
import {
  getPatternMeta,
  resolveSlotTileIds,
} from '../../../constants/tilePatterns';
import {
  loadTileImage,
  renderCustomTileTexture,
} from '../engine/customTileEngine';
import {
  getPolygonBounds,
  getWallEndpoints,
  getWallLength,
} from '../geometry/roomGeometry';
import type {
  CustomSurface,
  RoomGeometry,
  RoomVertex,
  TileAssignment,
  WallOpening,
  WallSegment,
} from '../types';
import type { TileSpec } from '../../../types/tile';

interface CustomTiledMeshProps {
  surface: CustomSurface;
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation: [number, number, number];
  assignment: TileAssignment | undefined;
  catalogue: TileSpec[];
  isSelected: boolean;
  showEditBadge?: boolean;
  badgePosition?: [number, number, number];
  doubleSided?: boolean;
  onSelect: (surfaceId: string) => void;
  onEditSurface?: (surfaceId: string) => void;
  onDropTile?: (surfaceId: string, tileId: string) => void;
}

function CustomTiledMesh({
  surface,
  geometry,
  position,
  rotation,
  assignment,
  catalogue,
  isSelected,
  showEditBadge = false,
  badgePosition = [0, 0, 0.05],
  doubleSided = false,
  onSelect,
  onEditSurface,
}: CustomTiledMeshProps) {
  const { canvas, texture, bumpCanvas, bumpTexture, material } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;

    const bc = document.createElement('canvas');
    bc.width = 1024;
    bc.height = 1024;
    const bTex = new THREE.CanvasTexture(bc);
    bTex.wrapS = THREE.RepeatWrapping;
    bTex.wrapT = THREE.RepeatWrapping;

    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
      ior: 1.55,
      map: tex,
      bumpMap: bTex,
      bumpScale: 0.0035,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    return { canvas: c, texture: tex, bumpCanvas: bc, bumpTexture: bTex, material: mat };
  }, [doubleSided]);

  const reqRef = useRef(0);

  const primaryTile = useMemo(
    () => catalogue.find((t) => t.id === assignment?.productId),
    [catalogue, assignment?.productId]
  );
  const secondaryTile = useMemo(
    () =>
      assignment?.secondaryProductId
        ? catalogue.find((t) => t.id === assignment.secondaryProductId)
        : undefined,
    [catalogue, assignment?.secondaryProductId]
  );

  useEffect(() => {
    if (!assignment) return;
    const reqId = ++reqRef.current;

    const loadMaybe = (url?: string) =>
      url ? loadTileImage(url).catch(() => null) : Promise.resolve(null);

    const patternMeta = getPatternMeta(assignment.patternType);
    const slotIds = resolveSlotTileIds(
      assignment.productId,
      assignment.slotProductIds,
      Math.max(1, patternMeta.slotCount),
      catalogue
    );
    const slotSpecs = slotIds.map((id) => catalogue.find((t) => t.id === id));

    Promise.all([
      loadMaybe(primaryTile?.albedoUrl),
      loadMaybe(secondaryTile?.albedoUrl),
      ...slotSpecs.map((spec) => loadMaybe(spec?.albedoUrl)),
    ]).then(([img1, img2, ...slotImgs]) => {
      if (reqId !== reqRef.current) return;
      const slotEntries = slotSpecs.map((spec, idx) => ({
        image: slotImgs[idx] ?? null,
        colorHex: spec?.baseColorHex ?? primaryTile?.baseColorHex ?? '#e7e5e4',
      }));
      renderCustomTileTexture(
        canvas,
        texture,
        material,
        {
          primaryTile,
          secondaryTile,
          primaryImage: img1,
          secondaryImage: img2,
          slotEntries,
          assignment,
          surfaceSizeM: [surface.widthM, surface.heightM],
        },
        bumpCanvas,
        bumpTexture
      );
    });
  }, [
    assignment,
    primaryTile,
    secondaryTile,
    catalogue,
    surface.widthM,
    surface.heightM,
    canvas,
    texture,
    bumpCanvas,
    bumpTexture,
    material,
  ]);

  useEffect(() => {
    return () => {
      texture.dispose();
      bumpTexture.dispose();
      material.dispose();
    };
  }, [texture, bumpTexture, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh
      name={surface.id}
      geometry={geometry}
      material={material}
      position={position}
      rotation={rotation}
      receiveShadow
      castShadow={surface.type !== 'floor'}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(surface.id);
      }}
    >
      {isSelected && (
        <lineSegments position={[0, 0, 0.004]}>
          <edgesGeometry args={[geometry]} />
          <lineBasicMaterial color="#2563eb" transparent opacity={0.65} />
        </lineSegments>
      )}
      {showEditBadge && (
        <Html position={badgePosition} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(surface.id);
              onEditSurface?.(surface.id);
            }}
            title={`Edit tiles on ${surface.label}`}
            data-testid={`custom-edit-surface-${surface.id}`}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-black/55 text-white shadow-md backdrop-blur-sm transition-transform hover:scale-110 hover:bg-brand"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </Html>
      )}
    </mesh>
  );
}

function buildFloorGeometry(vertices: RoomVertex[]): THREE.BufferGeometry {
  if (vertices.length < 3) return new THREE.PlaneGeometry(3, 3);
  const shape = new THREE.Shape();
  // Map XZ -> Shape XY (with Y = -Z so rotating -PI/2 around X restores (x, 0, z))
  shape.moveTo(vertices[0].x, -vertices[0].z);
  for (let i = 1; i < vertices.length; i++) {
    shape.lineTo(vertices[i].x, -vertices[i].z);
  }
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape);
  const bounds = getPolygonBounds(vertices);
  const w = Math.max(0.1, bounds.width);
  const d = Math.max(0.1, bounds.depth);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uvs[i * 2] = (px - bounds.minX) / w;
    uvs[i * 2 + 1] = (-py - bounds.minZ) / d;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}

function buildWallGeometry(
  lengthM: number,
  heightM: number,
  openings: WallOpening[]
): THREE.BufferGeometry {
  if (openings.length === 0) {
    return new THREE.PlaneGeometry(lengthM, heightM);
  }

  const hw = lengthM / 2;
  const hh = heightM / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  for (const op of openings) {
    const localCenterX = op.offsetAlongWallM - hw;
    const x0 = Math.max(-hw + 0.02, localCenterX - op.widthM / 2);
    const x1 = Math.min(hw - 0.02, localCenterX + op.widthM / 2);
    const y0 = Math.max(-hh, -hh + op.sillHeightM);
    const y1 = Math.min(hh - 0.02, y0 + op.heightM);
    if (x1 <= x0 || y1 <= y0) continue;

    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x1, y0);
    hole.lineTo(x1, y1);
    hole.lineTo(x0, y1);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ShapeGeometry(shape);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) + hw) / Math.max(0.01, lengthM);
    uvs[i * 2 + 1] = (pos.getY(i) + hh) / Math.max(0.01, heightM);
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}

function OpeningFrame({
  opening,
  wallLengthM,
  wallHeightM,
  wallThicknessM,
}: {
  opening: WallOpening;
  wallLengthM: number;
  wallHeightM: number;
  wallThicknessM: number;
}) {
  const localX = opening.offsetAlongWallM - wallLengthM / 2;
  const localY = -wallHeightM / 2 + opening.sillHeightM + opening.heightM / 2;
  const frameT = 0.045;
  const depth = wallThicknessM + 0.03;
  const frameColor = opening.type === 'door' ? '#5c4033' : '#26292e';

  return (
    <group position={[localX, localY, 0]}>
      {/* Top frame */}
      <mesh position={[0, opening.heightM / 2 - frameT / 2, 0]} castShadow>
        <boxGeometry args={[opening.widthM, frameT, depth]} />
        <meshStandardMaterial color={frameColor} roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Left jamb */}
      <mesh position={[-opening.widthM / 2 + frameT / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, opening.heightM, depth]} />
        <meshStandardMaterial color={frameColor} roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Right jamb */}
      <mesh position={[opening.widthM / 2 - frameT / 2, 0, 0]} castShadow>
        <boxGeometry args={[frameT, opening.heightM, depth]} />
        <meshStandardMaterial color={frameColor} roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Bottom sill for windows */}
      {opening.type === 'window' && (
        <>
          <mesh position={[0, -opening.heightM / 2 + frameT / 2, 0]} castShadow>
            <boxGeometry args={[opening.widthM, frameT, depth]} />
            <meshStandardMaterial color={frameColor} roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[opening.widthM - frameT * 2, opening.heightM - frameT * 2]} />
            <meshPhysicalMaterial
              color="#dbeafe"
              transparent
              opacity={0.22}
              roughness={0.05}
              metalness={0.1}
              ior={1.5}
              reflectivity={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

interface CustomRoomShellProps {
  roomGeometry: RoomGeometry;
  surfaces: CustomSurface[];
  tileAssignments: Record<string, TileAssignment>;
  catalogue: TileSpec[];
  selectedSurfaceId: string | null;
  onSelectSurface: (surfaceId: string) => void;
  onEditSurface?: (surfaceId: string) => void;
  showCeiling?: boolean;
  showSurfaceBadges?: boolean;
}

export function CustomRoomShell({
  roomGeometry,
  surfaces,
  tileAssignments,
  catalogue,
  selectedSurfaceId,
  onSelectSurface,
  onEditSurface,
  showCeiling = false,
  showSurfaceBadges = false,
}: CustomRoomShellProps) {
  const floorSurface = surfaces.find((s) => s.id === 'floor');
  const ceilingSurface = surfaces.find((s) => s.id === 'ceiling');

  const floorGeom = useMemo(
    () => buildFloorGeometry(roomGeometry.vertices),
    [roomGeometry.vertices]
  );

  const ceilingGeom = useMemo(
    () => buildFloorGeometry(roomGeometry.vertices),
    [roomGeometry.vertices]
  );

  const bounds = useMemo(
    () => getPolygonBounds(roomGeometry.vertices),
    [roomGeometry.vertices]
  );

  return (
    <group name="custom-room-shell" position={[0, roomGeometry.floorLevelM, 0]}>
      {/* Ground slab */}
      <mesh
        position={[
          (bounds.minX + bounds.maxX) / 2,
          -0.05,
          (bounds.minZ + bounds.maxZ) / 2,
        ]}
        receiveShadow
      >
        <boxGeometry args={[bounds.width + 0.3, 0.09, bounds.depth + 0.3]} />
        <meshStandardMaterial color="#23262b" roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Floor */}
      {floorSurface && (
        <CustomTiledMesh
          surface={floorSurface}
          geometry={floorGeom}
          position={[0, 0, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          assignment={tileAssignments[floorSurface.id]}
          catalogue={catalogue}
          isSelected={selectedSurfaceId === floorSurface.id}
          showEditBadge={showSurfaceBadges}
          badgePosition={[
            (bounds.minX + bounds.maxX) / 2,
            -(bounds.minZ + bounds.maxZ) / 2,
            0.08,
          ]}
          onSelect={onSelectSurface}
          onEditSurface={onEditSurface}
        />
      )}

      {/* Optional Ceiling (shown in walkthrough or when toggled) */}
      {showCeiling && ceilingSurface && roomGeometry.ceilingType !== 'open' && (
        <CustomTiledMesh
          surface={ceilingSurface}
          geometry={ceilingGeom}
          position={[0, roomGeometry.heightM, 0]}
          rotation={[
            Math.PI / 2 +
              (roomGeometry.ceilingType === 'sloped'
                ? ((roomGeometry.ceilingSlopeDeg ?? 10) * Math.PI) / 180
                : 0),
            0,
            0,
          ]}
          assignment={tileAssignments[ceilingSurface.id]}
          catalogue={catalogue}
          isSelected={selectedSurfaceId === ceilingSurface.id}
          onSelect={onSelectSurface}
        />
      )}

      {/* Wall segments */}
      {roomGeometry.wallSegments.map((wall: WallSegment) => {
        if (wall.isOpen) return null;
        const pts = getWallEndpoints(wall, roomGeometry.vertices);
        if (!pts) return null;
        const len = getWallLength(wall, roomGeometry.vertices);
        if (len < 0.05) return null;

        const dx = (pts.end.x - pts.start.x) / len;
        const dz = (pts.end.z - pts.start.z) / len;
        const mx = (pts.start.x + pts.end.x) / 2;
        const mz = (pts.start.z + pts.end.z) / 2;

        // PlaneGeometry faces +Z; inward normal for clockwise XZ polygon is (-dz, dx)
        const angleY = Math.atan2(-dz, dx);
        const wallOpenings = roomGeometry.openings.filter((o) => o.wallId === wall.id);
        const wallSurface = surfaces.find((s) => s.id === wall.id);
        if (!wallSurface) return null;

        const wallGeom = buildWallGeometry(len, wall.heightM, wallOpenings);

        return (
          <group
            key={wall.id}
            position={[mx, wall.heightM / 2, mz]}
            rotation={[0, angleY, 0]}
          >
            {/* Inner tiled surface (FrontSide so walls are see-through from outside when orbiting) */}
            <CustomTiledMesh
              surface={wallSurface}
              geometry={wallGeom}
              position={[0, 0, 0]}
              rotation={[0, 0, 0]}
              assignment={tileAssignments[wall.id]}
              catalogue={catalogue}
              isSelected={selectedSurfaceId === wall.id}
              showEditBadge={showSurfaceBadges}
              badgePosition={[0, 0, 0.08]}
              onSelect={onSelectSurface}
              onEditSurface={onEditSurface}
            />

            {/* Opening frames */}
            {wallOpenings.map((op) => (
              <OpeningFrame
                key={op.id}
                opening={op}
                wallLengthM={len}
                wallHeightM={wall.heightM}
                wallThicknessM={wall.thicknessM}
              />
            ))}
          </group>
        );
      })}

      {/* Partitions */}
      {roomGeometry.partitions.map((part) => {
        const len = Math.hypot(part.x2 - part.x1, part.z2 - part.z1);
        if (len < 0.05) return null;
        const mx = (part.x1 + part.x2) / 2;
        const mz = (part.z1 + part.z2) / 2;
        const angleY = -Math.atan2(part.z2 - part.z1, part.x2 - part.x1);
        const partSurface = surfaces.find((s) => s.id === part.id);
        if (!partSurface) return null;
        const geom = new THREE.PlaneGeometry(len, part.heightM);
        return (
          <group key={part.id} position={[mx, part.heightM / 2, mz]} rotation={[0, angleY, 0]}>
            <CustomTiledMesh
              surface={partSurface}
              geometry={geom}
              position={[0, 0, part.thicknessM / 2 + 0.002]}
              rotation={[0, 0, 0]}
              assignment={tileAssignments[part.id]}
              catalogue={catalogue}
              isSelected={selectedSurfaceId === part.id}
              onSelect={onSelectSurface}
            />
            <mesh castShadow receiveShadow>
              <boxGeometry args={[len, part.heightM, part.thicknessM]} />
              <meshStandardMaterial color="#d1d5db" roughness={0.75} />
            </mesh>
          </group>
        );
      })}

      {/* Structural Columns */}
      {roomGeometry.columns.map((col) => (
        <mesh
          key={col.id}
          position={[col.x, col.heightM / 2, col.z]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[col.widthM, col.heightM, col.depthM]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.65} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}
