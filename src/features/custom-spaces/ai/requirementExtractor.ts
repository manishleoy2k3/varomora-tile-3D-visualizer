import type { LightingPresetId, MeasurementUnit, SpaceCategory, TilePatternType } from '../types';
import type {
  AIDesignRequirements,
  AssetRequest,
  DesignStyle,
  PlacementConstraint,
  TilePreference,
} from './types';

const SPACE_KEYWORDS: { type: SpaceCategory; patterns: RegExp[] }[] = [
  { type: 'bathroom', patterns: [/\bbathroom\b/i, /\bwashroom\b/i, /\btoilet\b/i, /\brestroom\b/i, /\bshower\b/i, /\bsnanghar\b/i, /\bcommode\b/i, /\bwash\s*basin\b/i] },
  { type: 'bedroom', patterns: [/\bbedroom\b/i, /\bmaster suite\b/i, /\bguest room\b/i, /\bkamra\b/i] },
  { type: 'living', patterns: [/\bliving room\b/i, /\blounge\b/i, /\bdrawing room\b/i, /\bhall\b/i] },
  { type: 'kitchen', patterns: [/\bkitchen\b/i, /\bkitchenette\b/i, /\bmodular kitchen\b/i, /\brasoi\b/i] },
  { type: 'elevation', patterns: [/\belevation\b/i, /\bfacade\b/i, /\bexterior\b/i, /\bhouse front\b/i] },
  { type: 'parking', patterns: [/\bparking\b/i, /\bgarage\b/i, /\bcarport\b/i, /\bdriveway\b/i] },
  { type: 'balcony', patterns: [/\bbalcony\b/i, /\bterrace\b/i, /\bpatio\b/i, /\bdeck\b/i] },
  { type: 'office', patterns: [/\boffice\b/i, /\bworkspace\b/i, /\bstudy\b/i, /\bconference\b/i] },
  { type: 'corridor', patterns: [/\bcorridor\b/i, /\bhallway\b/i, /\bfoyer\b/i] },
];

const STYLE_KEYWORDS: { style: DesignStyle; patterns: RegExp[] }[] = [
  { style: 'luxury', patterns: [/\bluxury\b/i, /\bpremium\b/i, /\bfive[- ]star\b/i, /\b5[- ]star\b/i, /\bopulent\b/i] },
  { style: 'hotel', patterns: [/\bhotel\b/i, /\bresort\b/i, /\bspa\b/i] },
  { style: 'modern', patterns: [/\bmodern\b/i, /\bsleek\b/i] },
  { style: 'minimalist', patterns: [/\bminimalist\b/i, /\bminimal\b/i, /\bclean\b/i] },
  { style: 'contemporary', patterns: [/\bcontemporary\b/i] },
  { style: 'traditional', patterns: [/\btraditional\b/i, /\bclassic\b/i] },
  { style: 'industrial', patterns: [/\bindustrial\b/i, /\bloft\b/i] },
  { style: 'scandinavian', patterns: [/\bscandinavian\b/i, /\bnordic\b/i] },
  { style: 'commercial', patterns: [/\bcommercial\b/i, /\bretail\b/i, /\bshowroom\b/i] },
];

function detectSpaceType(prompt: string, fallback?: SpaceCategory): SpaceCategory {
  for (const entry of SPACE_KEYWORDS) {
    if (entry.patterns.some((re) => re.test(prompt))) {
      return entry.type;
    }
  }
  return fallback ?? 'bathroom';
}

function detectStyle(prompt: string): DesignStyle {
  for (const entry of STYLE_KEYWORDS) {
    if (entry.patterns.some((re) => re.test(prompt))) {
      return entry.style;
    }
  }
  return 'modern';
}

function detectUnit(unitStr?: string): MeasurementUnit {
  if (!unitStr) return 'ft_in';
  const u = unitStr.toLowerCase();
  if (u.startsWith('m') && !u.startsWith('mm')) return 'm';
  if (u.startsWith('cm')) return 'cm';
  if (u.startsWith('mm')) return 'mm';
  if (u.startsWith('in')) return 'in';
  return 'ft_in';
}

