import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { PlacedFixtureSpec } from '../types/room';
import { disposeObject3D, getGltfLoader } from './gltfLoader';

interface FixtureInstanceProps {
  fixture: PlacedFixtureSpec;
  onLoaded: () => void;
}

const sceneCache = new Map<string, Promise<THREE.Group>>();

function loadCachedGlb(url: string): Promise<THREE.Group> {
  const existing = sceneCache.get(url);
  if (existing) return existing;

  const promise = new Promise<THREE.Group>((resolve, reject) => {
    getGltfLoader().load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err)
    );
  });

  sceneCache.set(url, promise);
  return promise;
}

function attachRealMirror(clone: THREE.Group, modelUrl: string): Reflector | null {
  const isRound = modelUrl.includes('mirror_round_led');
  const isRect = modelUrl.includes('mirror_rect_led');
  if (!isRound && !isRect) return null;

  clone.traverse((child) => {
    if (child instanceof THREE.Mesh && child.name === 'mirror_glass') {
      child.visible = false;
    }
  });

  const geom = isRound
    ? new THREE.CircleGeometry(0.396, 64)
    : new THREE.PlaneGeometry(0.592, 0.892);

  const reflector = new Reflector(geom, {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0xdce2e8,
  });

  reflector.position.set(0, isRound ? 0.43 : 0.49, 0.0345);
  reflector.name = 'real_mirror_reflector';
  clone.add(reflector);
  return reflector;
}

function FixtureInstance({ fixture, onLoaded }: FixtureInstanceProps) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  useEffect(() => {
    let active = true;
    let reflectorRef: Reflector | null = null;

    loadCachedGlb(fixture.model)
      .then((template) => {
        if (!active) return;
        const clone = template.clone(true);
        clone.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            const mat = child.material;
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 1.25;
              if (mat.transparent && mat.opacity < 1) {
                mat.depthWrite = false;
                child.castShadow = false;
              }
            }
          }
        });
        reflectorRef = attachRealMirror(clone, fixture.model);
        setScene(clone);
        onLoadedRef.current();
      })
      .catch(() => {
        if (active) onLoadedRef.current();
      });

    return () => {
      active = false;
      reflectorRef?.dispose();
      setScene((prev) => {
        if (prev) disposeObject3D(prev);
        return null;
      });
    };
  }, [fixture.model]);

  if (!scene) return null;

  return (
    <primitive
      name={fixture.id}
      object={scene}
      position={fixture.position}
      rotation={fixture.rotation}
    />
  );
}

interface BathroomFixturesProps {
  fixtures: PlacedFixtureSpec[];
  onProgress: (loaded: number, total: number) => void;
}

export function BathroomFixtures({ fixtures, onProgress }: BathroomFixturesProps) {
  const loadedRef = useRef(0);

  const handleLoaded = () => {
    loadedRef.current += 1;
    onProgress(loadedRef.current, fixtures.length);
  };

  return (
    <group name="bathroom-fixtures">
      {fixtures.map((f) => (
        <FixtureInstance key={f.id} fixture={f} onLoaded={handleLoaded} />
      ))}
    </group>
  );
}
