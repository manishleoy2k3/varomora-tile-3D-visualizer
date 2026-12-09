import type {
  CameraPresetId,
  CeilingType,
  LightingPresetId,
  MeasurementUnit,
  SpaceCategory,
  TilePatternType,
} from '../types';

export type AIProgressStage =
  | 'understanding'
  | 'tiles'
  | 'assets'
  | 'layout'
  | 'building'
  | 'preparing';

export type DesignStyle =
  | 'luxury'
  | 'modern'
  | 'minimalist'
  | 'contemporary'
  | 'traditional'
  | 'industrial'
  | 'scandinavian'
  | 'hotel'
  | 'commercial';

export interface TilePreference {
  surface: 'floor' | 'wall' | 'feature_wall';
  colorKeywords: string[];
  materialKeywords: string[];
  finishKeywords: string[];
  pattern?: TilePatternType;
  dimensionsMm?: [number, number];
  bookMatch?: boolean;
  groutPreference?: 'thin' | 'standard' | 'wide';
}

export interface AssetRequest {
  role: string;
  keywords: string[];
  finishPreference?: string;
  placementHint?: string;
}

export interface PlacementConstraint {
  subjectRole: string;
  relation: 'against' | 'behind' | 'near' | 'away_from' | 'corner' | 'facing' | 'beside';
  target: string;
}

export interface AIDesignRequirements {
  spaceType: SpaceCategory;
  dimensions: {
    length: number | null;
    width: number | null;
    height: number | null;
    unit: MeasurementUnit;
    hasExplicitDimensions: boolean;
    hasExplicitHeight: boolean;
  };
  designStyle: DesignStyle;
  ceilingType: CeilingType;
  tilePreferences: TilePreference[];
  requestedAssets: AssetRequest[];
  placementConstraints: PlacementConstraint[];
  lightingPreset: LightingPresetId;
  assumedDefaults: string[];
  missingRequired: ('dimensions' | 'spaceType')[];
  rawPrompt: string;
}

export interface AISceneSurfaceSpec {
  surfaceId: string;
  surfaceType: 'floor' | 'wall' | 'feature-wall' | 'ceiling';
  wallReference?: string;
  productId: string;
  pattern: TilePatternType;
  rotationDeg: number;
  groutWidthMm: number;
  groutColorHex: string;
  bookMatch?: boolean;
}

export interface AISceneAssetSpec {
  assetId: string;
  role: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  anchor: 'floor' | 'floor_wall' | 'wall' | 'ceiling' | 'counter' | 'opening';
  finishVariant?: string;
}

export interface AISceneSpec {
  schemaVersion: '1.0';
  project: {
    name: string;
    spaceType: SpaceCategory;
    designStyle: DesignStyle;
  };
  room: {
    geometryType: 'rectangular';
    unit: MeasurementUnit;
    length: number;
    width: number;
    height: number;
    wallThicknessM: number;
    ceiling: {
      type: CeilingType;
    };
  };
  surfaces: AISceneSurfaceSpec[];
  assets: AISceneAssetSpec[];
  lighting: {
    preset: LightingPresetId;
  };
  camera: {
    initialView: CameraPresetId;
  };
  metadata?: {
    prompt: string;
    assumedDefaults: string[];
    explanation: string;
  };
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  requirements?: AIDesignRequirements;
}
