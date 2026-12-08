import type {
  LightingPresetId,
  SpaceCategory,
  SpacePresetMeta,
  TilePatternType,
} from '../types';

export const SPACE_PRESETS: SpacePresetMeta[] = [
  {
    id: 'bathroom',
    title: 'Bathroom',
    subtitle: 'Shower zones, vanities, basins & wall-hung fittings',
    defaultDimensionsM: { width: 2.74, length: 3.05, height: 2.74 }, // 9x10x9 ft
    recommendedAssetSets: ['bathroom', 'openings'],
    recommendedCategories: ['vanity', 'basin', 'toilet', 'shower', 'bathtub', 'mirror', 'faucet', 'lighting'],
    defaultLighting: 'spa',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-concrete-ash',
    defaultWallTileId: 'varmora-florica-ivory',
    accentColor: '#0f766e',
  },
  {
    id: 'bedroom',
    title: 'Bedroom',
    subtitle: 'Master suite flooring, feature walls & wardrobes',
    defaultDimensionsM: { width: 3.66, length: 4.27, height: 3.05 }, // 12x14x10 ft
    recommendedAssetSets: ['bedroom', 'openings', 'living'],
    recommendedCategories: ['bed', 'wardrobe', 'furniture', 'lighting', 'decor', 'mirror'],
    defaultLighting: 'warm_luxury',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-travertine-beige',
    defaultWallTileId: 'varmora-florica-ivory',
    accentColor: '#b45309',
  },
  {
    id: 'living',
    title: 'Living Room',
    subtitle: 'Large-format slabs, TV feature walls & seating',
    defaultDimensionsM: { width: 4.57, length: 5.49, height: 3.05 }, // 15x18x10 ft
    recommendedAssetSets: ['living', 'openings'],
    recommendedCategories: ['sofa', 'table', 'chair', 'furniture', 'lighting', 'decor'],
    defaultLighting: 'bright_daylight',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-statuario-white',
    defaultWallTileId: 'varmora-calacatta-gold',
    accentColor: '#1d4ed8',
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    subtitle: 'Backsplashes, islands, cabinets & countertops',
    defaultDimensionsM: { width: 3.35, length: 3.96, height: 3.05 }, // 11x13x10 ft
    recommendedAssetSets: ['kitchen', 'openings'],
    recommendedCategories: ['cabinet', 'worktop', 'sink', 'hob', 'hood', 'appliance', 'faucet'],
    defaultLighting: 'cool_modern',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-pietra-grey',
    defaultWallTileId: 'varmora-onyx-pearl',
    accentColor: '#be123c',
  },
  {
    id: 'elevation',
    title: 'Elevation / Exterior',
    subtitle: 'Facade cladding, columns, gates & outdoor tiles',
    defaultDimensionsM: { width: 6.1, length: 4.57, height: 3.66 }, // 20x15x12 ft
    recommendedAssetSets: ['elevation', 'balcony', 'openings'],
    recommendedCategories: ['structure', 'door', 'window', 'railing', 'lighting', 'decor'],
    defaultLighting: 'bright_daylight',
    defaultOpenings: false,
    defaultFloorTileId: 'varmora-sandstone-warm',
    defaultWallTileId: 'varmora-travertine-beige',
    accentColor: '#7c2d12',
  },
  {
    id: 'parking',
    title: 'Parking',
    subtitle: 'Spacious courtyard pavers, boundary walls, gate & vehicle',
    defaultDimensionsM: { width: 9.0, length: 7.5, height: 1.35 }, // ~30x25 ft courtyard with 1.35m boundary wall
    recommendedAssetSets: ['parking', 'elevation', 'openings'],
    recommendedCategories: ['vehicle', 'structure', 'fixture', 'lighting'],
    defaultLighting: 'soft_daylight',
    defaultOpenings: false,
    defaultFloorTileId: 'varmora-travertine-beige',
    defaultWallTileId: 'varmora-travertine-beige',
    accentColor: '#334155',
  },
  {
    id: 'balcony',
    title: 'Balcony / Terrace',
    subtitle: 'Anti-skid outdoor stone, railings & planters',
    defaultDimensionsM: { width: 3.66, length: 2.13, height: 2.74 }, // 12x7x9 ft
    recommendedAssetSets: ['balcony', 'elevation', 'living'],
    recommendedCategories: ['railing', 'chair', 'table', 'decor', 'lighting'],
    defaultLighting: 'evening',
    defaultOpenings: false,
    defaultFloorTileId: 'varmora-sandstone-warm',
    defaultWallTileId: 'varmora-travertine-beige',
    accentColor: '#15803d',
  },
  {
    id: 'corridor',
    title: 'Corridor',
    subtitle: 'Hallway runners, dado wall cladding & sconces',
    defaultDimensionsM: { width: 1.83, length: 4.88, height: 2.9 }, // 6x16x9.5 ft
    recommendedAssetSets: ['living', 'openings', 'bedroom'],
    recommendedCategories: ['door', 'lighting', 'mirror', 'decor'],
    defaultLighting: 'soft_daylight',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-carrara-mist',
    defaultWallTileId: 'varmora-florica-ivory',
    accentColor: '#6d28d9',
  },
  {
    id: 'office',
    title: 'Office / Commercial',
    subtitle: 'Reception, work desks, acoustic walls & slabs',
    defaultDimensionsM: { width: 4.88, length: 5.49, height: 3.2 }, // 16x18x10.5 ft
    recommendedAssetSets: ['living', 'openings', 'kitchen'],
    recommendedCategories: ['table', 'chair', 'furniture', 'lighting', 'decor'],
    defaultLighting: 'cool_modern',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-concrete-ash',
    defaultWallTileId: 'varmora-pietra-grey',
    accentColor: '#0369a1',
  },
  {
    id: 'custom',
    title: 'Other / Custom Space',
    subtitle: 'Unrestricted universal geometry & all 3D assets',
    defaultDimensionsM: { width: 3.66, length: 3.05, height: 3.05 }, // 12x10x10 ft
    recommendedAssetSets: ['living', 'bathroom', 'kitchen', 'bedroom', 'openings', 'elevation', 'balcony', 'parking'],
    recommendedCategories: [],
    defaultLighting: 'bright_daylight',
    defaultOpenings: true,
    defaultFloorTileId: 'varmora-terrazzo-cream',
    defaultWallTileId: 'varmora-statuario-white',
    accentColor: '#4338ca',
  },
];

