import type { ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { THIS_APP } from './app';
import BackupPage from './BackupPage';
import { SectionLogo } from './logos';
import { MoveIn } from './Move';
import type { Section } from './sections';

/**
 * The frame of a separate app: one solid bar (its logo, back to its first page; its tabs;
 * ? for its guide), the "bring your data over" panel on the first page until that is done,
 * and its pages. Data (backups, version) is at /data, linked from every guide.
 */
export function AppFrame({ logo, tabs, home, help, children }: {
  logo: Section['id']; tabs: [string, string][]; home: string; help: string; children: ReactNode;
}) {
  const path = useLocation().pathname;
  return (
    <div className="app">
      <nav className="section-bar" aria-label={THIS_APP?.name ?? 'App'}>
        <Link to={home} className="home-link" aria-label={`${THIS_APP?.name ?? ''} home`}><SectionLogo id={logo} size={30} /></Link>
        <div className="section-tabs">
          {path !== '/data' && tabs.map(([to, label], i) => <NavLink key={to} to={to} end={i === 0}>{label}</NavLink>)}
        </div>
        <NavLink to={help} className="help-link" aria-label="Guide">?</NavLink>
      </nav>
      {path === home && <MoveIn />}
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to={home}>Go back</Link></main>} />
      </Routes>
    </div>
  );
}
