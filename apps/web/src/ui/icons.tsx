/** Иконки — SVG вручную, цвет через currentColor */
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = ({ size = 24, ...p }: P) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', ...p });

export const ParkIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 21v-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M12 2.8c3.4 0 6.2 2.6 6.2 5.8 0 .5-.1 1-.2 1.4 1.2.8 2 2.1 2 3.6 0 2.4-2 4.2-4.4 4.2H8.4C6 17.8 4 16 4 13.6c0-1.5.8-2.8 2-3.6-.1-.4-.2-.9-.2-1.4 0-3.2 2.8-5.8 6.2-5.8Z" fill="currentColor" />
    <path d="M9 9.5c.4-1.5 1.6-2.6 3-2.8" stroke="var(--icon-hi, rgba(255,255,255,.55))" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const ShopIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 8.5h15l-1.2 10.2a2 2 0 0 1-2 1.8H7.7a2 2 0 0 1-2-1.8L4.5 8.5Z" fill="currentColor" />
    <path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="12" cy="14.5" r="1.8" fill="var(--icon-hi, rgba(255,255,255,.6))" />
  </svg>
);

export const ProfileIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8" r="4.2" fill="currentColor" />
    <path d="M3.8 20.2c.9-3.8 4.2-6 8.2-6s7.3 2.2 8.2 6c.2.7-.4 1.3-1.1 1.3H4.9c-.7 0-1.3-.6-1.1-1.3Z" fill="currentColor" />
  </svg>
);

export const DropIcon = ({ level = 1, ...p }: P & { level?: number }) => {
  const id = `drop-${Math.round(level * 100)}`;
  const y = 3 + 18 * (1 - Math.max(0, Math.min(1, level)));
  return (
    <svg {...base(p)}>
      <defs>
        <clipPath id={id}><rect x="0" y={y} width="24" height="24" /></clipPath>
      </defs>
      <path d="M12 2.5S5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5Z" fill="currentColor" opacity="0.25" />
      <path d="M12 2.5S5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5Z" fill="currentColor" clipPath={`url(#${id})`} />
      <path d="M8.6 14.2a3.4 3.4 0 0 0 2.4 3.3" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
};

export const FlameIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 2.5c.8 3-1.7 4.4-1.7 7 0 1.2.8 2 1.7 2-2.3-3 2.8-4.5 2.2-8 3.3 2 5.8 5.7 5.8 9.6A8 8 0 0 1 12 21.5a8 8 0 0 1-8-8.4c.1-3 1.8-5.5 4-7 .1 1.8.7 3 1.8 3.7C9.6 6.6 10.4 4.3 12 2.5Z" fill="#FF8A3D" />
    <path d="M12 21.5a4 4 0 0 1-4-4c0-2.6 2.7-3.9 3.2-6.4 2 1.6 4.8 3.5 4.8 6.4a4 4 0 0 1-4 4Z" fill="#FFD166" />
  </svg>
);

export const CoinIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12.8" r="9" fill="var(--coin-dark)" />
    <circle cx="12" cy="11.5" r="9" fill="var(--coin)" />
    <circle cx="12" cy="11.5" r="6" fill="none" stroke="var(--coin-dark)" strokeWidth="1.6" opacity="0.6" />
    <path d="M12 8v7M10 9.5h3a1.5 1.5 0 0 1 0 3h-2a1.5 1.5 0 0 0 0 3h3" stroke="var(--coin-dark)" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M6.8 8.6a6 6 0 0 1 3-2.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
  </svg>
);

/** Кристалл — премиум-валюта */
export const GemIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 4.5h10l4 5.2-9 10.8L3 9.7Z" fill="var(--gem-dark)" />
    <path d="M7 4.5h10l4 5.2H3Z" fill="var(--gem)" />
    <path d="M3 9.7h18L12 20.5Z" fill="var(--gem)" opacity="0.8" />
    <path d="M8.5 9.7 12 4.5l3.5 5.2L12 20.5Z" fill="#fff" opacity="0.28" />
    <path d="M6.5 7.2 8 5.3" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
  </svg>
);

