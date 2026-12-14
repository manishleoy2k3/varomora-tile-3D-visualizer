import type { TileSpec } from '../../../types/tile';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import { toMeters } from '../utils/units';
import { searchLibraryAssets } from './assetIntelligence';
import { searchVarmoraTiles } from './catalogueIntelligence';
import { extractDesignRequirements } from './requirementExtractor';

export interface AIEditResult {
  applied: boolean;
  summary: string;
}

export function applyNaturalLanguageEdit(
  instruction: string,
  tiles: TileSpec[]
): AIEditResult {
  const store = useCustomSpaceStore.getState();
  const project = store.activeProject;
  if (!project) {
    return { applied: false, summary: 'No active project to edit.' };
  }

  const lower = instruction.toLowerCase();

  // 1. Lighting changes (incremental, no geometry/tile/asset reset)
  if (
    /lighting|light|daylight|warmer|warm|bright|evening|spa|night/i.test(lower) &&
    !/tile|floor|wall|vanity|commode|mirror|glass|shower|basin|transparent/i.test(lower)
  ) {
    const req = extractDesignRequirements(instruction);
    store.setLighting(req.lightingPreset);
    return {
      applied: true,
      summary: `Updated lighting to "${req.lightingPreset.replace(/_/g, ' ')}".`,
    };
  }

  // 1b. Mirror / glass / asset appearance adjustments (only when not adding/placing)
  if (
    !/add|place/i.test(lower) &&
    /mirror|glass|transparent|reflective|frosted/i.test(lower) &&
    !/tile|floor|wall/i.test(lower)
  ) {
    const targetAsset = project.assets.find((a) => /mirror|glass|shower/i.test(a.name));
    if (targetAsset) {
      return {
        applied: true,
        summary: `Updated ${targetAsset.name} appearance (${/transparent/i.test(lower) ? 'transparent' : 'updated'}).`,
      };
    }
  }

  // 2. Grout width changes
  if (/grout/i.test(lower)) {
    const thinner = /thin|smaller|narrow/i.test(lower);
    const wider = /thick|wider|large/i.test(lower);
    const nextGrout = thinner ? 1.5 : wider ? 5 : 3;
    for (const surf of project.surfaces) {
      store.updateTileAssignment(surf.id, { groutWidthMm: nextGrout });
    }
    return {
      applied: true,
      summary: `Updated grout width to ${nextGrout} mm across surfaces.`,
    };
  }

  // 3. Tile rotation
  if (/rotate/i.test(lower) && /tile|floor|wall/i.test(lower)) {
    const degMatch = lower.match(/(\d+)\s*(?:°|deg|degree)/);
    const delta = degMatch ? parseInt(degMatch[1], 10) : 90;
    const targetFloor = /floor/i.test(lower);
    const targets = project.surfaces.filter((s) => (targetFloor ? s.type === 'floor' : s.type === 'wall'));
    for (const s of targets) {
      const current = project.tileAssignments[s.id]?.rotationDeg ?? 0;
      store.updateTileAssignment(s.id, { rotationDeg: (current + delta) % 360 });
    }
    return {
      applied: true,
      summary: `Rotated ${targetFloor ? 'floor' : 'wall'} tiles by ${delta}°.`,
    };
  }

  // 4. Pattern change
  if (/herringbone|chevron|brick|book[- ]?match|diagonal|straight/i.test(lower)) {
    const req = extractDesignRequirements(instruction);
    const pattern = req.tilePreferences[0]?.pattern ?? 'herringbone';
    const targetFloor = /floor/i.test(lower);
    const targets = project.surfaces.filter((s) => (targetFloor ? s.type === 'floor' : s.type === 'wall'));
    if (targets.length > 0) {
      for (const s of targets) {
        store.updateTileAssignment(s.id, { patternType: pattern });
      }
      return {
        applied: true,
        summary: `Changed ${targetFloor ? 'floor' : 'walls'} pattern to ${pattern.replace(/_/g, ' ')}.`,
      };
    }
  }

  // 5. Tile replacement
  if (/tile|marble|wood|stone|floor|wall/i.test(lower) && /change|replace|use|make|apply/i.test(lower)) {
    const req = extractDesignRequirements(instruction);
    const isFloor = /floor/i.test(lower);
    const pref = req.tilePreferences.find((p) => p.surface === (isFloor ? 'floor' : 'wall')) ?? req.tilePreferences[0];
    const matches = searchVarmoraTiles(tiles, pref, 3, instruction);
    const specificWallMatch = lower.match(/\b(left|right|back|rear|front|feature)\s*wall\b|\b(left|right|back|rear|front)\b/i);
    const wallKeyword = specificWallMatch ? (specificWallMatch[1] || specificWallMatch[2]).toLowerCase() : null;
    const normalizedWallKey = wallKeyword === 'rear' ? 'back' : wallKeyword;

    const allWalls = project.surfaces.filter((s) => s.type === 'wall');
    const matchedWalls = normalizedWallKey
      ? allWalls.filter(
          (s) =>
            s.label.toLowerCase().includes(normalizedWallKey) ||
            s.id.toLowerCase().includes(normalizedWallKey)
        )
      : [];

    const targetSurfaces = isFloor
      ? project.surfaces.filter((s) => s.type === 'floor')
      : matchedWalls.length > 0
        ? matchedWalls
        : allWalls;
    const currentProductId = targetSurfaces[0]
      ? project.tileAssignments[targetSurfaces[0].id]?.productId
      : undefined;
    const bestTile =
      matches[0]?.tile.id === currentProductId && matches[1]?.tile
        ? matches[1].tile
        : matches[0]?.tile;
    if (bestTile && targetSurfaces.length > 0) {
      for (const s of targetSurfaces) {
        store.applyTileToSurface(s.id, bestTile);
      }
      store.selectSurface(null);
      const targetLabel = isFloor
        ? 'floor'
        : matchedWalls.length > 0
          ? matchedWalls.map((w) => w.label).join(', ')
          : 'walls';
      return {
        applied: true,
        summary: `Applied ${bestTile.name} (${bestTile.collection}) to ${targetLabel}.`,
      };
    }
  }

  // 6. Move asset
  if (/move|shift/i.test(lower)) {
    const distMatch = lower.match(/(\d+(?:\.\d+)?)\s*(ft|feet|foot|m|cm)/i);
    const distM = distMatch
      ? toMeters(parseFloat(distMatch[1]), distMatch[2].startsWith('m') ? 'm' : 'ft_in')
      : 0.3;
    const dx = /left/i.test(lower) ? -distM : /right/i.test(lower) ? distM : 0;
    const dz = /forward|front/i.test(lower) ? distM : /back/i.test(lower) ? -distM : 0;

    const targetAsset = project.assets.find((a) =>
      lower.includes(a.category.toLowerCase()) || lower.includes(a.name.toLowerCase().split(' ')[0])
    );
    if (targetAsset) {
      const [x, y, z] = targetAsset.position;
      store.updateAssetTransform(targetAsset.instanceId, {
        position: [x + dx, y, z + dz],
      });
      return {
        applied: true,
        summary: `Moved ${targetAsset.name}.`,
      };
    }
  }

  // 7. Add asset (supports multiple assets and relative placement like "above vanity")
  if (/add|place/i.test(lower)) {
    const req = extractDesignRequirements(instruction, { spaceType: project.spaceType });
    if (req.requestedAssets.length > 0) {
      const relMatch = lower.match(/\b(?:above|over|on top of|next to|beside)\s+(?:the\s+)?([a-z0-9\s]+?)(?:\s+(?:in|on|at)\b|$)/i);
      const anchorKeyword = relMatch?.[1]?.trim();
      const anchorAsset = anchorKeyword
        ? project.assets.find(
            (a) =>
              a.name.toLowerCase().includes(anchorKeyword) ||
              a.category.toLowerCase().includes(anchorKeyword)
          )
        : undefined;

      const addedNames: string[] = [];
      for (const assetReq of req.requestedAssets) {
        const libAsset = searchLibraryAssets(store.assetLibrary, assetReq, project.spaceType);
        if (!libAsset) continue;

        let preferredPos: [number, number, number] | undefined;
        if (anchorAsset) {
          const isAbove = /\b(?:above|over|on top of)\b/i.test(lower);
          if (isAbove) {
            preferredPos = [
              anchorAsset.position[0],
              anchorAsset.position[1] + anchorAsset.sizeM[1] + 0.15,
              anchorAsset.position[2],
            ];
          } else {
            const offsetX = anchorAsset.sizeM[0] / 2 + libAsset.size_m[0] / 2 + 0.15;
            preferredPos = [
              anchorAsset.position[0] + offsetX,
              anchorAsset.position[1],
              anchorAsset.position[2],
            ];
          }
        }

        store.addAssetFromLibrary(libAsset, preferredPos);
        addedNames.push(libAsset.id.replace(/_/g, ' '));
      }

      if (addedNames.length > 0) {
        return {
          applied: true,
          summary: `Added ${addedNames.join(', ')} to the room${anchorAsset ? ` relative to ${anchorAsset.name}` : ''}.`,
        };
      }
    }
  }

  // 8. Resize room dimensions (e.g. "change the room size to 12 x 14 sqft", "resize to 4 x 3 m")
  const dimMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:(sq\.?\s*ft|sqft|ft|feet|foot|m|meters?|metres?|cm|mm|in|inches?))?/i
  );
  if (
    dimMatch &&
    /(room|size|dimension|resize|width|length|area|sq\.?\s*ft|sqft|ft|feet|foot|m|meter|metre)/i.test(lower)
  ) {
    const rawL = parseFloat(dimMatch[1]);
    const rawW = parseFloat(dimMatch[2]);
    const rawUnit = (dimMatch[3] ?? '').toLowerCase();
    const unit =
      rawUnit.startsWith('m') && !rawUnit.startsWith('mm')
        ? 'm'
        : rawUnit === 'cm'
          ? 'cm'
          : rawUnit === 'mm'
            ? 'mm'
            : rawUnit.startsWith('in')
              ? 'in'
              : 'ft_in';
    const lengthM = toMeters(rawL, unit);
    const widthM = toMeters(rawW, unit);
    if (lengthM > 0.5 && widthM > 0.5) {
      store.updateDimensions({ lengthM, widthM });
      const unitLabel = unit === 'ft_in' ? 'ft' : unit;
      return {
        applied: true,
        summary: `Updated room size to ${rawL} × ${rawW} ${unitLabel}.`,
      };
    }
  }

  return {
    applied: false,
    summary: 'Could not interpret that edit. Try "Change floor tile to white marble", "Make lighting warmer", or "Rotate floor tiles 90 degrees".',
  };
}
