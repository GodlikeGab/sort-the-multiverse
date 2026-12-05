import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Project } from '../api';
import type { Game } from '../games/data';
import type { HealthSettings } from '../health/data';
import { BackupLine } from '../pages/Home';
import { useCollection } from './db';
import app from '../../app.config.json';
import { HubLogo, SectionLogo } from './logos';
import { SECTIONS, type Section } from './sections';

/** The hub's home screen: one tile per section, each with a one-line status. */
export default function HubHome() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const games = useCollection<Game>('games');
  const health = useCollection<HealthSettings>('healthsettings');
  useEffect(() => { api.projects().then(setProjects).catch(() => setProjects([])); }, []);

  const line: Record<Section['id'], string> = {
    magic: (() => {
      if (!projects) return '…';
      const active = projects.find((p) => p.state);
      if (!active?.state) return projects.length ? `${projects.length} project${projects.length === 1 ? '' : 's'}` : 'No projects yet';
      const today = active.state.today.done ? '✓ daily goal done' : `today ${active.state.today.n}/${active.state.today.goal}`;
      return `${active.name} · ${today}`;
    })(),
    games: (() => {
      if (!games) return '…';
      const playing = games.filter((g) => g.list === 'playing');
      if (playing.length === 1) return `Playing ${playing[0].title}`;
      const wish = games.filter((g) => g.list === 'wishlist').length;
      return games.length ? `${playing.length} playing · ${wish} on the wishlist` : 'Library, wishlist and news';
    })(),
    health: health?.find((h) => h.id === 'main')?.phase || 'Lifts, runs and routine',
    sports: 'Sharks · Bears · Raptors',
  };

  return (
    <main className="page hub-page">
      <header className="hub-banner">
        <HubLogo size={40} />
        <h1>{app.name}</h1>
        <span className="spacer" />
        <Link to="/data" className="btn sm">Data</Link>
        <Link to="/help" className="btn sm help-btn" aria-label="Guide">?</Link>
      </header>
      {!!projects?.length && <BackupLine projects={projects} />}
      <div className="hub-grid">
        {SECTIONS.map((s) => {
          const body = (
            <>
              <SectionLogo id={s.id} size={46} className="tile-icon" />
              <span className="tile-title">{s.title}</span>
              <span className="tile-sub">{s.ready ? line[s.id] : 'Coming soon'}</span>
            </>
          );
          return s.ready ? (
            <Link key={s.id} to={s.path} className="hub-tile">{body}</Link>
          ) : (
            <div key={s.id} className="hub-tile off" aria-disabled="true">{body}</div>
          );
        })}
      </div>
    </main>
  );
}