function extractDimensions(
  prompt: string,
  override?: { length?: number; width?: number; height?: number; unit?: MeasurementUnit }
) {
  if (override?.length && override?.width) {
    return {
      length: override.length,
      width: override.width,
      height: override.height ?? 9,
      unit: override.unit ?? 'ft_in',
      hasExplicitDimensions: true,
      hasExplicitHeight: Boolean(override.height),
    };
  }

  // Match patterns like "10 x 8 ft", "10×8 ft", "10 by 8 feet", "3.5 x 2.5 m"
  const dimMatch = prompt.match(
    /(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|m|meters?|cm|in)?\s*[x×by]+\s*(\d+(?:\.\d+)?)\s*(ft|feet|foot|m|meters?|cm|in)?/i
  );

  // Match ceiling height like "9 ft ceiling", "ceiling 9 ft", "height 10 ft"
  const heightMatch = prompt.match(
    /(?:(\d+(?:\.\d+)?)\s*(ft|feet|foot|m|meters?|cm)\s*ceiling|ceiling\s*(?:height\s*)?(?:of\s*)?(\d+(?:\.\d+)?)\s*(ft|feet|foot|m|meters?|cm)?)/i
  );

  let length: number | null = null;
  let width: number | null = null;
  let unit: MeasurementUnit = override?.unit ?? 'ft_in';

  if (dimMatch) {
    length = parseFloat(dimMatch[1]);
    width = parseFloat(dimMatch[2]);
    if (dimMatch[3]) {
      unit = detectUnit(dimMatch[3]);
    }
  }

  let height: number | null = override?.height ?? null;
  let hasExplicitHeight = Boolean(override?.height);
  if (!height && heightMatch) {
    const hVal = heightMatch[1] ?? heightMatch[3];
    if (hVal) {
      height = parseFloat(hVal);
      hasExplicitHeight = true;
    }
  }

  return {
    length,
    width,
    height,
    unit,
    hasExplicitDimensions: length !== null && width !== null && length > 0 && width > 0,
    hasExplicitHeight,
  };
}

function extractColorKeywords(text: string): string[] {
  const colors = [
    'beige',
    'ivory',
    'cream',
    'white',
    'light',
    'dark',
    'black',
    'charcoal',
    'grey',
    'gray',
    'ash',
    'brown',
    'walnut',
    'oak',
    'gold',
    'taupe',
    'sand',
  ];
  return colors.filter((c) => new RegExp(`\\b${c}\\b`, 'i').test(text));
}

function extractMaterialKeywords(text: string): string[] {
  const materials = [
    'marble',
    'wood',
    'wooden',
    'timber',
    'stone',
    'granite',
    'travertine',
    'concrete',
    'terrazzo',
    'slate',
    'ceramic',
    'porcelain',
    'statuario',
  ];
  return materials.filter((m) => new RegExp(`\\b${m}\\b`, 'i').test(text));
}

function extractFinishKeywords(text: string): string[] {
  const finishes = ['matte', 'glossy', 'polished', 'satin', 'textured', 'rustic', 'carving'];
  return finishes.filter((f) => new RegExp(`\\b${f}\\b`, 'i').test(text));
}

function extractPattern(text: string): TilePatternType | undefined {
  if (/herringbone/i.test(text)) return 'herringbone';
  if (/chevron/i.test(text)) return 'chevron';
  if (/book[- ]?match/i.test(text)) return 'book_match';
  if (/brick/i.test(text)) return 'brick';
  if (/diagonal/i.test(text)) return 'diagonal';
  if (/checkerboard/i.test(text)) return 'checkerboard';
  if (/basket/i.test(text)) return 'basket_weave';
  return undefined;
}

function extractTilePreferences(prompt: string): TilePreference[] {
  const prefs: TilePreference[] = [];
  const sentences = prompt.split(/[.;,\n]+/).map((s) => s.trim()).filter(Boolean);

  let floorPref: TilePreference | null = null;
  let wallPref: TilePreference | null = null;
  let featurePref: TilePreference | null = null;

  for (const clause of sentences) {
    const colors = extractColorKeywords(clause);
    const materials = extractMaterialKeywords(clause);
    const finishes = extractFinishKeywords(clause);
    const pattern = extractPattern(clause);
    const bookMatch = /book[- ]?match/i.test(clause);

    if (/\bfloor(ing)?\b/i.test(clause)) {
      floorPref = {
        surface: 'floor',
        colorKeywords: colors,
        materialKeywords: materials,
        finishKeywords: finishes,
        pattern: pattern ?? 'straight',
        bookMatch,
      };
    } else if (/\bfeature\s*wall\b|\baccent\s*wall\b|\bbacksplash\b/i.test(clause)) {
      featurePref = {
        surface: 'feature_wall',
        colorKeywords: colors,
        materialKeywords: materials,
        finishKeywords: finishes,
        pattern: pattern ?? (bookMatch ? 'book_match' : 'straight'),
        bookMatch,
      };
    } else if (/\bwall(s)?\b/i.test(clause)) {
      wallPref = {
        surface: 'wall',
        colorKeywords: colors,
        materialKeywords: materials,
        finishKeywords: finishes,
        pattern: pattern ?? 'straight',
        bookMatch,
      };
    }
  }

  // Fallback: if no surface-specific clause matched, infer from whole prompt
  if (!floorPref) {
    floorPref = {
      surface: 'floor',
      colorKeywords: extractColorKeywords(prompt),
      materialKeywords: extractMaterialKeywords(prompt),
      finishKeywords: extractFinishKeywords(prompt),
      pattern: extractPattern(prompt) ?? 'straight',
    };
  }
  if (!wallPref) {
    wallPref = {
      surface: 'wall',
      colorKeywords: extractColorKeywords(prompt),
      materialKeywords: extractMaterialKeywords(prompt),
      finishKeywords: extractFinishKeywords(prompt),
      pattern: 'straight',
    };
  }

  prefs.push(floorPref, wallPref);
  if (featurePref) prefs.push(featurePref);
  return prefs;
}

