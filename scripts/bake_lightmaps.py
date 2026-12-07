"""
Headless Blender Cycles 8K (8192x8192) Lightmap Baker for Varomora 3D Tile Visualizer.
Bakes diffuse direct + indirect GI + soft shadows + contact AO onto a 2x2 UV1 atlas
for floor, wall_back, wall_left, and wall_right.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/bake_lightmaps.py -- --res 8192 --samples 64
  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/bake_lightmaps.py -- --only living_01
"""
import argparse
import json
import math
import os
import re
import sys
import time

import bpy
from mathutils import Euler, Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAYOUTS_DIR = os.path.join(ROOT, "public", "layouts")
PUBLIC_DIR = os.path.join(ROOT, "public")
OUT_DIR = os.path.join(PUBLIC_DIR, "lightmaps")

# 2x2 UV1 atlas quadrants (matching RoomShell.tsx)
UV1_QUADRANTS = {
    "floor":      (0.01, 0.49, 0.51, 0.99),
    "wall_back":  (0.51, 0.99, 0.51, 0.99),
    "wall_left":  (0.01, 0.49, 0.01, 0.49),
    "wall_right": (0.51, 0.99, 0.01, 0.49),
}

# Coordinate conversion: Three.js (Y-up, +Z front) -> Blender (Z-up, -Y front)
# (x, y, z)_three -> (x, -z, y)_blender
C_THREE_TO_BLENDER = Matrix((
    (1.0, 0.0,  0.0, 0.0),
    (0.0, 0.0, -1.0, 0.0),
    (0.0, 1.0,  0.0, 0.0),
    (0.0, 0.0,  0.0, 1.0),
))
C_BLENDER_TO_THREE = C_THREE_TO_BLENDER.inverted()


def three_to_blender_pos(pos):
    x, y, z = pos
    return Vector((x, -z, y))


def three_transform_to_blender_matrix(pos, rot_xyz):
    m_rot = Euler((rot_xyz[0], rot_xyz[1], rot_xyz[2]), "XYZ").to_matrix().to_4x4()
    m_trans = Matrix.Translation(Vector(pos))
    m_three = m_trans @ m_rot
    return C_THREE_TO_BLENDER @ m_three @ C_BLENDER_TO_THREE


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def parse_opening_size(model_url):
    if "entrance_door_double" in model_url:
        return (1.8, 2.6)
    m = re.search(r"(\d{4})x(\d{4})", model_url)
    if not m:
        return None
    return (int(m.group(1)) / 1000.0, int(m.group(2)) / 1000.0)


