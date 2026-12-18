import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useTileStore } from '../store/useTileStore';
import type { RoomLayout } from '../types/room';
import { BathroomFixtures } from './BathroomFixtures';
import { RoomShell } from './RoomShell';
import { ParkingEnvironment } from '../features/custom-spaces/three/ParkingEnvironment';

function RoomLightingEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();

    // Add high-contrast studio light strips so glossy tiles & chrome catch crisp reflections
    const stripGeo = new THREE.PlaneGeometry(3.2, 0.55);
    const warmStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 4.2, 3.8) });
    const coolStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.9, 4.4) });

    const topStrip1 = new THREE.Mesh(stripGeo, warmStripMat);
    topStrip1.position.set(0, 4.2, -1.5);
    topStrip1.rotation.x = Math.PI / 2;

    const topStrip2 = new THREE.Mesh(stripGeo, coolStripMat);
    topStrip2.position.set(2.4, 3.2, 2.5);
    topStrip2.rotation.y = -Math.PI / 3;

    const sideWindow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.8), coolStripMat);
    sideWindow.position.set(-4.2, 1.8, 1.2);
    sideWindow.rotation.y = Math.PI / 2;

    envScene.add(topStrip1, topStrip2, sideWindow);

    const envRT = pmrem.fromScene(envScene, 0.025);

    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.1;

    return () => {
      scene.environment = null;
      stripGeo.dispose();
      warmStripMat.dispose();
      coolStripMat.dispose();
      envRT.dispose();
      envScene.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function CameraSync({
  layout,
  controlsRef,
}: {
  layout: RoomLayout;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...layout.camera.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...layout.camera.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...layout.camera.target);
    }
  }, [layout.id, layout.camera, camera, controlsRef]);

  return null;
}

function CameraFlythrough({
  controlsRef,
  cameraPosition,
  defaultTarget,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  cameraPosition: [number, number, number];
  defaultTarget: [number, number, number];
}) {
  const isPlayingVideo = useTileStore((s) => s.isPlayingVideo);
  const progressRef = useRef(0);
  const { camera } = useThree();

  const curve = useMemo(() => {
    const start = new THREE.Vector3(...cameraPosition);
    const target = new THREE.Vector3(...defaultTarget);
    const offset = start.clone().sub(target);
    const r = Math.hypot(offset.x, offset.z);
    const h = start.y;
    const pts = [
      start.clone(),
      new THREE.Vector3(target.x + r * 0.15, h * 0.9, target.z + r * 0.78),
      new THREE.Vector3(target.x - r * 0.52, h * 0.88, target.z + r * 0.68),
      new THREE.Vector3(target.x + r * 0.28, h * 0.82, target.z + r * 0.62),
      start.clone(),
    ];
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  }, [cameraPosition, defaultTarget]);

  useEffect(() => {
    if (!isPlayingVideo) {
      progressRef.current = 0;
    }
  }, [isPlayingVideo]);

  useFrame((_, delta) => {
    if (!isPlayingVideo) return;
    progressRef.current = (progressRef.current + delta * 0.07) % 1;
    const pos = curve.getPointAt(progressRef.current);
    camera.position.copy(pos);

    if (controlsRef.current) {
      controlsRef.current.target.set(defaultTarget[0], defaultTarget[1], defaultTarget[2]);
      controlsRef.current.update();
    } else {
      camera.lookAt(...defaultTarget);
    }
  });

  return null;
}

export interface CapturedShot {
  id: string;
  url: string;
  label: string;
}

export interface RoomViewerCanvasHandle {
  captureShots: () => CapturedShot[];
}

