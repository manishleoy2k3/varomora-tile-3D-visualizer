import { useCallback, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { RoomLayout } from '../types/room';
import { BathroomFixtures } from './BathroomFixtures';
import { RoomShell } from './RoomShell';

function RoomLightingEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);

    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.75;

    return () => {
      scene.environment = null;
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface RoomViewerCanvasProps {
  layout: RoomLayout;
}

export default function RoomViewerCanvas({ layout }: RoomViewerCanvasProps) {
  const [loadedAssets, setLoadedAssets] = useState(0);
  const totalAssets = layout.fixtures.length;

  const handleProgress = useCallback((loaded: number) => {
    setLoadedAssets(loaded);
  }, []);

  const progressPct =
    totalAssets > 0 ? Math.min(100, Math.round((loadedAssets / totalAssets) * 100)) : 100;

  return (
    <div className="relative h-full w-full bg-[#dfe3e8]" data-testid="room-viewer-canvas">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{
          position: layout.camera.position,
          fov: layout.camera.fov,
          near: 0.05,
          far: 60,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <color attach="background" args={['#dfe3e8']} />
        <RoomLightingEnvironment />

        {/* Architectural sun + warm bathroom accent lighting */}
        <directionalLight
          color="#fff4e6"
          position={[-2.5, 4.5, 5]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={0.5}
          shadow-camera-far={14}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0006}
        />
        <pointLight color="#ffd9a8" position={[-0.45, 1.7, 0.7]} intensity={6} distance={5} decay={2} />
        <pointLight color="#ffe2bd" position={[0.4, 2.2, 1.8]} intensity={4} distance={5} decay={2} />

        <RoomShell layout={layout} />
        <BathroomFixtures fixtures={layout.fixtures} onProgress={handleProgress} />

        <OrbitControls
          makeDefault
          target={layout.camera.target}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={9}
          maxPolarAngle={Math.PI * 0.49}
        />
      </Canvas>

      {/* Lazy-load progress indicator */}
      {loadedAssets < totalAssets && (
        <div
          className="pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-full border border-border bg-surface-elevated/95 px-4 py-2 text-xs font-medium text-ink shadow-sm backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
            <span>Loading bathroom fixtures… {progressPct}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
