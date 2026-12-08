import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { ArrowDown, ArrowUp, Copy, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { TileSpec } from '../../../types/tile';
import { LIGHTING_PRESETS } from '../constants/spaces';
import {
  getPolygonBounds,
  getPolygonCentroid,
  isPointInsidePolygon,
} from '../geometry/roomGeometry';
import type {
  CameraPresetId,
  CustomSpaceProject,
  LibraryAsset,
  LightingPresetId,
} from '../types';
import { CustomAssetsLayer } from './CustomAssetsLayer';
import { CustomRoomShell } from './CustomRoomShell';
import { ParkingEnvironment } from './ParkingEnvironment';

export interface CustomSpaceCanvasHandle {
  captureSnapshot: (width?: number, height?: number) => Promise<string | null>;
  recordWalkthroughVideo: (durationMs?: number) => Promise<Blob | null>;
  resetCamera: () => void;
}

function CustomLightingEnvironment({
  lightingId,
}: {
  lightingId: LightingPresetId;
}) {
  const { gl, scene } = useThree();
  const preset = useMemo(
    () => LIGHTING_PRESETS.find((l) => l.id === lightingId) ?? LIGHTING_PRESETS[0],
    [lightingId]
  );

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const stripGeo = new THREE.PlaneGeometry(3.2, 0.55);
    const warmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.9, 3.5) });
    const coolMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.8, 4.3) });

    const s1 = new THREE.Mesh(stripGeo, warmMat);
    s1.position.set(0, 4.2, -1.5);
    s1.rotation.x = Math.PI / 2;

    const s2 = new THREE.Mesh(stripGeo, coolMat);
    s2.position.set(2.4, 3.2, 2.5);
    s2.rotation.y = -Math.PI / 3;

    envScene.add(s1, s2);
    const envRT = pmrem.fromScene(envScene, 0.025);

    scene.environment = envRT.texture;
    scene.environmentIntensity = preset.envIntensity;
    gl.toneMappingExposure = preset.exposure;

    return () => {
      scene.environment = null;
      stripGeo.dispose();
      warmMat.dispose();
      coolMat.dispose();
      envRT.dispose();
      envScene.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, preset]);

  return (
    <>
      <color attach="background" args={[preset.bgHex]} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <directionalLight
        color={preset.sunColor}
        position={preset.sunPosition}
        intensity={preset.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0006}
      />
      <directionalLight
        color={preset.fillColor}
        position={[3.8, 3.2, 4.2]}
        intensity={preset.fillIntensity}
      />
      <pointLight
        color={preset.pointColor}
        position={[0, 2.4, 0]}
        intensity={preset.pointIntensity}
        distance={10}
        decay={2}
      />
    </>
  );
}

