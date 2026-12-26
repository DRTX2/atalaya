// One stroke glyph per product or state, drawn on a 24px grid. Decorative: text always sits beside them.
const PATHS = {
  detect: 'M3 13h4l3-8 4 14 3-6h4',
  mitigate: 'M6 21V4m0 1h12l-3 4 3 4H6',
  notify: 'M4 12h11m0 0-4-4m4 4-4 4M20 5v14',
  recover: 'M5 12a7 7 0 1 1 2 5m-2 3v-4h4',
  learn: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zm4 5h6m-6 4h6',
  ok: 'm5 13 4 4L19 7',
  warn: 'M12 4v10m0 5v.5',
  bad: 'm6 6 12 12M18 6 6 18',
};
export type GlyphName = keyof typeof PATHS;
export const Glyph = ({ name }: { name: GlyphName }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name.length > 4 ? 2 : 3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
export const TowerMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11h8l1.5 11h-11z" fill="currentColor" /><rect x="7" y="4" width="10" height="5.5" rx="1" fill="var(--beacon)" /><path d="M17 4.5 24 1v11.5l-7-3z" fill="var(--beacon)" opacity=".45" /></svg>
);