function ShotCaptureBridge({
  captureRef,
  layout,
  controlsRef,
}: {
  captureRef: React.MutableRefObject<(() => CapturedShot[]) | null>;
  layout: RoomLayout;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    captureRef.current = () => {
      const savedPos = camera.position.clone();
      const savedTarget = controlsRef.current
        ? controlsRef.current.target.clone()
        : new THREE.Vector3(...layout.camera.target);

      const basePos = new THREE.Vector3(...layout.camera.position);
      const target = new THREE.Vector3(...layout.camera.target);
      const offset = basePos.clone().sub(target);
      const radius = Math.hypot(offset.x, offset.z);
      const baseAngle = Math.atan2(offset.x, offset.z);

      const presets: { label: string; angleDelta: number; heightScale: number; radiusScale: number }[] = [
        { label: 'Main View', angleDelta: 0, heightScale: 1, radiusScale: 1 },
        { label: 'Left Angle', angleDelta: -0.38, heightScale: 0.95, radiusScale: 0.92 },
        { label: 'Right Angle', angleDelta: 0.38, heightScale: 0.92, radiusScale: 0.92 },
      ];

      const shots: CapturedShot[] = [];
      const now = Date.now();

      for (let i = 0; i < presets.length; i++) {
        const preset = presets[i];
        const angle = baseAngle + preset.angleDelta;
        const r = radius * preset.radiusScale;
        const nextPos = new THREE.Vector3(
          target.x + Math.sin(angle) * r,
          basePos.y * preset.heightScale,
          target.z + Math.cos(angle) * r
        );

        camera.position.copy(nextPos);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        gl.render(scene, camera);

        try {
          const url = gl.domElement.toDataURL('image/png');
          shots.push({
            id: `${now}-${i}`,
            url,
            label: preset.label,
          });
        } catch {
          // Ignore canvas capture errors
        }
      }

      camera.position.copy(savedPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(savedTarget);
        controlsRef.current.update();
      } else {
        camera.lookAt(savedTarget);
      }
      camera.updateMatrixWorld();
      gl.render(scene, camera);

      return shots;
    };

    return () => {
      captureRef.current = null;
    };
  }, [captureRef, gl, scene, camera, layout.camera, controlsRef]);

  return null;
}

interface RoomViewerCanvasProps {
  layout: RoomLayout;
  isViewing360?: boolean;
}