export const SproutIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 21v-8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M12 13C12 8.5 8.5 6 4 6.5c0 4.4 3.4 6.8 8 6.5Z" fill="currentColor" />
    <path d="M12 11c0-4 3-6.5 8-6.5 0 4.3-3.2 6.7-8 6.5Z" fill="currentColor" opacity="0.75" />
  </svg>
);

export const CalendarIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="4" fill="currentColor" opacity="0.25" />
    <path d="M3.5 9c0-2.2 1.8-4 4-4h9c2.2 0 4 1.8 4 4v1h-17V9Z" fill="currentColor" />
    <path d="M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="8.5" cy="14.5" r="1.4" fill="currentColor" />
    <circle cx="12.5" cy="14.5" r="1.4" fill="currentColor" />
  </svg>
);

export const TrophyIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="#FFC83D" />
    <path d="M7 6H4.5a2.5 2.5 0 0 0 2.8 3.4M17 6h2.5a2.5 2.5 0 0 1-2.8 3.4" stroke="#E0A21A" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M10.5 14h3l.5 3.5h-4l.5-3.5Z" fill="#E0A21A" />
    <rect x="8" y="17.5" width="8" height="3" rx="1.5" fill="#B9822A" />
    <path d="M9.5 6.5v2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
  </svg>
);

export const PlusIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const DiceIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" />
    {[[8.5, 8.5], [15.5, 15.5], [12, 12], [15.5, 8.5], [8.5, 15.5]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="var(--surface)" />
    ))}
  </svg>
);

export const QuestIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="3" width="16" height="18.5" rx="4" fill="currentColor" />
    <path d="M8 9l1.6 1.6L12.5 7.5M8 15l1.6 1.6 2.9-3.1" stroke="var(--icon-hi, rgba(255,255,255,.75))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14.5 9.5h2M14.5 15.5h2" stroke="var(--icon-hi, rgba(255,255,255,.75))" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const GiftIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="9" width="17" height="12" rx="3" fill="#F06B5B" />
    <rect x="2.5" y="7" width="19" height="5" rx="2.2" fill="#FF8A7A" />
    <rect x="10.5" y="7" width="3" height="14" fill="#FFD166" />
    <path d="M12 7C10.5 3.8 6.5 3.5 6.8 5.8 7 7.4 10 7 12 7Zm0 0c1.5-3.2 5.5-3.5 5.2-1.2C17 7.4 14 7 12 7Z" fill="#FFD166" stroke="#E0A21A" strokeWidth="1.2" />
  </svg>
);

export const FertilizerIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 7.5h12l1 12.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20L6 7.5Z" fill="#C98A56" />
    <path d="M6.5 4h11l.5 3.5H6L6.5 4Z" fill="#A86B40" />
    <path d="M12 18v-4.5" stroke="#3F8A3A" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M12 14c0-2.4-1.8-3.7-4.2-3.4 0 2.3 1.8 3.6 4.2 3.4Z" fill="#6DBB52" />
    <path d="M12 13c0-2.1 1.6-3.4 4.2-3.4 0 2.2-1.6 3.6-4.2 3.4Z" fill="#94D46E" />
  </svg>
);

export const ShieldIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 2.5 4.5 5.5v6c0 4.8 3.2 8.6 7.5 10 4.3-1.4 7.5-5.2 7.5-10v-6L12 2.5Z" fill="#6C8CFF" />
    <path d="M12 2.5v19c4.3-1.4 7.5-5.2 7.5-10v-6L12 2.5Z" fill="#5672E0" />
    <path d="M12 7.5c.5 1.8-1 2.7-1 4.3 0 .7.5 1.2 1 1.2-1.4-1.8 1.7-2.7 1.3-4.8 2 1.2 3.5 3.4 3.5 5.8a4.8 4.8 0 0 1-9.6 0c0-1.8 1.1-3.3 2.4-4.2.1 1.1.4 1.8 1.1 2.2-.1-2 .4-3.4 1.3-4.5Z" fill="#FFD166" />
  </svg>
);

export const CheckIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronLeftIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M14.5 5 7.5 12l7 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