export function getSpacePreset(category: SpaceCategory): SpacePresetMeta {
  return SPACE_PRESETS.find((p) => p.id === category) ?? SPACE_PRESETS[SPACE_PRESETS.length - 1];
}

export interface LightingPresetConfig {
  id: LightingPresetId;
  label: string;
  bgHex: string;
  envIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  pointColor: string;
  pointIntensity: number;
  exposure: number;
}

export const LIGHTING_PRESETS: LightingPresetConfig[] = [
  {
    id: 'bright_daylight',
    label: 'Bright Daylight',
    bgHex: '#e3e8ee',
    envIntensity: 0.9,
    hemiSky: '#ffffff',
    hemiGround: '#d8d2c8',
    hemiIntensity: 0.45,
    sunColor: '#fffaf0',
    sunIntensity: 1.35,
    sunPosition: [-3.5, 6.0, 5.5],
    fillColor: '#e6f0ff',
    fillIntensity: 0.35,
    pointColor: '#fff3de',
    pointIntensity: 2.0,
    exposure: 0.98,
  },
  {
    id: 'soft_daylight',
    label: 'Soft Daylight',
    bgHex: '#dfe3e8',
    envIntensity: 1.05,
    hemiSky: '#f5f7fa',
    hemiGround: '#d4cec4',
    hemiIntensity: 0.48,
    sunColor: '#fff4e6',
    sunIntensity: 1.25,
    sunPosition: [-2.8, 5.2, 5.0],
    fillColor: '#e8f0ff',
    fillIntensity: 0.38,
    pointColor: '#ffe5c4',
    pointIntensity: 3.5,
    exposure: 1.02,
  },
  {
    id: 'warm_luxury',
    label: 'Warm Luxury',
    bgHex: '#ddd6cc',
    envIntensity: 1.1,
    hemiSky: '#fff0db',
    hemiGround: '#9c8a76',
    hemiIntensity: 0.4,
    sunColor: '#ffdcb3',
    sunIntensity: 1.3,
    sunPosition: [-3.0, 4.8, 4.5],
    fillColor: '#ffebd2',
    fillIntensity: 0.35,
    pointColor: '#ffcb8c',
    pointIntensity: 6.5,
    exposure: 1.04,
  },
  {
    id: 'cool_modern',
    label: 'Cool Modern',
    bgHex: '#d8e1ea',
    envIntensity: 0.9,
    hemiSky: '#e8f2ff',
    hemiGround: '#b7c0ca',
    hemiIntensity: 0.42,
    sunColor: '#f4f8ff',
    sunIntensity: 1.25,
    sunPosition: [3.2, 5.5, 5.2],
    fillColor: '#cfe2ff',
    fillIntensity: 0.38,
    pointColor: '#eef5ff',
    pointIntensity: 2.5,
    exposure: 0.96,
  },
  {
    id: 'evening',
    label: 'Evening',
    bgHex: '#2e3340',
    envIntensity: 0.72,
    hemiSky: '#8fa4c9',
    hemiGround: '#4a3d33',
    hemiIntensity: 0.32,
    sunColor: '#ffb77a',
    sunIntensity: 0.85,
    sunPosition: [-4.5, 3.0, 4.0],
    fillColor: '#768eb8',
    fillIntensity: 0.25,
    pointColor: '#ffbe78',
    pointIntensity: 7.5,
    exposure: 0.98,
  },
  {
    id: 'spa',
    label: 'Spa',
    bgHex: '#d9deda',
    envIntensity: 0.95,
    hemiSky: '#f2f7f4',
    hemiGround: '#b8b2a6',
    hemiIntensity: 0.42,
    sunColor: '#fff1dc',
    sunIntensity: 1.0,
    sunPosition: [-2.2, 4.8, 4.2],
    fillColor: '#d9ede6',
    fillIntensity: 0.35,
    pointColor: '#ffd4a3',
    pointIntensity: 6.0,
    exposure: 1.0,
  },
  {
    id: 'dramatic',
    label: 'Dramatic',
    bgHex: '#1d1f24',
    envIntensity: 0.55,
    hemiSky: '#7d8896',
    hemiGround: '#2e2b28',
    hemiIntensity: 0.2,
    sunColor: '#ffe0bd',
    sunIntensity: 1.8,
    sunPosition: [-4.0, 5.8, 2.5],
    fillColor: '#697c99',
    fillIntensity: 0.15,
    pointColor: '#ffca8a',
    pointIntensity: 8.5,
    exposure: 0.95,
  },
  {
    id: 'night',
    label: 'Night',
    bgHex: '#13161f',
    envIntensity: 0.35,
    hemiSky: '#4a5a7a',
    hemiGround: '#1e1c1a',
    hemiIntensity: 0.18,
    sunColor: '#8aa8d6',
    sunIntensity: 0.35,
    sunPosition: [3.0, 5.0, 4.0],
    fillColor: '#485b7a',
    fillIntensity: 0.15,
    pointColor: '#ffc278',
    pointIntensity: 9.5,
    exposure: 0.92,
  },
];

