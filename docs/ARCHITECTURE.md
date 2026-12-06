# Varomora 3D Tile Visualizer — Architecture

## Phase 1: Foundation & Tile Engine

### 1. Tech Stack
- **UI & State**: React 18, TypeScript, Vite, Tailwind CSS, Zustand (`src/store/useTileStore.ts`)
- **3D Rendering**: Three.js (`ACESFilmicToneMapping`, `dpr={[1, 2]}`, shadows) via `@react-three/fiber` v8 and `@react-three/drei` v9
- **Asset Loading**: `GLTFLoader` + `MeshoptDecoder` (`src/three/gltfLoader.ts`)

### 2. Asset & Layout Pipeline
- **Room Layouts**: Served from `public/layouts/*.json` (e.g. `public/layouts/bathroom_01.json`) with dimensions, camera preset, surface definitions, placed fixture GLBs, and an optional `"lightmap": null` slot.
- **3D Fixtures**: Meshopt-compressed GLBs in `public/library/bathroom/*.glb` with metadata in `public/library/catalog_bathroom.json`. Never generated from primitive shapes.
- **Tile Catalogue**: `public/catalog/tiles.json` with photographic JPEG textures (`<= 1024x2048`) in `public/tiles/` and 256px thumbnails in `public/tiles/thumbs/`. KTX2 transcoding is planned for a later optimization pass.
- **Baked Lighting Slot**: `RoomShell.tsx` clones `uv` into `uv1` on all room surface geometries and binds `material.lightMap` when `layout.lightmap` is non-null.

### 3. Zero-Flicker Tile Engine (`src/three/tileTextureEngine.ts`)
- Each surface (`floor`, `wall_back`, `wall_left`, `wall_right`) owns a persistent `CanvasTexture` and `MeshStandardMaterial`.
- Tile photos are drawn into the canvas with proportional grout seams (`grout.widthMm`, `grout.colorHex`) and pattern layout (`straight`, `brick`, `diagonal`), then repeated by real-world dimensions (`surfaceSizeM / tileSizeM`).
- Changing tiles, grout, or pattern updates the existing texture and material in-place without remounting meshes.

### 4. Performance & Bundle Budget
- `RoomViewerCanvas` is lazy-loaded via `React.lazy()` so Three.js, `@react-three/fiber`, and `@react-three/drei` load asynchronously, keeping the initial JS bundle well under 300 KB gzipped.
- GLB geometries, materials, and textures are explicitly disposed on unmount.

### 5. Git & Large Assets
- Initialized with `.gitignore` and `.gitattributes` configured for Git LFS (`*.glb`, `*.gltf`, `*.ktx2`, `*.webp`, `*.jpg`, `*.png`).
- Install Git LFS locally when pushing to a remote: `brew install git-lfs && git lfs install`.
