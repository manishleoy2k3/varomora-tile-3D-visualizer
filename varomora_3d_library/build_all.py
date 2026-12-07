import sys,os,json
ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, 'lib'))
from core import *; from hq import *; from openings import ALU_BLACK, ALU_WHITE; import kitchen as K, bedroom as BR, living as LV, exterior as EX
LIC = 'Original procedural geometry generated for Varmora (project-owned)'

def build_set(name, items):
    OUT=os.path.join(ROOT, 'web', name); os.makedirs(OUT,exist_ok=True)
    cat_=[]
    for id_,parts,meta in items:
        try:
            info=write_glb(f'{OUT}/{id_}.glb', id_, parts, extras=dict(meta,license=LIC))
            cat_.append(dict(id=id_,file=f'{name}/{id_}.glb',license=LIC,**meta,**info))
            print(f"  {id_:46s} tris={info['triangles']:7d}")
        except Exception as e: print(f"  FAIL {id_}: {e}")
    json.dump(cat_,open(os.path.join(ROOT, f'catalog_{name}.json'),'w'),indent=1)
    return cat_

# ── KITCHEN ───────────────────────────────────────────────────────────────────
print('\n── KITCHEN ──')
kitchen_items=[
 ('cabinet_base_white_600_01',   K.cabinet_base(0.60,finish=LACQUER_WHITE),  dict(category='cabinet',anchor='floor_wall')),
 ('cabinet_base_white_900_01',   K.cabinet_base(0.90,finish=LACQUER_WHITE),  dict(category='cabinet',anchor='floor_wall')),
 ('cabinet_base_graphite_600_01',K.cabinet_base(0.60,finish=LACQUER_DARK),   dict(category='cabinet',anchor='floor_wall')),
 ('cabinet_base_oak_drawer_600_01',K.cabinet_base(0.60,finish=LIGHT_OAK,drawers=True),dict(category='cabinet',anchor='floor_wall')),
 ('cabinet_wall_white_600_01',   K.cabinet_wall(0.60,finish=LACQUER_WHITE),  dict(category='cabinet',anchor='wall',default_y=1.42)),
 ('cabinet_wall_white_900_01',   K.cabinet_wall(0.90,finish=LACQUER_WHITE),  dict(category='cabinet',anchor='wall',default_y=1.42)),
 ('cabinet_wall_graphite_600_01',K.cabinet_wall(0.60,finish=LACQUER_DARK),   dict(category='cabinet',anchor='wall',default_y=1.42)),
 ('worktop_calacatta_01',        K.worktop(1.80,mat_=CALACATTA),              dict(category='worktop',anchor='counter')),
 ('worktop_nero_01',             K.worktop(1.80,mat_=NERO_MARBLE),            dict(category='worktop',anchor='counter')),
 ('sink_undermount_single_01',   K.sink_undermount_single(),                   dict(category='sink',anchor='counter')),
 ('sink_undermount_double_01',   K.sink_undermount_double(),                   dict(category='sink',anchor='counter')),
 ('tap_kitchen_chrome_01',       K.kitchen_tap(CHROME),                       dict(category='faucet',anchor='counter')),
 ('tap_kitchen_black_01',        K.kitchen_tap(BLACK),                        dict(category='faucet',anchor='counter')),
 ('tap_pullout_chrome_01',       K.tap_pullout(CHROME),                       dict(category='faucet',anchor='counter')),
 ('hob_induction_60cm_01',       K.hob_induction(0.60),                       dict(category='hob',anchor='counter')),
 ('hob_gas_60cm_01',             K.hob_gas(0.60),                             dict(category='hob',anchor='counter')),
 ('chimney_hood_60cm_chrome_01', K.chimney_hood(0.60,SS_BRUSHED),             dict(category='hood',anchor='wall',default_y=1.68)),
 ('chimney_hood_60cm_black_01',  K.chimney_hood(0.60,LACQUER_DARK),           dict(category='hood',anchor='wall',default_y=1.68)),
 ('fridge_freezer_ss_01',        K.fridge_freezer(),                          dict(category='appliance',anchor='floor_wall')),
 ('oven_builtin_ss_01',          K.oven_builtin(),                            dict(category='appliance',anchor='floor_wall',default_y=0.72)),
 ('dishwasher_ss_01',            K.dishwasher(),                              dict(category='appliance',anchor='floor_wall')),
]
build_set('kitchen',kitchen_items)

