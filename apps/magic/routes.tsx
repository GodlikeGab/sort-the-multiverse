import { useEffect, useState } from 'react';
import { Navigate, Route, useParams } from 'react-router-dom';
import { later } from '../../shared/later';
import { api } from './api';
import Home from './pages/Home';
import Start from './pages/Start';
import Swipe from './pages/Swipe';

// Home, Projects and swiping come with the app; the rest arrives on the first visit (and is fetched ahead, so it is there offline).
const MagicNews = later(() => import('./pages/MagicNews').then((m) => m.default));
const SetPage = later(() => import('./pages/SetPage').then((m) => m.default));
const NewProject = later(() => import('./pages/NewProject').then((m) => m.default));
const PrintingsPage = later(() => import('./pages/PrintingsPage').then((m) => m.default));
const ProjectPage = later(() => import('./pages/ProjectPage').then((m) => m.default));
const RoundPage = later(() => import('./pages/RoundPage').then((m) => m.default));
const HelpPage = later(() => import('./pages/HelpPage').then((m) => m.default));
const Play = later(() => import('./pages/Play').then((m) => m.default));
const Words = later(() => import('./pages/Words').then((m) => m.default));
const Counter = later(() => import('./play/Counter').then((m) => m.Counter));
const Table = later(() => import('./play/Table').then((m) => m.Table));

export const MAGIC_TABS: [string, string][] = [['/magic/projects', 'Projects'], ['/magic/shuffle', 'Shuffle'], ['/magic/play', 'Play'], ['/magic/news', 'News']];
export const MAGIC_HOME = '/magic';
export const MAGIC_HELP = '/magic/help';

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
      .then((ps) => setTo(ps[0] ? `/magic/projects/${ps[0].id}/swipe?mode=shuffle` : '/magic/projects'))
      .catch(() => setTo('/magic/projects'));
  }, []);
  return to ? <Navigate to={to} replace /> : <main className="page"><div className="spinner" /></main>;
}

/** Sort the Multiverse's pages. */
export function magicRoutes() {
  return (
    <>
      <Route path="/magic" element={<Start />} />
      <Route path="/magic/projects" element={<Home />} />
      <Route path="/magic/new" element={<NewProject />} />
      <Route path="/magic/bad" element={<Navigate to="/magic/projects" replace />} />
      <Route path="/magic/help" element={<HelpPage />} />
      <Route path="/magic/shuffle" element={<TopShuffle />} />
      <Route path="/magic/news" element={<MagicNews />} />
      <Route path="/magic/sets/:code" element={<SetPage />} />
      <Route path="/magic/play" element={<Play />} />
      <Route path="/magic/play/game" element={<Counter />} />
      <Route path="/magic/words" element={<Words />} />
      <Route path="/magic/projects/:id" element={<ProjectPage />} />
      <Route path="/magic/projects/:id/swipe" element={<Swipe />} />
      <Route path="/magic/projects/:id/table" element={<Table />} />
      <Route path="/magic/projects/:id/rounds/:n" element={<RoundPage />} />
      <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />
      <Route path="/projects/*" element={<LegacyRedirect />} />
      <Route path="/new" element={<Navigate to="/magic/new" replace />} />
      <Route path="/bad" element={<Navigate to="/magic" replace />} />
    </>
  );
}
