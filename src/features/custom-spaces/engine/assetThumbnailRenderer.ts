import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposeObject3D, getGltfLoader } from '../../../three/gltfLoader';

const thumbnailCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string | null>>();

interface RenderResources {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  envRT: THREE.WebGLRenderTarget;
}

let resources: RenderResources | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();

function getResources(): RenderResources | null {
  if (resources) return resources;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(128, 128, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.9;
    envScene.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#ffffff', '#cbd5e1', 0.65);
    const dir1 = new THREE.DirectionalLight('#fffaf0', 1.35);
    dir1.position.set(3, 5, 4);
    const dir2 = new THREE.DirectionalLight('#e2e8f0', 0.55);
    dir2.position.set(-3, 2, -2);
    scene.add(hemi, dir1, dir2);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
    resources = { renderer, scene, camera, envRT };
    return resources;
  } catch {
    return null;
  }
}

export function getCachedAssetThumbnail(modelUrl: string): string | null {
  return thumbnailCache.get(modelUrl) ?? null;
}

export function renderAssetThumbnail(modelUrl: string): Promise<string | null> {
  const cached = thumbnailCache.get(modelUrl);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightCache.get(modelUrl);
  if (existing) return existing;

  const task = new Promise<string | null>((resolve) => {
    renderQueue = renderQueue.then(async () => {
      const again = thumbnailCache.get(modelUrl);
      if (again) {
        resolve(again);
        return;
      }

      const res = getResources();
      if (!res) {
        resolve(null);
        return;
      }

      try {
        const gltf = await new Promise<{ scene: THREE.Group }>((resLoad, rejLoad) => {
          getGltfLoader().load(modelUrl, resLoad, undefined, rejLoad);
        });

        const model = gltf.scene.clone(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        model.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.1);
        const fovRad = (res.camera.fov * Math.PI) / 180;
        const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.45;

        res.camera.position.set(dist * 0.78, dist * 0.56, dist * 0.92);
        res.camera.lookAt(0, 0, 0);
        res.camera.near = Math.max(0.01, dist * 0.02);
        res.camera.far = dist * 20;
        res.camera.updateProjectionMatrix();

        res.scene.add(model);
        res.renderer.clear();
        res.renderer.render(res.scene, res.camera);
        const dataUrl = res.renderer.domElement.toDataURL('image/png');
        res.scene.remove(model);
        disposeObject3D(model);

        thumbnailCache.set(modelUrl, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(null);
      }
    });
  });

  inFlightCache.set(modelUrl, task);
  task.finally(() => inFlightCache.delete(modelUrl));
  return task;
}
