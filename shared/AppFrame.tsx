import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { THIS_APP } from './app';
import BackupPage from './BackupPage';
import { Icon, TabIcon } from './icons';
import { SectionLogo } from './logos';
import type { Section } from './sections';

/**
 * The frame of a separate app (rebuilt December 2026, "make the apps the best versions of what
 * they can be"): a slim header, the app's name between two equal round buttons (`corner`, Data by
 * default, and the guide), and a dock at the bottom of the screen, under the thumb: the same
 * number of tabs on each side of a raised Home button (the app's logo). A page's back link sits in
 * the header's left slot (stage.css). Pages with their own bottom bar hide the dock.
 */
export function AppFrame({ logo, tabs, home, help, corner = ['/data', 'Data'], children }: {
  logo: Section['id']; tabs: [string, string][]; home: string; help: string; corner?: [string, string]; children: ReactNode;
}) {
  const half = Math.ceil(tabs.length / 2);
  // Where we are along the dock: each tab has its own light (html[data-tab]) and slides in from its side.
  const { pathname } = useLocation();
  const at = tabs.findIndex(([to]) => pathname === to || pathname.startsWith(`${to}/`));
  const place = pathname === home ? half - 0.5 : tabs.some(([to]) => to === pathname) ? at : null;
  const from = useRef(place);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.tab = at >= 0 ? tabs[at][1] : 'Home';
    const was = from.current;
    from.current = place;
    const slide = was != null && place != null && was !== place;
    root.style.setProperty('--from', slide ? (place > was ? '34px' : '-34px') : '0px');
    if (!slide) return;
    const t = window.setTimeout(() => root.style.setProperty('--from', '0px'), 750);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const tab = ([to, label]: [string, string]) => <NavLink key={to} to={to} end={to === home}><TabIcon label={label} /><span className="tab-label">{label}</span></NavLink>;
  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-in">
          <NavLink to={corner[0]} className="round corner" aria-label={corner[1]}><TabIcon label={corner[1]} /></NavLink>
          <span className="wordmark">{THIS_APP.name}</span>
          <NavLink to={help} className="round" aria-label="Guide"><Icon name="help" size={19} className="tab-ico" /></NavLink>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to={home}>Go back</Link></main>} />
      </Routes>
      <nav className="dock" aria-label={THIS_APP.name}>
        <div className="dock-row" style={{ gridTemplateColumns: `repeat(${half}, minmax(0, 1fr)) 64px repeat(${tabs.length - half}, minmax(0, 1fr))` }}>
          {tabs.slice(0, half).map(tab)}
          <NavLink to={home} end className="dock-home" aria-label="Home"><SectionLogo id={logo} size={34} /></NavLink>
          {tabs.slice(half).map(tab)}
        </div>
      </nav>
    </div>
  );
}
