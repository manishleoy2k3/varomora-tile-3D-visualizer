import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getGltfLoader } from '../../../three/gltfLoader';
import { loadTileImage, updateSurfaceTileTexture } from '../../../three/tileTextureEngine';
import { getPatternMeta, resolveSlotTileIds } from '../../../constants/tilePatterns';
import { useTileStore } from '../../../store/useTileStore';
import { getPolygonBounds } from '../geometry/roomGeometry';
import type { RoomGeometry } from '../types';

interface ParkingEnvironmentProps {
  roomGeometry: Pick<RoomGeometry, 'vertices' | 'wallSegments' | 'floorLevelM'>;
}

const TREE_MODEL_URL = '/library/parking/tree_small_02_1k.glb';
let cachedTreeScenePromise: Promise<THREE.Group> | null = null;

function loadTreeScene(): Promise<THREE.Group> {
  if (!cachedTreeScenePromise) {
    cachedTreeScenePromise = new Promise((resolve, reject) => {
      getGltfLoader().load(
        TREE_MODEL_URL,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          // Normalize tree height to ~4.8m and align base to y = 0
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const height = size.y > 0.001 ? size.y : 1;
          const normScale = 4.8 / height;
          root.scale.multiplyScalar(normScale);
          root.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(root);
          root.position.y -= scaledBox.min.y;
          resolve(root);
        },
        undefined,
        reject
      );
    });
  }
  return cachedTreeScenePromise;
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const [treeClone, setTreeClone] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadTreeScene()
      .then((scene) => {
        if (!cancelled) {
          setTreeClone(scene.clone(true));
        }
      })
      .catch(() => {
        // Ignore load failure
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!treeClone) return null;

  return <primitive object={treeClone} position={position} scale={scale} />;
}

