import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import app from '../app.config.json';
import HubHome from './hub/HubHome';
import BackupPage from './pages/BackupPage';
import BadPage from './pages/BadPage';
import HelpPage from './pages/HelpPage';
import Home from './pages/Home';
import NewProject from './pages/NewProject';
import PrintingsPage from './pages/PrintingsPage';
import ProjectPage from './pages/ProjectPage';
import RoundPage from './pages/RoundPage';
import Swipe from './pages/Swipe';

/** Old addresses from before the hub (e.g. #/projects/3) lead to the same page under /magic. */
function LegacyRedirect() {
  const rest = useParams()['*'];
  return <Navigate to={`/magic/projects/${rest ?? ''}`} replace />;
}

export default function App() {
  const inMagic = useLocation().pathname.startsWith('/magic');
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="./favicon.svg" alt="" />
          <span>{app.name}</span>
        </Link>
        <nav className="nav">
          {inMagic && <>
            <NavLink to="/magic" end>Projects</NavLink>
            <NavLink to="/magic/bad">Bad cards</NavLink>
            <NavLink to="/magic/help">Help</NavLink>
          </>}
          <NavLink to="/data">Data</NavLink>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<HubHome />} />
        <Route path="/data" element={<BackupPage />} />

        <Route path="/magic" element={<Home />} />
        <Route path="/magic/new" element={<NewProject />} />
        <Route path="/magic/bad" element={<BadPage />} />
        <Route path="/magic/help" element={<HelpPage />} />
        <Route path="/magic/projects/:id" element={<ProjectPage />} />
        <Route path="/magic/projects/:id/swipe" element={<Swipe />} />
        <Route path="/magic/projects/:id/rounds/:n" element={<RoundPage />} />
        <Route path="/magic/projects/:id/printings" element={<PrintingsPage />} />

        <Route path="/projects/*" element={<LegacyRedirect />} />
        <Route path="/new" element={<Navigate to="/magic/new" replace />} />
        <Route path="/bad" element={<Navigate to="/magic/bad" replace />} />
        <Route path="/help" element={<Navigate to="/magic/help" replace />} />
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to="/">Go home</Link></main>} />
      </Routes>
    </div>
  );
}
