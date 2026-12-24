import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { THIS_APP } from './app';
import BackupPage from './BackupPage';
import { Icon, TabIcon } from './icons';
import { SectionLogo } from './logos';
import { QuickMenu, type Quick } from './Quick';
import { play } from './sound';
import type { Section } from './sections';

/**
 * The day it is. An installed app stays open in the background for days: coming back to it on
 * another day builds the page afresh, so Home, streaks and "today" are never yesterday's.
 */
function useDay() {
  const [day, setDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') setDay(new Date().toDateString()); };
    document.addEventListener('visibilitychange', look);
    window.addEventListener('focus', look);
    return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('focus', look); };
  }, []);
  return day;
}

/**
 * The frame of a separate app (rebuilt December 2026, "make the apps the best versions of what
 * they can be"): a slim header, the app's name between two equal round buttons (`corner`, Data by
 * default, and the guide), and a dock at the bottom of the screen, under the thumb: the same
 * number of tabs on each side of a raised Home button (the app's logo). A page's back link sits in
 * the header's left slot (stage.css). Pages with their own bottom bar hide the dock.
 */
export function AppFrame({ logo, tabs, home, help, corner = ['/data', 'Data'], quick, children }: {
  logo: Section['id']; tabs: [string, string][]; home: string; help: string; corner?: [string, string]; quick?: Quick; children: ReactNode;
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
  const day = useDay();
  // The logo is Home; held down anywhere, or tapped on Home itself, it opens the quick menu.
  const [menu, setMenu] = useState(false);
  const hold = useRef(0);
  const opened = useRef(false);
  const press = () => {
    opened.current = false;
    window.clearTimeout(hold.current);
    if (quick) hold.current = window.setTimeout(() => { opened.current = true; play('toggle'); setMenu(true); }, 380);
  };
  const lift = () => window.clearTimeout(hold.current);
  const tapHome = (e: MouseEvent) => {
    lift();
    if (opened.current) { opened.current = false; e.preventDefault(); return; }
    if (quick && pathname === home) { e.preventDefault(); setMenu(true); }
  };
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
      <Routes key={day}>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to={home}>Go back</Link></main>} />
      </Routes>
      <nav className="dock" aria-label={THIS_APP.name}>
        <div className="dock-row" style={{ gridTemplateColumns: `repeat(${half}, minmax(0, 1fr)) 64px repeat(${tabs.length - half}, minmax(0, 1fr))` }}>
          {tabs.slice(0, half).map(tab)}
          <NavLink to={home} end className="dock-home" draggable={false} aria-label={quick && pathname === home ? 'Find anything' : 'Home'} onPointerDown={press} onPointerUp={lift} onPointerLeave={lift} onPointerCancel={lift} onContextMenu={(e) => quick && e.preventDefault()} onClick={tapHome}><SectionLogo id={logo} size={34} />{quick && <span className="dock-find" aria-hidden><span className="ink" data-ico="search" /></span>}</NavLink>
          {tabs.slice(half).map(tab)}
        </div>
      </nav>
      {menu && quick && <QuickMenu quick={quick} onClose={() => setMenu(false)} />}
    </div>
  );
}
