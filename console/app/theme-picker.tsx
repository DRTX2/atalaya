'use client';
import { type CSSProperties, useState } from 'react';
import { type Theme, THEMES } from '@/lib/themes';

/** Saved in a cookie so the server renders the right theme: no flash and no inline script. */
export function ThemePicker({ initial }: { initial?: Theme }) {
  const [theme, setTheme] = useState(initial);
  const pick = (id: Theme) => {
    setTheme(id);
    document.documentElement.dataset.theme = id;
    document.cookie = `theme=${id}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <fieldset className="themes">
      <legend className="sr-only">Color theme</legend>
      {THEMES.map((t) => (
        <label key={t.id} title={t.label}>
          <input type="radio" name="theme" value={t.id} checked={theme === t.id} onChange={() => pick(t.id)} aria-label={t.label} />
          <span style={{ '--a': t.a, '--b': t.b } as CSSProperties} />
        </label>
      ))}
    </fieldset>
  );
}
