import type { ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { THIS_APP } from './app';
import BackupPage from './BackupPage';
import { TabIcon } from './icons';
import { SectionLogo } from './logos';
import type { Section } from './sections';

/**
 * The frame of a separate app: one solid bar (its logo, to its home page (lit while there); its tabs;
 * ? for its guide) and its pages. Data (backups, version) is at /data, linked from every guide.
 */
export function AppFrame({ logo, tabs, home, help, children }: {
  logo: Section['id']; tabs: [string, string][]; home: string; help: string; children: ReactNode;
}) {
  const path = useLocation().pathname;
  return (
    <div className="app">
      <nav className="section-bar" aria-label={THIS_APP.name}>
        <NavLink to={home} end className="home-link" aria-label={`${THIS_APP.name} home`}><SectionLogo id={logo} size={30} /></NavLink>
        <div className="section-tabs">
          {path !== '/data' && tabs.map(([to, label], i) => <NavLink key={to} to={to} end={i === 0}><TabIcon label={label} /><span className="tab-label">{label}</span></NavLink>)}
        </div>
        <NavLink to={help} className="help-link" aria-label="Guide">?</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        <Route path="/data" element={<BackupPage />} />
        {children}
        <Route path="*" element={<main className="page"><h1>Not found</h1><Link to={home}>Go back</Link></main>} />
      </Routes>
    </div>
  );
}
