import { create } from 'zustand';
import { getPatternMeta, resolveSlotTileIds } from '../constants/tilePatterns';
import type { AppTab } from '../types/navigation';
import type { SavedProject } from '../types/project';
import type { RoomLayout, RoomLayoutOption } from '../types/room';
import type {
  GroutConfig,
  SurfaceId,
  SurfaceTileState,
  TilePattern,
  TileSpec,
} from '../types/tile';

const STORAGE_KEY = 'nandi_granite_projects_v1';
const CUSTOM_TILES_KEY = 'nandi_granite_custom_tiles_v1';

const DEFAULT_GROUT: GroutConfig = {
  widthMm: 3,
  colorHex: '#6b6863',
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

function readStoredProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredProjects(projects: SavedProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

function readCustomTiles(): TileSpec[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomTiles(tiles: TileSpec[]): void {
  try {
    localStorage.setItem(CUSTOM_TILES_KEY, JSON.stringify(tiles));
  } catch {
    // Ignore storage quota errors
  }
}

export interface TileStoreState {
  activeTab: AppTab;
  activeRoomId: string | null;
  activeLayoutUrl: string;
  availableLayouts: RoomLayoutOption[];
  roomLayout: RoomLayout | null;
  layoutLoading: boolean;
  layoutError: string | null;

  catalogue: TileSpec[];
  catalogueLoading: boolean;
  catalogueOpen: boolean;
  catalogueTab: 'patterns' | 'tiles' | 'grout';
  activeSlotIndex: number;
  editTilesMode: boolean;
  quickDesignOpen: boolean;
  quickDesignTileIds: string[];

  selectedSurface: SurfaceId;
  surfaces: Record<SurfaceId, SurfaceTileState>;

  isPlayingVideo: boolean;
  savedProjects: SavedProject[];
  activeProjectId: string | null;

  setActiveTab: (tab: AppTab) => void;
  openRoom: (roomId: string | null) => void;
  setQuickDesignOpen: (open: boolean) => void;
  setCatalogueOpen: (open: boolean, tab?: 'patterns' | 'tiles' | 'grout') => void;
  setCatalogueTab: (tab: 'patterns' | 'tiles' | 'grout') => void;
  setActiveSlotIndex: (index: number) => void;
  setEditTilesMode: (enabled: boolean) => void;
  toggleEditTilesMode: () => void;
  selectSurface: (surface: SurfaceId) => void;
  setPlayingVideo: (playing: boolean) => void;

  loadCatalogue: () => Promise<void>;
  loadAvailableLayouts: (roomId?: string) => Promise<void>;
  loadRoomLayout: (url: string, preserveSurfaces?: boolean) => Promise<void>;

  applyTileToSurface: (surface: SurfaceId, tile: TileSpec, slotIndex?: number) => void;
  addCustomTile: (tile: Omit<TileSpec, 'id'>) => TileSpec;
  toggleQuickDesignTile: (tileId: string) => void;
  updateGrout: (surface: SurfaceId, grout: Partial<GroutConfig>) => void;
  updatePattern: (surface: SurfaceId, pattern: TilePattern) => void;
  updateTileSize: (surface: SurfaceId, sizeMm: [number, number]) => void;
  replaceAllSurfaces: (surfaces: Record<SurfaceId, SurfaceTileState>) => void;

  saveCurrentProject: (customName?: string) => SavedProject;
  openSavedProject: (projectId: string) => Promise<void>;
  deleteSavedProject: (projectId: string) => void;
}

export const useTileStore = create<TileStoreState>((set, get) => ({
  activeTab: 'home',
  activeRoomId: null,
  activeLayoutUrl: '/layouts/bathroom_01.json',
  availableLayouts: [],
  roomLayout: null,
  layoutLoading: false,
  layoutError: null,

  catalogue: [],
  catalogueLoading: false,
  catalogueOpen: false,
  catalogueTab: 'tiles',
  activeSlotIndex: 0,
  editTilesMode: false,
  quickDesignOpen: false,
  quickDesignTileIds: [
    'varmora-florica-ivory',
    'varmora-statuario-white',
    'varmora-concrete-ash',
    'varmora-travertine-beige',
  ],

  selectedSurface: 'wall_back',
  surfaces: INITIAL_SURFACES,

  isPlayingVideo: false,
  savedProjects: readStoredProjects(),
  activeProjectId: null,

  setActiveTab: (tab) => set({ activeTab: tab, isPlayingVideo: false }),

  openRoom: (roomId) =>
    set({
      activeRoomId: roomId,
      activeTab: 'home',
      isPlayingVideo: false,
      editTilesMode: false,
      quickDesignOpen: roomId ? get().quickDesignOpen : false,
      activeProjectId: roomId ? get().activeProjectId : null,
    }),

  setQuickDesignOpen: (open) => set({ quickDesignOpen: open }),

  setCatalogueOpen: (open, tab) =>
    set((state) => ({
      catalogueOpen: open,
      catalogueTab: tab ?? state.catalogueTab,
      isPlayingVideo: false,
      ...(open ? { editTilesMode: false } : {}),
    })),

  setCatalogueTab: (tab) => set({ catalogueTab: tab }),

  setActiveSlotIndex: (index) => set({ activeSlotIndex: Math.max(0, index) }),

  setEditTilesMode: (enabled) =>
    set({ editTilesMode: enabled, isPlayingVideo: false }),

  toggleEditTilesMode: () =>
    set((state) => ({ editTilesMode: !state.editTilesMode, isPlayingVideo: false })),

  selectSurface: (surface) => set({ selectedSurface: surface, activeSlotIndex: 0 }),

  setPlayingVideo: (playing) =>
    set((state) => ({
      isPlayingVideo: playing,
      editTilesMode: playing ? false : state.editTilesMode,
    })),

  loadCatalogue: async () => {
    if (get().catalogue.length > 0 || get().catalogueLoading) return;
    set({ catalogueLoading: true });
    try {
      const res = await fetch('/catalog/tiles.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const tiles: TileSpec[] = await res.json();
      const customTiles = readCustomTiles();
      set({ catalogue: [...customTiles, ...tiles], catalogueLoading: false });
    } catch {
      const customTiles = readCustomTiles();
      set({ catalogue: customTiles, catalogueLoading: false });
    }
  },

  loadAvailableLayouts: async (roomId = 'bathroom') => {
    if (roomId !== 'bathroom') {
      set({ availableLayouts: [] });
      return;
    }
    try {
      const res = await fetch('/layouts/bathroom_layouts.json');
      if (!res.ok) return;
      const layouts: RoomLayoutOption[] = await res.json();
      set({ availableLayouts: layouts });
    } catch {
      // Ignore layout list fetch error
    }
  },

  loadRoomLayout: async (url, preserveSurfaces = false) => {
    set({ layoutLoading: true, layoutError: null, activeLayoutUrl: url });
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load layout (${res.status})`);
      const layout: RoomLayout = await res.json();

      set((state) => {
        if (preserveSurfaces) {
          return { roomLayout: layout, layoutLoading: false };
        }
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

  applyTileToSurface: (surface, tile, slotIndex) => {
    set((state) => {
      const current = state.surfaces[surface];
      const meta = getPatternMeta(current.pattern);
      const targetSlot = slotIndex ?? (meta.slotCount > 1 ? state.activeSlotIndex : 0);
      const nextSlots = resolveSlotTileIds(
        current.tileId,
        current.slotTileIds,
        Math.max(meta.slotCount, targetSlot + 1),
        state.catalogue
      );
      nextSlots[targetSlot] = tile.id;

      return {
        surfaces: {
          ...state.surfaces,
          [surface]: {
            ...current,
            tileId: targetSlot === 0 ? tile.id : current.tileId,
            sizeMm: targetSlot === 0 ? tile.sizeMm : current.sizeMm,
            slotTileIds: nextSlots,
          },
        },
        quickDesignTileIds: state.quickDesignTileIds.includes(tile.id)
          ? state.quickDesignTileIds
          : [tile.id, ...state.quickDesignTileIds],
      };
    });
    get().saveCurrentProject();
  },

  addCustomTile: (tileInput) => {
    const newTile: TileSpec = {
      ...tileInput,
      id: `custom-${Date.now()}`,
    };
    const nextCustom = [newTile, ...readCustomTiles()];
    writeCustomTiles(nextCustom);

    set((state) => ({
      catalogue: [newTile, ...state.catalogue],
      quickDesignTileIds: [newTile.id, ...state.quickDesignTileIds],
    }));

    return newTile;
  },

  toggleQuickDesignTile: (tileId) =>
    set((state) => {
      const exists = state.quickDesignTileIds.includes(tileId);
      return {
        quickDesignTileIds: exists
          ? state.quickDesignTileIds.filter((id) => id !== tileId)
          : [tileId, ...state.quickDesignTileIds],
      };
    }),

  updateGrout: (surface, grout) => {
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
    }));
    get().saveCurrentProject();
  },

  updatePattern: (surface, pattern) => {
    set((state) => {
      const current = state.surfaces[surface];
      const meta = getPatternMeta(pattern);
      const nextSlots =
        meta.slotCount > 1
          ? resolveSlotTileIds(current.tileId, current.slotTileIds, meta.slotCount, state.catalogue)
          : current.slotTileIds;
      return {
        activeSlotIndex: state.activeSlotIndex >= meta.slotCount ? 0 : state.activeSlotIndex,
        surfaces: {
          ...state.surfaces,
          [surface]: {
            ...current,
            pattern,
            slotTileIds: nextSlots,
          },
        },
      };
    });
    get().saveCurrentProject();
  },

  updateTileSize: (surface, sizeMm) => {
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: {
          ...state.surfaces[surface],
          sizeMm,
        },
      },
    }));
    get().saveCurrentProject();
  },

  replaceAllSurfaces: (surfaces) => set({ surfaces }),

  saveCurrentProject: (customName) => {
    const state = get();
    const now = new Date().toISOString();
    const existing = state.activeProjectId
      ? state.savedProjects.find((p) => p.id === state.activeProjectId)
      : undefined;

    const project: SavedProject = {
      id: existing?.id ?? `proj-${Date.now()}`,
      name:
        customName?.trim() ||
        existing?.name ||
        `${state.roomLayout?.name ?? 'Bathroom'} #${state.savedProjects.length + 1}`,
      roomId: state.activeRoomId ?? 'bathroom',
      layoutUrl: state.activeLayoutUrl,
      updatedAt: now,
      surfaces: structuredClone(state.surfaces),
    };

    const nextProjects = existing
      ? state.savedProjects.map((p) => (p.id === project.id ? project : p))
      : [project, ...state.savedProjects];

    writeStoredProjects(nextProjects);
    set({ savedProjects: nextProjects, activeProjectId: project.id });
    return project;
  },

  openSavedProject: async (projectId) => {
    const state = get();
    const project = state.savedProjects.find((p) => p.id === projectId);
    if (!project) return;

    set({
      activeTab: 'home',
      activeRoomId: project.roomId,
      activeProjectId: project.id,
      surfaces: structuredClone(project.surfaces),
      isPlayingVideo: false,
    });

    await Promise.all([state.loadCatalogue(), state.loadRoomLayout(project.layoutUrl, true)]);
  },

  deleteSavedProject: (projectId) =>
    set((state) => {
      const next = state.savedProjects.filter((p) => p.id !== projectId);
      writeStoredProjects(next);
      return {
        savedProjects: next,
        activeProjectId: state.activeProjectId === projectId ? null : state.activeProjectId,
      };
    }),
}));
