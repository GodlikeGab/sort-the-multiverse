import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Gone } from '../../../shared/bits';
import { api, DECISION_META, type Card, type Decision, type RoundInfo } from '../api';
import { CardList, moveCard, MoveButtons } from '../components/Shared';

const LISTS: Decision[] = ['keep', 'maybe', 'cut'];

export default function RoundPage() {
  const { id, n } = useParams();
  const pid = id!;
  const number = Number(n);
  const [rounds, setRounds] = useState<RoundInfo[] | null>(null);
  const [list, setList] = useState<string>('keep');
  const [version, setVersion] = useState(0);
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.rounds(pid).then(setRounds).catch((e) => setError(e.message));
  }, [pid]);
  useEffect(load, [load]);

  if (error) return <Gone to="/magic/projects" back="Projects">{error}</Gone>;
  if (!rounds) return <main className="page"><div className="spinner" /></main>;
  const round = rounds.find((r) => r.number === number);
  if (!round) return <Gone to={`/magic/projects/${pid}`} back="Project">This round isn’t here</Gone>;
  const active = round.status === 'active';

  const move = (card: Card, d: Decision, close: () => void) => moveCard(pid, card, d, () => { setVersion((v) => v + 1); load(); }).then(close);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>
          <h1>Round {round.number}</h1>
          <div className="muted small">
            {round.pool.toLocaleString()} cards → {round.keep.toLocaleString()} kept ·{' '}
            {active ? 'tap a card to move it' : 'closed'}
          </div>
        </div>
      </div>
      {active && <Link className="btn primary wide-btn back-swipe" to={`/magic/projects/${pid}/swipe`}>Back to swiping</Link>}

      {rounds.length > 1 && (
        <div className="tabs">
          {rounds.map((r) => (
            <Link key={r.number} to={`/magic/projects/${pid}/rounds/${r.number}`}
              className={`tab ${r.number === number ? 'on' : ''}`}>Round {r.number}</Link>
          ))}
        </div>
      )}
      <div className="tabs lists round-lists">
        {LISTS.map((l) => (
          <button key={l} className={`tab ${l} ${list === l ? 'on' : ''}`} onClick={() => setList(l)}>
            {DECISION_META[l].label} <span className="count">{round[l]}</span>
          </button>
        ))}
        {round.undecided > 0 && (
          <button className={`tab ${list === 'undecided' ? 'on' : ''}`} onClick={() => setList('undecided')}>
            Left <span className="count">{round.undecided}</span>
          </button>
        )}
      </div>

      <input className="input" style={{ marginBottom: 14 }} type="search" value={q} placeholder="Find a card by name in this list…"
        aria-label="Find a card by name" onChange={(e) => setQ(e.target.value)} />
      <CardList key={`${number}-${list}`} projectId={pid} round={number} list={list} version={version} search={q}
        action={active && list !== 'undecided'
          ? (card, close) => <MoveButtons current={list} onMove={(d) => void move(card, d, close)} />
          : undefined} />
    </main>
  );
}
