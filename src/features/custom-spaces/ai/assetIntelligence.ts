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
  nightstand: ['nightstand', 'table'],
  sofa: ['sofa', 'seating'],
  coffee_table: ['table', 'coffee_table'],
  tv_unit: ['tv', 'media', 'cabinet'],
  kitchen_counter: ['counter', 'cabinet', 'island'],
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
