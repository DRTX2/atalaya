/** The swatch colors are each theme's background and accent (app/globals.css). */
export const THEMES = [
  { id: 'day', label: 'Day', a: '#f1f4f8', b: '#f3b43f' },
  { id: 'night', label: 'Night', a: '#0d1726', b: '#f3b43f' },
  { id: 'sage', label: 'Sage, low glare', a: '#c2cfbd', b: '#1f5f3f' },
  { id: 'dusk', label: 'Dusk, soft dark', a: '#48475b', b: '#e8b363' },
] as const;
export type Theme = (typeof THEMES)[number]['id'];
export const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t.id === v);
