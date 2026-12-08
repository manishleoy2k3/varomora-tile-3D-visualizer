import {
  getPolygonBounds,
  getPolygonCentroid,
  getWallEndpoints,
  getWallLength,
} from '../geometry/roomGeometry';
import type {
  LibraryAsset,
  PlacedAsset,
  RoomGeometry,
  SpaceCategory,
} from '../types';

export function formatAssetTitle(assetId: string): string {
  return assetId
    .replace(/_\d+$/, '')
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function isAssetLicensed(asset: LibraryAsset): boolean {
  return Boolean(asset.license && asset.license.trim().length > 0);
}

export function snapValue(val: number, incrementM = 0.05): number {
  if (incrementM <= 0) return val;
  return Math.round(val / incrementM) * incrementM;
}

export function getDefaultElevationForAnchor(anchor: string): number {
  switch (anchor) {
    case 'ceiling':
      return 2.4;
    case 'wall':
      return 1.2;
    case 'counter':
      return 0.85;
    default:
      return 0;
  }
}

export function createPlacedAssetFromLibrary(
  asset: LibraryAsset,
  geometry: RoomGeometry,
  existingAssets: PlacedAsset[],
  preferredPos?: [number, number, number]
): PlacedAsset {
  const centroid = getPolygonCentroid(geometry.vertices);
  const bounds = getPolygonBounds(geometry.vertices);

  let x = preferredPos ? preferredPos[0] : centroid.x;
  let y = preferredPos ? preferredPos[1] : getDefaultElevationForAnchor(asset.anchor);
  let z = preferredPos ? preferredPos[2] : centroid.z;
  let rotY = 0;

  if (!preferredPos && (asset.anchor === 'floor_wall' || asset.anchor === 'wall')) {
    const backWall = geometry.wallSegments.find((w) => !w.isOpen);
    if (backWall) {
      const pts = getWallEndpoints(backWall, geometry.vertices);
      if (pts) {
        const len = getWallLength(backWall, geometry.vertices);
        const dx = (pts.end.x - pts.start.x) / Math.max(0.01, len);
        const dz = (pts.end.z - pts.start.z) / Math.max(0.01, len);
        // Inward normal for clockwise polygon in XZ
        const inNx = -dz;
        const inNz = dx;
        const offsetFromWall = Math.max(0.05, asset.size_m[2] / 2 + 0.02);
        x = (pts.start.x + pts.end.x) / 2 + inNx * offsetFromWall;
        z = (pts.start.z + pts.end.z) / 2 + inNz * offsetFromWall;
        rotY = Math.atan2(inNx, inNz);
      }
    }
  } else if (!preferredPos) {
    // Stagger slightly if multiple floor assets are added at center
    const count = existingAssets.length;
    const step = (count % 5) * 0.25 - 0.5;
    x = Math.min(bounds.maxX - 0.4, Math.max(bounds.minX + 0.4, centroid.x + step));
    z = Math.min(bounds.maxZ - 0.4, Math.max(bounds.minZ + 0.4, centroid.z + step * 0.5));
  }

  if (asset.anchor === 'ceiling') {
    y = Math.max(1.8, geometry.heightM - asset.size_m[1] - 0.05);
  }

  return {
    instanceId: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    assetId: asset.id,
    name: formatAssetTitle(asset.id),
    modelUrl: `/library/${asset.file}`,
    category: asset.category,
    set: asset.set,
    position: [snapValue(x), Math.max(0, y), snapValue(z)],
    rotation: [0, rotY, 0],
    scale: [1, 1, 1],
    sizeM: [...asset.size_m],
    anchorSurface: asset.anchor || 'floor',
  };
}

export function clampAssetToRoomBounds(
  asset: PlacedAsset,
  geometry: RoomGeometry
): PlacedAsset {
  const bounds = getPolygonBounds(geometry.vertices);
  const halfW = (asset.sizeM[0] * asset.scale[0]) / 2;
  const halfD = (asset.sizeM[2] * asset.scale[2]) / 2;
  const pad = Math.max(0.05, Math.min(halfW, halfD) * 0.5);

  const minX = bounds.minX + pad;
  const maxX = Math.max(minX, bounds.maxX - pad);
  const minZ = bounds.minZ + pad;
  const maxZ = Math.max(minZ, bounds.maxZ - pad);

  const clampedX = Math.min(maxX, Math.max(minX, asset.position[0]));
  const clampedZ = Math.min(maxZ, Math.max(minZ, asset.position[2]));
  const clampedY = Math.min(
    Math.max(0, geometry.heightM - 0.1),
    Math.max(0, asset.position[1])
  );

  return {
    ...asset,
    position: [clampedX, clampedY, clampedZ],
  };
}

export function checkAssetCollisions(
  candidate: PlacedAsset,
  others: PlacedAsset[]
): PlacedAsset[] {
  const cw = (candidate.sizeM[0] * candidate.scale[0]) / 2;
  const cd = (candidate.sizeM[2] * candidate.scale[2]) / 2;

  return others.filter((other) => {
    if (other.instanceId === candidate.instanceId) return false;
    // Allow vertical stacking (e.g. counter basin on vanity, ceiling light above floor)
    if (Math.abs(candidate.position[1] - other.position[1]) > 0.6) return false;
    const ow = (other.sizeM[0] * other.scale[0]) / 2;
    const od = (other.sizeM[2] * other.scale[2]) / 2;
    const dx = Math.abs(candidate.position[0] - other.position[0]);
    const dz = Math.abs(candidate.position[2] - other.position[2]);
    return dx < (cw + ow) * 0.85 && dz < (cd + od) * 0.85;
  });
}

/**
 * Generates optional smart layout recommendations based on space type and actual room bounds.
 */
export function buildRecommendedAssets(
  spaceType: SpaceCategory,
  geometry: RoomGeometry,
  library: LibraryAsset[]
): PlacedAsset[] {
  if (library.length === 0) return [];
  const bounds = getPolygonBounds(geometry.vertices);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const pick = (idPrefix: string) => library.find((a) => a.id.startsWith(idPrefix));

  const specs: { prefix: string; pos: [number, number, number]; rotY?: number }[] = [];

  switch (spaceType) {
    case 'bathroom':
      specs.push(
        { prefix: 'vanity_', pos: [cx - bounds.width * 0.2, 0, bounds.minZ + 0.35], rotY: 0 },
        { prefix: 'mirror_', pos: [cx - bounds.width * 0.2, 1.1, bounds.minZ + 0.06], rotY: 0 },
        { prefix: 'toilet_', pos: [cx + bounds.width * 0.22, 0, bounds.minZ + 0.38], rotY: 0 },
        { prefix: 'shower_', pos: [bounds.minX + 0.55, 0, bounds.maxZ - 0.55], rotY: Math.PI / 2 }
      );
      break;
    case 'bedroom':
      specs.push(
        { prefix: 'bed_king', pos: [cx, 0, bounds.minZ + 1.15], rotY: 0 },
        { prefix: 'bedside_table_', pos: [cx - 1.15, 0, bounds.minZ + 0.35], rotY: 0 },
        { prefix: 'wardrobe_', pos: [bounds.minX + 0.45, 0, cz], rotY: Math.PI / 2 }
      );
      break;
    case 'living':
      specs.push(
        { prefix: 'sofa_', pos: [cx, 0, cz + 0.45], rotY: Math.PI },
        { prefix: 'coffee_table', pos: [cx, 0, cz - 0.45], rotY: 0 },
        { prefix: 'tv_unit', pos: [cx, 0, bounds.minZ + 0.35], rotY: 0 }
      );
      break;
    case 'kitchen':
      specs.push(
        { prefix: 'cabinet_base_', pos: [cx - 0.6, 0, bounds.minZ + 0.38], rotY: 0 },
        { prefix: 'sink_undermount_', pos: [cx - 0.6, 0.85, bounds.minZ + 0.38], rotY: 0 },
        { prefix: 'fridge_freezer_', pos: [bounds.maxX - 0.5, 0, bounds.minZ + 0.45], rotY: 0 }
      );
      break;
    case 'parking':
      specs.push(
        { prefix: 'car_', pos: [cx, 0, cz], rotY: 0 },
        { prefix: 'parking_bollard_', pos: [bounds.minX + 0.3, 0, bounds.minZ + 0.3], rotY: 0 }
      );
      break;
    case 'balcony':
      specs.push(
        { prefix: 'balcony_glass_railing_', pos: [cx, 0, bounds.maxZ - 0.15], rotY: 0 },
        { prefix: 'planter_', pos: [bounds.minX + 0.4, 0, bounds.maxZ - 0.4], rotY: 0 }
      );
      break;
    default:
      specs.push({ prefix: 'sofa_', pos: [cx, 0, cz], rotY: 0 });
      break;
  }

  const placed: PlacedAsset[] = [];
  for (const s of specs) {
    const found = pick(s.prefix);
    if (!found) continue;
    const item = createPlacedAssetFromLibrary(found, geometry, placed, s.pos);
    item.rotation = [0, s.rotY ?? 0, 0];
    placed.push(clampAssetToRoomBounds(item, geometry));
  }
  return placed;
}
