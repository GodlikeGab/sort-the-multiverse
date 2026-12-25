import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { daysTo, Trouble } from '../../../shared/bits';
import { addToCalendar } from '../../../shared/ics';
import { usePull } from '../../../shared/pull';
import { api, type Card, type Decision, type Project } from '../api';
import { categoryOf, categoryRank } from '../cards';
import { CardModal } from '../components/CardModal';
import { ColorPicker } from '../components/Mana';
import { MoveButtons } from '../components/Shared';
import { localToday, oneSet, setCards, TYPE_LABEL, type MtgSet, type SetCards } from '../news';

const longDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
/** Shown at a time: a whole set is some 280 cards. */
const STEP = 60;
/** How long a newly revealed card is marked as new. */
const fresh = (d: string | undefined) => !!d && daysTo(d) > -4;

/** Where this card stands in your projects, changed from here if it is in the current round. */
function InProjects({ card, projects, onMoved }: { card: Card; projects: Project[]; onMoved: () => void }) {
  const [at, setAt] = useState<{ p: Project; d: Decision | null; here: boolean }[] | null>(null);
  const look = useCallback(() => {
    void Promise.all(projects.map(async (p) => {
      const hit = (await api.findCards(p.id, card.name).catch(() => null))?.found.find((f) => f.card.id === card.id);
      return hit ? [{ p, d: hit.d, here: hit.here }] : [];
    })).then((x) => setAt(x.flat()));
  }, [card, projects]);
  useEffect(look, [look]);
  if (!at?.length) return null;
  return (
    <div className="in-projects">
      {at.map(({ p, d, here }) => (
        <section key={p.id}>
          <p className="mid-line small muted">In <strong>{p.name}</strong>: {!here ? 'cut in an earlier round' : d === 'keep' ? 'kept' : d === 'maybe' ? 'maybe' : d ? 'cut' : 'not decided yet'}</p>
          {here && <MoveButtons current={d ?? 'undecided'} onMove={(to) => { void api.swipe(p.id, card.id, to).then(() => { look(); onMoved(); }); }} />}
        </section>
      ))}
    </div>
  );
}

/**
 * A set's cards (December 2026): what has been revealed so far, newest first, and all of it once it
 * is out. Whole cards, no price and no ranking; it can show only what fits your first project.
 */