def create_neutral_bake_material(name="BakeNeutralMat", color=(0.90, 0.90, 0.90, 1.0), roughness=0.75):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_quad_mesh(name, corners_three, u0, u1, v0, v1, mat, grid_n=1):
    """Create a Blender mesh from 4 Three.js corners [BL, BR, TR, TL] with UV1 in [u0..u1, v0..v1]."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    p00, p10, p11, p01 = [three_to_blender_pos(c) for c in corners_three]
    verts = []
    uvs = []
    faces = []
    for iy in range(grid_n + 1):
        tv = iy / grid_n
        for ix in range(grid_n + 1):
            tu = ix / grid_n
            p = (
                p00 * ((1 - tu) * (1 - tv))
                + p10 * (tu * (1 - tv))
                + p11 * (tu * tv)
                + p01 * ((1 - tu) * tv)
            )
            verts.append(p)
            uvs.append((u0 + tu * (u1 - u0), v0 + tv * (v1 - v0)))

    for iy in range(grid_n):
        for ix in range(grid_n):
            a = iy * (grid_n + 1) + ix
            b = a + 1
            c = a + (grid_n + 1) + 1
            d = a + (grid_n + 1)
            faces.append((a, b, c, d))

    mesh.from_pydata(verts, [], faces)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            uv_layer.data[loop_idx].uv = uvs[v_idx]

    obj.data.materials.append(mat)
    return obj


def build_room_surfaces(layout, mat):
    dims = layout["dimensions"]
    W, D, H = dims["width"], dims["depth"], dims["height"]

    # Exact Three.js PlaneGeometry corners [BL, BR, TR, TL] matching RoomShell.tsx:
    # Floor: Plane(W, D) at [0, 0, D/2] rot [-PI/2, 0, 0] -> u: -W/2..+W/2, v: z=D..z=0
    floor_corners = [(-W / 2, 0.0, D), (W / 2, 0.0, D), (W / 2, 0.0, 0.0), (-W / 2, 0.0, 0.0)]
    # Back Wall: Plane(W, H) at [0, H/2, 0] rot [0, 0, 0] -> u: -W/2..+W/2, v: 0..H
    back_corners = [(-W / 2, 0.0, 0.0), (W / 2, 0.0, 0.0), (W / 2, H, 0.0), (-W / 2, H, 0.0)]
    # Left Wall: Plane(D, H) at [-W/2, H/2, D/2] rot [0, PI/2, 0] -> u: z=D..z=0, v: 0..H
    left_corners = [(-W / 2, 0.0, D), (-W / 2, 0.0, 0.0), (-W / 2, H, 0.0), (-W / 2, H, D)]
    # Right Wall: Plane(D, H) at [W/2, H/2, D/2] rot [0, -PI/2, 0] -> u: z=0..z=D, v: 0..H
    right_corners = [(W / 2, 0.0, 0.0), (W / 2, 0.0, D), (W / 2, H, D), (W / 2, H, 0.0)]

    objs = []
    for sid, corners in [
        ("floor", floor_corners),
        ("wall_back", back_corners),
        ("wall_left", left_corners),
        ("wall_right", right_corners),
    ]:
        u0, u1, v0, v1 = UV1_QUADRANTS[sid]
        objs.append(add_quad_mesh(f"room_{sid}", corners, u0, u1, v0, v1, mat, grid_n=1))

    # Subtle architectural ceiling slab (above room, hidden from camera in Three.js, catches upward bounce)
    # Leave a small skylight gap or keep subtle bounce ceiling so shadows feel enclosed & architectural
    ceil_mat = create_neutral_bake_material("CeilingBounceMat", (0.85, 0.85, 0.85, 1.0), 0.85)
    ceil_corners = [(-W / 2, H, 0.0), (W / 2, H, 0.0), (W / 2, H, D), (-W / 2, H, D)]
    ceil_obj = add_quad_mesh("room_ceiling_bounce", ceil_corners, 0.0, 1.0, 0.0, 1.0, ceil_mat, grid_n=1)
    # Make ceiling only affect indirect bounce / shadow rays, not block top studio fill completely
    ceil_obj.visible_camera = False
    return objs


def import_fixture(fixture):
    rel = fixture["model"].lstrip("/")
    glb_path = os.path.join(PUBLIC_DIR, rel)
    if not os.path.exists(glb_path):
        print(f"  [WARN] Missing GLB: {glb_path}")
        return None

    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    after = set(bpy.data.objects)
    new_objs = list(after - before)
    if not new_objs:
        return None

    # Find top-level imported objects (no parent in new_objs)
    roots = [o for o in new_objs if o.parent not in new_objs]
    m_world = three_transform_to_blender_matrix(fixture["position"], fixture["rotation"])

    parent_empty = bpy.data.objects.new(f"fix_{fixture['id']}", None)
    bpy.context.collection.objects.link(parent_empty)
    parent_empty.matrix_world = m_world
    for r in roots:
        r.parent = parent_empty

    # Make glass/acrylic materials transparent to shadow rays so window light enters cleanly
    if "/openings/" in fixture["model"] or "window" in fixture["id"] or "railing" in fixture["id"]:
        for o in new_objs:
            if o.type == "MESH" and o.data:
                for mat in o.data.materials:
                    if mat and ("glass" in mat.name.lower() or "acrylic" in mat.name.lower()):
                        o.visible_shadow = False
    return parent_empty


def add_area_light(name, pos_three, target_three, energy, color, size_x, size_y=None):
    ldata = bpy.data.lights.new(name=name, type="AREA")
    ldata.energy = energy
    ldata.color = color
    if size_y is not None:
        ldata.shape = "RECTANGLE"
        ldata.size = size_x
        ldata.size_y = size_y
    else:
        ldata.shape = "DISK"
        ldata.size = size_x
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.collection.objects.link(lobj)
    p = three_to_blender_pos(pos_three)
    t = three_to_blender_pos(target_three)
    lobj.location = p
    direction = (t - p).normalized()
    lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lobj


def add_point_light(name, pos_three, energy, color, radius=0.12):
    ldata = bpy.data.lights.new(name=name, type="POINT")
    ldata.energy = energy
    ldata.color = color
    ldata.shadow_soft_size = radius
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.collection.objects.link(lobj)
    lobj.location = three_to_blender_pos(pos_three)
    return lobj


def add_spot_light(name, pos_three, target_three, energy, color, spot_deg=68.0, blend=0.55, radius=0.08):
    ldata = bpy.data.lights.new(name=name, type="SPOT")
    ldata.energy = energy
    ldata.color = color
    ldata.spot_size = math.radians(spot_deg)
    ldata.spot_blend = blend
    ldata.shadow_soft_size = radius
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    bpy.context.collection.objects.link(lobj)
    p = three_to_blender_pos(pos_three)
    t = three_to_blender_pos(target_three)
    lobj.location = p
    direction = (t - p).normalized()
    lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lobj


def setup_lighting(layout):
    dims = layout["dimensions"]
    W, D, H = dims["width"], dims["depth"], dims["height"]
    lid = layout["id"]
    is_exterior = lid in ("balcony_01", "elevation_01", "parking_01")

    # World ambient sky (soft architectural bounce)
    world = bpy.data.worlds.new("BakeWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        if is_exterior:
            bg.inputs["Color"].default_value = (0.78, 0.84, 0.92, 1.0)
            bg.inputs["Strength"].default_value = 0.32
        else:
            bg.inputs["Color"].default_value = (0.88, 0.90, 0.94, 1.0)
            bg.inputs["Strength"].default_value = 0.18

    # Main key light (soft architectural daylight from front-left-top cutaway)
    key_pos = (-W * 0.45, H * 1.35, D * 1.35)
    key_tgt = (0.0, H * 0.3, D * 0.45)
    add_area_light(
        "KeyStudio",
        key_pos,
        key_tgt,
        energy=55.0 if not is_exterior else 85.0,
        color=(1.0, 0.97, 0.92),
        size_x=W * 0.85,
        size_y=H * 0.75,
    )

    # Cool fill from front-right cutaway
    fill_pos = (W * 0.65, H * 0.95, D * 1.45)
    add_area_light(
        "FillCool",
        fill_pos,
        key_tgt,
        energy=22.0,
        color=(0.86, 0.92, 1.0),
        size_x=W * 0.9,
        size_y=H * 0.8,
    )

    # Practical lights from fixtures
    spot_count = 0
    for f in layout.get("fixtures", []):
        m = f["model"]
        px, py, pz = f["position"]
        if "spot_recessed" in m:
            spot_count += 1
            add_spot_light(
                f"Spot_{f['id']}",
                (px, py - 0.04, pz),
                (px * 0.92, 0.0, pz * 0.92),
                energy=26.0,
                color=(1.0, 0.90, 0.76),
                spot_deg=76.0,
                blend=0.55,
                radius=0.09,
            )
        elif "pendant" in m:
            add_point_light(f"Pendant_{f['id']}", (px, py - 0.55, pz), energy=18.0, color=(1.0, 0.88, 0.72), radius=0.18)
        elif "floor_lamp" in m:
            add_point_light(f"Lamp_{f['id']}", (px, py + 1.35, pz), energy=14.0, color=(1.0, 0.86, 0.68), radius=0.16)
        elif "sconce" in m or "wall_light" in m or "parking_light" in m:
            add_point_light(f"Sconce_{f['id']}", (px, py + 0.15, pz + 0.18), energy=12.0, color=(1.0, 0.88, 0.72), radius=0.14)
        elif "window" in m:
            # Window daylight portal streaming into room
            dims_w = parse_opening_size(m) or (1.2, 1.2)
            # Determine which wall the window sits on
            if abs(pz) < 0.15:  # back wall
                add_area_light(f"Win_{f['id']}", (px, py + dims_w[1] * 0.5, -0.35), (px, py, D * 0.5),
                               energy=32.0, color=(0.88, 0.94, 1.0), size_x=dims_w[0], size_y=dims_w[1])
            elif abs(px + W / 2) < 0.15:  # left wall
                add_area_light(f"Win_{f['id']}", (-W / 2 - 0.35, py + dims_w[1] * 0.5, pz), (0.0, py, pz),
                               energy=32.0, color=(0.88, 0.94, 1.0), size_x=dims_w[0], size_y=dims_w[1])
            elif abs(px - W / 2) < 0.15:  # right wall
                add_area_light(f"Win_{f['id']}", (W / 2 + 0.35, py + dims_w[1] * 0.5, pz), (0.0, py, pz),
                               energy=32.0, color=(0.88, 0.94, 1.0), size_x=dims_w[0], size_y=dims_w[1])

    if not is_exterior:
        # Architectural wall-wash spotlights along the back wall for showroom light scallops
        n_wash = 3 if W >= 3.2 else 2
        for i in range(n_wash):
            wx = -W * 0.34 + (W * 0.68) * (i / max(1, n_wash - 1)) if n_wash > 1 else 0.0
            add_spot_light(
                f"WallWash_{i}",
                (wx, H - 0.06, 0.28),
                (wx, H * 0.35, 0.0),
                energy=24.0,
                color=(1.0, 0.91, 0.78),
                spot_deg=64.0,
                blend=0.60,
                radius=0.07,
            )
    if spot_count == 0 and not is_exterior:
        # Fallback overhead soft ceiling wash
        add_area_light("OverheadWash", (0.0, H - 0.08, D * 0.5), (0.0, 0.0, D * 0.5),
                       energy=22.0, color=(1.0, 0.96, 0.90), size_x=W * 0.6, size_y=D * 0.6)


def bake_layout(layout_path, res=8192, samples=64):
    with open(layout_path, "r") as f:
        layout = json.load(f)

    lid = layout["id"]
    print(f"\n=== Baking {lid} ({res}x{res}, {samples} samples) ===")
    t0 = time.time()
    clear_scene()

    # Build room surfaces with shared 2x2 UV1 atlas
    room_mat = create_neutral_bake_material("RoomBakeMat", (0.92, 0.92, 0.92, 1.0), 0.78)
    room_objs = build_room_surfaces(layout, room_mat)

    # Import all fixtures
    for fix in layout.get("fixtures", []):
        import_fixture(fix)

    # Setup architectural & practical lighting
    setup_lighting(layout)

    # Create target bake image and attach unconnected Image Texture node to RoomBakeMat
    img = bpy.data.images.new(name=f"{lid}_lightmap", width=res, height=res, alpha=False)
    nt = room_mat.node_tree
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    nt.nodes.active = tex_node

    # Configure Cycles (prefer Apple Silicon Metal GPU when available)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        metal_devs = [d for d in prefs.devices if d.type == "METAL"]
        if metal_devs:
            for d in prefs.devices:
                d.use = (d.type == "METAL")
            scene.cycles.device = "GPU"
            print(f"  Using Metal GPU: {[d.name for d in metal_devs]}")
        else:
            scene.cycles.device = "CPU"
    except Exception:
        scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4

    # Bake Diffuse Direct + Indirect (no surface color -> pure irradiance for Three.js lightMap)
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = False
    scene.render.bake.margin = 16
    scene.render.bake.use_clear = True

    # Select all 4 room surface meshes and make one active
    bpy.ops.object.select_all(action="DESELECT")
    for o in room_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = room_objs[0]

    bpy.ops.object.bake(type="DIFFUSE")

    os.makedirs(OUT_DIR, exist_ok=True)
    tmp_png = os.path.join(OUT_DIR, f"{lid}_8k_tmp.png")
    img.filepath_raw = tmp_png
    img.file_format = "PNG"
    img.save()

    # Convert to WebP (quality=92) for fast web delivery while keeping full 8192x8192 resolution
    out_webp = os.path.join(OUT_DIR, f"{lid}_8k.webp")
    try:
        from PIL import Image
        with Image.open(tmp_png) as im:
            im.save(out_webp, "WEBP", quality=92, method=4)
        os.remove(tmp_png)
        size_mb = os.path.getsize(out_webp) / (1024 * 1024)
        print(f"  Saved {out_webp} ({size_mb:.2f} MB) in {time.time() - t0:.1f}s")
    except Exception as e:
        print(f"  PIL WebP conversion failed ({e}), keeping PNG")

    # Update layout JSON lightmap field
    layout["lightmap"] = f"/lightmaps/{lid}_8k.webp"
    with open(layout_path, "w") as f:
        json.dump(layout, f, indent=2)
        f.write("\n")


def main():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--res", type=int, default=8192)
    parser.add_argument("--samples", type=int, default=48)
    parser.add_argument("--only", type=str, default=None)
    args = parser.parse_args(argv)

    layout_files = sorted(
        f for f in os.listdir(LAYOUTS_DIR)
        if f.endswith(".json") and f != "bathroom_layouts.json"
    )
    if args.only:
        layout_files = [f for f in layout_files if f.replace(".json", "") == args.only]

    for lf in layout_files:
        bake_layout(os.path.join(LAYOUTS_DIR, lf), res=args.res, samples=args.samples)


if __name__ == "__main__":
    main()
