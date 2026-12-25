import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Gone } from '../../../shared/bits';
import { Crown } from '../../../shared/Crown';
import { api, DECISION_META, type Card, type Decision, type RoundInfo } from '../api';
import { CardList, moveCard, MoveButtons } from '../components/Shared';

const LISTS: Decision[] = ['keep', 'maybe', 'cut'];

/** The lists of a round: what was kept, what is a maybe, what was cut, what is left. */
export default function RoundPage() {
  const { id, n } = useParams();
  const pid = id!;
  const number = Number(n);
  const [params, setParams] = useSearchParams();
  const list = params.get('list') ?? 'keep';
  const [rounds, setRounds] = useState<RoundInfo[] | null>(null);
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
  const show = (l: string) => setParams({ list: l }, { replace: true });
  const move = (card: Card, d: Decision, close: () => void) => moveCard(pid, card, d, () => { setVersion((v) => v + 1); load(); }).then(close);

  return (
    <main className="page">
      <Link to={`/magic/projects/${pid}`} className="back-link">‹ Project</Link>
      <header className="round-head"><h1>Round {round.number}</h1>
      <p className="small muted">{active ? `${round.pool.toLocaleString()} cards, tap one to move it` : `${round.pool.toLocaleString()} cards down to ${round.keep.toLocaleString()}`}</p>
        <Crown name={`Round ${round.number}`} note={list === 'undecided' ? `${round.undecided.toLocaleString()} left` : `${DECISION_META[list as Decision].label} ${round[list as Decision].toLocaleString()}`} /></header>

      {rounds.length > 1 && (
        <div className="tabs round-tabs">
          {rounds.map((r) => <Link key={r.number} to={`/magic/projects/${pid}/rounds/${r.number}?list=${list === 'undecided' ? 'keep' : list}`} className={`tab ${r.number === number ? 'on' : ''}`}>Round {r.number}</Link>)}
        </div>
      )}
      <div className="tabs lists">
        {LISTS.map((l) => (
          <button key={l} type="button" className={`tab ${l} ${list === l ? 'on' : ''}`} aria-pressed={list === l} onClick={() => show(l)}>{DECISION_META[l].label}<span className="count">{round[l].toLocaleString()}</span></button>
        ))}
        {round.undecided > 0 && <button type="button" className={`tab ${list === 'undecided' ? 'on' : ''}`} aria-pressed={list === 'undecided'} onClick={() => show('undecided')}>Left<span className="count">{round.undecided.toLocaleString()}</span></button>}
      </div>

      <label className="quick-find"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder="Find a card in this list" aria-label="Find a card by name" autoCorrect="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} /></label>
      <CardList key={`${number}-${list}`} projectId={pid} round={number} list={list} version={version} search={q}
        action={active && list !== 'undecided' ? (card, close) => <MoveButtons current={list} onMove={(d) => void move(card, d, close)} /> : undefined} />
    </main>
  );
}
