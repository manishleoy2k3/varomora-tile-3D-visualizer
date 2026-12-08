import type { UnifiedTilePattern } from '../../constants/tilePatterns';

interface PatternThumbnailSvgProps {
  patternId: UnifiedTilePattern;
  className?: string;
}

const BAND_COLORS = [
  '#c9c4cc', // 1
  '#c9a87c', // 2
  '#d98b1e', // 3
  '#e0b400', // 4
  '#8cb421', // 5
  '#1aa37a', // 6
  '#0d74c7', // 7
  '#087f8c', // 8
];

function Badge({
  cx,
  cy,
  label,
  r = 9,
  fontSize = 9,
}: {
  cx: number;
  cy: number;
  label: string | number;
  r?: number;
  fontSize?: number;
}) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" fillOpacity={0.92} stroke="#475569" strokeWidth={1} />
      <text
        x={cx}
        y={cy + fontSize * 0.35}
        textAnchor="middle"
        fontSize={fontSize}
        fontWeight="700"
        fill="#1e293b"
      >
        {label}
      </text>
    </g>
  );
}

export function PatternThumbnailSvg({ patternId, className = 'h-full w-full' }: PatternThumbnailSvgProps) {
  switch (patternId) {
    case 'straight':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="1" />
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={`v${i}`} x1={6 + i * 16} y1="6" x2={6 + i * 16} y2="90" stroke="#9ca3af" strokeWidth="1" />
          ))}
          {[1, 2, 3, 4, 5].map((i) => (
            <line key={`h${i}`} x1="6" y1={6 + i * 14} x2="134" y2={6 + i * 14} stroke="#9ca3af" strokeWidth="1" />
          ))}
          <circle cx="70" cy="48" r="13" fill="#6b7280" />
          <text x="70" y="53" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">
            1
          </text>
        </svg>
      );

    case '3_columns':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="42.6" height="84" fill="#9ca3af" />
          <rect x="48.6" y="6" width="42.7" height="84" fill="#eab308" />
          <rect x="91.3" y="6" width="42.7" height="84" fill="#67b0b5" />
          <Badge cx={27} cy={48} label={1} r={10} fontSize={10} />
          <Badge cx={70} cy={48} label={2} r={10} fontSize={10} />
          <Badge cx={113} cy={48} label={3} r={10} fontSize={10} />
        </svg>
      );

    case '3_rows':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="28" fill="#9ca3af" />
          <rect x="6" y="34" width="128" height="28" fill="#eab308" />
          <rect x="6" y="62" width="128" height="28" fill="#67b0b5" />
          <Badge cx={70} cy={20} label={1} r={10} fontSize={10} />
          <Badge cx={70} cy={48} label={2} r={10} fontSize={10} />
          <Badge cx={70} cy={76} label={3} r={10} fontSize={10} />
        </svg>
      );

    case '8_rows': {
      const h = 84 / 8;
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          {BAND_COLORS.map((col, idx) => {
            const slotNum = 8 - idx;
            const y = 6 + idx * h;
            return (
              <g key={slotNum}>
                <rect x="6" y={y} width="128" height={h} fill={col} />
                <Badge cx={70} cy={y + h / 2} label={slotNum} r={5} fontSize={6.5} />
              </g>
            );
          })}
        </svg>
      );
    }

    case '8_columns': {
      const w = 128 / 8;
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          {BAND_COLORS.map((col, idx) => {
            const slotNum = idx + 1;
            const x = 6 + idx * w;
            return (
              <g key={slotNum}>
                <rect x={x} y="6" width={w} height="84" fill={col} />
                <Badge cx={x + w / 2} cy={78} label={slotNum} r={5.5} fontSize={7} />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'herringbone': {
      const cols = ['#86c5a3', '#cbe3a6', '#e8df89', '#f0cf85', '#c8c4be'];
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#f3f4f6" />
          {cols.map((col, r) => {
            const y = 8 + r * 16;
            return (
              <g key={r}>
                <polygon points={`18,${y + 12} 44,${y} 70,${y + 12} 44,${y + 24}`} fill={col} opacity={0.9} />
                <polygon points={`70,${y + 12} 96,${y} 122,${y + 12} 96,${y + 24}`} fill={col} opacity={0.75} />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'border_4':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#f3dcdc" />
          <rect x="18" y="16" width="104" height="64" fill="#67b0b5" />
          <rect x="30" y="26" width="80" height="44" fill="#eab308" />
          <rect x="42" y="36" width="56" height="24" fill="#0d8a8a" />
          <Badge cx={14} cy={14} label={1} r={6} fontSize={7.5} />
          <Badge cx={25} cy={23} label={2} r={6} fontSize={7.5} />
          <Badge cx={36} cy={32} label={3} r={6} fontSize={7.5} />
          <Badge cx={48} cy={44} label={4} r={6} fontSize={7.5} />
        </svg>
      );

    case 'alternate_row': {
      const h = 84 / 6;
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((r) => {
            const isSlot2 = r % 2 === 0;
            const y = 6 + r * h;
            return (
              <g key={r}>
                <rect x="6" y={y} width="128" height={h - 0.8} fill={isSlot2 ? '#0d8a8a' : '#eab308'} />
                <Badge cx={70} cy={y + h / 2} label={isSlot2 ? 2 : 1} r={5.5} fontSize={7} />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'brick_1_3':
    case 'offset':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#f8fafc" />
          {/* 3 vertical staggered columns showing 1/3 offset */}
          <rect x="14" y="42" width="22" height="44" fill="#0d8a8a" rx="1" />
          <rect x="50" y="10" width="22" height="44" fill="#0d8a8a" rx="1" />
          <rect x="86" y="42" width="22" height="44" fill="#0d8a8a" rx="1" />
          <line x1="10" y1="42" x2="114" y2="42" stroke="#dc2626" strokeWidth="1.2" />
          <line x1="10" y1="54" x2="114" y2="54" stroke="#dc2626" strokeWidth="1.2" />
          <text x="116" y="51" fontSize="11" fontWeight="700" fill="#1e293b">
            1/3
          </text>
        </svg>
      );

    case 'brick':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
          {[0, 1, 2, 3].map((r) => {
            const y = 8 + r * 20;
            const offset = r % 2 === 1 ? 18 : 0;
            return (
              <g key={r}>
                {[0, 1, 2].map((c) => (
                  <rect
                    key={c}
                    x={Math.max(8, 8 + c * 38 - offset)}
                    y={y}
                    width="34"
                    height="17"
                    fill="#67b0b5"
                    rx="1"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      );

    case 'checkerboard': {
      const cw = 128 / 6;
      const ch = 84 / 4;
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => {
              const isSlot1 = (r + c) % 2 === 0;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={6 + c * cw}
                  y={6 + r * ch}
                  width={cw}
                  height={ch}
                  fill={isSlot1 ? '#9ec6c6' : '#f1dcdc'}
                />
              );
            })
          )}
          <Badge cx={6 + cw * 0.5} cy={6 + ch * 0.5} label={1} r={7} fontSize={8} />
          <Badge cx={6 + cw * 1.5} cy={6 + ch * 0.5} label={2} r={7} fontSize={8} />
        </svg>
      );
    }

    case 'diagonal':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="1" />
          <g stroke="#64748b" strokeWidth="1.2">
            <line x1="6" y1="48" x2="48" y2="6" />
            <line x1="6" y1="90" x2="90" y2="6" />
            <line x1="48" y1="90" x2="134" y2="6" />
            <line x1="90" y1="90" x2="134" y2="48" />
            <line x1="48" y1="6" x2="134" y2="90" />
            <line x1="6" y1="6" x2="90" y2="90" />
            <line x1="6" y1="48" x2="48" y2="90" />
            <line x1="90" y1="6" x2="134" y2="48" />
          </g>
        </svg>
      );

    case 'chevron':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#f1f5f9" />
          {[0, 1, 2, 3].map((r) => {
            const y = 12 + r * 18;
            return (
              <polyline
                key={r}
                points={`14,${y + 12} 42,${y} 70,${y + 12} 98,${y} 126,${y + 12}`}
                fill="none"
                stroke={r % 2 === 0 ? '#0d8a8a' : '#67b0b5'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
      );

    case 'basket_weave':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#e5e7eb" />
          {[0, 1].map((r) =>
            [0, 1, 2].map((c) => {
              const x = 14 + c * 38;
              const y = 12 + r * 38;
              const horiz = (r + c) % 2 === 0;
              return horiz ? (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="34" height="15" fill="#67b0b5" rx="1" />
                  <rect x={x} y={y + 17} width="34" height="15" fill="#9ec6c6" rx="1" />
                </g>
              ) : (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="15" height="34" fill="#eab308" rx="1" />
                  <rect x={x + 17} y={y} width="15" height="34" fill="#facc15" rx="1" />
                </g>
              );
            })
          )}
        </svg>
      );

    case 'book_match':
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="64" height="84" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <rect x="70" y="6" width="64" height="84" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <path d="M12,18 Q40,48 68,78" fill="none" stroke="#64748b" strokeWidth="3" />
          <path d="M128,18 Q100,48 72,78" fill="none" stroke="#64748b" strokeWidth="3" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
          <rect x="6" y="6" width="128" height="84" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="1" />
          <circle cx="70" cy="48" r="18" fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx="70" cy="48" r="5" fill="#475569" />
        </svg>
      );
  }
}
