import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import app from '../app.config.json';
import { AddGame, GamesCalendar, GamesLibrary, GamesNews, GamesSetup } from './games/Games';
import { HealthExercises } from './health/Exercises';
import { HealthRoutine } from './health/Routine';
import { HealthRun } from './health/Run';
import { HealthProgress, HealthTrain, WorkoutPage } from './health/Train';
import HubHome from './hub/HubHome';
import { SectionLogo } from './hub/logos';
import { SECTIONS, type Section } from './hub/sections';
import BackupPage from './pages/BackupPage';
import HelpPage from './pages/HelpPage';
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

/** Each section's own tabs, under the top bar. */
const SECTION_TABS: Record<string, [string, string][]> = {
  magic: [['/magic', 'Projects'], ['/magic/help', 'Help']],
  games: [['/games', 'Library'], ['/games/calendar', 'Calendar'], ['/games/news', 'News'], ['/games/setup', 'Setup']],
  health: [['/health', 'Train'], ['/health/run', 'Run'], ['/health/routine', 'Routine'], ['/health/progress', 'Progress']],
  sports: [['/sports', 'Teams'], ['/sports/news', 'News'], ['/sports/fantasy', 'Fantasy']],
};

export default function App() {
  const section = useLocation().pathname.split('/')[1] ?? '';
  const tabs = SECTION_TABS[section];
  const isSection = SECTIONS.some((s) => s.id === section);
  return (
    <div className="app">
      {/* One bar per section: its logo (back to the hub), its tabs, and Data. The hub
          home has its own banner instead (see HubHome). */}
      {section && (
        <nav className="section-bar" aria-label="Section">
          <Link to="/" className="home-link" aria-label={`${app.name} home`}>
            {isSection ? <SectionLogo id={section as Section['id']} size={30} /> : <img src="./favicon.svg" alt="" width={30} height={30} />}
          </Link>
          <div className="section-tabs">
            {(tabs ?? []).map(([to, label], i) => <NavLink key={to} to={to} end={i === 0}>{label}</NavLink>)}
          </div>
          <NavLink to="/data" className="data-link">Data</NavLink>
        </nav>
      )}
      <Routes>
        <Route path="/" element={<HubHome />} />
        <Route path="/data" element={<BackupPage />} />

        <Route path="/magic" element={<Home />} />
        <Route path="/magic/new" element={<NewProject />} />
        <Route path="/magic/bad" element={<Navigate to="/magic" replace />} />
        <Route path="/magic/help" element={<HelpPage />} />
        <Route path="/magic/projects/:id" element={<ProjectPage />} />
        <Route path="/magic/projects/:id/swipe" element={<Swipe />} />
        <Route path="/magic/projects/:id/rounds/:n" element={<RoundPage />} />
        <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />

        <Route path="/games" element={<GamesLibrary />} />
        <Route path="/games/add" element={<AddGame />} />
        <Route path="/games/calendar" element={<GamesCalendar />} />
        <Route path="/games/news" element={<GamesNews />} />
        <Route path="/games/setup" element={<GamesSetup />} />

        <Route path="/health" element={<HealthTrain />} />
        <Route path="/health/workout/:id" element={<WorkoutPage />} />
        <Route path="/health/exercises" element={<HealthExercises />} />
        <Route path="/health/run" element={<HealthRun />} />
        <Route path="/health/routine" element={<HealthRoutine />} />
        <Route path="/health/progress" element={<HealthProgress />} />

        <Route path="/sports" element={<SportsHome />} />
        <Route path="/sports/news" element={<SportsNews />} />
        <Route path="/sports/fantasy" element={<SportsFantasy />} />
        <Route path="/sports/:key" element={<SportsTeam />} />

        <Route path="/projects/*" element={<LegacyRedirect />} />
        <Route path="/new" element={<Navigate to="/magic/new" replace />} />
        <Route path="/bad" element={<Navigate to="/magic" replace />} />
        <Route path="/help" element={<Navigate to="/magic/help" replace />} />
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to="/">Go home</Link></main>} />
      </Routes>
    </div>
  );
}
