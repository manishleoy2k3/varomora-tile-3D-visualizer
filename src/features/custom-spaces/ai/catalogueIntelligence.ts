import type { TileSpec } from '../../../types/tile';
import type { TilePreference } from './types';

export interface TileMatchResult {
  tile: TileSpec;
  score: number;
  reasons: string[];
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function searchVarmoraTiles(
  tiles: TileSpec[],
  pref: TilePreference,
  limit = 3,
  rawPrompt = ''
): TileMatchResult[] {
  if (!tiles.length) return [];

  const promptLower = rawPrompt.toLowerCase();

  const scored: TileMatchResult[] = tiles.map((tile) => {
    let score = 0;
    const reasons: string[] = [];
    const haystack = `${tile.id} ${tile.name} ${tile.collection} ${tile.finish}`.toLowerCase();
    const lum = getHexLuminance(tile.baseColorHex);

    if (promptLower && (promptLower.includes(tile.name.toLowerCase()) || promptLower.includes(tile.id.toLowerCase()))) {
      score += 100;
      reasons.push(`Exact match "${tile.name}"`);
    }

    for (const color of pref.colorKeywords) {
      if (haystack.includes(color.toLowerCase())) {
        score += 30;
        reasons.push(`Matches "${color}"`);
      } else if (color === 'dark' && lum < 0.35) {
        score += 25;
        reasons.push('Dark tone');
      } else if ((color === 'light' || color === 'white') && lum > 0.75) {
        score += 22;
        reasons.push('Light tone');
      } else if (color === 'beige' && (haystack.includes('ivory') || haystack.includes('travertine') || haystack.includes('sand'))) {
        score += 22;
        reasons.push('Warm beige/ivory tone');
      }
    }

    for (const mat of pref.materialKeywords) {
      if (haystack.includes(mat.toLowerCase())) {
        score += 28;
        reasons.push(`${mat} look`);
      } else if (mat === 'marble' && (haystack.includes('statuario') || haystack.includes('marquina') || haystack.includes('florica'))) {
        score += 24;
        reasons.push('Marble-look collection');
      }
    }

    for (const fin of pref.finishKeywords) {
      const normalized = fin === 'matte' ? 'matt' : fin === 'polished' ? 'glossy' : fin;
      if (tile.finish.toLowerCase() === normalized.toLowerCase()) {
        score += 15;
        reasons.push(`${tile.finish} finish`);
      }
    }

    // Slight preference for Varmora Grande large-format on feature walls
    if (pref.surface === 'feature_wall' && tile.sizeMm[1] >= 1200) {
      score += 8;
    }

    return { tile, score, reasons };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
