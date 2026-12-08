import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { disposeObject3D, getGltfLoader } from '../../../three/gltfLoader';
import type { PlacedAsset } from '../types';

const glbCache = new Map<string, Promise<THREE.Group>>();

function loadGlbTemplate(url: string): Promise<THREE.Group> {
  const existing = glbCache.get(url);
  if (existing) return existing;
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    getGltfLoader().load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err)
    );
  });
  glbCache.set(url, promise);
  return promise;
}

function CustomAssetInstance({
  asset,
  isSelected,
  onSelect,
}: {
  asset: PlacedAsset;
  isSelected: boolean;
  onSelect: (instanceId: string) => void;
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    loadGlbTemplate(asset.modelUrl)
      .then((template) => {
        if (!mountedRef.current) return;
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
        setScene(clone);
      })
      .catch(() => {
        // Ignore missing GLB gracefully
      });

    return () => {
      mountedRef.current = false;
      setScene((prev) => {
        if (prev) disposeObject3D(prev);
        return null;
      });
    };
  }, [asset.modelUrl]);

  if (!scene) return null;

  const ringRadius = Math.max(0.35, Math.max(asset.sizeM[0], asset.sizeM[2]) * 0.6);

  return (
    <group
      name={asset.instanceId}
      position={asset.position}
      rotation={asset.rotation}
      scale={asset.scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(asset.instanceId);
      }}
    >
      <primitive object={scene} />
      {isSelected && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ringRadius * 0.9, ringRadius, 36]} />
          <meshBasicMaterial color="#2563eb" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export function CustomAssetsLayer({
  assets,
  selectedAssetInstanceId,
  onSelectAsset,
}: {
  assets: PlacedAsset[];
  selectedAssetInstanceId: string | null;
  onSelectAsset: (instanceId: string) => void;
}) {
  return (
    <group name="custom-space-assets">
      {assets.map((asset) => (
        <CustomAssetInstance
          key={asset.instanceId}
          asset={asset}
          isSelected={selectedAssetInstanceId === asset.instanceId}
          onSelect={onSelectAsset}
        />
      ))}
    </group>
  );
}
