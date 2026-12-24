import { useEffect, useState } from 'react';
import { Navigate, Route, useParams } from 'react-router-dom';
import { api } from './api';
import HelpPage from './pages/HelpPage';
import Home from './pages/Home';
import MagicNews from './pages/MagicNews';
import NewProject from './pages/NewProject';
import PrintingsPage from './pages/PrintingsPage';
import ProjectPage from './pages/ProjectPage';
import RoundPage from './pages/RoundPage';
import Start from './pages/Start';
import Swipe from './pages/Swipe';

export const MAGIC_TABS: [string, string][] = [['/magic/projects', 'Projects'], ['/magic/shuffle', 'Shuffle'], ['/magic/news', 'News'], ['/data', 'Data']];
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

/** Sort the Multiverse's pages (used by the Magic app and by the old all-in-one hub). */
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
      <Route path="/magic/projects/:id" element={<ProjectPage />} />
      <Route path="/magic/projects/:id/swipe" element={<Swipe />} />
      <Route path="/magic/projects/:id/rounds/:n" element={<RoundPage />} />
      <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />
      <Route path="/projects/*" element={<LegacyRedirect />} />
      <Route path="/new" element={<Navigate to="/magic/new" replace />} />
      <Route path="/bad" element={<Navigate to="/magic" replace />} />
    </>
  );
}
