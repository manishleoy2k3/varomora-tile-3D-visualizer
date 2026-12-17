import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { Pencil } from 'lucide-react';
import * as THREE from 'three';
import { useTileStore } from '../store/useTileStore';
import type { PlacedFixtureSpec, RoomLayout } from '../types/room';
import type { SurfaceId } from '../types/tile';
import { getPatternMeta, resolveSlotTileIds } from '../constants/tilePatterns';
import { loadTileImage, updateSurfaceTileTexture } from './tileTextureEngine';

interface WallOpeningRect {
  centerX: number; // In wall-local X (centered at 0)
  bottomY: number; // In wall-local Y (centered at 0, so floor is -height/2)
  width: number;
  height: number;
}

function parseOpeningSize(modelUrl: string): [number, number] | null {
  if (modelUrl.includes('entrance_door_double')) {
    return [1.8, 2.6];
  }
  const match = modelUrl.match(/(\d{4})x(\d{4})/);
  if (!match) return null;
  return [Number(match[1]) / 1000, Number(match[2]) / 1000];
}

function getWallOpenings(
  surfaceId: SurfaceId,
  layout: RoomLayout
): WallOpeningRect[] {
  const { width, depth, height } = layout.dimensions;
  const openings: WallOpeningRect[] = [];

  for (const f of layout.fixtures as PlacedFixtureSpec[]) {
    if (!f.model.includes('/openings/') && !f.model.includes('/elevation/')) continue;
    const dims = parseOpeningSize(f.model);
    if (!dims) continue;
    const [ow, oh] = dims;
    const [fx, fy, fz] = f.position;

    if (surfaceId === 'wall_back' && Math.abs(fz) < 0.08) {
      openings.push({
        centerX: fx,
        bottomY: fy - height / 2,
        width: ow,
        height: oh,
      });
    } else if (surfaceId === 'wall_left' && Math.abs(fx + width / 2) < 0.08) {
      openings.push({
        centerX: depth / 2 - fz,
        bottomY: fy - height / 2,
        width: ow,
        height: oh,
      });
    } else if (surfaceId === 'wall_right' && Math.abs(fx - width / 2) < 0.08) {
      openings.push({
        centerX: fz - depth / 2,
        bottomY: fy - height / 2,
        width: ow,
        height: oh,
      });
    }
  }

  return openings;
}

const UV1_QUADRANTS: Record<SurfaceId, [number, number, number, number]> = {
  floor: [0.01, 0.49, 0.51, 0.99],
  wall_back: [0.51, 0.99, 0.51, 0.99],
  wall_left: [0.01, 0.49, 0.01, 0.49],
  wall_right: [0.51, 0.99, 0.01, 0.49],
};

function remapUvToQuadrant(uvAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, surfaceId: SurfaceId): THREE.BufferAttribute {
  const [u0, u1, v0, v1] = UV1_QUADRANTS[surfaceId];
  const du = u1 - u0;
  const dv = v1 - v0;
  const out = new Float32Array(uvAttr.count * 2);
  for (let i = 0; i < uvAttr.count; i++) {
    out[i * 2] = u0 + uvAttr.getX(i) * du;
    out[i * 2 + 1] = v0 + uvAttr.getY(i) * dv;
  }
  return new THREE.BufferAttribute(out, 2);
}

function buildSurfaceGeometry(
  size: [number, number],
  openings: WallOpeningRect[],
  surfaceId: SurfaceId
): THREE.BufferGeometry {
  const [w, h] = size;
  if (openings.length === 0) {
    const geom = new THREE.PlaneGeometry(w, h);
    if (geom.attributes.uv) {
      geom.setAttribute('uv1', remapUvToQuadrant(geom.attributes.uv, surfaceId));
    }
    return geom;
  }

  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.closePath();

  for (const op of openings) {
    const x0 = Math.max(-w / 2 + 0.01, op.centerX - op.width / 2);
    const x1 = Math.min(w / 2 - 0.01, op.centerX + op.width / 2);
    const y0 = Math.max(-h / 2, op.bottomY);
    const y1 = Math.min(h / 2 - 0.01, op.bottomY + op.height);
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
    const px = pos.getX(i);
    const py = pos.getY(i);
    uvs[i * 2] = (px + w / 2) / w;
    uvs[i * 2 + 1] = (py + h / 2) / h;
  }
  const uvAttr = new THREE.BufferAttribute(uvs, 2);
  geom.setAttribute('uv', uvAttr);
  geom.setAttribute('uv1', remapUvToQuadrant(uvAttr, surfaceId));
  return geom;
}

