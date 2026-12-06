# Varomora 3D Asset Library: Bathroom set v0.1

25 procedurally generated, web-ready GLB models (PBR materials, meshopt-compressed, about 1 MB total).
Generated from code, so they are fully owned by the project: no third-party licences.

## Conventions (all models)
- Units: metres. Y-up. +Z is the front of the object, the wall is at z = 0 for wall-anchored items.
- `anchor` in catalog_bathroom.json: floor | floor_wall | wall | counter | ceiling.
  `default_y` is the suggested mounting height for wall items.
- Named mesh nodes are the recolour/retexture hooks (e.g. `drawer_fronts`, `countertop`, `tap_spout`).
- Load in three.js with GLTFLoader + MeshoptDecoder.

## Rebuild
    pip install numpy trimesh pygltflib
    python3 build_bathroom.py        # writes out/bathroom/*.glb (raw)
    tools/optimize.sh in.glb out.glb # needs: npm i @gltf-transform/cli

## Known limitations (v0.1)
- Procedural shapes are clean and modern, not sculpted designer pieces. Toilets and basins are the weakest.
- No textures yet (flat PBR colours). Marble/wood grain comes in the next pass.
- Edge cases to polish: vessel-basin rim shading, toilet seat depth, pendant light layout.
