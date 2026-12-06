import type { SurfaceId, SurfaceTileState } from './tile';

export interface SavedProject {
  id: string;
  name: string;
  roomId: string;
  layoutUrl: string;
  updatedAt: string;
  surfaces: Record<SurfaceId, SurfaceTileState>;
}