interface TiledSurfaceMeshProps {
  surfaceId: SurfaceId;
  size: [number, number];
  position: [number, number, number];
  rotation: [number, number, number];
  openings: WallOpeningRect[];
  lightmapTexture: THREE.Texture | null;
}

const SURFACE_LABELS: Record<SurfaceId, string> = {
  floor: 'Floor',
  wall_back: 'Back Wall',
  wall_left: 'Left Wall',
  wall_right: 'Right Wall',
};

function getSurfaceEditAnchor(
  size: [number, number],
  openings: WallOpeningRect[]
): [number, number, number] {
  const [w, h] = size;
  const isBlocked = (x: number, y: number) =>
    openings.some(
      (op) =>
        x >= op.centerX - op.width / 2 - 0.15 &&
        x <= op.centerX + op.width / 2 + 0.15 &&
        y >= op.bottomY - 0.15 &&
        y <= op.bottomY + op.height + 0.15
    );

  if (!isBlocked(0, 0)) {
    return [0, 0, 0.08];
  }

  const candidates: [number, number][] = [
    [-w * 0.28, 0.1],
    [w * 0.28, 0.1],
    [0, h * 0.34],
    [-w * 0.35, h * 0.25],
    [w * 0.35, h * 0.25],
  ];
  for (const [cx, cy] of candidates) {
    if (!isBlocked(cx, cy)) {
      return [cx, cy, 0.08];
    }
  }
  return [0, 0, 0.08];
}