# ── BEDROOM ───────────────────────────────────────────────────────────────────
print('\n── BEDROOM ──')
bedroom_items=[
 ('bed_king_grey_01',         BR.bed_upholstered(1.80,2.10,FABRIC_GREY),   dict(category='bed',anchor='floor')),
 ('bed_king_charcoal_01',     BR.bed_upholstered(1.80,2.10,FABRIC_CHARCOAL), dict(category='bed',anchor='floor')),
 ('bed_queen_cream_01',       BR.bed_upholstered(1.50,2.10,FABRIC_CREAM),  dict(category='bed',anchor='floor')),
 ('bed_single_navy_01',       BR.bed_upholstered(0.90,2.10,FABRIC_NAVY),   dict(category='bed',anchor='floor')),
 ('bedside_table_oak_01',     BR.bedside_table(finish=LIGHT_OAK),           dict(category='furniture',anchor='floor')),
 ('bedside_table_walnut_01',  BR.bedside_table(finish=WALNUT),              dict(category='furniture',anchor='floor')),
 ('wardrobe_sliding_white_01',BR.wardrobe_sliding(finish=LACQUER_WHITE),    dict(category='wardrobe',anchor='floor_wall')),
 ('wardrobe_sliding_oak_01',  BR.wardrobe_sliding(finish=LIGHT_OAK),        dict(category='wardrobe',anchor='floor_wall')),
 ('chest_drawers_oak_01',     BR.chest_of_drawers(finish=LIGHT_OAK),        dict(category='furniture',anchor='floor')),
 ('chest_drawers_white_01',   BR.chest_of_drawers(finish=LACQUER_WHITE),    dict(category='furniture',anchor='floor')),
 ('dressing_table_oak_01',    BR.dressing_table(finish=LIGHT_OAK),          dict(category='furniture',anchor='floor')),
 ('floor_lamp_brass_01',      BR.floor_lamp(BRUSHED_GOLD),                  dict(category='lighting',anchor='floor')),
]
build_set('bedroom',bedroom_items)

# ── LIVING ROOM ───────────────────────────────────────────────────────────────
print('\n── LIVING ROOM ──')
living_items=[
 ('sofa_3seat_grey_01',       LV.sofa_3seater(FABRIC_GREY),    dict(category='sofa',anchor='floor')),
 ('sofa_3seat_charcoal_01',   LV.sofa_3seater(FABRIC_CHARCOAL),dict(category='sofa',anchor='floor')),
 ('sofa_2seat_charcoal_01',   LV.sofa_2seater(FABRIC_CHARCOAL),dict(category='sofa',anchor='floor')),
 ('sofa_2seat_cream_01',      LV.sofa_2seater(FABRIC_CREAM),   dict(category='sofa',anchor='floor')),
 ('armchair_teal_velvet_01',  LV.armchair(VELVET_TEAL,SATIN_GOLD), dict(category='chair',anchor='floor')),
 ('armchair_cream_linen_01',  LV.armchair(FABRIC_CREAM,BRUSHED_STEEL), dict(category='chair',anchor='floor')),
 ('coffee_table_rect_oak_01', LV.coffee_table_rect(LIGHT_OAK,GUNMETAL), dict(category='table',anchor='floor')),
 ('coffee_table_round_marble_01',LV.coffee_table_round(CALACATTA,POWDER_BLACK), dict(category='table',anchor='floor')),
 ('tv_unit_wenge_01',         LV.tv_unit(WENGE),               dict(category='furniture',anchor='floor')),
 ('tv_unit_white_01',         LV.tv_unit(LACQUER_WHITE),        dict(category='furniture',anchor='floor')),
 ('shelving_unit_oak_01',     LV.shelving_unit(LIGHT_OAK,GUNMETAL), dict(category='furniture',anchor='floor')),
]
build_set('living',living_items)

