import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, type Project } from '../api';
import type { Game } from '../games/data';
import type { HealthSettings } from '../health/data';
import { BackupLine } from '../pages/Home';
import { useCollection } from './db';
import { SECTIONS, type Section } from './sections';

function Icon({ id }: { id: Section['id'] }) {
  const paths: Record<Section['id'], ReactNode> = {
    magic: <><rect x="4" y="3.5" width="11" height="15" rx="2" transform="rotate(-8 9.5 11)" /><rect x="9" y="5.5" width="11" height="15" rx="2" transform="rotate(8 14.5 13)" /></>,
    games: <><path d="M7 9h4M9 7v4" /><circle cx="15.5" cy="9.5" r="0.8" /><circle cx="17.5" cy="11.5" r="0.8" /><path d="M6.5 5h11a3.5 3.5 0 0 1 3.4 4.3l-1.4 6.5a2.5 2.5 0 0 1-4.4 1L13.5 15h-3l-1.6 1.8a2.5 2.5 0 0 1-4.4-1L3.1 9.3A3.5 3.5 0 0 1 6.5 5Z" /></>,
    health: <><path d="M3 12h3M18 12h3M6 8v8M18 8v8M8.5 6.5v11M15.5 6.5v11M8.5 12h7" /></>,
    sports: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17M3.5 12h17M6 6c3 2.5 3 9.5 0 12M18 6c-3 2.5-3 9.5 0 12" /></>,
  };
  return <svg className="tile-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[id]}</svg>;
}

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
      return `${active.name} · ${active.state.reviewed.toLocaleString()} of ${active.state.total.toLocaleString()} reviewed`;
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
    <main className="page">
      {!!projects?.length && <BackupLine projects={projects} />}
      <div className="hub-grid">
        {SECTIONS.map((s) => {
          const body = (
            <>
              <Icon id={s.id} />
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