function TiledSurfaceMesh({
  surfaceId,
  size,
  position,
  rotation,
  openings,
  lightmapTexture,
}: TiledSurfaceMeshProps) {
  const surfaceState = useTileStore((s) => s.surfaces[surfaceId]);
  const catalogue = useTileStore((s) => s.catalogue);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const selectSurface = useTileStore((s) => s.selectSurface);
  const editTilesMode = useTileStore((s) => s.editTilesMode);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);

  const editAnchor = useMemo(() => getSurfaceEditAnchor(size, openings), [size, openings]);

  const tile = useMemo(
    () => catalogue.find((t) => t.id === surfaceState.tileId),
    [catalogue, surfaceState.tileId]
  );

  // Persistent canvas, texture, bump map, and MeshPhysicalMaterial (clearcoat glaze for glossy tiles)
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
      roughness: 0.1,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.55,
      map: tex,
      bumpMap: bTex,
      bumpScale: 0.0035,
    });
    return { canvas: c, texture: tex, bumpCanvas: bc, bumpTexture: bTex, material: mat };
  }, []);

  // Geometry with door/window cutouts + second UV channel (uv1) mapped to 2x2 baked lightmap atlas
  const geometry = useMemo(() => buildSurfaceGeometry(size, openings, surfaceId), [size, openings, surfaceId]);

  const requestIdRef = useRef(0);

  useEffect(() => {
    material.lightMap = lightmapTexture;
    material.lightMapIntensity = lightmapTexture ? 1.25 : 0;
    material.needsUpdate = true;
  }, [lightmapTexture, material]);

  useEffect(() => {
    const reqId = ++requestIdRef.current;
    const baseColorHex = tile?.baseColorHex ?? '#e7e5e4';
    const finish = tile?.finish ?? 'matt';
    const patternMeta = getPatternMeta(surfaceState.pattern);
    const slotIds = resolveSlotTileIds(
      surfaceState.tileId,
      surfaceState.slotTileIds,
      patternMeta.slotCount,
      catalogue
    );
    const slotSpecs = slotIds.map((id) => catalogue.find((t) => t.id === id));

    Promise.all(
      slotSpecs.map((spec) =>
        spec?.albedoUrl ? loadTileImage(spec.albedoUrl).catch(() => null) : Promise.resolve(null)
      )
    ).then((imgs) => {
      if (reqId !== requestIdRef.current) return;
      const slots = slotSpecs.map((spec, idx) => ({
        image: imgs[idx] ?? null,
        colorHex: spec?.baseColorHex ?? baseColorHex,
      }));
      updateSurfaceTileTexture(
        canvas,
        texture,
        material,
        {
          image: imgs[0] ?? null,
          baseColorHex,
          slots,
          sizeMm: surfaceState.sizeMm,
          grout: surfaceState.grout,
          pattern: surfaceState.pattern,
          surfaceSizeM: size,
          finish,
        },
        bumpCanvas,
        bumpTexture
      );
    });
  }, [
    canvas,
    texture,
    bumpCanvas,
    bumpTexture,
    material,
    tile,
    catalogue,
    surfaceState.tileId,
    surfaceState.slotTileIds,
    surfaceState.sizeMm,
    surfaceState.grout,
    surfaceState.pattern,
    size,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
      bumpTexture.dispose();
      material.dispose();
    };
  }, [geometry, texture, bumpTexture, material]);

  const isSelected = selectedSurface === surfaceId;

  return (
    <mesh
      name={surfaceId}
      geometry={geometry}
      material={material}
      position={position}
      rotation={rotation}
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        selectSurface(surfaceId);
      }}
    >
      {isSelected && (
        <lineSegments position={[0, 0, 0.004]}>
          <edgesGeometry args={[geometry]} />
          <lineBasicMaterial color="#1c1917" transparent opacity={0.45} />
        </lineSegments>
      )}
      {editTilesMode && (
        <Html position={editAnchor} center zIndexRange={[15, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              selectSurface(surfaceId);
              setCatalogueOpen(true);
            }}
            aria-label={`Edit tiles on ${SURFACE_LABELS[surfaceId]}`}
            data-testid={`edit-surface-${surfaceId}`}
            className="group flex flex-col items-center gap-1 focus:outline-none"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-white bg-black/25 text-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] backdrop-blur-[2px] transition-transform group-hover:scale-110 group-hover:bg-brand/80 group-active:scale-95">
              <Pencil className="h-5 w-5 fill-white stroke-white" />
            </span>
            <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white shadow backdrop-blur-sm">
              {SURFACE_LABELS[surfaceId]}
            </span>
          </button>
        </Html>
      )}
    </mesh>
  );
}

interface RoomShellProps {
  layout: RoomLayout;
  onLightmapProgress?: (status: 'idle' | 'loading' | 'ready' | 'error', pct: number) => void;
}

