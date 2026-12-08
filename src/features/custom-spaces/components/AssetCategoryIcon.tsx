import type { SVGProps } from 'react';

export const CATEGORY_LABELS: Record<string, string> = {
  appliance: 'Appliances',
  bathtub: 'Bathtub',
  toilet: 'Commode',
  cabinet: 'Cupboard',
  door: 'Door',
  window: 'Window',
  bed: 'Bed',
  sofa: 'Sofa',
  table: 'Table',
  chair: 'Chair',
  basin: 'Basin',
  vanity: 'Vanity',
  shower: 'Shower',
  faucet: 'Faucet',
  sink: 'Sink',
  hob: 'Hob / Stove',
  hood: 'Chimney',
  worktop: 'Worktop',
  wardrobe: 'Wardrobe',
  mirror: 'Mirror',
  lighting: 'Lighting',
  railing: 'Railing',
  structure: 'Structure',
  vehicle: 'Vehicle',
  decor: 'Decor',
  accessory: 'Accessories',
  fixture: 'Fixtures',
  furniture: 'Furniture',
};

export function getCategoryLabel(category: string): string {
  return (
    CATEGORY_LABELS[category] ??
    category.charAt(0).toUpperCase() + category.slice(1)
  );
}

export function AssetCategoryIcon({
  category,
  className = 'h-12 w-12 text-neutral-900',
  ...props
}: { category: string } & SVGProps<SVGSVGElement>) {
  const common: SVGProps<SVGSVGElement> = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    ...props,
  };

  switch (category) {
    case 'appliance':
      return (
        <svg {...common}>
          <rect x="10" y="8" width="22" height="48" rx="2" />
          <line x1="10" y1="26" x2="32" y2="26" />
          <line x1="27" y1="16" x2="27" y2="21" />
          <line x1="27" y1="31" x2="27" y2="38" />
          <rect x="32" y="24" width="22" height="32" rx="2" />
          <line x1="32" y1="32" x2="54" y2="32" />
          <circle cx="43" cy="44" r="7" />
          <circle cx="43" cy="44" r="3" />
        </svg>
      );
    case 'bathtub':
      return (
        <svg {...common}>
          <path d="M14 30V18a6 6 0 0 1 12 0v2" />
          <path d="M23 20h6" />
          <path d="M8 30h48v4a14 14 0 0 1-14 14H22A14 14 0 0 1 8 34v-4z" />
          <line x1="18" y1="48" x2="14" y2="55" />
          <line x1="46" y1="48" x2="50" y2="55" />
        </svg>
      );
    case 'toilet':
      return (
        <svg {...common}>
          <rect x="32" y="10" width="18" height="22" rx="2" fill="currentColor" stroke="none" />
          <path d="M14 32h36v4c0 8-7 13-16 13H24c-6 0-10-4-10-10v-7z" fill="currentColor" stroke="none" />
          <ellipse cx="26" cy="31" rx="11" ry="3.5" fill="#ffffff" stroke="currentColor" strokeWidth="2" />
          <path d="M24 49l-2 7h22l-2-7" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'cabinet':
      return (
        <svg {...common}>
          <rect x="10" y="14" width="44" height="34" rx="2" />
          <line x1="32" y1="14" x2="32" y2="48" />
          <circle cx="27" cy="31" r="1.8" fill="currentColor" />
          <circle cx="37" cy="31" r="1.8" fill="currentColor" />
          <line x1="14" y1="48" x2="14" y2="54" />
          <line x1="50" y1="48" x2="50" y2="54" />
        </svg>
      );
    case 'wardrobe':
      return (
        <svg {...common}>
          <rect x="12" y="8" width="40" height="46" rx="2" />
          <line x1="32" y1="8" x2="32" y2="42" />
          <line x1="12" y1="42" x2="52" y2="42" />
          <line x1="28" y1="24" x2="28" y2="30" />
          <line x1="36" y1="24" x2="36" y2="30" />
          <line x1="28" y1="48" x2="36" y2="48" />
        </svg>
      );
    case 'door':
      return (
        <svg {...common}>
          <path d="M16 54V10h32v44" />
          <path d="M20 54V14l20 4v36z" fill="currentColor" />
          <circle cx="25" cy="34" r="2" fill="#ffffff" stroke="none" />
          <line x1="10" y1="54" x2="54" y2="54" />
        </svg>
      );
    case 'window':
      return (
        <svg {...common}>
          <rect x="12" y="12" width="40" height="38" rx="1.5" />
          <line x1="32" y1="12" x2="32" y2="50" />
          <line x1="12" y1="31" x2="52" y2="31" />
          <line x1="8" y1="50" x2="56" y2="50" strokeWidth="3.5" />
        </svg>
      );
    case 'bed':
      return (
        <svg {...common}>
          <path d="M10 42V22a3 3 0 0 1 3-3h38a3 3 0 0 1 3 3v20" />
          <rect x="16" y="25" width="13" height="8" rx="2" />
          <rect x="35" y="25" width="13" height="8" rx="2" />
          <rect x="8" y="36" width="48" height="12" rx="2" />
          <line x1="12" y1="48" x2="12" y2="54" />
          <line x1="52" y1="48" x2="52" y2="54" />
        </svg>
      );
    case 'sofa':
      return (
        <svg {...common}>
          <path d="M12 32V20a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v12" />
          <path d="M8 32a4 4 0 0 1 4 4v10h40V36a4 4 0 0 1 4-4v14a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V32z" />
          <line x1="32" y1="16" x2="32" y2="38" />
          <line x1="14" y1="48" x2="14" y2="53" />
          <line x1="50" y1="48" x2="50" y2="53" />
        </svg>
      );
    case 'table':
      return (
        <svg {...common}>
          <rect x="10" y="22" width="44" height="6" rx="1.5" />
          <line x1="16" y1="28" x2="16" y2="50" />
          <line x1="48" y1="28" x2="48" y2="50" />
          <line x1="16" y1="36" x2="48" y2="36" />
        </svg>
      );
    case 'chair':
      return (
        <svg {...common}>
          <path d="M20 12h24v20H20z" />
          <path d="M18 32h28v6H18z" />
          <line x1="20" y1="38" x2="18" y2="54" />
          <line x1="44" y1="38" x2="46" y2="54" />
        </svg>
      );
    case 'basin':
      return (
        <svg {...common}>
          <path d="M28 24v-6a4 4 0 0 1 8 0v2" />
          <path d="M12 28h40v3a16 16 0 0 1-16 16h-8A16 16 0 0 1 12 31v-3z" />
          <line x1="32" y1="47" x2="32" y2="55" />
          <line x1="24" y1="55" x2="40" y2="55" />
        </svg>
      );
    case 'vanity':
      return (
        <svg {...common}>
          <rect x="18" y="8" width="28" height="18" rx="2" />
          <rect x="12" y="32" width="40" height="18" rx="2" />
          <line x1="32" y1="32" x2="32" y2="50" />
          <line x1="28" y1="26" x2="36" y2="26" />
          <line x1="16" y1="50" x2="16" y2="56" />
          <line x1="48" y1="50" x2="48" y2="56" />
        </svg>
      );
    case 'shower':
      return (
        <svg {...common}>
          <path d="M16 52V18a10 10 0 0 1 10-10h8a6 6 0 0 1 6 6v4" />
          <path d="M32 18h16l-3 6H35z" />
          <line x1="35" y1="30" x2="33" y2="36" />
          <line x1="40" y1="30" x2="40" y2="37" />
          <line x1="45" y1="30" x2="47" y2="36" />
          <line x1="37" y1="42" x2="35" y2="48" />
          <line x1="43" y1="42" x2="45" y2="48" />
        </svg>
      );
    case 'faucet':
      return (
        <svg {...common}>
          <path d="M22 48V24a10 10 0 0 1 20 0v4" />
          <line x1="14" y1="48" x2="30" y2="48" />
          <line x1="16" y1="34" x2="10" y2="34" />
          <path d="M42 34c0 3-2.5 5-2.5 5s-2.5-2-2.5-5a2.5 2.5 0 0 1 5 0z" fill="currentColor" />
        </svg>
      );
    case 'sink':
      return (
        <svg {...common}>
          <path d="M32 24v-8a5 5 0 0 1 10 0v3" />
          <rect x="10" y="24" width="44" height="22" rx="3" />
          <rect x="15" y="29" width="15" height="12" rx="1.5" />
          <line x1="36" y1="31" x2="48" y2="31" />
          <line x1="36" y1="36" x2="48" y2="36" />
          <line x1="36" y1="41" x2="48" y2="41" />
        </svg>
      );
    case 'hob':
      return (
        <svg {...common}>
          <rect x="10" y="16" width="44" height="32" rx="3" />
          <circle cx="22" cy="27" r="5" />
          <circle cx="42" cy="27" r="6" />
          <circle cx="22" cy="40" r="4" />
          <circle cx="42" cy="40" r="4" />
        </svg>
      );
    case 'hood':
      return (
        <svg {...common}>
          <rect x="24" y="10" width="16" height="18" />
          <path d="M24 28l-14 14h44L40 28z" />
          <rect x="10" y="42" width="44" height="6" rx="1" />
        </svg>
      );
    case 'worktop':
      return (
        <svg {...common}>
          <rect x="8" y="18" width="48" height="8" rx="1.5" />
          <rect x="12" y="26" width="40" height="24" />
          <line x1="32" y1="26" x2="32" y2="50" />
        </svg>
      );
    case 'mirror':
      return (
        <svg {...common}>
          <rect x="16" y="10" width="32" height="44" rx="16" />
          <line x1="25" y1="22" x2="35" y2="16" />
          <line x1="24" y1="30" x2="39" y2="21" />
        </svg>
      );
    case 'lighting':
      return (
        <svg {...common}>
          <line x1="32" y1="8" x2="32" y2="20" />
          <path d="M16 36l6-16h20l6 16H16z" />
          <path d="M27 36a5 5 0 0 0 10 0" />
          <line x1="20" y1="45" x2="16" y2="51" />
          <line x1="32" y1="46" x2="32" y2="53" />
          <line x1="44" y1="45" x2="48" y2="51" />
        </svg>
      );
    case 'railing':
      return (
        <svg {...common}>
          <line x1="8" y1="20" x2="56" y2="20" strokeWidth="3.5" />
          <line x1="8" y1="48" x2="56" y2="48" strokeWidth="3.5" />
          <line x1="14" y1="20" x2="14" y2="48" />
          <line x1="26" y1="20" x2="26" y2="48" />
          <line x1="38" y1="20" x2="38" y2="48" />
          <line x1="50" y1="20" x2="50" y2="48" />
        </svg>
      );
    case 'structure':
      return (
        <svg {...common}>
          <rect x="12" y="12" width="14" height="40" />
          <rect x="38" y="12" width="14" height="40" />
          <line x1="8" y1="12" x2="56" y2="12" strokeWidth="3.5" />
          <line x1="8" y1="52" x2="56" y2="52" strokeWidth="3.5" />
        </svg>
      );
    case 'vehicle':
      return (
        <svg {...common}>
          <path d="M12 36l5-13h30l5 13H12z" />
          <rect x="8" y="36" width="48" height="10" rx="3" />
          <circle cx="18" cy="48" r="5" fill="#ffffff" />
          <circle cx="46" cy="48" r="5" fill="#ffffff" />
        </svg>
      );
    case 'decor':
      return (
        <svg {...common}>
          <path d="M24 36h16l-3 16H27z" />
          <path d="M32 36V16" />
          <path d="M32 24c-6 0-10-4-10-10 6 0 10 4 10 10z" />
          <path d="M32 28c6 0 10-4 10-10-6 0-10 4-10 10z" />
        </svg>
      );
    case 'accessory':
      return (
        <svg {...common}>
          <rect x="14" y="18" width="36" height="4" rx="2" />
          <path d="M20 22v22a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2V22" />
          <line x1="20" y1="30" x2="44" y2="30" />
        </svg>
      );
    case 'fixture':
      return (
        <svg {...common}>
          <rect x="16" y="14" width="32" height="36" rx="2" />
          <line x1="16" y1="26" x2="48" y2="26" />
          <circle cx="32" cy="38" r="5" />
        </svg>
      );
    default:
      // furniture & fallback
      return (
        <svg {...common}>
          <rect x="12" y="18" width="40" height="26" rx="2" />
          <line x1="12" y1="30" x2="52" y2="30" />
          <line x1="16" y1="44" x2="16" y2="52" />
          <line x1="48" y1="44" x2="48" y2="52" />
        </svg>
      );
  }
}
