import { create } from 'zustand';
import { getSpacePreset } from '../constants/spaces';
import {
  buildRecommendedAssets,
  clampAssetToRoomBounds,
  createPlacedAssetFromLibrary,
  isAssetLicensed,
} from '../engine/assetPlacement';
import {
  buildWallSegmentsFromVertices,
  createRoomGeometry,
  createRoomGeometryFromPolygon,
  deriveSurfaces,
  getPolygonBounds,
  getWallEndpoints,
} from '../geometry/roomGeometry';
import type {
  CameraConfig,
  CameraPresetId,
  CeilingType,
  CustomSpaceProject,
  LibraryAsset,
  LightingPresetId,
  MeasurementUnit,
  PlacedAsset,
  RenderSettings,
  RoomColumn,
  RoomGeometry,
  RoomShapeMode,
  RoomVertex,
  SharingSettings,
  SpaceCategory,
  TileAssignment,
  WallOpening,
  WallSegment,
  WizardStep,
} from '../types';
import { getDefaultWastagePercent } from '../utils/tileEstimator';
import type { TileSpec } from '../../../types/tile';

const CUSTOM_SPACES_STORAGE_KEY = 'varmora_custom_spaces_v1';
const SCHEMA_VERSION = 1;

function readStoredCustomProjects(): CustomSpaceProject[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SPACES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCustomProjects(projects: CustomSpaceProject[]): void {
  try {
    localStorage.setItem(CUSTOM_SPACES_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore quota errors
  }
}

function makeDefaultTileAssignment(
  surfaceId: string,
  productId: string,
  tileWidthMm = 600,
  tileHeightMm = 600
): TileAssignment {
  return {
    surfaceId,
    productId,
    tileWidthMm,
    tileHeightMm,
    rotationDeg: 0,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    patternType: 'straight',
    groutWidthMm: 2,
    groutColorHex: '#6b6863',
    tileSpacingMm: 0,
    alignment: 'center',
    bookMatch: { enabled: false, sequence: 'mirror_h' },
    cutting: {
      enabled: false,
      cutMode: 'full',
      cutWidthMm: tileWidthMm,
      cutHeightMm: tileHeightMm,
      startEdge: 'left',
      wastagePercent: 8,
    },
  };
}

function syncTileAssignmentsForSurfaces(
  geometry: RoomGeometry,
  existing: Record<string, TileAssignment>,
  defaultFloorTileId: string,
  defaultWallTileId: string
): Record<string, TileAssignment> {
  const surfaces = deriveSurfaces(geometry);
  const next: Record<string, TileAssignment> = { ...existing };

  for (const s of surfaces) {
    if (!next[s.id]) {
      const isFloor = s.type === 'floor';
      next[s.id] = makeDefaultTileAssignment(
        s.id,
        isFloor ? defaultFloorTileId : defaultWallTileId,
        isFloor ? 600 : 600,
        isFloor ? 600 : 1200
      );
    }
  }
  return next;
}

export function createInitialProject(spaceType: SpaceCategory = 'custom'): CustomSpaceProject {
  const preset = getSpacePreset(spaceType);

  const baseGeo = createRoomGeometry({
    shapeMode: 'rectangle',
    widthM: 3.66, // 12 ft
    lengthM: 3.05, // 10 ft
    heightM: 3.05, // 10 ft
    wallThicknessM: 0.15,
    floorLevelM: 0,
    ceilingType: 'flat',
    isExteriorOrOpen: false,
  });

  const surfaces = deriveSurfaces(baseGeo);
  const tileAssignments = syncTileAssignmentsForSurfaces(
    baseGeo,
    {},
    preset.defaultFloorTileId,
    preset.defaultWallTileId
  );

  const now = new Date().toISOString();
  const id = `cspace-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const shareId = `share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    name: 'Project 1',
    spaceType,
    schemaVersion: SCHEMA_VERSION,
    measurementUnit: 'ft_in',
    roomGeometry: baseGeo,
    surfaces,
    tileAssignments,
    assets: [],
    lighting: preset.defaultLighting,
    camera: {
      preset: 'orbit',
      position: [0, 2.9, 3.8],
      target: [0, 1.1, 0],
      fov: 50,
      walkthroughHeightM: 1.62,
    },
    renderSettings: {
      quality: 'realtime',
      shadows: true,
      reflections: true,
      ambientOcclusion: true,
    },
    sharingSettings: {
      shareId,
      isPublic: true,
      revoked: false,
      allowDownload: true,
    },
    versions: [],
    createdAt: now,
    updatedAt: now,
  };
}

export interface CustomSpaceStoreState {
  isOpen: boolean;
  step: WizardStep;
  activeProject: CustomSpaceProject | null;
  savedProjects: CustomSpaceProject[];

  selectedSurfaceId: string | null;
  selectedAssetInstanceId: string | null;
  selectedWallId: string | null;

  assetLibrary: LibraryAsset[];
  assetLibraryLoading: boolean;

  past: CustomSpaceProject[];
  future: CustomSpaceProject[];

  openCreateSpaces: () => void;
  closeCreateSpaces: () => void;
  setStep: (step: WizardStep) => void;
  startSpaceWithCategory: (category: SpaceCategory) => void;

  loadAssetLibrary: () => Promise<void>;

  setProjectName: (name: string) => void;
  setSpaceType: (spaceType: SpaceCategory) => void;
  setCustomPolygon: (vertices: RoomVertex[]) => void;

  setMeasurementUnit: (unit: MeasurementUnit) => void;
  updateDimensions: (patch: {
    widthM?: number;
    lengthM?: number;
    heightM?: number;
    wallThicknessM?: number;
    floorLevelM?: number;
    ceilingType?: CeilingType;
    ceilingSlopeDeg?: number;
    shapeMode?: RoomShapeMode;
    cutoutWidthM?: number;
    cutoutDepthM?: number;
  }) => void;

  moveVertex: (vertexId: string, x: number, z: number) => void;
  addVertexOnWall: (wallId: string) => void;
  removeVertex: (vertexId: string) => void;
  updateWallSegment: (wallId: string, patch: Partial<WallSegment>) => void;

  addOpening: (opening: Omit<WallOpening, 'id'>) => void;
  updateOpening: (openingId: string, patch: Partial<WallOpening>) => void;
  removeOpening: (openingId: string) => void;

  addPartition: (x1: number, z1: number, x2: number, z2: number) => void;
  removePartition: (partitionId: string) => void;
  addColumn: (x: number, z: number, widthM?: number, depthM?: number) => void;
  removeColumn: (columnId: string) => void;

  selectSurface: (surfaceId: string | null) => void;
  selectWall: (wallId: string | null) => void;
  selectAsset: (instanceId: string | null) => void;

  applyTileToSurface: (surfaceId: string, tile: TileSpec) => void;
  applyTileToAllWalls: (tile: TileSpec) => void;
  updateTileAssignment: (surfaceId: string, patch: Partial<TileAssignment>) => void;

  addAssetFromLibrary: (asset: LibraryAsset, pos?: [number, number, number]) => PlacedAsset | null;
  updateAssetTransform: (
    instanceId: string,
    patch: Partial<Pick<PlacedAsset, 'position' | 'rotation' | 'scale' | 'locked'>>
  ) => void;
  duplicateAsset: (instanceId: string) => void;
  deleteAsset: (instanceId: string) => void;
  replaceAsset: (instanceId: string, nextAsset: LibraryAsset) => void;
  applyRecommendedAssets: () => void;

  setLighting: (lighting: LightingPresetId) => void;
  setCameraPreset: (preset: CameraPresetId, patch?: Partial<CameraConfig>) => void;
  setRenderSettings: (patch: Partial<RenderSettings>) => void;
  updateSharingSettings: (patch: Partial<SharingSettings>) => void;

  saveProject: (customName?: string, customerName?: string) => CustomSpaceProject | null;
  saveProjectAs: (newName: string) => CustomSpaceProject | null;
  duplicateSavedProject: (projectId: string) => void;
  renameSavedProject: (projectId: string, name: string) => void;
  openSavedCustomProject: (projectId: string) => void;
  deleteSavedCustomProject: (projectId: string) => void;
  createVersionSnapshot: (label?: string) => void;
  restoreVersion: (versionId: string) => void;
  getProjectByShareId: (shareId: string) => CustomSpaceProject | null;

  undo: () => void;
  redo: () => void;
}

function commitProjectChange(
  state: CustomSpaceStoreState,
  updater: (proj: CustomSpaceProject) => CustomSpaceProject,
  recordHistory = true
): Partial<CustomSpaceStoreState> {
  if (!state.activeProject) return {};
  const nextProj = updater(state.activeProject);
  const withTimestamp: CustomSpaceProject = {
    ...nextProj,
    updatedAt: new Date().toISOString(),
  };

  // Auto-save every edit to savedProjects & localStorage so users never lose work
  const existsInSaved = state.savedProjects.some((p) => p.id === withTimestamp.id);
  const nextSaved = existsInSaved
    ? state.savedProjects.map((p) => (p.id === withTimestamp.id ? withTimestamp : p))
    : [withTimestamp, ...state.savedProjects];
  writeStoredCustomProjects(nextSaved);

  return {
    activeProject: withTimestamp,
    savedProjects: nextSaved,
    past: recordHistory
      ? [...state.past.slice(-29), structuredClone(state.activeProject)]
      : state.past,
    future: recordHistory ? [] : state.future,
  };
}

export const useCustomSpaceStore = create<CustomSpaceStoreState>((set, get) => ({
  isOpen: false,
  step: 1,
  activeProject: null,
  savedProjects: readStoredCustomProjects(),

  selectedSurfaceId: 'floor',
  selectedAssetInstanceId: null,
  selectedWallId: null,

  assetLibrary: [],
  assetLibraryLoading: false,

  past: [],
  future: [],

  openCreateSpaces: () => {
    const existingCount = get().savedProjects.length;
    const project = createInitialProject('custom');
    project.name = `Project ${existingCount + 1}`;
    set({
      isOpen: true,
      step: 1,
      activeProject: project,
      selectedSurfaceId: 'floor',
      selectedAssetInstanceId: null,
      selectedWallId: project.roomGeometry.wallSegments[0]?.id ?? null,
      past: [],
      future: [],
    });
    void get().loadAssetLibrary();
  },

  closeCreateSpaces: () => {
    set({
      isOpen: false,
      selectedAssetInstanceId: null,
    });
  },

  setStep: (step) => set({ step }),

  startSpaceWithCategory: (category) => {
    const project = createInitialProject(category);
    set({
      isOpen: true,
      step: 2,
      activeProject: project,
      selectedSurfaceId: 'floor',
      selectedWallId: project.roomGeometry.wallSegments[0]?.id ?? null,
      selectedAssetInstanceId: null,
      past: [],
      future: [],
    });
    void get().loadAssetLibrary();
  },

  loadAssetLibrary: async () => {
    if (get().assetLibrary.length > 0 || get().assetLibraryLoading) return;
    set({ assetLibraryLoading: true });
    try {
      const res = await fetch('/library/catalog_master.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw: LibraryAsset[] = await res.json();
      const licensed = raw.filter(isAssetLicensed);
      set({ assetLibrary: licensed, assetLibraryLoading: false });
    } catch {
      set({ assetLibraryLoading: false });
    }
  },

  setProjectName: (name) =>
    set((state) =>
      commitProjectChange(state, (proj) => ({ ...proj, name }), false)
    ),

  setSpaceType: (spaceType) =>
    set((state) =>
      commitProjectChange(state, (proj) => ({ ...proj, spaceType }), false)
    ),

  setCustomPolygon: (vertices) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        if (vertices.length < 3) return proj;
        const g = proj.roomGeometry;
        const nextGeo = createRoomGeometryFromPolygon(
          vertices,
          g.heightM,
          g.wallThicknessM,
          g.ceilingType,
          g.floorLevelM
        );
        const preset = getSpacePreset(proj.spaceType);
        const surfaces = deriveSurfaces(nextGeo);
        const tileAssignments = syncTileAssignmentsForSurfaces(
          nextGeo,
          proj.tileAssignments,
          preset.defaultFloorTileId,
          preset.defaultWallTileId
        );
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces,
          tileAssignments,
          assets: proj.assets.map((a) => clampAssetToRoomBounds(a, nextGeo)),
        };
      })
    ),

  setMeasurementUnit: (unit) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({ ...proj, measurementUnit: unit }),
        false
      )
    ),

  updateDimensions: (patch) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const g = proj.roomGeometry;
        const preset = getSpacePreset(proj.spaceType);
        const nextGeo = createRoomGeometry({
          shapeMode: patch.shapeMode ?? g.shapeMode,
          widthM: patch.widthM ?? g.widthM,
          lengthM: patch.lengthM ?? g.lengthM,
          heightM: patch.heightM ?? g.heightM,
          wallThicknessM: patch.wallThicknessM ?? g.wallThicknessM,
          floorLevelM: patch.floorLevelM ?? g.floorLevelM,
          ceilingType: patch.ceilingType ?? g.ceilingType,
          ceilingSlopeDeg: patch.ceilingSlopeDeg ?? g.ceilingSlopeDeg,
          cutoutWidthM: patch.cutoutWidthM ?? g.cutoutWidthM,
          cutoutDepthM: patch.cutoutDepthM ?? g.cutoutDepthM,
          isExteriorOrOpen: false,
          existingOpenings: g.openings,
        });

        nextGeo.partitions = g.partitions;
        nextGeo.columns = g.columns;

        const surfaces = deriveSurfaces(nextGeo);
        const tileAssignments = syncTileAssignmentsForSurfaces(
          nextGeo,
          proj.tileAssignments,
          preset.defaultFloorTileId,
          preset.defaultWallTileId
        );
        const clampedAssets = proj.assets.map((a) => clampAssetToRoomBounds(a, nextGeo));

        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces,
          tileAssignments,
          assets: clampedAssets,
        };
      })
    ),

  moveVertex: (vertexId, x, z) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => {
          const preset = getSpacePreset(proj.spaceType);
          const nextVertices = proj.roomGeometry.vertices.map((v) =>
            v.id === vertexId ? { ...v, x, z } : v
          );
          const bounds = getPolygonBounds(nextVertices);
          const nextGeo: RoomGeometry = {
            ...proj.roomGeometry,
            shapeMode: 'polygon',
            widthM: Number(bounds.width.toFixed(2)),
            lengthM: Number(bounds.depth.toFixed(2)),
            vertices: nextVertices,
          };
          const surfaces = deriveSurfaces(nextGeo);
          const tileAssignments = syncTileAssignmentsForSurfaces(
            nextGeo,
            proj.tileAssignments,
            preset.defaultFloorTileId,
            preset.defaultWallTileId
          );
          return {
            ...proj,
            roomGeometry: nextGeo,
            surfaces,
            tileAssignments,
          };
        },
        false
      )
    ),

  addVertexOnWall: (wallId) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const g = proj.roomGeometry;
        const wall = g.wallSegments.find((w) => w.id === wallId);
        if (!wall) return proj;
        const pts = getWallEndpoints(wall, g.vertices);
        if (!pts) return proj;
        const idx = g.vertices.findIndex((v) => v.id === wall.startVertexId);
        if (idx < 0) return proj;

        const newVertex = {
          id: `v_${Date.now()}`,
          x: Number(((pts.start.x + pts.end.x) / 2).toFixed(2)),
          z: Number(((pts.start.z + pts.end.z) / 2).toFixed(2)),
        };

        const nextVertices = [
          ...g.vertices.slice(0, idx + 1),
          newVertex,
          ...g.vertices.slice(idx + 1),
        ];
        const nextWalls = buildWallSegmentsFromVertices(
          nextVertices,
          g.heightM,
          g.wallThicknessM,
          'polygon'
        );
        const nextGeo: RoomGeometry = {
          ...g,
          shapeMode: 'polygon',
          vertices: nextVertices,
          wallSegments: nextWalls,
        };
        const preset = getSpacePreset(proj.spaceType);
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
          tileAssignments: syncTileAssignmentsForSurfaces(
            nextGeo,
            proj.tileAssignments,
            preset.defaultFloorTileId,
            preset.defaultWallTileId
          ),
        };
      })
    ),

  removeVertex: (vertexId) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const g = proj.roomGeometry;
        if (g.vertices.length <= 3) return proj;
        const nextVertices = g.vertices.filter((v) => v.id !== vertexId);
        const nextWalls = buildWallSegmentsFromVertices(
          nextVertices,
          g.heightM,
          g.wallThicknessM,
          'polygon'
        );
        const nextGeo: RoomGeometry = {
          ...g,
          shapeMode: 'polygon',
          vertices: nextVertices,
          wallSegments: nextWalls,
          openings: g.openings.filter((o) => nextWalls.some((w) => w.id === o.wallId)),
        };
        const preset = getSpacePreset(proj.spaceType);
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
          tileAssignments: syncTileAssignmentsForSurfaces(
            nextGeo,
            proj.tileAssignments,
            preset.defaultFloorTileId,
            preset.defaultWallTileId
          ),
        };
      })
    ),

  updateWallSegment: (wallId, patch) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const nextWalls = proj.roomGeometry.wallSegments.map((w) =>
          w.id === wallId ? { ...w, ...patch } : w
        );
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          wallSegments: nextWalls,
        };
        const preset = getSpacePreset(proj.spaceType);
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
          tileAssignments: syncTileAssignmentsForSurfaces(
            nextGeo,
            proj.tileAssignments,
            preset.defaultFloorTileId,
            preset.defaultWallTileId
          ),
        };
      })
    ),

  addOpening: (openingInput) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const opening: WallOpening = {
          ...openingInput,
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        };
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          openings: [...proj.roomGeometry.openings, opening],
        };
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
        };
      })
    ),

  updateOpening: (openingId, patch) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          openings: proj.roomGeometry.openings.map((o) =>
            o.id === openingId ? { ...o, ...patch } : o
          ),
        };
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
        };
      })
    ),

  removeOpening: (openingId) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          openings: proj.roomGeometry.openings.filter((o) => o.id !== openingId),
        };
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
        };
      })
    ),

  addPartition: (x1, z1, x2, z2) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const id = `part_${Date.now()}`;
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          partitions: [
            ...proj.roomGeometry.partitions,
            {
              id,
              label: `Partition ${proj.roomGeometry.partitions.length + 1}`,
              x1,
              z1,
              x2,
              z2,
              heightM: proj.roomGeometry.heightM,
              thicknessM: 0.12,
            },
          ],
        };
        const preset = getSpacePreset(proj.spaceType);
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
          tileAssignments: syncTileAssignmentsForSurfaces(
            nextGeo,
            proj.tileAssignments,
            preset.defaultFloorTileId,
            preset.defaultWallTileId
          ),
        };
      })
    ),

  removePartition: (partitionId) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const nextGeo: RoomGeometry = {
          ...proj.roomGeometry,
          partitions: proj.roomGeometry.partitions.filter((p) => p.id !== partitionId),
        };
        return {
          ...proj,
          roomGeometry: nextGeo,
          surfaces: deriveSurfaces(nextGeo),
        };
      })
    ),

  addColumn: (x, z, widthM = 0.35, depthM = 0.35) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const col: RoomColumn = {
          id: `col_${Date.now()}`,
          label: `Column ${proj.roomGeometry.columns.length + 1}`,
          x,
          z,
          widthM,
          depthM,
          heightM: proj.roomGeometry.heightM,
        };
        return {
          ...proj,
          roomGeometry: {
            ...proj.roomGeometry,
            columns: [...proj.roomGeometry.columns, col],
          },
        };
      })
    ),

  removeColumn: (columnId) =>
    set((state) =>
      commitProjectChange(state, (proj) => ({
        ...proj,
        roomGeometry: {
          ...proj.roomGeometry,
          columns: proj.roomGeometry.columns.filter((c) => c.id !== columnId),
        },
      }))
    ),

  selectSurface: (surfaceId) => set({ selectedSurfaceId: surfaceId }),
  selectWall: (wallId) => set({ selectedWallId: wallId, selectedSurfaceId: wallId }),
  selectAsset: (instanceId) => set({ selectedAssetInstanceId: instanceId }),

  applyTileToSurface: (surfaceId, tile) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const prev = proj.tileAssignments[surfaceId] ?? makeDefaultTileAssignment(surfaceId, tile.id);
        return {
          ...proj,
          tileAssignments: {
            ...proj.tileAssignments,
            [surfaceId]: {
              ...prev,
              productId: tile.id,
              tileWidthMm: tile.sizeMm[0],
              tileHeightMm: tile.sizeMm[1],
            },
          },
        };
      })
    ),

  applyTileToAllWalls: (tile) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const next = { ...proj.tileAssignments };
        for (const s of proj.surfaces) {
          if (s.type === 'wall' || s.type === 'exterior' || s.type === 'partition') {
            const prev = next[s.id] ?? makeDefaultTileAssignment(s.id, tile.id);
            next[s.id] = {
              ...prev,
              productId: tile.id,
              tileWidthMm: tile.sizeMm[0],
              tileHeightMm: tile.sizeMm[1],
            };
          }
        }
        return { ...proj, tileAssignments: next };
      })
    ),

  updateTileAssignment: (surfaceId, patch) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const prev = proj.tileAssignments[surfaceId];
        if (!prev) return proj;
        const nextPattern = patch.patternType ?? prev.patternType;
        const nextCutting = patch.cutting ?? {
          ...prev.cutting,
          wastagePercent:
            patch.patternType && patch.patternType !== prev.patternType
              ? getDefaultWastagePercent(nextPattern)
              : prev.cutting.wastagePercent,
        };
        return {
          ...proj,
          tileAssignments: {
            ...proj.tileAssignments,
            [surfaceId]: {
              ...prev,
              ...patch,
              cutting: nextCutting,
            },
          },
        };
      })
    ),

  addAssetFromLibrary: (asset, pos) => {
    const state = get();
    if (!state.activeProject) return null;
    const placed = clampAssetToRoomBounds(
      createPlacedAssetFromLibrary(
        asset,
        state.activeProject.roomGeometry,
        state.activeProject.assets,
        pos
      ),
      state.activeProject.roomGeometry
    );
    set((s) => ({
      ...commitProjectChange(s, (proj) => ({
        ...proj,
        assets: [...proj.assets, placed],
      })),
      selectedAssetInstanceId: placed.instanceId,
    }));
    return placed;
  },

  updateAssetTransform: (instanceId, patch) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({
          ...proj,
          assets: proj.assets.map((a) => {
            if (a.instanceId !== instanceId) return a;
            const merged = { ...a, ...patch };
            return clampAssetToRoomBounds(merged, proj.roomGeometry);
          }),
        }),
        false
      )
    ),

  duplicateAsset: (instanceId) =>
    set((state) => {
      const target = state.activeProject?.assets.find((a) => a.instanceId === instanceId);
      if (!target) return {};
      const copy: PlacedAsset = {
        ...structuredClone(target),
        instanceId: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        position: [target.position[0] + 0.35, target.position[1], target.position[2] + 0.35],
      };
      return {
        ...commitProjectChange(state, (proj) => ({
          ...proj,
          assets: [...proj.assets, clampAssetToRoomBounds(copy, proj.roomGeometry)],
        })),
        selectedAssetInstanceId: copy.instanceId,
      };
    }),

  deleteAsset: (instanceId) =>
    set((state) => ({
      ...commitProjectChange(state, (proj) => ({
        ...proj,
        assets: proj.assets.filter((a) => a.instanceId !== instanceId),
      })),
      selectedAssetInstanceId:
        state.selectedAssetInstanceId === instanceId ? null : state.selectedAssetInstanceId,
    })),

  replaceAsset: (instanceId, nextAsset) =>
    set((state) =>
      commitProjectChange(state, (proj) => ({
        ...proj,
        assets: proj.assets.map((a) =>
          a.instanceId === instanceId
            ? {
                ...a,
                assetId: nextAsset.id,
                name: nextAsset.id,
                modelUrl: `/library/${nextAsset.file}`,
                category: nextAsset.category,
                set: nextAsset.set,
                sizeM: [...nextAsset.size_m],
              }
            : a
        ),
      }))
    ),

  applyRecommendedAssets: () =>
    set((state) => {
      if (!state.activeProject) return {};
      const recs = buildRecommendedAssets(
        state.activeProject.spaceType,
        state.activeProject.roomGeometry,
        state.assetLibrary
      );
      return {
        ...commitProjectChange(state, (proj) => ({
          ...proj,
          assets: [...proj.assets, ...recs],
        })),
        selectedAssetInstanceId: recs[0]?.instanceId ?? state.selectedAssetInstanceId,
      };
    }),

  setLighting: (lighting) =>
    set((state) =>
      commitProjectChange(state, (proj) => ({ ...proj, lighting }), false)
    ),

  setCameraPreset: (preset, patch) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({
          ...proj,
          camera: { ...proj.camera, preset, ...patch },
        }),
        false
      )
    ),

  setRenderSettings: (patch) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({
          ...proj,
          renderSettings: { ...proj.renderSettings, ...patch },
        }),
        false
      )
    ),

  updateSharingSettings: (patch) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({
          ...proj,
          sharingSettings: { ...proj.sharingSettings, ...patch },
        }),
        false
      )
    ),

  saveProject: (customName, customerName) => {
    const state = get();
    if (!state.activeProject) return null;
    const now = new Date().toISOString();
    const updated: CustomSpaceProject = {
      ...structuredClone(state.activeProject),
      name: customName?.trim() || state.activeProject.name,
      customerName: customerName?.trim() || state.activeProject.customerName,
      updatedAt: now,
    };

    const exists = state.savedProjects.some((p) => p.id === updated.id);
    const nextSaved = exists
      ? state.savedProjects.map((p) => (p.id === updated.id ? updated : p))
      : [updated, ...state.savedProjects];

    writeStoredCustomProjects(nextSaved);
    set({ activeProject: updated, savedProjects: nextSaved });
    return updated;
  },

  saveProjectAs: (newName) => {
    const state = get();
    if (!state.activeProject) return null;
    const now = new Date().toISOString();
    const copy: CustomSpaceProject = {
      ...structuredClone(state.activeProject),
      id: `cspace-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim() || `${state.activeProject.name} (Copy)`,
      sharingSettings: {
        shareId: `share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        isPublic: true,
        revoked: false,
        allowDownload: true,
      },
      createdAt: now,
      updatedAt: now,
    };
    const nextSaved = [copy, ...state.savedProjects];
    writeStoredCustomProjects(nextSaved);
    set({ activeProject: copy, savedProjects: nextSaved });
    return copy;
  },

  duplicateSavedProject: (projectId) => {
    const state = get();
    const found = state.savedProjects.find((p) => p.id === projectId);
    if (!found) return;
    const now = new Date().toISOString();
    const copy: CustomSpaceProject = {
      ...structuredClone(found),
      id: `cspace-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${found.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    const nextSaved = [copy, ...state.savedProjects];
    writeStoredCustomProjects(nextSaved);
    set({ savedProjects: nextSaved });
  },

  renameSavedProject: (projectId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    set((state) => {
      const nextSaved = state.savedProjects.map((p) =>
        p.id === projectId ? { ...p, name: trimmed, updatedAt: new Date().toISOString() } : p
      );
      writeStoredCustomProjects(nextSaved);
      const nextActive =
        state.activeProject?.id === projectId
          ? { ...state.activeProject, name: trimmed }
          : state.activeProject;
      return { savedProjects: nextSaved, activeProject: nextActive };
    });
  },

  openSavedCustomProject: (projectId) => {
    const found = get().savedProjects.find((p) => p.id === projectId);
    if (!found) return;
    set({
      isOpen: true,
      step: 5,
      activeProject: structuredClone(found),
      selectedSurfaceId: 'floor',
      selectedAssetInstanceId: null,
      past: [],
      future: [],
    });
    void get().loadAssetLibrary();
  },

  deleteSavedCustomProject: (projectId) =>
    set((state) => {
      const nextSaved = state.savedProjects.filter((p) => p.id !== projectId);
      writeStoredCustomProjects(nextSaved);
      return { savedProjects: nextSaved };
    }),

  createVersionSnapshot: (label) =>
    set((state) =>
      commitProjectChange(
        state,
        (proj) => ({
          ...proj,
          versions: [
            {
              versionId: `ver-${Date.now()}`,
              label: label?.trim() || `Version ${proj.versions.length + 1}`,
              savedAt: new Date().toISOString(),
              roomGeometry: structuredClone(proj.roomGeometry),
              tileAssignments: structuredClone(proj.tileAssignments),
              assets: structuredClone(proj.assets),
              lighting: proj.lighting,
            },
            ...proj.versions,
          ].slice(0, 15),
        }),
        false
      )
    ),

  restoreVersion: (versionId) =>
    set((state) =>
      commitProjectChange(state, (proj) => {
        const snap = proj.versions.find((v) => v.versionId === versionId);
        if (!snap) return proj;
        const geo = structuredClone(snap.roomGeometry);
        return {
          ...proj,
          roomGeometry: geo,
          surfaces: deriveSurfaces(geo),
          tileAssignments: structuredClone(snap.tileAssignments),
          assets: structuredClone(snap.assets),
          lighting: snap.lighting,
        };
      })
    ),

  getProjectByShareId: (shareId) => {
    const all = get().savedProjects;
    const active = get().activeProject;
    if (active && active.sharingSettings.shareId === shareId) return active;
    return all.find((p) => p.sharingSettings.shareId === shareId) ?? null;
  },

  undo: () =>
    set((state) => {
      if (state.past.length === 0 || !state.activeProject) return {};
      const previous = state.past[state.past.length - 1];
      return {
        activeProject: previous,
        past: state.past.slice(0, -1),
        future: [structuredClone(state.activeProject), ...state.future],
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0 || !state.activeProject) return {};
      const next = state.future[0];
      return {
        activeProject: next,
        past: [...state.past, structuredClone(state.activeProject)],
        future: state.future.slice(1),
      };
    }),
}));