# ── PARKING ───────────────────────────────────────────────────────────────────
print('\n── PARKING ──')
parking_items=[
 ('parking_bollard_concrete_01',EX.parking_bollard(CONCRETE),  dict(category='fixture',anchor='floor')),
 ('parking_bollard_black_01',  EX.parking_bollard(POWDER_BLACK), dict(category='fixture',anchor='floor')),
 ('wheel_stop_concrete_01',    EX.wheel_stop(CONCRETE),          dict(category='fixture',anchor='floor')),
 ('parking_light_gunmetal_01', EX.parking_wall_light(GUNMETAL),  dict(category='lighting',anchor='wall',default_y=2.0)),
 ('floor_drain_01',            EX.floor_drain_parking(),         dict(category='fixture',anchor='floor')),
 ('car_sedan_white_01',        EX.car_sedan(),                   dict(category='vehicle',anchor='floor')),
]
build_set('parking',parking_items)

# ── ELEVATION ─────────────────────────────────────────────────────────────────
print('\n── ELEVATION ──')
elevation_items=[
 ('elev_window_1400x1600_black_01', EX.elevation_window_aluminium(1.40,1.60,ALU_BLACK), dict(category='window',anchor='wall',default_y=0.9)),
 ('elev_window_1400x1600_white_01', EX.elevation_window_aluminium(1.40,1.60,ALU_WHITE), dict(category='window',anchor='wall',default_y=0.9)),
 ('entrance_door_double_gunmetal_01',EX.entrance_door_double(GUNMETAL),                 dict(category='door',anchor='floor_wall')),
 ('facade_wall_light_01',           EX.facade_wall_light(GUNMETAL),                     dict(category='lighting',anchor='wall',default_y=2.4)),
 ('facade_column_white_01',         EX.facade_column(3.0,RENDER_WHITE),                 dict(category='structure',anchor='floor_wall')),
 ('facade_column_concrete_01',      EX.facade_column(3.0,CONCRETE),                     dict(category='structure',anchor='floor_wall')),
]
build_set('elevation',elevation_items)

# ── BALCONY ───────────────────────────────────────────────────────────────────
print('\n── BALCONY ──')
balcony_items=[
 ('balcony_glass_railing_3m_01', EX.balcony_glass_railing(3.0,1.10,5,BRUSHED_STEEL), dict(category='railing',anchor='floor')),
 ('balcony_glass_railing_2m_01', EX.balcony_glass_railing(2.0,1.10,4,BRUSHED_STEEL), dict(category='railing',anchor='floor')),
 ('balcony_glass_railing_black_01',EX.balcony_glass_railing(3.0,1.10,5,POWDER_BLACK), dict(category='railing',anchor='floor')),
 ('outdoor_chair_grey_01',       EX.outdoor_chair(),                                   dict(category='furniture',anchor='floor')),
 ('lounge_chair_01',             EX.balcony_lounge_chair(),                            dict(category='furniture',anchor='floor')),
 ('planter_large_01',            EX.planter_large(CONCRETE),                           dict(category='decor',anchor='floor')),
 ('planter_dark_01',             EX.planter_large(STONE_DARK),                         dict(category='decor',anchor='floor')),
 ('outdoor_sconce_01',           EX.outdoor_sconce(GUNMETAL),                          dict(category='lighting',anchor='wall',default_y=2.0)),
]
build_set('balcony',balcony_items)

print('\nDone.')
