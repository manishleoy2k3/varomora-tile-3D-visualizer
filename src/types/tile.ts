export type TileFinish = 'glossy' | 'matt';
export type TilePattern = 'straight' | 'brick' | 'diagonal';
export type SurfaceId = 'floor' | 'wall_back' | 'wall_left' | 'wall_right';

export interface TileSpec {
  id: string;
  name: string;
  collection: string;
  company: string;
  sizeMm: [number, number]; // [width, height] in mm
  finish: TileFinish;
  albedoUrl: string;
  thumbnailUrl: string;
  baseColorHex: string;
}

export interface GroutConfig {
  widthMm: number;
  colorHex: string;
}

export interface SurfaceTileState {
  tileId: string;
  sizeMm: [number, number];
  grout: GroutConfig;
  pattern: TilePattern;
}
