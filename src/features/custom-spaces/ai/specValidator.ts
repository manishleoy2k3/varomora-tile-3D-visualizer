import type { AISceneSpec } from './types';

export interface SpecValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const VALID_LIGHTING_PRESETS = new Set([
  'bright_daylight',
  'soft_daylight',
  'warm_luxury',
  'cool_modern',
  'evening',
  'spa',
  'dramatic',
  'night',
]);

export function validateAISceneSpec(
  spec: AISceneSpec,
  validProductIds?: Set<string>,
  validAssetIds?: Set<string>
): SpecValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (spec.schemaVersion !== '1.0') {
    errors.push(`Unsupported schemaVersion: ${String(spec.schemaVersion)}`);
  }

  if (!spec.room || spec.room.length <= 0 || spec.room.width <= 0 || spec.room.height <= 0) {
    errors.push('Room dimensions (length, width, height) must be positive numbers.');
  }

  if (!VALID_LIGHTING_PRESETS.has(spec.lighting.preset)) {
    errors.push(`Invalid lighting preset: ${spec.lighting.preset}`);
  }

  if (!Array.isArray(spec.surfaces) || spec.surfaces.length === 0) {
    errors.push('Scene specification must include at least one surface assignment.');
  } else {
    for (const surface of spec.surfaces) {
      if (!surface.productId) {
        errors.push(`Surface "${surface.surfaceId}" is missing a productId.`);
      } else if (validProductIds && !validProductIds.has(surface.productId)) {
        errors.push(`Product ID "${surface.productId}" does not exist in the Varmora catalogue.`);
      }
    }
  }

  if (Array.isArray(spec.assets)) {
    for (const asset of spec.assets) {
      if (!asset.assetId) {
        errors.push(`Asset with role "${asset.role}" is missing an assetId.`);
      } else if (validAssetIds && !validAssetIds.has(asset.assetId)) {
        errors.push(`Asset ID "${asset.assetId}" does not exist in the 3D asset library.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
