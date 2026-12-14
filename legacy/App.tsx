import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import app from './app.json';
import HubHome from './HubHome';
import { HubHelp } from './HubHelp';
import { HubLogo, SectionLogo } from '../shared/logos';
import { SECTIONS, type Section } from '../shared/sections';
import BackupPage from '../shared/BackupPage';
import { gamesRoutes, GAMES_TABS } from '../apps/games/routes';
import { healthRoutes, HEALTH_TABS } from '../apps/health/routes';
import { magicRoutes, MAGIC_TABS } from '../apps/magic/routes';
import { organizationRoutes } from '../apps/organization/routes';
import { sportsRoutes, SPORTS_TABS } from '../apps/sports/routes';

/**
 * The old all-in-one app (the hub), still at the site root while the sections move into
 * their own apps. It uses each app's own pages and routes, so nothing is duplicated.
 */

/** Each section's own tabs, in its bar. */
const SECTION_TABS: Record<string, [string, string][]> = {
  magic: MAGIC_TABS,
  games: GAMES_TABS,
  health: HEALTH_TABS,
  sports: SPORTS_TABS,
  // Calendar and Data are single pages: no tabs, just the logo and ? (owner request).
};

export default function App() {
  const here = useLocation().pathname.split('/')[1] ?? '';
  const section = here;
  const tabs = SECTION_TABS[section];
  const isSection = SECTIONS.some((s) => s.id === section);
  return (
    <div className="app">
      {/* One bar per section: its logo (back to the hub) and its tabs. Data is reached from the
          hub home's banner only (owner choice); the hub home has its own banner (see HubHome). */}
      {section && (
        <nav className="section-bar" aria-label="Section">
          <Link to="/" className="home-link" aria-label={`${app.name} home`}>
            {isSection ? <SectionLogo id={section as Section['id']} size={30} /> : <HubLogo size={30} />}
          </Link>
          <div className="section-tabs">
            {(tabs ?? []).map(([to, label], i) => <NavLink key={to} to={to} end={i === 0}>{label}</NavLink>)}
          </div>
          {/* The guide for the section you are in (from Data: the hub's). */}
          <NavLink to={isSection ? `/${section}/help` : '/help'} className="help-link" aria-label="Guide">?</NavLink>
        </nav>
      )}
      <Routes>
        <Route path="/" element={<HubHome />} />
        <Route path="/data" element={<BackupPage />} />
        <Route path="/help" element={<HubHelp />} />

        {magicRoutes()}
        {gamesRoutes()}
        {healthRoutes()}
        {sportsRoutes()}
        {organizationRoutes()}
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to="/">Go home</Link></main>} />
      </Routes>
    </div>
  );
}
