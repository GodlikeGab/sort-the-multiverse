import { useEffect, useState } from 'react';
import { Navigate, Route, useLocation, useParams } from 'react-router-dom';
import { later } from '../../shared/later';
import { api } from './api';
import Home from './pages/Home';
import { PlayPage } from './pages/Places';
import Start from './pages/Start';
import { Shuffle, SwipeRoute } from './pages/Swipe';

// Home, Projects and swiping come with the app; the rest arrives on the first visit (and is fetched ahead, so it is there offline).
const RoundCards = later(() => import('./pages/Cards').then((m) => m.default));
const MagicNews = later(() => import('./pages/MagicNews').then((m) => m.default));
const SetPage = later(() => import('./pages/Revealed').then((m) => m.SetPage));
const DropPage = later(() => import('./pages/Revealed').then((m) => m.DropPage));
const SearchPage = later(() => import('./pages/Search').then((m) => m.default));
const NewProject = later(() => import('./pages/NewProject').then((m) => m.default));
const Collection = later(() => import('./pages/Collection').then((m) => m.default));
const AddCards = later(() => import('./pages/AddCards').then((m) => m.default));
const BringCards = later(() => import('./pages/BringCards').then((m) => m.default));
const NewDeck = later(() => import('./pages/NewDeck').then((m) => m.default));
const DeckPage = later(() => import('./pages/DeckPage').then((m) => m.default));
const DeckAdd = later(() => import('./pages/DeckAdd').then((m) => m.default));
const Blueprint = later(() => import('./pages/Blueprint').then((m) => m.default));
const Apprentice = later(() => import('./pages/Apprentice').then((m) => m.default));
const PrintingsPage = later(() => import('./pages/PrintingsPage').then((m) => m.default));
const ProjectPage = later(() => import('./pages/ProjectPage').then((m) => m.default));
const HelpPage = later(() => import('./pages/HelpPage').then((m) => m.default));

export const MAGIC_TABS: [string, string][] = [['/magic/projects', 'Forge'], ['/magic/collection', 'Collection'], ['/magic/play', 'Proving Ground'], ['/magic/news', 'Sparks']];
export const MAGIC_MID: [string, string] = ['/magic/search', 'Search'];
export const MAGIC_HOME = '/magic';
export const MAGIC_HELP = '/magic/help';

/** Addresses from before the sections had their own (#/projects/3) lead to the same page under /magic. */
function LegacyRedirect() {
  const rest = useParams()['*'];
  return <Navigate to={`/magic/projects/${rest ?? ''}`} replace />;
}
/** Decks stood beside the projects for a day. */
function ToCollection() {
  const rest = useParams()['*'] ?? '', { search } = useLocation();
  return <Navigate to={!rest ? '/magic/collection?of=decks' : rest === 'new' ? `/magic/collection/new${search}` : `/magic/collection/deck/${rest}`} replace />;
}
/** The playtest of a project stood here once: its project does. */
const ToProject = () => <Navigate to={`/magic/projects/${useParams().id}`} replace />;

/** What you keep had a tab of its own once: it stands on the project's page. */
function ToFirst() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => { api.projects().then((ps) => setTo(ps[0] ? `/magic/projects/${ps[0].id}` : '/magic')).catch(() => setTo('/magic')); }, []);
  return to ? <Navigate to={to} replace /> : <main className="page"><div className="spinner" /></main>;
}

/** Pages set aside, and where their old addresses lead now. */
const MOVED: [string, string][] = [
  ['/magic/play/*', '/magic/play'], ['/magic/words', '/magic'], ['/magic/sets/:code', '/magic/news'], ['/magic/bad', '/magic/projects'],
  ['/new', '/magic/new'], ['/bad', '/magic'],
];

/** Sort the Multiverse's pages. */
export function magicRoutes() {
  return (
    <>
      <Route path="/magic" element={<Start />} />
      <Route path="/magic/projects" element={<Home />} />
      <Route path="/magic/shuffle" element={<Shuffle />} />
      <Route path="/magic/kept" element={<ToFirst />} />
      <Route path="/magic/collection" element={<Collection />} />
      <Route path="/magic/search" element={<SearchPage />} />
      <Route path="/magic/play" element={<PlayPage />} />
      <Route path="/magic/news" element={<MagicNews />} />
      <Route path="/magic/news/set/:code" element={<SetPage />} />
      <Route path="/magic/news/drop/:slug" element={<DropPage />} />
      <Route path="/magic/new" element={<NewProject />} />
      <Route path="/magic/help" element={<HelpPage />} />
      <Route path="/magic/collection/add" element={<AddCards />} />
      <Route path="/magic/collection/bring" element={<BringCards />} />
      <Route path="/magic/collection/new" element={<NewDeck />} />
      <Route path="/magic/collection/deck/:id" element={<DeckPage />} />
      <Route path="/magic/collection/deck/:id/add" element={<DeckAdd />} />
      <Route path="/magic/projects/deck/:id" element={<DeckPage />} />
      <Route path="/magic/projects/deck/:id/blueprint" element={<Blueprint />} />
      <Route path="/magic/projects/deck/:id/anvil" element={<DeckAdd />} />
      <Route path="/magic/projects/deck/:id/apprentice" element={<Apprentice />} />
      <Route path="/magic/projects/decks/*" element={<ToCollection />} />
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
