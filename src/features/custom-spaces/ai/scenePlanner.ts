import type { TileSpec } from '../../../types/tile';
import { createRoomGeometry, deriveSurfaces } from '../geometry/roomGeometry';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { LibraryAsset } from '../types';
import { toMeters } from '../utils/units';
import { searchLibraryAssets } from './assetIntelligence';
import { searchVarmoraTiles, type TileMatchResult } from './catalogueIntelligence';
import { validateAISceneSpec } from './specValidator';
import type {
  AIDesignRequirements,
  AISceneAssetSpec,
  AISceneSpec,
  AISceneSurfaceSpec,
} from './types';

export interface PlannedAIDesign {
  spec: AISceneSpec;
  tileRecommendations: {
    floor: TileMatchResult[];
    wall: TileMatchResult[];
    featureWall?: TileMatchResult[];
  };
  matchedAssets: { role: string; asset: LibraryAsset }[];
  unavailableAssets: string[];
  explanation: string;
}

export function planAIScene(
  req: AIDesignRequirements,
  tiles: TileSpec[],
  libraryAssets: LibraryAsset[]
): PlannedAIDesign {
  const unit = req.dimensions.unit;
  const length = req.dimensions.length ?? (unit === 'm' ? 3 : 10);
  const width = req.dimensions.width ?? (unit === 'm' ? 2.4 : 8);
  const height = req.dimensions.height ?? (unit === 'm' ? 2.75 : 9);

  const lengthM = toMeters(length, unit);
  const widthM = toMeters(width, unit);
  const heightM = toMeters(height, unit);

  // 1. Retrieve real Varmora tiles
  const floorPref = req.tilePreferences.find((p) => p.surface === 'floor') ?? {
    surface: 'floor',
    colorKeywords: ['beige'],
    materialKeywords: ['marble'],
    finishKeywords: [],
  };
  const wallPref = req.tilePreferences.find((p) => p.surface === 'wall') ?? {
    surface: 'wall',
    colorKeywords: ['light'],
    materialKeywords: ['marble'],
    finishKeywords: [],
  };
  const featurePref = req.tilePreferences.find((p) => p.surface === 'feature_wall');

  const floorMatches = searchVarmoraTiles(tiles, floorPref, 3);
  const wallMatches = searchVarmoraTiles(tiles, wallPref, 3);
  const featureMatches = featurePref ? searchVarmoraTiles(tiles, featurePref, 3) : undefined;

  const floorTile = floorMatches[0]?.tile ?? tiles[0];
  const wallTile = wallMatches[0]?.tile ?? tiles[1] ?? tiles[0];
  const featureTile = featureMatches?.[0]?.tile;

  // Build temporary geometry to get exact surface IDs
  const tempGeo = createRoomGeometry({
    shapeMode: 'rectangle',
    lengthM,
    widthM,
    heightM,
    wallThicknessM: 0.15,
    floorLevelM: 0,
    ceilingType: req.ceilingType,
  });
  const derivedSurfaces = deriveSurfaces(tempGeo);

  const surfaces: AISceneSurfaceSpec[] = derivedSurfaces
    .filter((s) => s.type === 'floor' || s.type === 'wall')
    .map((s, idx) => {
      if (s.type === 'floor') {
        return {
          surfaceId: s.id,
          surfaceType: 'floor',
          productId: floorTile?.id ?? 'varmora-travertine-beige',
          pattern: floorPref.pattern ?? 'straight',
          rotationDeg: 0,
          groutWidthMm: 3,
          groutColorHex: '#6b6863',
        };
      }
      // Use first wall (north/back wall) as feature wall if requested
      const isFeatureWall = Boolean(featureTile) && idx === 1;
      return {
        surfaceId: s.id,
        surfaceType: isFeatureWall ? 'feature-wall' : 'wall',
        wallReference: s.wallId,
        productId: (isFeatureWall && featureTile ? featureTile.id : wallTile?.id) ?? 'varmora-florica-ivory',
        pattern: (isFeatureWall ? featurePref?.pattern : wallPref.pattern) ?? 'straight',
        rotationDeg: 0,
        groutWidthMm: 3,
        groutColorHex: '#6b6863',
        bookMatch: isFeatureWall ? featurePref?.bookMatch : false,
      };
    });

  // 2. Retrieve & place real 3D assets without collisions
  const matchedAssets: { role: string; asset: LibraryAsset }[] = [];
  const unavailableAssets: string[] = [];
  const plannedAssets: AISceneAssetSpec[] = [];

  const halfW = widthM / 2;
  const halfL = lengthM / 2;

  for (const assetReq of req.requestedAssets) {
    const asset = searchLibraryAssets(libraryAssets, assetReq, req.spaceType);
    if (!asset) {
      unavailableAssets.push(assetReq.role.replace(/_/g, ' '));
      continue;
    }
    matchedAssets.push({ role: assetReq.role, asset });

    const [sx, , sz] = asset.size_m;
    let pos = { x: 0, y: 0, z: 0 };
    let rotY = 0;

    if (assetReq.role === 'vanity') {
      // Against back/north wall, shifted left to leave room for other fixtures
      pos = { x: -Math.max(0.35, halfW * 0.35), y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'mirror') {
      // Aligned directly above vanity on back wall
      pos = { x: -Math.max(0.35, halfW * 0.35), y: 1.15, z: -halfL + 0.04 };
      rotY = 0;
    } else if (assetReq.role === 'shower_enclosure') {
      // Front-right corner placement, well clear of the vanity
      pos = { x: halfW - sx / 2 - 0.05, y: 0, z: halfL - sz / 2 - 0.05 };
      rotY = Math.PI;
    } else if (assetReq.role === 'commode') {
      // Flush against left wall, away from vanity and shower
      pos = { x: -halfW + sz / 2, y: 0, z: 0.35 };
      rotY = Math.PI / 2;
    } else if (assetReq.role === 'bathtub') {
      pos = { x: halfW - sx / 2 - 0.08, y: 0, z: halfL - sz / 2 - 0.2 };
      rotY = Math.PI;
    } else if (assetReq.role === 'bed') {
      pos = { x: 0, y: 0, z: -halfL + sz / 2 + 0.05 };
      rotY = 0;
    } else if (assetReq.role === 'nightstand_left' || assetReq.role === 'nightstand') {
      pos = { x: -1.2, y: 0, z: -halfL + sz / 2 + 0.05 };
      rotY = 0;
    } else if (assetReq.role === 'nightstand_right') {
      pos = { x: 1.2, y: 0, z: -halfL + sz / 2 + 0.05 };
      rotY = 0;
    } else if (assetReq.role === 'wardrobe') {
      pos = { x: -halfW + sz / 2 + 0.05, y: 0, z: 0.2 };
      rotY = Math.PI / 2;
    } else if (assetReq.role === 'floor_lamp') {
      pos = { x: halfW - sx / 2 - 0.15, y: 0, z: -halfL + sz / 2 + 0.15 };
      rotY = 0;
    } else if (assetReq.role === 'sofa') {
      pos = { x: 0, y: 0, z: -halfL + sz / 2 + 0.25 };
      rotY = 0;
    } else if (assetReq.role === 'coffee_table') {
      pos = { x: 0, y: 0, z: -halfL + 1.85 };
      rotY = 0;
    } else if (assetReq.role === 'armchair') {
      pos = { x: halfW - sx / 2 - 0.35, y: 0, z: -halfL + 1.5 };
      rotY = -Math.PI / 3;
    } else if (assetReq.role === 'tv_unit') {
      pos = { x: 0, y: 0, z: halfL - sz / 2 - 0.15 };
      rotY = Math.PI;
    } else if (assetReq.role === 'shelving_unit') {
      pos = { x: -halfW + sz / 2 + 0.1, y: 0, z: 0 };
      rotY = Math.PI / 2;
    } else if (assetReq.role === 'fridge') {
      pos = { x: -Math.min(1.25, halfW - sx / 2 - 0.05), y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_base_left') {
      pos = { x: -0.62, y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_base_center') {
      pos = { x: 0.13, y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'dishwasher') {
      pos = { x: 0.88, y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_base_right') {
      pos = { x: Math.min(1.48, halfW - sx / 2 - 0.05), y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'worktop') {
      pos = { x: 0.35, y: 0.72, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_hob') {
      pos = { x: -0.2, y: 0.762, z: -halfL + sz / 2 + 0.06 };
      rotY = 0;
    } else if (assetReq.role === 'chimney_hood') {
      pos = { x: -0.2, y: 1.45, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_sink') {
      pos = { x: 0.85, y: 0.762, z: -halfL + sz / 2 + 0.1 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_tap') {
      pos = { x: 0.85, y: 0.762, z: -halfL + 0.12 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_wall_left') {
      pos = { x: -0.95, y: 1.45, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'kitchen_wall_right') {
      pos = { x: 0.85, y: 1.45, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'entrance_door') {
      pos = { x: 0, y: 0, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'elev_window_left') {
      pos = { x: -Math.min(2.0, halfW - sx / 2 - 0.2), y: 0.95, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'elev_window_right') {
      pos = { x: Math.min(2.0, halfW - sx / 2 - 0.2), y: 0.95, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'facade_column_left') {
      pos = { x: -halfW + sx / 2 + 0.1, y: 0, z: -halfL + sz / 2 + 0.05 };
      rotY = 0;
    } else if (assetReq.role === 'facade_column_right') {
      pos = { x: halfW - sx / 2 - 0.1, y: 0, z: -halfL + sz / 2 + 0.05 };
      rotY = 0;
    } else if (assetReq.role === 'facade_light_left') {
      pos = { x: -1.1, y: 2.1, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'facade_light_right') {
      pos = { x: 1.1, y: 2.1, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'car') {
      pos = { x: 0, y: 0, z: 0.2 };
      rotY = 0;
    } else if (assetReq.role === 'wheel_stop') {
      pos = { x: 0, y: 0, z: -halfL + sz / 2 + 0.6 };
      rotY = 0;
    } else if (assetReq.role === 'bollard_left') {
      pos = { x: -halfW + sx / 2 + 0.2, y: 0, z: halfL - sz / 2 - 0.2 };
      rotY = 0;
    } else if (assetReq.role === 'bollard_right') {
      pos = { x: halfW - sx / 2 - 0.2, y: 0, z: halfL - sz / 2 - 0.2 };
      rotY = 0;
    } else if (assetReq.role === 'parking_light') {
      pos = { x: 0, y: 2.2, z: -halfL + sz / 2 + 0.02 };
      rotY = 0;
    } else if (assetReq.role === 'floor_drain') {
      pos = { x: 0, y: 0.005, z: halfL - 0.6 };
      rotY = 0;
    } else {
      pos = { x: -halfW + sx / 2 + 0.2, y: 0, z: -halfL + sz / 2 + 0.2 };
    }

    plannedAssets.push({
      assetId: asset.id,
      role: assetReq.role,
      position: pos,
      rotation: { x: 0, y: rotY, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      anchor: (asset.anchor as AISceneAssetSpec['anchor']) ?? 'floor',
      finishVariant: assetReq.finishPreference,
    });
  }

  const spec: AISceneSpec = {
    schemaVersion: '1.0',
    project: {
      name: `AI ${req.designStyle.charAt(0).toUpperCase() + req.designStyle.slice(1)} ${req.spaceType.charAt(0).toUpperCase() + req.spaceType.slice(1)}`,
      spaceType: req.spaceType,
      designStyle: req.designStyle,
    },
    room: {
      geometryType: 'rectangular',
      unit,
      length,
      width,
      height,
      wallThicknessM: 0.15,
      ceiling: { type: req.ceilingType },
    },
    surfaces,
    assets: plannedAssets,
    lighting: {
      preset: req.lightingPreset,
    },
    camera: {
      initialView: 'orbit',
    },
    metadata: {
      prompt: req.rawPrompt,
      assumedDefaults: req.assumedDefaults,
      explanation: featureTile
        ? `I've placed ${featureTile.name} on the feature wall behind the vanity to create a focal point, paired with ${wallTile?.name ?? 'light marble'} on the remaining walls and ${floorTile?.name ?? 'beige'} on the floor.`
        : `I've selected ${floorTile?.name ?? 'matching Varmora tiles'} for the floor and ${wallTile?.name ?? 'complementary tiles'} for the walls to match your ${req.designStyle} ${req.spaceType}.`,
    },
  };

  return {
    spec,
    tileRecommendations: {
      floor: floorMatches,
      wall: wallMatches,
      featureWall: featureMatches,
    },
    matchedAssets,
    unavailableAssets,
    explanation: spec.metadata?.explanation ?? '',
  };
}

export function applyAISceneSpecToStore(
  spec: AISceneSpec,
  tiles: TileSpec[],
  libraryAssets: LibraryAsset[]
): { success: boolean; errors: string[] } {
  const validProductIds = new Set(tiles.map((t) => t.id));
  const validAssetIds = new Set(libraryAssets.map((a) => a.id));
  const validation = validateAISceneSpec(spec, validProductIds, validAssetIds);

  if (!validation.valid) {
    return { success: false, errors: validation.errors };
  }

  const store = useCustomSpaceStore.getState();
  const unit = spec.room.unit;
  const lengthM = toMeters(spec.room.length, unit);
  const widthM = toMeters(spec.room.width, unit);
  const heightM = toMeters(spec.room.height, unit);

  // 1. Create the real editable project in useCustomSpaceStore
  store.openCreateSpaces();
  store.startSpaceWithCategory(spec.project.spaceType);
  store.setProjectName(spec.project.name);
  store.setMeasurementUnit(unit);
  store.updateDimensions({
    lengthM,
    widthM,
    heightM,
    ceilingType: spec.room.ceiling.type,
    shapeMode: 'rectangle',
  });

  // 2. Apply real Varmora tiles to surfaces
  for (const surf of spec.surfaces) {
    const tile = tiles.find((t) => t.id === surf.productId);
    if (tile) {
      store.applyTileToSurface(surf.surfaceId, tile);
      store.updateTileAssignment(surf.surfaceId, {
        patternType: surf.pattern,
        rotationDeg: surf.rotationDeg,
        groutWidthMm: surf.groutWidthMm,
        groutColorHex: surf.groutColorHex,
        bookMatch: {
          enabled: Boolean(surf.bookMatch),
          sequence: 'AB',
        },
      });
    }
  }

  // 3. Clear default recommended assets and place AI-planned real GLB assets
  const currentProject = useCustomSpaceStore.getState().activeProject;
  if (currentProject) {
    for (const existing of currentProject.assets) {
      store.deleteAsset(existing.instanceId);
    }
  }

  for (const assetSpec of spec.assets) {
    const libAsset = libraryAssets.find((a) => a.id === assetSpec.assetId);
    if (libAsset) {
      const added = store.addAssetFromLibrary(libAsset, [
        assetSpec.position.x,
        assetSpec.position.y,
        assetSpec.position.z,
      ]);
      if (added) {
        store.updateAssetTransform(added.instanceId, {
          rotation: [assetSpec.rotation.x, assetSpec.rotation.y, assetSpec.rotation.z],
          scale: [assetSpec.scale.x, assetSpec.scale.y, assetSpec.scale.z],
        });
      }
    }
  }

  // 4. Apply lighting & camera
  store.setLighting(spec.lighting.preset);
  store.setCameraPreset(spec.camera.initialView);

  // 5. Open in the normal Create Your Own Space editor (Step 3: Edit Tiles)
  store.setStep(3);

  return { success: true, errors: [] };
}
