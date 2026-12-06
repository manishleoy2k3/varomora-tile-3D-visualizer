import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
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

function FixtureInstance({ fixture, onLoaded }: FixtureInstanceProps) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  useEffect(() => {
    let active = true;

    loadCachedGlb(fixture.model)
      .then((template) => {
        if (!active) return;
        const clone = template.clone(true);
        clone.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        setScene(clone);
        onLoadedRef.current();
      })
      .catch(() => {
        if (active) onLoadedRef.current();
      });

    return () => {
      active = false;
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