const RoomViewerCanvas = forwardRef<RoomViewerCanvasHandle, RoomViewerCanvasProps>(
  function RoomViewerCanvas({ layout, isViewing360 = false }, ref) {
  const [loadedAssets, setLoadedAssets] = useState(0);
  const [lightmapStatus, setLightmapStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    layout.lightmap ? 'loading' : 'idle'
  );
  const [lightmapPct, setLightmapPct] = useState(layout.lightmap ? 0 : 100);
  const totalAssets = layout.fixtures.length;
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const captureRef = useRef<(() => CapturedShot[]) | null>(null);
  const isPlayingVideo = useTileStore((s) => s.isPlayingVideo);

  useImperativeHandle(ref, () => ({
    captureShots: () => (captureRef.current ? captureRef.current() : []),
  }));
  const setPlayingVideo = useTileStore((s) => s.setPlayingVideo);
  const catalogueOpen = useTileStore((s) => s.catalogueOpen);

  useEffect(() => {
    setLoadedAssets(0);
    setLightmapStatus(layout.lightmap ? 'loading' : 'idle');
    setLightmapPct(layout.lightmap ? 0 : 100);
  }, [layout.id, layout.lightmap]);

  const handleProgress = useCallback((loaded: number) => {
    setLoadedAssets(loaded);
  }, []);

  const handleLightmapProgress = useCallback((status: 'idle' | 'loading' | 'ready' | 'error', pct: number) => {
    setLightmapStatus(status);
    setLightmapPct(pct);
  }, []);

  const assetsPct =
    totalAssets > 0 ? Math.min(100, Math.round((loadedAssets / totalAssets) * 100)) : 100;
  const isLoadingLightmap = Boolean(layout.lightmap) && lightmapStatus === 'loading';
  const isStillLoading = loadedAssets < totalAssets || isLoadingLightmap;
  const progressPct = layout.lightmap
    ? Math.round(assetsPct * 0.65 + lightmapPct * 0.35)
    : assetsPct;

  const isMobile =
    typeof window !== 'undefined' &&
    (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768);

  return (
    <div
      className="relative h-full w-full bg-transparent"
      data-testid="room-viewer-canvas"
      onPointerDown={() => {
        if (isPlayingVideo) setPlayingVideo(false);
      }}
    >
      <Canvas
        frameloop={catalogueOpen ? 'never' : 'always'}
        shadows="soft"
        dpr={isMobile ? [1, 1.25] : [1, 2]}
        camera={{
          position: layout.camera.position,
          fov: layout.camera.fov,
          near: 0.05,
          far: 60,
        }}
        gl={{
          alpha: true,
          antialias: !isMobile,
          powerPreference: 'default',
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <RoomLightingEnvironment />

        <hemisphereLight args={['#f5f7fa', '#d4cec4', layout.lightmap ? 0.24 : 0.45]} />
        <directionalLight
          color="#fff4e6"
          position={[-3.0, 5.2, 5.5]}
          intensity={layout.lightmap ? 1.15 : 1.5}
          castShadow
          shadow-mapSize-width={isMobile ? 1024 : 2048}
          shadow-mapSize-height={isMobile ? 1024 : 2048}
          shadow-camera-near={0.5}
          shadow-camera-far={18}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-bias={-0.0006}
        />
        <directionalLight color="#e8f0ff" position={[3.8, 3.2, 4.2]} intensity={layout.lightmap ? 0.28 : 0.42} />
        <pointLight color="#ffd9a8" position={[-0.45, 1.9, 1.0]} intensity={5.5} distance={6} decay={2} />
        <pointLight color="#ffe2bd" position={[0.4, 2.3, 2.2]} intensity={4.0} distance={6} decay={2} />

        <RoomShell layout={layout} onLightmapProgress={handleLightmapProgress} />
        {layout.id.startsWith('parking') && (
          <ParkingEnvironment
            roomGeometry={{
              vertices: [
                { id: 'v0', x: -layout.dimensions.width / 2, z: 0 },
                { id: 'v1', x: layout.dimensions.width / 2, z: 0 },
                { id: 'v2', x: layout.dimensions.width / 2, z: layout.dimensions.depth },
                { id: 'v3', x: -layout.dimensions.width / 2, z: layout.dimensions.depth },
              ],
              wallSegments: [
                {
                  id: 'wall_back',
                  startVertexId: 'v0',
                  endVertexId: 'v1',
                  heightM: layout.dimensions.height,
                  thicknessM: 0.16,
                  label: 'Back Wall',
                },
              ],
              floorLevelM: 0,
            }}
          />
        )}
        <BathroomFixtures key={layout.id} fixtures={layout.fixtures} onProgress={handleProgress} />
        <CameraSync layout={layout} controlsRef={controlsRef} />
        <CameraFlythrough
          controlsRef={controlsRef}
          cameraPosition={layout.camera.position}
          defaultTarget={layout.camera.target}
        />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          autoRotate={isViewing360 && !isPlayingVideo}
          autoRotateSpeed={2.5}
          target={layout.camera.target}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={layout.id.startsWith('parking') ? 38 : 12}
          maxPolarAngle={Math.PI * 0.49}
        />
        <ShotCaptureBridge captureRef={captureRef} layout={layout} controlsRef={controlsRef} />
      </Canvas>

      {isStillLoading && (
        <div
          className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-full border border-border bg-surface-elevated/95 px-4 py-2 text-xs font-medium text-ink shadow-sm backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
            <span>
              {isLoadingLightmap && loadedAssets >= totalAssets
                ? `Downloading 8K baked lighting… ${lightmapPct}%`
                : `Loading 3D space… ${progressPct}%`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
});

export default RoomViewerCanvas;
