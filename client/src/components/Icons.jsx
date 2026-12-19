// Tiny inline SVG icons so no icon library is needed.
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export const PulseIcon = () => (
  <svg {...base}><path d="M3 12h4l3-8 4 16 3-8h4" /></svg>
);
export const TodayIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>
);
export const TopicsIcon = () => (
  <svg {...base}><path d="M4 5h16M4 12h16M4 19h10" /></svg>
);
export const ChartIcon = () => (
  <svg {...base}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const PlusIcon = () => (
  <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
);
export const SearchIcon = () => (
  <svg {...base}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
);
export const FlameIcon = () => (
  <svg {...base}><path d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 2 0-3-1-5 1-8Z" /></svg>
);
export const LogoutIcon = () => (
  <svg {...base}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
);
export const PartyIcon = () => (
  <svg {...base}><path d="m4 20 4-12 8 8-12 4ZM14 4v2M19 9h2M18 4l-1 1M20 14l-1.5-.5" /></svg>
);