export function RoomShell({ layout, onLightmapProgress }: RoomShellProps) {
  const { width, depth, height } = layout.dimensions;
  const lightmapUrl = layout.lightmap;
  const [lightmapTexture, setLightmapTexture] = useState<THREE.Texture | null>(null);
  const onProgressRef = useRef(onLightmapProgress);
  onProgressRef.current = onLightmapProgress;

  useEffect(() => {
    if (!lightmapUrl) {
      setLightmapTexture(null);
      onProgressRef.current?.('idle', 100);
      return;
    }

    let cancelled = false;
    let loadedTex: THREE.Texture | null = null;
    onProgressRef.current?.('loading', 0);

    const loader = new THREE.TextureLoader();
    loader.load(
      lightmapUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.channel = 1;
        tex.flipY = true;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        loadedTex = tex;
        setLightmapTexture(tex);
        onProgressRef.current?.('ready', 100);
      },
      (xhr) => {
        if (cancelled) return;
        if (xhr.lengthComputable && xhr.total > 0) {
          onProgressRef.current?.('loading', Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      () => {
        if (cancelled) return;
        setLightmapTexture(null);
        onProgressRef.current?.('error', 100);
      }
    );

    return () => {
      cancelled = true;
      loadedTex?.dispose();
    };
  }, [lightmapUrl]);

  const surfaceSize = (id: SurfaceId, fallback: [number, number]): [number, number] =>
    layout.surfaces.find((s) => s.id === id)?.size ?? fallback;

  const backOpenings = useMemo(() => getWallOpenings('wall_back', layout), [layout]);
  const leftOpenings = useMemo(() => getWallOpenings('wall_left', layout), [layout]);
  const rightOpenings = useMemo(() => getWallOpenings('wall_right', layout), [layout]);

  return (
    <group name="room-shell">
      {/* Architectural floor slab + dark cutaway edge trim so the room feels grounded */}
      <mesh position={[0, -0.045, depth / 2]} receiveShadow>
        <boxGeometry args={[width + 0.08, 0.08, depth + 0.08]} />
        <meshStandardMaterial color="#1f2124" roughness={0.75} metalness={0.12} />
      </mesh>

      {/* Architectural section-cut edge caps (top & front cutaway borders) */}
      <mesh position={[0, height + 0.02, -0.025]}>
        <boxGeometry args={[width + 0.1, 0.04, 0.06]} />
        <meshStandardMaterial color="#1f2124" roughness={0.7} metalness={0.15} />
      </mesh>
      <mesh position={[-width / 2 - 0.025, height + 0.02, depth / 2]}>
        <boxGeometry args={[0.06, 0.04, depth + 0.06]} />
        <meshStandardMaterial color="#1f2124" roughness={0.7} metalness={0.15} />
      </mesh>
      <mesh position={[width / 2 + 0.025, height + 0.02, depth / 2]}>
        <boxGeometry args={[0.06, 0.04, depth + 0.06]} />
        <meshStandardMaterial color="#1f2124" roughness={0.7} metalness={0.15} />
      </mesh>
      <mesh position={[-width / 2 - 0.025, height / 2, depth]}>
        <boxGeometry args={[0.06, height + 0.08, 0.04]} />
        <meshStandardMaterial color="#1f2124" roughness={0.7} metalness={0.15} />
      </mesh>
      <mesh position={[width / 2 + 0.025, height / 2, depth]}>
        <boxGeometry args={[0.06, height + 0.08, 0.04]} />
        <meshStandardMaterial color="#1f2124" roughness={0.7} metalness={0.15} />
      </mesh>

      {/* Floor (z = 0..depth, centered at depth / 2) */}
      <TiledSurfaceMesh
        surfaceId="floor"
        size={surfaceSize('floor', [width, depth])}
        position={[0, 0, depth / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        openings={[]}
        lightmapTexture={lightmapTexture}
      />

      {/* Back Wall (z = 0) - omitted for parking so house entry is unobstructed */}
      {!layout.id.startsWith('parking') && (
        <TiledSurfaceMesh
          surfaceId="wall_back"
          size={surfaceSize('wall_back', [width, height])}
          position={[0, height / 2, 0]}
          rotation={[0, 0, 0]}
          openings={backOpenings}
          lightmapTexture={lightmapTexture}
        />
      )}

      {/* Left Wall (x = -width / 2) */}
      <TiledSurfaceMesh
        surfaceId="wall_left"
        size={surfaceSize('wall_left', [depth, height])}
        position={[-width / 2, height / 2, depth / 2]}
        rotation={[0, Math.PI / 2, 0]}
        openings={leftOpenings}
        lightmapTexture={lightmapTexture}
      />

      {/* Right Wall (x = +width / 2) */}
      <TiledSurfaceMesh
        surfaceId="wall_right"
        size={surfaceSize('wall_right', [depth, height])}
        position={[width / 2, height / 2, depth / 2]}
        rotation={[0, -Math.PI / 2, 0]}
        openings={rightOpenings}
        lightmapTexture={lightmapTexture}
      />
    </group>
  );
}
