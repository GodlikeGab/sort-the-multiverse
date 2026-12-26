import { Navigate, Route, useParams } from 'react-router-dom';
import { later } from '../../shared/later';
import Home from './pages/Home';
import Start from './pages/Start';
import { Shuffle, SwipeRoute } from './pages/Swipe';

// Home, Projects and swiping come with the app; the rest arrives on the first visit (and is fetched ahead, so it is there offline).
const Kept = later(() => import('./pages/Cards').then((m) => m.Kept));
const RoundCards = later(() => import('./pages/Cards').then((m) => m.RoundCards));
const MagicNews = later(() => import('./pages/MagicNews').then((m) => m.default));
const NewProject = later(() => import('./pages/NewProject').then((m) => m.default));
const PrintingsPage = later(() => import('./pages/PrintingsPage').then((m) => m.default));
const ProjectPage = later(() => import('./pages/ProjectPage').then((m) => m.default));
const HelpPage = later(() => import('./pages/HelpPage').then((m) => m.default));

export const MAGIC_TABS: [string, string][] = [['/magic/projects', 'Projects'], ['/magic/shuffle', 'Shuffle'], ['/magic/kept', 'Kept'], ['/magic/news', 'News']];
export const MAGIC_HOME = '/magic';
export const MAGIC_HELP = '/magic/help';

/** Addresses from before the sections had their own (#/projects/3) lead to the same page under /magic. */
function LegacyRedirect() {
  const rest = useParams()['*'];
  return <Navigate to={`/magic/projects/${rest ?? ''}`} replace />;
}
/** The playtest of a project stood here once: its project does. */
const ToProject = () => <Navigate to={`/magic/projects/${useParams().id}`} replace />;

/** Pages set aside, and where their old addresses lead now. */
const MOVED: [string, string][] = [
  ['/magic/play/*', '/magic'], ['/magic/words', '/magic'], ['/magic/sets/:code', '/magic/news'], ['/magic/bad', '/magic/projects'],
  ['/new', '/magic/new'], ['/bad', '/magic'],
];

/** Sort the Multiverse's pages. */
export function magicRoutes() {
  return (
    <>
      <Route path="/magic" element={<Start />} />
      <Route path="/magic/projects" element={<Home />} />
      <Route path="/magic/shuffle" element={<Shuffle />} />
      <Route path="/magic/kept" element={<Kept />} />
      <Route path="/magic/news" element={<MagicNews />} />
      <Route path="/magic/new" element={<NewProject />} />
      <Route path="/magic/help" element={<HelpPage />} />
      <Route path="/magic/projects/:id" element={<ProjectPage />} />
      <Route path="/magic/projects/:id/swipe" element={<SwipeRoute />} />
      <Route path="/magic/projects/:id/rounds/:n" element={<RoundCards />} />
      <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />
      <Route path="/magic/projects/:id/table" element={<ToProject />} />
      <Route path="/projects/*" element={<LegacyRedirect />} />
      {MOVED.map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
    </>
  );
}