function extractRequestedAssets(prompt: string, spaceType: SpaceCategory): AssetRequest[] {
  const requests: AssetRequest[] = [];
  const finishPref = /brushed[- ]?gold|golden|brass/i.test(prompt)
    ? 'brushed_gold'
    : /matte[- ]?black|black/i.test(prompt)
      ? 'matte_black'
      : /chrome/i.test(prompt)
        ? 'chrome'
        : undefined;

  if (spaceType === 'bathroom') {
    if (/\bshower\b/i.test(prompt)) {
      const isGlassPartition = /screen|enclosure|partition|glass/i.test(prompt);
      const keywords = isGlassPartition
        ? ['shower', 'screen', 'enclosure', 'glass']
        : ['shower', 'rain', 'set'];
      requests.push({ role: 'shower_enclosure', keywords, finishPreference: finishPref });
    }
    if (/vanity|washbasin|basin|sink/i.test(prompt)) {
      requests.push({
        role: 'vanity',
        keywords: /floating/i.test(prompt) ? ['floating', 'vanity'] : ['vanity', 'basin'],
        finishPreference: finishPref,
      });
    }
    if (/commode|wc|toilet/i.test(prompt)) {
      requests.push({
        role: 'commode',
        keywords: /wall[- ]?mounted/i.test(prompt) ? ['wall', 'commode', 'wc'] : ['commode', 'wc'],
        finishPreference: finishPref,
      });
    }
    if (/mirror/i.test(prompt)) {
      requests.push({ role: 'mirror', keywords: ['mirror'], finishPreference: finishPref });
    }
    if (/bathtub|tub/i.test(prompt)) {
      requests.push({ role: 'bathtub', keywords: ['bathtub', 'tub'], finishPreference: finishPref });
    }
    if (/towel/i.test(prompt)) {
      requests.push({ role: 'towel_rack', keywords: ['towel'], finishPreference: finishPref });
    }

    // Sensible defaults for bathroom if user didn't list any fixtures
    if (requests.length === 0) {
      requests.push(
        { role: 'vanity', keywords: ['vanity'], finishPreference: finishPref },
        { role: 'mirror', keywords: ['mirror'], finishPreference: finishPref },
        { role: 'commode', keywords: ['commode', 'wc'], finishPreference: finishPref },
        { role: 'shower_enclosure', keywords: ['shower'], finishPreference: finishPref }
      );
    }
  } else if (spaceType === 'bedroom') {
    requests.push(
      { role: 'bed', keywords: ['bed', 'king'] },
      { role: 'nightstand_left', keywords: ['bedside', 'oak'] },
      { role: 'nightstand_right', keywords: ['bedside', 'oak'] },
      { role: 'wardrobe', keywords: ['wardrobe', 'sliding'] },
      { role: 'floor_lamp', keywords: ['floor_lamp', 'brass'] }
    );
  } else if (spaceType === 'living') {
    requests.push(
      { role: 'sofa', keywords: ['sofa', '3seat'] },
      { role: 'armchair', keywords: ['armchair', 'cream'] },
      { role: 'coffee_table', keywords: ['coffee_table', 'marble'] },
      { role: 'tv_unit', keywords: ['tv_unit', 'wenge'] },
      { role: 'shelving_unit', keywords: ['shelving_unit', 'oak'] }
    );
  } else if (spaceType === 'kitchen') {
    requests.push(
      { role: 'fridge', keywords: ['fridge', 'freezer'] },
      { role: 'kitchen_base_left', keywords: ['cabinet_base', 'oak', 'drawer'] },
      { role: 'kitchen_base_center', keywords: ['cabinet_base', 'white', '900'] },
      { role: 'dishwasher', keywords: ['dishwasher'] },
      { role: 'kitchen_base_right', keywords: ['cabinet_base', 'white', '600'] },
      { role: 'worktop', keywords: ['worktop', 'calacatta'] },
      { role: 'kitchen_hob', keywords: ['hob', 'induction'] },
      { role: 'chimney_hood', keywords: ['chimney', 'hood'] },
      { role: 'kitchen_sink', keywords: ['sink', 'undermount', 'single'] },
      { role: 'kitchen_tap', keywords: ['tap', 'pullout'] },
      { role: 'kitchen_wall_left', keywords: ['cabinet_wall', 'white', '900'] },
      { role: 'kitchen_wall_right', keywords: ['cabinet_wall', 'white', '600'] }
    );
  } else if (spaceType === 'elevation') {
    requests.push(
      { role: 'entrance_door', keywords: ['entrance_door', 'gunmetal'] },
      { role: 'elev_window_left', keywords: ['elev_window', 'black'] },
      { role: 'elev_window_right', keywords: ['elev_window', 'black'] },
      { role: 'facade_column_left', keywords: ['facade_column', 'concrete'] },
      { role: 'facade_column_right', keywords: ['facade_column', 'concrete'] },
      { role: 'facade_light_left', keywords: ['facade_wall_light', 'light'] },
      { role: 'facade_light_right', keywords: ['facade_wall_light', 'light'] }
    );
  } else if (spaceType === 'parking') {
    requests.push(
      { role: 'car', keywords: ['car', 'sedan'] },
      { role: 'wheel_stop', keywords: ['wheel_stop', 'concrete'] },
      { role: 'bollard_left', keywords: ['parking_bollard', 'black'] },
      { role: 'bollard_right', keywords: ['parking_bollard', 'black'] },
      { role: 'parking_light', keywords: ['parking_light', 'gunmetal'] },
      { role: 'floor_drain', keywords: ['floor_drain'] }
    );
  }

  return requests;
}

