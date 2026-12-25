import { Suspense, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { APP_ID, THIS_APP } from './app';
import { needsLook, onlyHere, useBackupStatus } from './autosave';
import { Gone } from './bits';
import { FreshHost, knowFresh, type Fresh } from './Fresh';
import { later } from './later';
import { Icon, TabIcon } from './icons';
import { SectionLogo, type LogoId } from './logos';
import { QuickMenu, type Quick } from './Quick';
import { say, SayHost } from './say';
import { play } from './sound';

const BackupPage = later(() => import('./BackupPage').then((m) => m.default));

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

const toData = () => { location.hash = '#/data'; };
/**
 * Whether the backup needs its owner (a choice to make, a refused token), said on the Data button.
 * Two things are said in words: a phone that has lost its data while GitHub holds a copy, and, once
 * a month on Home, that this phone is the only place it is kept (Magic says that on its own Home).
 */
function useBackupWatch(atHome: boolean) {
  const st = useBackupStatus();
  const lost = !!st.conflict?.shrunk;
  useEffect(() => { if (lost && location.hash !== '#/data') say('This phone lost its data. GitHub has a copy.', toData, { label: 'Restore', ms: 15_000 }); }, [lost]);
  useEffect(() => {
    if (!atHome || APP_ID === 'magic') return;
    const t = window.setTimeout(() => void onlyHere().then((yes) => { if (yes) say('Your data is only on this phone.', toData, { label: 'Set up', ms: 9000 }); }), 12_000);
    return () => window.clearTimeout(t);
  }, [atHome]);
  return needsLook(st);
}

/**
 * The frame of a separate app (rebuilt December 2026, "make the apps the best versions of what
 * they can be"): a slim header, the app's name between two equal round buttons (`corner`, Data by
 * default, and the guide), and a dock at the bottom of the screen, under the thumb: the same
 * number of tabs on each side of a raised Home button (the app's logo). A page's back link sits in
 * the header's left slot (ui.css). Pages with their own bottom bar hide the dock.
 */
export function AppFrame({ logo, tabs, home, help, corner = ['/data', 'Data'], quick, fresh, children }: {
  logo: LogoId; tabs: [string, string][]; home: string; help: string; corner?: [string, string]; quick?: Quick; fresh?: Fresh; children: ReactNode;
}) {
  const half = Math.ceil(tabs.length / 2);
  // Where we are along the dock: each tab has its own light (html[data-tab]) and slides in from its side.
  // A page deeper than the tabs comes from the right, and going back out from the left.
  const { pathname, state } = useLocation();
  // A jump from the quick menu builds its page afresh: what a page holds is often what it was opened with.
  const asked = (state as { jump?: number } | null)?.jump ?? 0;
  const [jump, setJump] = useState(asked);
  if (asked && asked !== jump) setJump(asked);
  const how = useNavigationType();
  const at = tabs.findIndex(([to]) => pathname === to || pathname.startsWith(`${to}/`));
  const place = pathname === home ? half - 0.5 : tabs.some(([to]) => to === pathname) ? at : null;
  const from = useRef<number | null | undefined>(undefined);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.tab = at >= 0 ? tabs[at][1] : 'Home';
    const was = from.current;
    from.current = place;
    const way = was === undefined ? 0 : was != null && place != null ? Math.sign(place - was) : how === 'POP' || place != null ? -1 : 1;
    root.style.setProperty('--from', `${way * 34}px`);
    if (!way) return;
    const t = window.setTimeout(() => root.style.setProperty('--from', '0px'), 750);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const day = useDay();
  const look = useBackupWatch(pathname === home) && corner[0] === '/data';
  knowFresh(!!fresh);
  // The logo is Home; held down anywhere, or tapped on Home itself, it opens the quick menu.
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [pathname]); // a swipe back changes the page under it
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
          <NavLink to={corner[0]} className="round corner" data-look={look || undefined} aria-label={look ? `${corner[1]}: the backup needs a look` : corner[1]}><TabIcon label={corner[1]} /></NavLink>
          <div className="top-mid" id="crown"><span className="wordmark">{THIS_APP.name}</span></div>
          <NavLink to={help} className="round" aria-label="Guide"><Icon name="help" size={19} className="tab-ico" /></NavLink>
        </div>
      </header>
      <Suspense fallback={<main className="page" aria-busy="true"><div className="spinner" /></main>}>
      <Routes key={`${day} ${jump}`}>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<Gone to={home} back="Home">There is nothing at this address</Gone>} />
      </Routes>
      </Suspense>
      <nav className="dock" aria-label={THIS_APP.name}>
        <div className="dock-row" style={{ gridTemplateColumns: `repeat(${half}, minmax(0, 1fr)) 64px repeat(${tabs.length - half}, minmax(0, 1fr))` }}>
          {tabs.slice(0, half).map(tab)}
          <NavLink to={home} end className="dock-home" draggable={false} aria-label={quick && pathname === home ? 'Find anything' : 'Home'} onPointerDown={press} onPointerUp={lift} onPointerLeave={lift} onPointerCancel={lift} onContextMenu={(e) => quick && e.preventDefault()} onClick={tapHome}><SectionLogo id={logo} size={36} />{quick && <span className="dock-find" aria-hidden><span className="ink" data-ico="search" /></span>}</NavLink>
          {tabs.slice(half).map(tab)}
        </div>
      </nav>
      {menu && quick && <QuickMenu quick={quick} places={[...tabs, ...(tabs.some(([to]) => to === '/data') ? [] : [['/data', 'Data'] as [string, string]]), [help, 'Guide']]} onClose={() => setMenu(false)} />}
      {fresh && <FreshHost fresh={fresh} />}
      <SayHost />
    </div>
  );
}
