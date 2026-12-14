import { useEffect, useRef, useState } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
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
  onStartDrag,
  onStartRotate,
  hoverCursor,
}: {
  asset: PlacedAsset;
  isSelected: boolean;
  onSelect: (instanceId: string) => void;
  onStartDrag?: (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => void;
  onStartRotate?: (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => void;
  hoverCursor?: (hovering: boolean, mode?: 'move' | 'rotate') => void;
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
            const isMirrorAsset = asset.category === 'mirror' || /mirror/i.test(asset.modelUrl);
            const mat = child.material;
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.envMapIntensity = 1.25;
              if (
                isMirrorAsset &&
                mat.emissiveIntensity === 0 &&
                mat.metalness >= 0.7 &&
                mat.roughness <= 0.25 &&
                child.parent
              ) {
                child.geometry.computeBoundingBox();
                const bbox = child.geometry.boundingBox;
                const size = new THREE.Vector3();
                bbox?.getSize(size);
                const isRound = /round/i.test(asset.modelUrl);
                const isYThin = size.y < size.x && size.y < size.z;
                const w = size.x || 0.6;
                const h = (isYThin ? size.z : size.y) || 0.6;
                const reflGeo = isRound
                  ? new THREE.CircleGeometry(Math.min(w, h) * 0.5, 48)
                  : new THREE.PlaneGeometry(w, h);
                const reflector = new Reflector(reflGeo, {
                  clipBias: 0.003,
                  textureWidth: 1024,
                  textureHeight: 1024,
                  color: 0xd8e0e8,
                });
                reflector.position.copy(child.position);
                reflector.rotation.copy(child.rotation);
                if (isYThin) {
                  reflector.rotateX(-Math.PI / 2);
                }
                reflector.scale.copy(child.scale);
                child.visible = false;
                child.parent.add(reflector);
              }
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
  }, [asset.modelUrl, asset.category]);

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
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        onSelect(asset.instanceId);
        onStartDrag?.(e, asset);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        hoverCursor?.(true);
      }}
      onPointerOut={() => {
        hoverCursor?.(false);
      }}
    >
      <primitive object={scene} />
      {isSelected && (
        <>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ringRadius * 0.9, ringRadius, 36]} />
            <meshBasicMaterial color="#2563eb" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          {/* Stem + Rotation handle knob */}
          <mesh position={[0, 0.02, ringRadius + 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.025, 0.16]} />
            <meshBasicMaterial color="#2563eb" side={THREE.DoubleSide} />
          </mesh>
          <mesh
            position={[0, 0.05, ringRadius + 0.16]}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              onStartRotate?.(e, asset);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              hoverCursor?.(true, 'rotate');
            }}
            onPointerOut={() => {
              hoverCursor?.(false);
            }}
          >
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.35} roughness={0.3} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function CustomAssetsLayer({
  assets,
  selectedAssetInstanceId,
  onSelectAsset,
  onMoveAsset,
  onRotateAsset,
  onDragAssetChange,
}: {
  assets: PlacedAsset[];
  selectedAssetInstanceId: string | null;
  onSelectAsset: (instanceId: string) => void;
  onMoveAsset?: (instanceId: string, position: [number, number, number]) => void;
  onRotateAsset?: (instanceId: string, rotationY: number) => void;
  onDragAssetChange?: (dragging: boolean) => void;
}) {
  const { camera, gl } = useThree();
  const dragRef = useRef<{
    mode: 'move' | 'rotate';
    instanceId: string;
    x: number;
    y: number;
    z: number;
    offsetX: number;
    offsetZ: number;
  } | null>(null);

  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();

    const handlePointerMove = (ev: PointerEvent) => {
      const active = dragRef.current;
      if (!active) return;
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -active.y);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        if (active.mode === 'move' && onMoveAsset) {
          onMoveAsset(active.instanceId, [
            hit.x + active.offsetX,
            active.y,
            hit.z + active.offsetZ,
          ]);
        } else if (active.mode === 'rotate' && onRotateAsset) {
          const angle = Math.atan2(hit.x - active.x, hit.z - active.z);
          onRotateAsset(active.instanceId, angle);
        }
      }
    };

    const handlePointerUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      gl.domElement.style.cursor = '';
      onDragAssetChange?.(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [camera, gl, onMoveAsset, onRotateAsset, onDragAssetChange]);

  const handleStartDrag = (e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => {
    if (!onMoveAsset) return;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -asset.position[1]);
    const hit = new THREE.Vector3();
    if (e.ray.intersectPlane(plane, hit)) {
      dragRef.current = {
        mode: 'move',
        instanceId: asset.instanceId,
        x: asset.position[0],
        y: asset.position[1],
        z: asset.position[2],
        offsetX: asset.position[0] - hit.x,
        offsetZ: asset.position[2] - hit.z,
      };
    } else {
      dragRef.current = {
        mode: 'move',
        instanceId: asset.instanceId,
        x: asset.position[0],
        y: asset.position[1],
        z: asset.position[2],
        offsetX: 0,
        offsetZ: 0,
      };
    }
    gl.domElement.style.cursor = 'grabbing';
    onDragAssetChange?.(true);
  };

  const handleStartRotate = (_e: ThreeEvent<PointerEvent>, asset: PlacedAsset) => {
    if (!onRotateAsset) return;
    dragRef.current = {
      mode: 'rotate',
      instanceId: asset.instanceId,
      x: asset.position[0],
      y: asset.position[1],
      z: asset.position[2],
      offsetX: 0,
      offsetZ: 0,
    };
    gl.domElement.style.cursor = 'ew-resize';
    onDragAssetChange?.(true);
  };

  const handleHoverCursor = (hovering: boolean, mode: 'move' | 'rotate' = 'move') => {
    if (dragRef.current) return;
    if (!hovering) {
      gl.domElement.style.cursor = '';
      return;
    }
    gl.domElement.style.cursor = mode === 'rotate' ? 'ew-resize' : onMoveAsset ? 'grab' : '';
  };

  return (
    <group name="custom-space-assets">
      {assets.map((asset) => (
        <CustomAssetInstance
          key={asset.instanceId}
          asset={asset}
          isSelected={selectedAssetInstanceId === asset.instanceId}
          onSelect={onSelectAsset}
          onStartDrag={handleStartDrag}
          onStartRotate={handleStartRotate}
          hoverCursor={handleHoverCursor}
        />
      ))}
    </group>
  );
}
