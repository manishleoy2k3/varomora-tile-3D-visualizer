import { isAssetLicensed } from '../engine/assetPlacement';
import type { LibraryAsset, SpaceCategory } from '../types';
import type { AssetRequest } from './types';

export interface AssetMatchResult {
  asset: LibraryAsset;
  score: number;
}

const ROLE_CATEGORY_MAP: Record<string, string[]> = {
  vanity: ['vanity', 'cabinet'],
  mirror: ['mirror'],
  commode: ['wc', 'commode', 'toilet'],
  shower_enclosure: ['shower', 'enclosure', 'partition'],
  bathtub: ['bathtub', 'tub'],
  towel_rack: ['accessory', 'towel', 'rack'],
  bed: ['bed'],
  wardrobe: ['wardrobe', 'closet'],
  nightstand: ['nightstand', 'bedside', 'table'],
  nightstand_left: ['bedside', 'nightstand', 'table'],
  nightstand_right: ['bedside', 'nightstand', 'table'],
  floor_lamp: ['floor_lamp', 'lamp'],
  sofa: ['sofa', 'seating'],
  armchair: ['armchair', 'chair'],
  coffee_table: ['coffee_table', 'table'],
  tv_unit: ['tv_unit', 'tv', 'media'],
  shelving_unit: ['shelving_unit', 'shelf'],
  kitchen_counter: ['counter', 'cabinet', 'island'],
  fridge: ['fridge', 'freezer'],
  kitchen_base_left: ['cabinet_base', 'drawer'],
  kitchen_base_center: ['cabinet_base'],
  kitchen_base_right: ['cabinet_base'],
  dishwasher: ['dishwasher'],
  worktop: ['worktop'],
  kitchen_hob: ['hob'],
  chimney_hood: ['chimney', 'hood'],
  kitchen_sink: ['sink'],
  kitchen_tap: ['tap'],
  kitchen_wall_left: ['cabinet_wall'],
  kitchen_wall_right: ['cabinet_wall'],
  entrance_door: ['entrance_door', 'door'],
  elev_window_left: ['elev_window', 'window'],
  elev_window_right: ['elev_window', 'window'],
  facade_column_left: ['facade_column', 'column'],
  facade_column_right: ['facade_column', 'column'],
  facade_light_left: ['facade_wall_light', 'light'],
  facade_light_right: ['facade_wall_light', 'light'],
  car: ['car', 'sedan'],
  wheel_stop: ['wheel_stop'],
  bollard_left: ['parking_bollard', 'bollard'],
  bollard_right: ['parking_bollard', 'bollard'],
  parking_light: ['parking_light', 'light'],
  floor_drain: ['floor_drain', 'drain'],
};

export function searchLibraryAssets(
  libraryAssets: LibraryAsset[],
  request: AssetRequest,
  spaceType: SpaceCategory
): LibraryAsset | null {
  const licensed = libraryAssets.filter(isAssetLicensed);
  if (!licensed.length) return null;

  const targetCategories = ROLE_CATEGORY_MAP[request.role] ?? [request.role];

  const scored: AssetMatchResult[] = licensed.map((asset) => {
    let score = 0;
    const idLower = asset.id.toLowerCase();
    const catLower = asset.category.toLowerCase();

    if (asset.set === spaceType) {
      score += 20;
    }

    if (targetCategories.some((c) => catLower.includes(c) || idLower.includes(c))) {
      score += 40;
    }

    for (const kw of request.keywords) {
      if (idLower.includes(kw.toLowerCase()) || catLower.includes(kw.toLowerCase())) {
        score += 18;
      }
    }

    if (request.finishPreference && asset.finishes?.some((f) => f.toLowerCase().includes(request.finishPreference!))) {
      score += 15;
    }

    return { asset, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0] && scored[0].score > 20 ? scored[0].asset : null;
}
