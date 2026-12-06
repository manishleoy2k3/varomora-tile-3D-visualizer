import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useTileStore } from '../store/useTileStore';
import type { RoomLayout } from '../types/room';
import type { SurfaceId } from '../types/tile';
import { loadTileImage, updateSurfaceTileTexture } from './tileTextureEngine';

interface TiledSurfaceMeshProps {
  surfaceId: SurfaceId;
  size: [number, number];
  position: [number, number, number];
  rotation: [number, number, number];
  lightmapTexture: THREE.Texture | null;
}

function TiledSurfaceMesh({
  surfaceId,
  size,
  position,
  rotation,
  lightmapTexture,
}: TiledSurfaceMeshProps) {
  const surfaceState = useTileStore((s) => s.surfaces[surfaceId]);
  const catalogue = useTileStore((s) => s.catalogue);
  const selectedSurface = useTileStore((s) => s.selectedSurface);
  const selectSurface = useTileStore((s) => s.selectSurface);

  const tile = useMemo(
    () => catalogue.find((t) => t.id === surfaceState.tileId),
    [catalogue, surfaceState.tileId]
  );

  // Persistent canvas, texture, and MeshPhysicalMaterial (clearcoat glaze for glossy tiles)
  const { canvas, texture, material } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.1,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.55,
      map: tex,
    });
    return { canvas: c, texture: tex, material: mat };
  }, []);

  // Geometry with second UV channel (uv1) reserved for baked lightmaps
  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(size[0], size[1]);
    const uvAttr = geom.attributes.uv;
    if (uvAttr) {
      geom.setAttribute('uv1', uvAttr.clone());
    }
    return geom;
  }, [size]);

  const requestIdRef = useRef(0);

  useEffect(() => {
    material.lightMap = lightmapTexture;
    material.lightMapIntensity = lightmapTexture ? 1.0 : 0;
    material.needsUpdate = true;
  }, [lightmapTexture, material]);

  useEffect(() => {
    const reqId = ++requestIdRef.current;
    const albedoUrl = tile?.albedoUrl;
    const baseColorHex = tile?.baseColorHex ?? '#e7e5e4';
    const finish = tile?.finish ?? 'matt';

    const applyWithImage = (img: HTMLImageElement | null) => {
      if (reqId !== requestIdRef.current) return;
      updateSurfaceTileTexture(canvas, texture, material, {
        image: img,
        baseColorHex,
        sizeMm: surfaceState.sizeMm,
        grout: surfaceState.grout,
        pattern: surfaceState.pattern,
        surfaceSizeM: size,
        finish,
      });
    };

    if (!albedoUrl) {
      applyWithImage(null);
      return;
    }

    loadTileImage(albedoUrl)
      .then((img) => applyWithImage(img))
      .catch(() => applyWithImage(null));
  }, [
    canvas,
    texture,
    material,
    tile,
    surfaceState.sizeMm,
    surfaceState.grout,
    surfaceState.pattern,
    size,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
      material.dispose();
    };
  }, [geometry, texture, material]);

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
    </mesh>
  );
}

interface RoomShellProps {
  layout: RoomLayout;
}

export function RoomShell({ layout }: RoomShellProps) {
  const { width, depth, height } = layout.dimensions;
  const lightmapUrl = layout.lightmap;
  const lightmapRef = useRef<THREE.Texture | null>(null);

  const lightmapTexture = useMemo(() => {
    if (!lightmapUrl) return null;
    const tex = new THREE.TextureLoader().load(lightmapUrl);
    tex.channel = 1;
    tex.flipY = false;
    lightmapRef.current = tex;
    return tex;
  }, [lightmapUrl]);

  useEffect(() => {
    return () => {
      lightmapRef.current?.dispose();
      lightmapRef.current = null;
    };
  }, [lightmapTexture]);

  const surfaceSize = (id: SurfaceId, fallback: [number, number]): [number, number] =>
    layout.surfaces.find((s) => s.id === id)?.size ?? fallback;

  return (
    <group name="room-shell">
      {/* Floor (z = 0..depth, centered at depth / 2) */}
      <TiledSurfaceMesh
        surfaceId="floor"
        size={surfaceSize('floor', [width, depth])}
        position={[0, 0, depth / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        lightmapTexture={lightmapTexture}
      />

      {/* Back Wall (z = 0) */}
      <TiledSurfaceMesh
        surfaceId="wall_back"
        size={surfaceSize('wall_back', [width, height])}
        position={[0, height / 2, 0]}
        rotation={[0, 0, 0]}
        lightmapTexture={lightmapTexture}
      />

      {/* Left Wall (x = -width / 2) */}
      <TiledSurfaceMesh
        surfaceId="wall_left"
        size={surfaceSize('wall_left', [depth, height])}
        position={[-width / 2, height / 2, depth / 2]}
        rotation={[0, Math.PI / 2, 0]}
        lightmapTexture={lightmapTexture}
      />

      {/* Right Wall (x = +width / 2) */}
      <TiledSurfaceMesh
        surfaceId="wall_right"
        size={surfaceSize('wall_right', [depth, height])}
        position={[width / 2, height / 2, depth / 2]}
        rotation={[0, -Math.PI / 2, 0]}
        lightmapTexture={lightmapTexture}
      />
    </group>
  );
}
