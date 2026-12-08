import type { TileFinish } from '../../types/tile';

export type SpaceCategory =
  | 'bathroom'
  | 'bedroom'
  | 'living'
  | 'kitchen'
  | 'elevation'
  | 'parking'
  | 'balcony'
  | 'corridor'
  | 'office'
  | 'custom';

export type MeasurementUnit = 'ft_in' | 'in' | 'm' | 'cm' | 'mm';

export type RoomShapeMode =
  | 'rectangle'
  | 'square'
  | 'l_shape'
  | 'u_shape'
  | 'polygon'
  | 'open_plan';

export type CeilingType = 'flat' | 'sloped' | 'open';

export type WizardStep = 1 | 2 | 3 | 4 | 5;

export interface RoomVertex {
  id: string;
  x: number; // meters
  z: number; // meters
}

export interface WallSegment {
  id: string;
  label: string;
  startVertexId: string;
  endVertexId: string;
  heightM: number;
  thicknessM: number;
  isExterior?: boolean;
  isOpen?: boolean; // for open-sided spaces (e.g. balcony/elevation/parking)
}

export type OpeningType = 'door' | 'window' | 'opening' | 'niche';

export interface WallOpening {
  id: string;
  wallId: string;
  type: OpeningType;
  label: string;
  offsetAlongWallM: number; // distance from wall start to opening center
  sillHeightM: number; // distance from floor to bottom of opening
  widthM: number;
  heightM: number;
  depthM?: number; // for niches
  modelUrl?: string;
}

export interface PartitionWall {
  id: string;
  label: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  heightM: number;
  thicknessM: number;
}

export interface RoomColumn {
  id: string;
  label: string;
  x: number;
  z: number;
  widthM: number;
  depthM: number;
  heightM: number;
}

export interface RoomGeometry {
  shapeMode: RoomShapeMode;
  lengthM: number; // Z-axis span
  widthM: number; // X-axis span
  heightM: number;
  wallThicknessM: number;
  floorLevelM: number;
  ceilingType: CeilingType;
  ceilingSlopeDeg?: number;
  // L-shape / U-shape cutout dimensions
  cutoutWidthM?: number;
  cutoutDepthM?: number;
  vertices: RoomVertex[];
  wallSegments: WallSegment[];
  openings: WallOpening[];
  partitions: PartitionWall[];
  columns: RoomColumn[];
}

export type CustomSurfaceType =
  | 'floor'
  | 'wall'
  | 'ceiling'
  | 'partition'
  | 'exterior'
  | 'custom';

export interface CustomSurface {
  id: string;
  type: CustomSurfaceType;
  label: string;
  wallId?: string;
  partitionId?: string;
  widthM: number;
  heightM: number;
  areaSqM: number;
  deductedAreaSqM: number;
  netAreaSqM: number;
}

export type TilePatternType =
  | 'straight'
  | 'brick'
  | 'offset'
  | 'herringbone'
  | 'chevron'
  | 'basket_weave'
  | 'diagonal'
  | 'checkerboard'
  | 'book_match'
  | '3_columns'
  | '3_rows'
  | '8_rows'
  | '8_columns'
  | 'border_4'
  | 'alternate_row'
  | 'custom';

export interface BookMatchConfig {
  enabled: boolean;
  sequence: 'AB' | 'ABCD' | 'mirror_h' | 'mirror_v';
}

export interface CuttingConfig {
  enabled: boolean;
  cutMode: 'full' | 'half' | 'quarter' | 'custom';
  cutWidthMm: number;
  cutHeightMm: number;
  startEdge: 'left' | 'right' | 'center';
  wastagePercent: number;
}

export interface TileAssignment {
  surfaceId: string;
  productId: string;
  materialId?: string;
  tileWidthMm: number;
  tileHeightMm: number;
  rotationDeg: number;
  scale: number;
  offsetX: number; // 0..1
  offsetY: number; // 0..1
  patternType: TilePatternType;
  groutWidthMm: number;
  groutColorHex: string;
  tileSpacingMm: number;
  alignment: 'left' | 'center' | 'right';
  secondaryProductId?: string; // for checkerboard / feature strip / border
  slotProductIds?: string[]; // multi-tile slot assignments (1..8)
  borderEnabled?: boolean;
  featureStripEnabled?: boolean;
  bookMatch: BookMatchConfig;
  cutting: CuttingConfig;
}

export interface LibraryAsset {
  id: string;
  file: string;
  license: string;
  category: string;
  anchor: 'floor' | 'floor_wall' | 'wall' | 'ceiling' | 'counter' | 'opening' | string;
  style?: string;
  finishes?: string[];
  bounds_min: [number, number, number];
  bounds_max: [number, number, number];
  size_m: [number, number, number];
  triangles: number;
  set: string;
}

export interface PlacedAsset {
  instanceId: string;
  assetId: string;
  name: string;
  modelUrl: string;
  category: string;
  set: string;
  position: [number, number, number];
  rotation: [number, number, number]; // radians
  scale: [number, number, number];
  sizeM: [number, number, number];
  anchorSurface: string;
  locked?: boolean;
  metadata?: Record<string, string>;
}

export type LightingPresetId =
  | 'bright_daylight'
  | 'soft_daylight'
  | 'warm_luxury'
  | 'cool_modern'
  | 'evening'
  | 'spa'
  | 'dramatic'
  | 'night';

export type CameraPresetId =
  | 'orbit'
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'top'
  | 'isometric'
  | 'walkthrough'
  | '360';

export interface CameraConfig {
  preset: CameraPresetId;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  walkthroughHeightM: number;
}

export interface RenderSettings {
  quality: 'realtime' | 'high' | 'ultra_4k' | 'native_8k';
  shadows: boolean;
  reflections: boolean;
  ambientOcclusion: boolean;
}

export interface SharingSettings {
  shareId: string;
  isPublic: boolean;
  revoked: boolean;
  allowDownload: boolean;
  sharedAt?: string;
}

export interface ProjectVersionSnapshot {
  versionId: string;
  label: string;
  savedAt: string;
  roomGeometry: RoomGeometry;
  tileAssignments: Record<string, TileAssignment>;
  assets: PlacedAsset[];
  lighting: LightingPresetId;
}

export interface CustomSpaceProject {
  id: string;
  name: string;
  customerName?: string;
  spaceType: SpaceCategory;
  schemaVersion: number;
  measurementUnit: MeasurementUnit;
  roomGeometry: RoomGeometry;
  surfaces: CustomSurface[];
  tileAssignments: Record<string, TileAssignment>;
  assets: PlacedAsset[];
  lighting: LightingPresetId;
  camera: CameraConfig;
  renderSettings: RenderSettings;
  sharingSettings: SharingSettings;
  versions: ProjectVersionSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface SpacePresetMeta {
  id: SpaceCategory;
  title: string;
  subtitle: string;
  defaultDimensionsM: { width: number; length: number; height: number };
  recommendedAssetSets: string[];
  recommendedCategories: string[];
  defaultLighting: LightingPresetId;
  defaultOpenings: boolean;
  defaultFloorTileId: string;
  defaultWallTileId: string;
  accentColor: string;
}

export interface TileMaterialStatus {
  valid: boolean;
  status: 'ready' | 'fallback_color' | 'needs_review';
  finish: TileFinish;
  reason?: string;
}