function CameraController({
  project,
  cameraPreset,
  isRecordingWalkthrough,
  joystickVec,
  controlsRef,
  resetSignal,
}: {
  project: CustomSpaceProject;
  cameraPreset: CameraPresetId;
  isRecordingWalkthrough: boolean;
  joystickVec: { x: number; y: number };
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetSignal: number;
}) {
  const { camera, gl } = useThree();
  const keysRef = useRef<Record<string, boolean>>({});
  const yawPitchRef = useRef({ yaw: 0, pitch: -0.05 });
  const dragLookRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const walkthroughProgressRef = useRef(0);

  const bounds = useMemo(
    () => getPolygonBounds(project.roomGeometry.vertices),
    [project.roomGeometry.vertices]
  );
  const centroid = useMemo(
    () => getPolygonCentroid(project.roomGeometry.vertices),
    [project.roomGeometry.vertices]
  );
  const maxSpan = Math.max(bounds.width, bounds.depth, project.roomGeometry.heightM);

  // Snap camera to preset when preset or resetSignal changes
  useEffect(() => {
    const h = project.roomGeometry.heightM;
    const cx = centroid.x;
    const cz = centroid.z;
    const dist = Math.max(3.2, maxSpan * 1.25);

    let pos: [number, number, number] = [cx, h * 0.95, cz + dist];
    let target: [number, number, number] = [cx, h * 0.38, cz];

    switch (cameraPreset) {
      case 'front':
        pos = [cx, h * 0.65, cz + dist];
        break;
      case 'back':
        pos = [cx, h * 0.65, cz - dist];
        break;
      case 'left':
        pos = [cx - dist, h * 0.65, cz];
        break;
      case 'right':
        pos = [cx + dist, h * 0.65, cz];
        break;
      case 'top':
        pos = [cx, Math.max(5, maxSpan * 1.5), cz + 0.01];
        target = [cx, 0, cz];
        break;
      case 'isometric':
        pos = [cx + dist * 0.72, h * 1.25, cz + dist * 0.72];
        break;
      case 'walkthrough':
        pos = [cx, project.camera.walkthroughHeightM || 1.62, cz + bounds.depth * 0.25];
        yawPitchRef.current = { yaw: 0, pitch: -0.03 };
        break;
      case 'orbit':
      case '360':
      default:
        pos = [cx + dist * 0.25, h * 0.95, cz + dist * 0.95];
        break;
    }

    camera.position.set(...pos);
    if (cameraPreset === 'walkthrough') {
      const lookDir = new THREE.Vector3(0, -0.03, -1).normalize();
      camera.lookAt(
        camera.position.x + lookDir.x,
        camera.position.y + lookDir.y,
        camera.position.z + lookDir.z
      );
    } else if (controlsRef.current) {
      controlsRef.current.target.set(...target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...target);
    }
  }, [
    cameraPreset,
    resetSignal,
    centroid.x,
    centroid.z,
    bounds.depth,
    maxSpan,
    project.roomGeometry.heightM,
    project.camera.walkthroughHeightM,
    camera,
    controlsRef,
  ]);

  // Keyboard + pointer look listeners in walkthrough mode
  useEffect(() => {
    if (cameraPreset !== 'walkthrough') return;

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragLookRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragLookRef.current.active) return;
      const dx = e.clientX - dragLookRef.current.lastX;
      const dy = e.clientY - dragLookRef.current.lastY;
      dragLookRef.current.lastX = e.clientX;
      dragLookRef.current.lastY = e.clientY;
      yawPitchRef.current.yaw -= dx * 0.0045;
      yawPitchRef.current.pitch = Math.max(
        -1.2,
        Math.min(1.2, yawPitchRef.current.pitch - dy * 0.0045)
      );
    };
    const onPointerUp = () => {
      dragLookRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [cameraPreset, gl]);

  const walkthroughCurve = useMemo(() => {
    const h = project.roomGeometry.heightM;
    const r = Math.max(1.5, maxSpan * 0.65);
    const pts = [
      new THREE.Vector3(centroid.x, h * 0.72, centroid.z + r * 0.95),
      new THREE.Vector3(centroid.x + r * 0.65, h * 0.68, centroid.z + r * 0.5),
      new THREE.Vector3(centroid.x, h * 0.62, centroid.z + r * 0.15),
      new THREE.Vector3(centroid.x - r * 0.6, h * 0.72, centroid.z + r * 0.55),
      new THREE.Vector3(centroid.x, h * 0.72, centroid.z + r * 0.95),
    ];
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  }, [centroid.x, centroid.z, maxSpan, project.roomGeometry.heightM]);

  useFrame((_, delta) => {
    if (isRecordingWalkthrough) {
      walkthroughProgressRef.current = (walkthroughProgressRef.current + delta * 0.1) % 1;
      const pt = walkthroughCurve.getPointAt(walkthroughProgressRef.current);
      camera.position.copy(pt);
      if (controlsRef.current) {
        controlsRef.current.target.set(centroid.x, project.roomGeometry.heightM * 0.38, centroid.z);
        controlsRef.current.update();
      }
      return;
    }

    if (cameraPreset === '360' && controlsRef.current) {
      const offset = camera.position.clone().sub(controlsRef.current.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), delta * 0.38);
      camera.position.copy(controlsRef.current.target).add(offset);
      controlsRef.current.update();
      return;
    }

    if (cameraPreset === 'walkthrough') {
      const { yaw, pitch } = yawPitchRef.current;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

      let moveF = joystickVec.y;
      let moveR = joystickVec.x;
      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) moveF += 1;
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) moveF -= 1;
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) moveR += 1;
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) moveR -= 1;

      if (moveF !== 0 || moveR !== 0) {
        const speed = 2.6 * delta;
        const nextX =
          camera.position.x + (forward.x * moveF + right.x * moveR) * speed;
        const nextZ =
          camera.position.z + (forward.z * moveF + right.z * moveR) * speed;

        if (isPointInsidePolygon(nextX, nextZ, project.roomGeometry.vertices, 0.35)) {
          camera.position.x = nextX;
          camera.position.z = nextZ;
        }
      }

      const lookTarget = new THREE.Vector3(
        camera.position.x - Math.sin(yaw) * Math.cos(pitch),
        camera.position.y + Math.sin(pitch),
        camera.position.z - Math.cos(yaw) * Math.cos(pitch)
      );
      camera.lookAt(lookTarget);
    }
  });

  return null;
}

