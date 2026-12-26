import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { authEnabled, currentUser } from '@/lib/auth';
import { isTheme } from '@/lib/themes';
import { TowerMark } from './glyphs';
import { LiveRefresh } from './live-refresh';
import { NavLinks } from './nav-links';
import { ThemePicker } from './theme-picker';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Atalaya Console', template: '%s | Atalaya Console' },
  description: 'Incident command center across Nimbus, Flagship, Hookrelay and Bitácora',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const saved = (await cookies()).get('theme')?.value;
  const theme = isTheme(saved) ? saved : undefined;
  return (
    <html lang="en" data-theme={theme}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <header className="nav">
          <a href="/" className="brand"><TowerMark />Atalaya</a>
          {user && <NavLinks />}
          <div className="nav-end">
            {user && <LiveRefresh />}
            <ThemePicker initial={theme} />
            {user && <span title={user.username}>{user.name} <span className="muted">({user.role})</span></span>}
            {user && authEnabled() && <form action="/auth/logout" method="post"><button type="submit" className="link-button">Sign out</button></form>}
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