function Shrub({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#4b6b2b" roughness={0.9} />
      </mesh>
      <mesh position={[0.28, 0.24, 0.18]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#587b33" roughness={0.9} />
      </mesh>
      <mesh position={[-0.24, 0.22, -0.14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color="#3f5c23" roughness={0.9} />
      </mesh>
    </group>
  );
}

function WroughtIronGate({
  position,
  width,
  height,
}: {
  position: [number, number, number];
  width: number;
  height: number;
}) {
  const halfW = width / 2;
  const picketCount = 12;
  const pickets = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i < picketCount; i++) {
      arr.push(-halfW + (width * i) / picketCount);
    }
    return arr;
  }, [halfW, width]);

  return (
    <group position={position}>
      {/* Left & Right stone/concrete gate pillars */}
      {[-halfW - 0.14, halfW + 0.14].map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          <mesh position={[0, height * 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, height * 1.12, 0.28]} />
            <meshStandardMaterial color="#c9c3b8" roughness={0.82} />
          </mesh>
          <mesh position={[0, height * 1.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.08, 0.34]} />
            <meshStandardMaterial color="#2c3036" roughness={0.6} metalness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Gate bottom, middle, and top horizontal rails */}
      {[0.12, height * 0.48, height * 0.92].map((ry, idx) => (
        <mesh key={idx} position={[0, ry, 0]} castShadow>
          <boxGeometry args={[width, 0.045, 0.045]} />
          <meshStandardMaterial color="#1f2328" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}

      {/* Center meeting stile */}
      <mesh position={[0, height * 0.5, 0]} castShadow>
        <boxGeometry args={[0.05, height * 0.96, 0.05]} />
        <meshStandardMaterial color="#1f2328" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Vertical iron pickets */}
      {pickets.map((px, idx) => (
        <mesh key={idx} position={[px, height * 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, height * 0.92, 6]} />
          <meshStandardMaterial color="#23272d" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

export function ParkingEnvironment({ roomGeometry }: ParkingEnvironmentProps) {
  const surfaceState = useTileStore((s) => s.surfaces.wall_back);
  const catalogue = useTileStore((s) => s.catalogue);
  const selectSurface = useTileStore((s) => s.selectSurface);
  const setCatalogueOpen = useTileStore((s) => s.setCatalogueOpen);
  const requestIdRef = useRef(0);

  const tile = useMemo(
    () => catalogue.find((t) => t.id === surfaceState.tileId),
    [catalogue, surfaceState.tileId]
  );

  const { canvas, texture, bumpCanvas, bumpTexture, buildingMaterial } = useMemo(() => {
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
      roughness: 0.45,
      metalness: 0.02,
      map: tex,
      bumpMap: bTex,
      bumpScale: 0.008,
    });

    return { canvas: c, texture: tex, bumpCanvas: bc, bumpTexture: bTex, buildingMaterial: mat };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
      bumpTexture.dispose();
      buildingMaterial.dispose();
    };
  }, [texture, bumpTexture, buildingMaterial]);

  useEffect(() => {
    const reqId = ++requestIdRef.current;
    const baseColorHex = tile?.baseColorHex ?? '#dfd8c8';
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
        buildingMaterial,
        {
          image: imgs[0] ?? null,
          baseColorHex,
          slots,
          sizeMm: surfaceState.sizeMm,
          grout: surfaceState.grout,
          pattern: surfaceState.pattern,
          finish,
          surfaceSizeM: [3.5, 3.5],
        },
        bumpCanvas,
        bumpTexture
      );
    });
  }, [
    tile,
    catalogue,
    surfaceState.tileId,
    surfaceState.slotTileIds,
    surfaceState.sizeMm,
    surfaceState.grout,
    surfaceState.pattern,
    canvas,
    texture,
    bumpCanvas,
    bumpTexture,
    buildingMaterial,
  ]);

  const handleBuildingClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    selectSurface('wall_back');
  };

  const handleBuildingDoubleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    selectSurface('wall_back');
    setCatalogueOpen(true);
  };
  const bounds = useMemo(
    () => getPolygonBounds(roomGeometry.vertices),
    [roomGeometry.vertices]
  );

  const cx = (bounds.minX + bounds.maxX) / 2;
  const wallH = roomGeometry.wallSegments[0]?.heightM ?? 1.35;
  const frontZ = bounds.maxZ + 3.2;
  const gateWidth = Math.min(3.2, bounds.width * 0.36);
  const gateCenterX = bounds.minX + bounds.width * 0.28;
  const gateLeftEdge = gateCenterX - gateWidth / 2 - 0.28;
  const gateRightEdge = gateCenterX + gateWidth / 2 + 0.28;
  const leftWallLen = Math.max(0.2, gateLeftEdge - bounds.minX);
  const rightWallLen = Math.max(0.2, bounds.maxX - gateRightEdge);

  const houseZ = bounds.minZ - 0.15;

  return (
    <group name="parking-exterior-environment" position={[0, roomGeometry.floorLevelM, 0]}>
      {/* Expansive green lawn */}
      <mesh position={[cx, -0.095, bounds.minZ + bounds.depth / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#4b6b2d" roughness={0.95} metalness={0} />
      </mesh>

      {/* Dark coping trim along left, right, and back boundary walls */}
      <mesh position={[bounds.minX, wallH + 0.025, (bounds.minZ + bounds.maxZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, bounds.depth + 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>
      <mesh position={[bounds.maxX, wallH + 0.025, (bounds.minZ + bounds.maxZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, bounds.depth + 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>
      {/* Paved walkway connecting parking area directly to the house entrance steps */}
      <mesh position={[cx, -0.004, (bounds.minZ + houseZ + 1.8) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, Math.max(1.0, bounds.minZ - (houseZ + 1.8))]} />
        <meshStandardMaterial color="#d8d3c8" roughness={0.85} />
      </mesh>

      {/* Front boundary wall segments flanking the wrought-iron gate */}
      <mesh position={[bounds.minX + leftWallLen / 2, wallH / 2, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[leftWallLen, wallH, 0.16]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[bounds.minX + leftWallLen / 2, wallH + 0.025, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[leftWallLen + 0.04, 0.05, 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      <mesh position={[gateRightEdge + rightWallLen / 2, wallH / 2, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[rightWallLen, wallH, 0.16]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[gateRightEdge + rightWallLen / 2, wallH + 0.025, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[rightWallLen + 0.04, 0.05, 0.2]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      {/* Wrought-iron double gate */}
      <WroughtIronGate
        position={[gateCenterX, 0, frontZ]}
        width={gateWidth}
        height={wallH * 0.92}
      />

      {/* Side compound wall extensions from parking area to front gate */}
      <mesh position={[bounds.minX, wallH / 2, (bounds.maxZ + frontZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.16, wallH, frontZ - bounds.maxZ]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[bounds.minX, wallH + 0.025, (bounds.maxZ + frontZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, frontZ - bounds.maxZ + 0.04]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>
      <mesh position={[bounds.maxX, wallH / 2, (bounds.maxZ + frontZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.16, wallH, frontZ - bounds.maxZ]} />
        <meshStandardMaterial color="#9aa0a6" roughness={0.85} />
      </mesh>
      <mesh position={[bounds.maxX, wallH + 0.025, (bounds.maxZ + frontZ) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.05, frontZ - bounds.maxZ + 0.04]} />
        <meshStandardMaterial color="#26292e" roughness={0.65} />
      </mesh>

      {/* Front driveway apron connecting parking area to the front gate */}
      <mesh position={[cx, -0.005, (bounds.maxZ + frontZ) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[bounds.width, frontZ - bounds.maxZ]} />
        <meshStandardMaterial color="#d2cec4" roughness={0.9} />
      </mesh>

      {/* Modern 2-Story House Facade behind the courtyard */}
      <group position={[cx, 0, houseZ]}>
        {/* Entrance steps leading up to porch */}
        {[0, 1, 2, 3, 4].map((step) => (
          <mesh
            key={step}
            position={[0, 0.1 + step * 0.18, 0.35 - step * 0.28]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.1, 0.18, 0.32]} />
            <meshStandardMaterial color="#7b8086" roughness={0.85} />
          </mesh>
        ))}

        {/* Wooden porch deck */}
        <mesh position={[0, 0.96, -1.2]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.12, 1.4]} />
          <meshStandardMaterial color="#8c5a32" roughness={0.72} />
        </mesh>

        {/* Porch canopy */}
        <mesh position={[0, 3.05, -1.0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.14, 1.5]} />
          <meshStandardMaterial color="#2c3036" roughness={0.55} />
        </mesh>

        {/* Main entry double door */}
        <mesh position={[0, 2.0, -1.78]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 2.0, 0.12]} />
          <meshStandardMaterial color="#422618" roughness={0.6} />
        </mesh>
        {/* Warm entry sconces */}
        {[-1.05, 1.05].map((sx, idx) => (
          <mesh key={idx} position={[sx, 2.1, -1.72]}>
            <boxGeometry args={[0.1, 0.32, 0.08]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive="#ffcf70"
              emissiveIntensity={1.4}
              roughness={0.3}
            />
          </mesh>
        ))}

        {/* Left 2-story wing */}
        <mesh
          position={[-2.55, 1.4, -3.2]}
          castShadow
          receiveShadow
          material={buildingMaterial}
          onClick={handleBuildingClick}
          onDoubleClick={handleBuildingDoubleClick}
        >
          <boxGeometry args={[3.4, 2.8, 3.8]} />
        </mesh>
        <mesh
          position={[-2.55, 4.1, -3.3]}
          castShadow
          receiveShadow
          material={buildingMaterial}
          onClick={handleBuildingClick}
          onDoubleClick={handleBuildingDoubleClick}
        >
          <boxGeometry args={[3.5, 2.6, 3.6]} />
        </mesh>
        {/* Left wing windows */}
        <mesh position={[-2.55, 4.1, -1.48]}>
          <boxGeometry args={[1.6, 1.35, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>
        <mesh position={[-2.55, 1.5, -1.28]}>
          <boxGeometry args={[1.4, 1.1, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>
        {/* Left wing roof slab */}
        <mesh position={[-2.55, 5.48, -3.3]} castShadow receiveShadow>
          <boxGeometry args={[3.7, 0.18, 3.8]} />
          <meshStandardMaterial color="#6e7378" roughness={0.8} />
        </mesh>

        {/* Center upper volume */}
        <mesh
          position={[0, 3.9, -3.4]}
          castShadow
          receiveShadow
          material={buildingMaterial}
          onClick={handleBuildingClick}
          onDoubleClick={handleBuildingDoubleClick}
        >
          <boxGeometry args={[2.6, 2.5, 3.4]} />
        </mesh>
        <mesh position={[0, 4.0, -1.68]}>
          <boxGeometry args={[1.25, 0.9, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Right 2.5-story architectural tower */}
        <mesh
          position={[2.45, 3.25, -3.0]}
          castShadow
          receiveShadow
          material={buildingMaterial}
          onClick={handleBuildingClick}
          onDoubleClick={handleBuildingDoubleClick}
        >
          <boxGeometry args={[2.5, 6.5, 3.8]} />
        </mesh>
        {/* Tower roof cap */}
        <mesh position={[2.45, 6.58, -3.0]} castShadow receiveShadow>
          <boxGeometry args={[2.65, 0.18, 3.95]} />
          <meshStandardMaterial color="#6e7378" roughness={0.8} />
        </mesh>
        {/* Tall vertical slit window on tower */}
        <mesh position={[2.75, 4.1, -1.08]}>
          <boxGeometry args={[0.55, 3.6, 0.08]} />
          <meshStandardMaterial color="#142224" roughness={0.18} metalness={0.7} />
        </mesh>
        {/* Vertical dark louver fins */}
        {[3.2, 3.35, 3.5].map((fx, idx) => (
          <mesh key={idx} position={[fx, 4.1, -1.06]} castShadow>
            <boxGeometry args={[0.05, 3.6, 0.1]} />
            <meshStandardMaterial color="#2b241d" roughness={0.6} />
          </mesh>
        ))}
        {/* Smaller square window on tower */}
        <mesh position={[1.85, 3.6, -1.08]}>
          <boxGeometry args={[0.75, 0.75, 0.08]} />
          <meshStandardMaterial color="#182026" roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Shrubs along house base */}
        <Shrub position={[-1.4, 0, -0.3]} scale={0.9} />
        <Shrub position={[1.4, 0, -0.3]} scale={0.95} />
        <Shrub position={[2.6, 0, -0.4]} scale={1.1} />
      </group>

      {/* Surrounding trees framing the property */}
      <Tree position={[bounds.minX - 2.6, -0.09, bounds.minZ - 1.5]} scale={1.15} />
      <Tree position={[bounds.minX - 3.2, -0.09, bounds.maxZ - 2.0]} scale={0.95} />
      <Tree position={[bounds.maxX + 2.8, -0.09, bounds.minZ - 0.8]} scale={1.2} />
      <Tree position={[bounds.maxX + 3.4, -0.09, bounds.maxZ - 1.5]} scale={1.0} />
      <Tree position={[cx - 4.5, -0.09, bounds.minZ - 8.5]} scale={1.3} />
      <Tree position={[cx + 4.8, -0.09, bounds.minZ - 9.0]} scale={1.25} />
    </group>
  );
}
