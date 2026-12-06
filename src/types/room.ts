import type { SurfaceId } from './tile';

export interface SurfaceLayoutSpec {
  id: SurfaceId;
  label: string;
  size: [number, number]; // [widthM, heightM]
  defaultTileId: string;
}

export interface PlacedFixtureSpec {
  id: string;
  model: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

export interface RoomLayout {
  id: string;
  name: string;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  lightmap: string | null;
  camera: {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
  };
  cutawayWall: string;
  surfaces: SurfaceLayoutSpec[];
  fixtures: PlacedFixtureSpec[];
}

export interface RoomCardItem {
  id: string;
  title: string;
  subtitle: string;
  available: boolean;
  layoutUrl?: string;
  imageUrl?: string;
  badge?: string;
}

export interface RoomLayoutOption {
  id: string;
  name: string;
  dimensionsLabel: string;
  layoutUrl: string;
  thumbnailUrl: string;
}
