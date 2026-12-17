export type TileFinish = 'glossy' | 'high_gloss' | 'matt';
export type TilePattern =
  | 'straight'
  | 'brick'
  | 'brick_1_3'
  | 'diagonal'
  | 'herringbone'
  | '3_columns'
  | '3_rows'
  | '8_rows'
  | '8_columns'
  | 'border_4'
  | 'alternate_row'
  | 'checkerboard';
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
  slotTileIds?: string[];
  sizeMm: [number, number];
  grout: GroutConfig;
  pattern: TilePattern;
}
