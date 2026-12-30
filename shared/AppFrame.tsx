import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { APP_ID, THIS_APP } from './app';
import { needsLook, onlyHere, useBackupStatus } from './autosave';
import { Gone, Guard } from './bits';
import { FreshHost, knowFresh, type Fresh } from './Fresh';
import { later } from './later';
import { Icon, TabIcon } from './icons';
import { SectionLogo, type LogoId } from './logos';
import { say, SayHost, whenQuiet } from './say';

const BackupPage = later(() => import('./BackupPage').then((m) => m.default));

/**
 * The day it is. An installed app stays open in the background for days: coming back to it on
 * another day builds the page afresh, so Home, streaks and "today" are never yesterday's. Past
 * midnight with the app in hand, too, unless something is open or being typed.
 */
function useDay() {
  const [day, setDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') setDay(new Date().toDateString()); };
    const midnight = window.setInterval(() => { if (!document.querySelector('.backdrop, .footer-bar, input:focus, textarea:focus')) look(); }, 60_000);
    document.addEventListener('visibilitychange', look);
    window.addEventListener('focus', look);
    return () => { window.clearInterval(midnight); document.removeEventListener('visibilitychange', look); window.removeEventListener('focus', look); };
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
    const t = window.setTimeout(() => void onlyHere().then((yes) => { if (yes) whenQuiet(() => say('Your data is only on this phone.', toData, { label: 'Set up', ms: 9000 })); }), 12_000);
    return () => window.clearTimeout(t);
  }, [atHome]);
  return needsLook(st);
}

/**
 * The frame of a separate app (rebuilt December 2026, "make the apps the best versions of what
 * they can be"): a slim header, the app's name between two equal round buttons (Data and the
 * guide), and a dock at the bottom of the screen, under the thumb: the same
 * number of tabs on each side of a raised Home button (the app's logo), or of `mid`, a page of its own:
 * the app's name in the header is the way home then. A page's back link sits in
 * the header's left slot (ui.css). Pages with their own bottom bar hide the dock.
 */
export function AppFrame({ logo, tabs, mid, home, help, fresh, children }: {
  logo: LogoId; tabs: [string, string][]; mid?: [string, string]; home: string; help: string; fresh?: Fresh; children: ReactNode;
}) {
  const half = Math.ceil(tabs.length / 2);
  // Where we are along the dock: each tab has its own light (html[data-tab]) and slides in from its side.
  // A page deeper than the tabs comes from the right, and going back out from the left.
  const { pathname } = useLocation();
  const how = useNavigationType();
  const on = ([to]: [string, string]) => pathname === to || pathname.startsWith(`${to}/`);
  const at = tabs.findIndex(on);
  const place = pathname === (mid?.[0] ?? home) ? half - 0.5 : pathname === home ? -1 : tabs.some(([to]) => to === pathname) ? at : null;
  const from = useRef<number | null | undefined>(undefined);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.tab = at >= 0 ? tabs[at][1] : mid && on(mid) ? mid[1] : 'Home';
    // Deeper than the tabs the left corner is for the way back: it stays free while such a page still fetches its cards.
    root.toggleAttribute('data-deep', place == null && pathname !== help && pathname !== '/data');
    const was = from.current;
    from.current = place;
    const way = was === undefined ? 0 : was != null && place != null ? Math.sign(place - was) : how === 'POP' || place != null ? -1 : 1;
    root.style.setProperty('--from', `${way * 34}px`);
    if (!way) return;
    const t = window.setTimeout(() => root.style.setProperty('--from', '0px'), 750);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const day = useDay();
  const look = useBackupWatch(pathname === home);
  knowFresh(!!fresh);
  const tab = ([to, label]: [string, string]) => <NavLink key={to} to={to} end={to === home}><TabIcon label={label} /><span className="tab-label">{label}</span></NavLink>;
  return (
    <div className="app">
      <header className="top-bar">
        <div className="top-bar-in">
          <NavLink to="/data" className="round corner" data-look={look || undefined} aria-label={look ? 'Data: the backup needs a look' : 'Data'}><Icon name="data" size={19} className="tab-ico" /></NavLink>
          <div className="top-mid" id="crown">{mid ? <NavLink to={home} end className="wordmark" draggable={false} aria-label={`${THIS_APP.name}: home`}>{THIS_APP.name}</NavLink> : <span className="wordmark">{THIS_APP.name}</span>}</div>
          <NavLink to={help} className="round" aria-label="Guide"><Icon name="help" size={19} className="tab-ico" /></NavLink>
        </div>
      </header>
      <Guard of="page" at={`${day} ${pathname}`}>
      <Suspense fallback={<main className="page" aria-busy="true"><div className="spinner" /></main>}>
      <Routes key={day}>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<Gone to={home} back="Home">There is nothing at this address</Gone>} />
      </Routes>
      </Suspense>
      </Guard>
      <nav className="dock" aria-label={THIS_APP.name}>
        <div className="dock-row" style={{ gridTemplateColumns: `repeat(${half}, minmax(0, 1fr)) 64px repeat(${tabs.length - half}, minmax(0, 1fr))` }}>
          {tabs.slice(0, half).map(tab)}
          {mid ? <NavLink to={mid[0]} className="dock-home" draggable={false} aria-label={mid[1]}><TabIcon label={mid[1]} /></NavLink>
            : <NavLink to={home} end className="dock-home" draggable={false} aria-label="Home"><SectionLogo id={logo} size={36} /></NavLink>}
          {tabs.slice(half).map(tab)}
        </div>
      </nav>
      {fresh && <FreshHost fresh={fresh} />}
      <SayHost />
    </div>
  );
}