interface CustomSpaceCanvasProps {
  project: CustomSpaceProject;
  catalogue: TileSpec[];
  selectedSurfaceId: string | null;
  selectedAssetInstanceId: string | null;
  onSelectSurface: (surfaceId: string) => void;
  onEditSurface?: (surfaceId: string) => void;
  onSelectAsset: (instanceId: string) => void;
  onDropAsset?: (asset: LibraryAsset, position: [number, number, number]) => void;
  onMoveAsset?: (instanceId: string, position: [number, number, number]) => void;
  onRotateAsset?: (instanceId: string, rotationY: number) => void;
  onDuplicateAsset?: (instanceId: string) => void;
  onDeleteAsset?: (instanceId: string) => void;
  showCeiling?: boolean;
  showSurfaceBadges?: boolean;
}

export const CustomSpaceCanvas = forwardRef<CustomSpaceCanvasHandle, CustomSpaceCanvasProps>(
  function CustomSpaceCanvas(
    {
      project,
      catalogue,
      selectedSurfaceId,
      selectedAssetInstanceId,
      onSelectSurface,
      onEditSurface,
      onSelectAsset,
      onDropAsset,
      onMoveAsset,
      onRotateAsset,
      onDuplicateAsset,
      onDeleteAsset,
      showCeiling = false,
      showSurfaceBadges = false,
    },
    ref
  ) {
    const controlsRef = useRef<OrbitControlsImpl | null>(null);
    const glRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.Camera | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [isDragOver, setIsDragOver] = useState(false);
    const [isDraggingAsset, setIsDraggingAsset] = useState(false);
    const [resetSignal, setResetSignal] = useState(0);
    const [isRecording, setIsRecording] = useState(false);
    const [joystickVec, setJoystickVec] = useState({ x: 0, y: 0 });
    const joyRef = useRef<HTMLDivElement | null>(null);
    const joyActiveRef = useRef(false);

    useImperativeHandle(ref, () => ({
      captureSnapshot: async (targetW = 1920, targetH = 1080) => {
        const gl = glRef.current;
        const scene = sceneRef.current;
        const cam = cameraRef.current;
        if (!gl || !scene || !cam) return null;

        const prevSize = new THREE.Vector2();
        gl.getSize(prevSize);
        const prevPR = gl.getPixelRatio();

        try {
          gl.setPixelRatio(1);
          gl.setSize(targetW, targetH, false);
          if (cam instanceof THREE.PerspectiveCamera) {
            cam.aspect = targetW / targetH;
            cam.updateProjectionMatrix();
          }
          gl.render(scene, cam);
          return gl.domElement.toDataURL('image/png');
        } finally {
          gl.setPixelRatio(prevPR);
          gl.setSize(prevSize.x, prevSize.y, false);
          if (cam instanceof THREE.PerspectiveCamera) {
            cam.aspect = prevSize.x / Math.max(1, prevSize.y);
            cam.updateProjectionMatrix();
          }
          gl.render(scene, cam);
        }
      },

      recordWalkthroughVideo: async (durationMs = 6000) => {
        const gl = glRef.current;
        if (!gl || typeof gl.domElement.captureStream !== 'function') return null;
        if (typeof MediaRecorder === 'undefined') return null;

        setIsRecording(true);
        const stream = gl.domElement.captureStream(30);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks: BlobPart[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        return new Promise<Blob | null>((resolve) => {
          recorder.onstop = () => {
            setIsRecording(false);
            resolve(new Blob(chunks, { type: mimeType }));
          };
          recorder.start();
          setTimeout(() => {
            if (recorder.state !== 'inactive') {
              recorder.stop();
            }
          }, durationMs);
        });
      },

      resetCamera: () => {
        setResetSignal((n) => n + 1);
      },
    }));

    const isWalkthrough = project.camera.preset === 'walkthrough';

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      if (!onDropAsset || !e.dataTransfer.types.includes('application/varmora-asset')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragOver) setIsDragOver(true);
    };

    const handleDragLeave = () => {
      if (isDragOver) setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      setIsDragOver(false);
      if (!onDropAsset) return;
      const raw = e.dataTransfer.getData('application/varmora-asset');
      if (!raw) return;
      e.preventDefault();

      try {
        const asset = JSON.parse(raw) as LibraryAsset;
        const container = containerRef.current;
        const camera = cameraRef.current;
        if (!container || !camera) {
          onDropAsset(asset, [0, 0, 0]);
          return;
        }
        const rect = container.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

        const targetY =
          asset.anchor === 'counter' ? 0.85 : asset.anchor === 'wall' ? 1.2 : 0;
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -targetY);
        const hit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(plane, hit)) {
          onDropAsset(asset, [hit.x, targetY, hit.z]);
        } else {
          onDropAsset(asset, [0, targetY, 0]);
        }
      } catch {
        // Ignore malformed drop payload
      }
    };

    return (
      <div
        ref={containerRef}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative h-full w-full overflow-hidden bg-[#dfe3e8] ${
          isDragOver ? 'ring-2 ring-inset ring-brand' : ''
        }`}
        data-testid="custom-space-canvas"
      >
        <Canvas
          shadows="soft"
          dpr={
            typeof window !== 'undefined' &&
            (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768)
              ? [1, 1.25]
              : [1, 2]
          }
          camera={{
            position: project.camera.position,
            fov: project.camera.fov,
            near: 0.05,
            far: project.spaceType === 'parking' ? 150 : 80,
          }}
          gl={{
            antialias: !(
              typeof window !== 'undefined' &&
              (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768)
            ),
            preserveDrawingBuffer: !(
              typeof window !== 'undefined' &&
              (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768)
            ),
            powerPreference: 'default',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl, scene, camera }) => {
            glRef.current = gl;
            sceneRef.current = scene;
            cameraRef.current = camera;
          }}
        >
          <CustomLightingEnvironment lightingId={project.lighting} />

          <CustomRoomShell
            roomGeometry={project.roomGeometry}
            surfaces={project.surfaces}
            tileAssignments={project.tileAssignments}
            catalogue={catalogue}
            selectedSurfaceId={selectedSurfaceId}
            onSelectSurface={onSelectSurface}
            onEditSurface={onEditSurface}
            showCeiling={showCeiling || isWalkthrough}
            showSurfaceBadges={showSurfaceBadges && !isWalkthrough}
          />

          {project.spaceType === 'parking' && (
            <ParkingEnvironment roomGeometry={project.roomGeometry} />
          )}

          <CustomAssetsLayer
            assets={project.assets}
            selectedAssetInstanceId={selectedAssetInstanceId}
            onSelectAsset={onSelectAsset}
            onMoveAsset={onMoveAsset}
            onRotateAsset={onRotateAsset}
            onDragAssetChange={setIsDraggingAsset}
          />

          <CameraController
            project={project}
            cameraPreset={project.camera.preset}
            isRecordingWalkthrough={isRecording}
            joystickVec={joystickVec}
            controlsRef={controlsRef}
            resetSignal={resetSignal}
          />

          {!isWalkthrough && (
            <OrbitControls
              ref={controlsRef}
              makeDefault
              enabled={!isDraggingAsset}
              enableDamping
              dampingFactor={0.08}
              minDistance={0.9}
              maxDistance={project.spaceType === 'parking' ? 38 : 28}
              maxPolarAngle={Math.PI * 0.495}
            />
          )}
        </Canvas>

        {/* First-person walkthrough HUD + Touch Joystick */}
        {isWalkthrough && (
          <>
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/65 px-3 py-1.5 text-[11px] text-white backdrop-blur">
              Walkthrough Mode: Drag to look • WASD / Arrow keys or Joystick to walk
            </div>

            <div
              ref={joyRef}
              className="absolute bottom-5 left-5 flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-white/60 bg-black/35 backdrop-blur-sm"
              onPointerDown={(e) => {
                joyActiveRef.current = true;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!joyActiveRef.current || !joyRef.current) return;
                const rect = joyRef.current.getBoundingClientRect();
                const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
                const dy = -(e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
                setJoystickVec({
                  x: Math.max(-1, Math.min(1, dx)),
                  y: Math.max(-1, Math.min(1, dy)),
                });
              }}
              onPointerUp={() => {
                joyActiveRef.current = false;
                setJoystickVec({ x: 0, y: 0 });
              }}
            >
              <div
                className="h-9 w-9 rounded-full bg-white/90 shadow"
                style={{
                  transform: `translate(${joystickVec.x * 22}px, ${-joystickVec.y * 22}px)`,
                }}
              />
            </div>
          </>
        )}

        {isRecording && (
          <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow">
            <span className="h-2 w-2 animate-ping rounded-full bg-white" />
            Recording Walkthrough…
          </div>
        )}

        {/* Floating Quick-Transform Bar for Selected 3D Asset */}
        {!isWalkthrough &&
          selectedAssetInstanceId &&
          (() => {
            const sel = project.assets.find((a) => a.instanceId === selectedAssetInstanceId);
            if (!sel) return null;
            const rotDeg = Math.round(((sel.rotation[1] * 180) / Math.PI) % 360);
            const stepRad = Math.PI / 4; // 45 deg
            return (
              <div
                data-testid="floating-asset-toolbar"
                className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-border/80 bg-surface-elevated/95 px-2.5 py-1.5 text-xs shadow-xl backdrop-blur-md"
              >
                <span className="hidden max-w-[130px] truncate pr-1.5 font-semibold text-ink sm:inline">
                  {sel.name}
                </span>
                <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-mono text-ink-muted">
                  {rotDeg}°
                </span>
                {onRotateAsset && (
                  <>
                    <button
                      type="button"
                      onClick={() => onRotateAsset(sel.instanceId, sel.rotation[1] - stepRad)}
                      title="Rotate -45°"
                      data-testid="floating-rotate-ccw"
                      className="rounded-lg border border-border bg-surface p-1.5 text-ink hover:bg-surface-muted"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRotateAsset(sel.instanceId, sel.rotation[1] + stepRad)}
                      title="Rotate +45°"
                      data-testid="floating-rotate-cw"
                      className="rounded-lg border border-border bg-surface p-1.5 text-ink hover:bg-surface-muted"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {onMoveAsset && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onMoveAsset(sel.instanceId, [
                          sel.position[0],
                          Math.max(0, Number((sel.position[1] - 0.1).toFixed(2))),
                          sel.position[2],
                        ])
                      }
                      title="Lower 10cm"
                      className="rounded-lg border border-border bg-surface p-1.5 text-ink hover:bg-surface-muted"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onMoveAsset(sel.instanceId, [
                          sel.position[0],
                          Number((sel.position[1] + 0.1).toFixed(2)),
                          sel.position[2],
                        ])
                      }
                      title="Raise 10cm"
                      className="rounded-lg border border-border bg-surface p-1.5 text-ink hover:bg-surface-muted"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {onDuplicateAsset && (
                  <button
                    type="button"
                    onClick={() => onDuplicateAsset(sel.instanceId)}
                    title="Duplicate"
                    className="rounded-lg border border-border bg-surface p-1.5 text-ink hover:bg-surface-muted"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDeleteAsset && (
                  <button
                    type="button"
                    onClick={() => onDeleteAsset(sel.instanceId)}
                    title="Delete"
                    className="rounded-lg border border-border bg-surface p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })()}
      </div>
    );
  }
);