export const TILE_PATTERN_OPTIONS: { id: TilePatternType; label: string; description: string }[] = [
  { id: 'straight', label: 'Single', description: 'Classic aligned grid layout' },
  { id: '3_columns', label: '3 Columns', description: 'Three vertical tile bands' },
  { id: '3_rows', label: '3 Rows', description: 'Three horizontal tile bands' },
  { id: '8_rows', label: '8 Rows', description: 'Eight horizontal tile bands' },
  { id: 'herringbone', label: 'Herring Bone', description: '90° interlocking zig-zag' },
  { id: 'border_4', label: 'Border 4', description: 'Four concentric nested borders' },
  { id: 'alternate_row', label: 'Alternate Row', description: 'Alternating two-tile horizontal rows' },
  { id: 'offset', label: '1/3 Brick', description: '33% staggered joint' },
  { id: 'checkerboard', label: 'Checkerboard', description: 'Alternating two-tile pattern' },
  { id: '8_columns', label: '8 Columns', description: 'Eight vertical tile bands' },
  { id: 'brick', label: '1/2 Brick', description: '50% running bond offset' },
  { id: 'diagonal', label: 'Diagonal 45°', description: '45° rotated grid' },
  { id: 'chevron', label: 'Chevron', description: '45° V-shaped mitered strips' },
  { id: 'basket_weave', label: 'Basket Weave', description: 'Alternating horizontal & vertical pairs' },
  { id: 'book_match', label: 'Book Match', description: 'Mirrored vein continuation' },
  { id: 'custom', label: 'Custom Repeat', description: 'Custom rotation, scale & offset' },
];

export const GROUT_COLOR_PRESETS = [
  { name: 'Pure White', hex: '#f7f7f5' },
  { name: 'Warm Ivory', hex: '#e7e2d8' },
  { name: 'Ash Grey', hex: '#b5b1a8' },
  { name: 'Slate', hex: '#6b6863' },
  { name: 'Charcoal', hex: '#292826' },
  { name: 'Espresso', hex: '#4a3c31' },
];

export const GROUT_WIDTH_PRESETS = [0, 1.5, 2, 3, 5, 8];

export const DIMENSION_TEMPLATES: {
  label: string;
  widthM: number;
  lengthM: number;
  heightM: number;
}[] = [
  { label: 'Compact (8×10 ft)', widthM: 2.44, lengthM: 3.05, heightM: 2.74 },
  { label: 'Standard (12×10 ft)', widthM: 3.66, lengthM: 3.05, heightM: 3.05 },
  { label: 'Master (14×16 ft)', widthM: 4.27, lengthM: 4.88, heightM: 3.05 },
  { label: 'Grand (18×20 ft)', widthM: 5.49, lengthM: 6.1, heightM: 3.35 },
];
