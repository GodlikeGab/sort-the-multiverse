import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { api } from './api';
import app from '../app.config.json';
import { CalendarMonth, CalendarUpcoming } from './calendar/Calendar';
import { AddGame, GamesCalendar, GamesLibrary, GamesNews, GamesSetup } from './games/Games';
import { HealthMeals, MealRecipe } from './health/Meals';
import { HealthRoutine } from './health/Routine';
import { HealthRun } from './health/Run';
import { HealthProgress, HealthTrain, PlanEditor, WorkoutPage } from './health/Train';
import HubHome from './hub/HubHome';
import { HubLogo, SectionLogo } from './hub/logos';
import { SECTIONS, type Section } from './hub/sections';
import BackupPage from './pages/BackupPage';
import HelpPage from './pages/HelpPage';
import MagicNews from './pages/MagicNews';
import { CalendarHelp, GamesHelp, HealthHelp, HubHelp, SportsHelp } from './pages/SectionHelp';
import Home from './pages/Home';
import NewProject from './pages/NewProject';
import PrintingsPage from './pages/PrintingsPage';
import ProjectPage from './pages/ProjectPage';
import RoundPage from './pages/RoundPage';
import Swipe from './pages/Swipe';
import { SportsFantasy, SportsHome, SportsNews, SportsTeam } from './sports/Sports';

/** Old addresses from before the hub (e.g. #/projects/3) lead to the same page under /magic. */
function LegacyRedirect() {
  const rest = useParams()['*'];
  return <Navigate to={`/magic/projects/${rest ?? ''}`} replace />;
}

/** The Shuffle tab: straight into the daily shuffle of the first project in the priority order. */
function TopShuffle() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    api.projects()
      .then((ps) => setTo(ps[0] ? `/magic/projects/${ps[0].id}/swipe?mode=shuffle` : '/magic'))
      .catch(() => setTo('/magic'));
  }, []);
  return to ? <Navigate to={to} replace /> : <main className="page"><div className="spinner" /></main>;
}

/** Each section's own tabs, in its bar. */
const SECTION_TABS: Record<string, [string, string][]> = {
  magic: [['/magic', 'Projects'], ['/magic/shuffle', 'Shuffle'], ['/magic/news', 'News']],
  games: [['/games', 'Library'], ['/games/calendar', 'Calendar'], ['/games/news', 'News'], ['/games/setup', 'Setup']],
  health: [['/health', 'Train'], ['/health/run', 'Run'], ['/health/meals', 'Meals'], ['/health/routine', 'Routine'], ['/health/progress', 'Progress']],
  sports: [['/sports', 'Teams'], ['/sports/news', 'News'], ['/sports/fantasy', 'Fantasy']],
  calendar: [['/calendar', 'Upcoming'], ['/calendar/month', 'Month']],
};

/** The section last visited, so Data shows that section's bar and its tabs lead back. */
let lastSection = '';

export default function App() {
  const here = useLocation().pathname.split('/')[1] ?? '';
  if (here !== 'data') lastSection = SECTIONS.some((s) => s.id === here) ? here : '';
  const section = here === 'data' ? lastSection || 'data' : here;
  const tabs = SECTION_TABS[section];
  const isSection = SECTIONS.some((s) => s.id === section);
  return (
    <div className="app">
      {/* One bar per section: its logo (back to the hub), its tabs, and Data. The hub
          home has its own banner instead (see HubHome). */}
      {section && (
        <nav className="section-bar" aria-label="Section">
          <Link to="/" className="home-link" aria-label={`${app.name} home`}>
            {isSection ? <SectionLogo id={section as Section['id']} size={30} /> : <HubLogo size={30} />}
          </Link>
          <div className="section-tabs">
            {(tabs ?? []).map(([to, label], i) => <NavLink key={to} to={to} end={i === 0}>{label}</NavLink>)}
            <NavLink to="/data" className="data-link">Data</NavLink>
          </div>
          {/* The guide for the section you are in (from Data: the last section's, or the hub's). */}
          <NavLink to={isSection ? `/${section}/help` : '/help'} className="help-link" aria-label="Guide">?</NavLink>
        </nav>
      )}
      <Routes>
        <Route path="/" element={<HubHome />} />
        <Route path="/data" element={<BackupPage />} />
        <Route path="/help" element={<HubHelp />} />

        <Route path="/magic" element={<Home />} />
        <Route path="/magic/new" element={<NewProject />} />
        <Route path="/magic/bad" element={<Navigate to="/magic" replace />} />
        <Route path="/magic/help" element={<HelpPage />} />
        <Route path="/magic/shuffle" element={<TopShuffle />} />
        <Route path="/magic/news" element={<MagicNews />} />
        <Route path="/magic/projects/:id" element={<ProjectPage />} />
        <Route path="/magic/projects/:id/swipe" element={<Swipe />} />
        <Route path="/magic/projects/:id/rounds/:n" element={<RoundPage />} />
        <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />

        <Route path="/games" element={<GamesLibrary />} />
        <Route path="/games/add" element={<AddGame />} />
        <Route path="/games/calendar" element={<GamesCalendar />} />
        <Route path="/games/news" element={<GamesNews />} />
        <Route path="/games/setup" element={<GamesSetup />} />
        <Route path="/games/help" element={<GamesHelp />} />

        <Route path="/health" element={<HealthTrain />} />
        <Route path="/health/workout/:id" element={<WorkoutPage />} />
        <Route path="/health/plan/:id" element={<PlanEditor />} />
        <Route path="/health/run" element={<HealthRun />} />
        <Route path="/health/meals" element={<HealthMeals />} />
        <Route path="/health/recipe/:id" element={<MealRecipe />} />
        <Route path="/health/routine" element={<HealthRoutine />} />
        <Route path="/health/progress" element={<HealthProgress />} />
        <Route path="/health/help" element={<HealthHelp />} />

        <Route path="/sports" element={<SportsHome />} />
        <Route path="/sports/news" element={<SportsNews />} />
        <Route path="/sports/fantasy" element={<SportsFantasy />} />
        <Route path="/sports/help" element={<SportsHelp />} />
        <Route path="/sports/:key" element={<SportsTeam />} />

        <Route path="/calendar" element={<CalendarUpcoming />} />
        <Route path="/calendar/month" element={<CalendarMonth />} />
        <Route path="/calendar/help" element={<CalendarHelp />} />

        <Route path="/projects/*" element={<LegacyRedirect />} />
        <Route path="/new" element={<Navigate to="/magic/new" replace />} />
        <Route path="/bad" element={<Navigate to="/magic" replace />} />
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to="/">Go home</Link></main>} />
      </Routes>
    </div>
  );
}