function extractPlacementConstraints(prompt: string): PlacementConstraint[] {
  const constraints: PlacementConstraint[] = [];
  if (/feature\s*wall\s*behind\s*(?:the\s*)?vanity|behind\s*(?:the\s*)?vanity/i.test(prompt)) {
    constraints.push({ subjectRole: 'feature_wall', relation: 'behind', target: 'vanity' });
  }
  if (/shower\s*(?:enclosure\s*)?in\s*(?:the\s*)?corner/i.test(prompt)) {
    constraints.push({ subjectRole: 'shower_enclosure', relation: 'corner', target: 'room' });
  }
  return constraints;
}

function extractLighting(prompt: string): LightingPresetId {
  if (/warm|five[- ]star|luxury|hotel|cozy/i.test(prompt)) return 'warm_luxury';
  if (/bright|daylight|sunlight/i.test(prompt)) return 'bright_daylight';
  if (/evening|dusk/i.test(prompt)) return 'evening';
  if (/spa|relaxing/i.test(prompt)) return 'spa';
  if (/cool|modern/i.test(prompt)) return 'cool_modern';
  if (/night|dark/i.test(prompt)) return 'night';
  return 'soft_daylight';
}

export function extractDesignRequirements(
  prompt: string,
  overrides?: {
    spaceType?: SpaceCategory;
    length?: number;
    width?: number;
    height?: number;
    unit?: MeasurementUnit;
  }
): AIDesignRequirements {
  const spaceType = detectSpaceType(prompt, overrides?.spaceType);
  const dimensions = extractDimensions(prompt, overrides);
  const designStyle = detectStyle(prompt);
  const tilePreferences = extractTilePreferences(prompt);
  const requestedAssets = extractRequestedAssets(prompt, spaceType);
  const placementConstraints = extractPlacementConstraints(prompt);
  const lightingPreset = extractLighting(prompt);

  const assumedDefaults: string[] = [];
  const missingRequired: ('dimensions' | 'spaceType')[] = [];

  if (!dimensions.hasExplicitDimensions) {
    missingRequired.push('dimensions');
  }
  if (!dimensions.hasExplicitHeight) {
    const defaultH = dimensions.unit === 'm' ? 2.75 : 9;
    dimensions.height = defaultH;
    assumedDefaults.push(`Ceiling height: ${defaultH} ${dimensions.unit === 'm' ? 'm' : 'ft'}`);
  }
  assumedDefaults.push('Standard entrance door opening (0.9 m × 2.1 m)');
  assumedDefaults.push('Default grout width: 3 mm');

  return {
    spaceType,
    dimensions,
    designStyle,
    ceilingType: 'flat',
    tilePreferences,
    requestedAssets,
    placementConstraints,
    lightingPreset,
    assumedDefaults,
    missingRequired,
    rawPrompt: prompt,
  };
}
