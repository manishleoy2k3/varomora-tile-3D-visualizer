import sys, os, json; sys.path.insert(0, '/home/claude/tilelib/lib')
from core import *; import openings as O
OUT = '/home/claude/tilelib/out/openings'; os.makedirs(OUT, exist_ok=True)
LIC = 'Original procedural geometry generated for Varmora (project-owned)'
A = []
def add(i, parts, w, h, **meta): A.append((i, parts, dict(meta, opening_width=w, opening_height=h, wall_thickness_max=0.115, anchor='wall_opening')))
for w in (0.75, 0.90):
    for nm, leaf in (('oak', OAK), ('walnut', WALNUT), ('white', LINEN)):
        add(f'door_flush_{nm}_{int(w*1000):04d}x2100_01', O.door_flush(w, 2.1, leaf), w, 2.1, category='door', default_y=0)
add('door_glazed_black_0900x2100_01', O.door_glazed(0.9, 2.1), 0.9, 2.1, category='door', default_y=0)
for w in (1.2, 1.5, 1.8): add(f'window_sliding_black_{int(w*1000):04d}x1200_01', O.window_sliding(w, 1.2), w, 1.2, category='window', default_y=0.9)
add('window_sliding_white_1500x1200_01', O.window_sliding(1.5, 1.2, O.ALU_WHITE), 1.5, 1.2, category='window', default_y=0.9)
add('window_fixed_black_0900x1200_01', O.window_fixed(0.9, 1.2), 0.9, 1.2, category='window', default_y=0.9)
add('window_fixed_white_0600x0600_01', O.window_fixed(0.6, 0.6, O.ALU_WHITE), 0.6, 0.6, category='window', default_y=1.5, note='small bathroom/ventilation window')
add('window_casement_white_1200x1200_01', O.window_casement(1.2, 1.2), 1.2, 1.2, category='window', default_y=0.9)
cat_ = []
for i, parts, meta in A:
    info = write_glb(f'{OUT}/{i}.glb', i, parts, extras=dict(meta, license=LIC))
    cat_.append(dict(id=i, file=f'openings/{i}.glb', license=LIC, **meta, **info))
    print(f"{i:42s} tris={info['triangles']:6d}")
json.dump(cat_, open('/home/claude/tilelib/out/catalog_openings.json', 'w'), indent=1)
