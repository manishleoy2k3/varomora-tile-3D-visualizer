import { create } from 'zustand';
import type { AppTab } from '../types/navigation';
import type { RoomLayout } from '../types/room';
import type {
  GroutConfig,
  SurfaceId,
  SurfaceTileState,
  TilePattern,
  TileSpec,
} from '../types/tile';

const DEFAULT_GROUT: GroutConfig = {
  widthMm: 2,
  colorHex: '#d8d4cc',
};

const INITIAL_SURFACES: Record<SurfaceId, SurfaceTileState> = {
  floor: {
    tileId: 'varmora-concrete-ash',
    sizeMm: [600, 600],
    grout: { ...DEFAULT_GROUT },
    pattern: 'straight',
  },
  wall_back: {
    tileId: 'varmora-florica-ivory',
    sizeMm: [600, 1200],
    grout: { ...DEFAULT_GROUT },
    pattern: 'straight',
  },
  wall_left: {
    tileId: 'varmora-statuario-white',
    sizeMm: [600, 1200],
    grout: { ...DEFAULT_GROUT },
    pattern: 'straight',
  },
  wall_right: {
    tileId: 'varmora-travertine-beige',
    sizeMm: [300, 600],
    grout: { ...DEFAULT_GROUT },
    pattern: 'brick',
  },
};

export interface TileStoreState {
  activeTab: AppTab;
  activeRoomId: string | null;
  roomLayout: RoomLayout | null;
  layoutLoading: boolean;
  layoutError: string | null;

  catalogue: TileSpec[];
  catalogueLoading: boolean;
  catalogueOpen: boolean;
  quickDesignTileIds: string[];

  selectedSurface: SurfaceId;
  surfaces: Record<SurfaceId, SurfaceTileState>;

  setActiveTab: (tab: AppTab) => void;
  openRoom: (roomId: string | null) => void;
  setCatalogueOpen: (open: boolean) => void;
  selectSurface: (surface: SurfaceId) => void;

  loadCatalogue: () => Promise<void>;
  loadRoomLayout: (url: string) => Promise<void>;

  applyTileToSurface: (surface: SurfaceId, tile: TileSpec) => void;
  toggleQuickDesignTile: (tileId: string) => void;
  updateGrout: (surface: SurfaceId, grout: Partial<GroutConfig>) => void;
  updatePattern: (surface: SurfaceId, pattern: TilePattern) => void;
  updateTileSize: (surface: SurfaceId, sizeMm: [number, number]) => void;
}

export const useTileStore = create<TileStoreState>((set, get) => ({
  activeTab: 'home',
  activeRoomId: null,
  roomLayout: null,
  layoutLoading: false,
  layoutError: null,

  catalogue: [],
  catalogueLoading: false,
  catalogueOpen: false,
  quickDesignTileIds: [
    'varmora-florica-ivory',
    'varmora-statuario-white',
    'varmora-concrete-ash',
    'varmora-travertine-beige',
  ],

  selectedSurface: 'wall_back',
  surfaces: INITIAL_SURFACES,

  setActiveTab: (tab) => set({ activeTab: tab }),

  openRoom: (roomId) =>
    set({
      activeRoomId: roomId,
      activeTab: 'home',
    }),

  setCatalogueOpen: (open) => set({ catalogueOpen: open }),

  selectSurface: (surface) => set({ selectedSurface: surface }),

  loadCatalogue: async () => {
    if (get().catalogue.length > 0 || get().catalogueLoading) return;
    set({ catalogueLoading: true });
    try {
      const res = await fetch('/catalog/tiles.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const tiles: TileSpec[] = await res.json();
      set({ catalogue: tiles, catalogueLoading: false });
    } catch {
      set({ catalogueLoading: false });
    }
  },

  loadRoomLayout: async (url) => {
    set({ layoutLoading: true, layoutError: null });
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load layout (${res.status})`);
      const layout: RoomLayout = await res.json();

      set((state) => {
        const nextSurfaces = { ...state.surfaces };
        for (const s of layout.surfaces) {
          const matchedTile = state.catalogue.find((t) => t.id === s.defaultTileId);
          if (matchedTile) {
            nextSurfaces[s.id] = {
              ...nextSurfaces[s.id],
              tileId: matchedTile.id,
              sizeMm: matchedTile.sizeMm,
            };
          }
        }
        return {
          roomLayout: layout,
          layoutLoading: false,
          surfaces: nextSurfaces,
        };
      });
    } catch (err) {
      set({
        layoutLoading: false,
        layoutError: err instanceof Error ? err.message : 'Unable to load room layout',
      });
    }
  },

  applyTileToSurface: (surface, tile) =>
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: {
          ...state.surfaces[surface],
          tileId: tile.id,
          sizeMm: tile.sizeMm,
        },
      },
      quickDesignTileIds: state.quickDesignTileIds.includes(tile.id)
        ? state.quickDesignTileIds
        : [tile.id, ...state.quickDesignTileIds],
    })),

  toggleQuickDesignTile: (tileId) =>
    set((state) => {
      const exists = state.quickDesignTileIds.includes(tileId);
      return {
        quickDesignTileIds: exists
          ? state.quickDesignTileIds.filter((id) => id !== tileId)
          : [tileId, ...state.quickDesignTileIds],
      };
    }),

  updateGrout: (surface, grout) =>
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: {
          ...state.surfaces[surface],
          grout: {
            ...state.surfaces[surface].grout,
            ...grout,
          },
        },
      },
    })),

  updatePattern: (surface, pattern) =>
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: {
          ...state.surfaces[surface],
          pattern,
        },
      },
    })),

  updateTileSize: (surface, sizeMm) =>
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: {
          ...state.surfaces[surface],
          sizeMm,
        },
      },
    })),
}));