export default function SetPage() {
  const { code } = useParams();
  const [s, setS] = useState<MtgSet | null | 'none'>(null);
  const [got, setGot] = useState<SetCards | null>(null);
  const [failed, setFailed] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [mine, setMine] = useState(false);
  const [colors, setColors] = useState<string[]>([]);
  const [shown, setShown] = useState(STEP);
  const [open, setOpen] = useState<Card | null>(null);

  const load = useCallback(async (force = false) => {
    setFailed(false);
    try {
      const one = await oneSet(code!);
      setS(one ?? 'none');
      if (one) setGot(await setCards(one, force));
    } catch { setFailed(true); }
  }, [code]);
  useEffect(() => { void load(); }, [load]);
  usePull(useCallback(() => load(true), [load]));
  useEffect(() => { api.projects().then((ps) => setProjects(ps.filter((p) => p.status === 'ready'))).catch(() => {}); }, []);
  useEffect(() => setShown(STEP), [mine, colors]);

  const leader = projects.find((p) => p.commander)?.commander ?? null;
  const list = useMemo(() => {
    const all = (got?.cards ?? [])
      .filter((c) => !mine || !leader || c.colorIdentity.every((x) => leader.colorIdentity.includes(x)))
      .filter((c) => !colors.length || (c.colors.length ? c.colors.some((x) => colors.includes(x)) : colors.includes('C')));
    const soon = s && s !== 'none' && s.date > localToday();
    // While previews come in, the newest first; once it is out, by card type as in your lists.
    return all.map((c, i) => ({ c, i })).sort((a, b) => (soon ? (got!.since[b.c.id] ?? '').localeCompare(got!.since[a.c.id] ?? '') || a.i - b.i : categoryRank(categoryOf(a.c.typeLine)) - categoryRank(categoryOf(b.c.typeLine)) || a.i - b.i)).map((x) => x.c);
  }, [got, mine, colors, leader, s]);

  const back = <Link to="/magic/news" className="back-link">‹ News</Link>;
  if (s === 'none') return <main className="page">{back}<div className="empty"><h2>This set isn’t listed any more</h2><Link className="btn primary" to="/magic/news">All sets</Link></div></main>;
  if (failed && !got) return <main className="page">{back}<Trouble onRetry={() => void load()}>This set isn’t loading right now.</Trouble></main>;
  if (!s) return <main className="page">{back}<div className="spinner" /></main>;

  const days = daysTo(s.date);
  const main = list.filter((c) => c.set === s.code), along = list.filter((c) => c.set !== s.code);
  const many = (got?.cards.length ?? 0) > 24;
  const news = got ? Object.values(got.since).filter(fresh).length : 0;
  const wall = (cards: Card[]) => (
    <div className={`set-wall ${cards.length < 5 ? 'few' : ''}`}>
      {cards.map((c) => (
        <button type="button" key={c.id} className="wall-card" aria-label={c.name} onClick={() => setOpen(c)}>
          {c.images.normal ? <img src={c.images.normal} alt="" loading="lazy" /> : <span className="plain-card">{c.name}</span>}
          {fresh(got?.since[c.id]) && <span className="new-tag">New</span>}
        </button>
      ))}
    </div>
  );
  return (
    <main className="page set-page">
      {back}
      <header className="set-hero">
        {s.icon && <img src={s.icon} alt="" />}
        <h1>{s.name}</h1>
        {days > 0 ? <span className="set-wait"><b>{days}</b>day{days === 1 ? '' : 's'}</span> : <span className="label">{days === 0 ? 'Out today' : 'Out now'}</span>}
        <span className="small muted">{longDay(s.date)} · {TYPE_LABEL[s.type] ?? s.type}</span>
      </header>
      {days > 0 && <button type="button" className="btn wide-btn" onClick={() => void addToCalendar([{ uid: `mtg-${s.code}`, title: `${s.name} (Magic)`, at: s.date }], s.name)}>Add to calendar</button>}

      {!got ? <div className="spinner" /> : !got.cards.length ? <p className="muted mid-line">No cards revealed yet.</p> : <>
        {(leader || many) && <div className="set-tools">
          {leader && <div className="seg wide" role="group" aria-label="Which cards">
            <button type="button" className={mine ? '' : 'on'} aria-pressed={!mine} onClick={() => setMine(false)}>All {got.cards.length}</button>
            <button type="button" className={mine ? 'on' : ''} aria-pressed={mine} onClick={() => setMine(true)}>Fits {leader.name.split(/,| \/\/ /)[0]}</button>
          </div>}
          {many && <ColorPicker value={colors} onChange={setColors} />}
        </div>}
        {news > 0 && !mine && !colors.length && <p className="mid-line"><span className="new-pill">{news} new since your last look</span></p>}
        {!list.length && <p className="muted mid-line">None of its cards fit.</p>}
        {main.length > 0 && wall(main.slice(0, shown))}
        {main.length > shown && <button type="button" className="btn wide-btn" onClick={() => setShown(shown + STEP)}>Show more ({(main.length - shown).toLocaleString()} left)</button>}
        {along.length > 0 && <>
          <h2 className="sec-head">Commander decks</h2>
          {wall(along)}
        </>}
      </>}
      <a className="link-btn small set-more" href={s.url} target="_blank" rel="noreferrer">Open on Scryfall ↗</a>
      {open && <CardModal card={open} onClose={() => setOpen(null)} actions={<InProjects card={open} projects={projects} onMoved={() => {}} />} />}
    </main>
  );
}
