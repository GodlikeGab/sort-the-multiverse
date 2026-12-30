import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, FORMATS, formatName, type Card, type Project, type SortKey } from '../api';
import { CommanderPicker } from '../components/CommanderPicker';
import { Light } from '../components/Deck';
import { toolTo, WAYS } from '../components/Offers';
import { SearchBuilder } from '../components/SearchBuilder';
import { Switch } from '../../../shared/bits';
import { useDebounced } from '../../../shared/hooks';
import { decks, learn, type Way } from '../decks';
import { wakeKeyboard } from '../keyboard';
import { categoryOf } from '../cards';
import { buildQuery, emptyBuilder, type Builder } from '../query';

const SORTS: { v: SortKey; label: string }[] = [
  { v: 'type', label: 'Type, then name' },
  { v: 'name', label: 'Name' },
  { v: 'cmc', label: 'Mana value' },
  { v: 'color', label: 'Color' },
  { v: 'random', label: 'Random' },
];
const COMMANDER_FORMATS = ['commander', 'brawl', 'standardbrawl', 'duel', 'oathbreaker', 'paupercommander', 'predh'];

/** How many cards a search finds, by the search: a count asked for once in a session is known. */
const counts = new Map<string, number>();

export default function NewProject() {
  const navigate = useNavigate();
  // "New project from this search" passes the project to copy.
  const from = (useLocation().state as { from?: Project } | null)?.from;
  const [name, setName] = useState(from ? `${from.name} (copy)` : '');
  const [format, setFormat] = useState<string>(from ? from.format ?? '' : 'commander');
  const [legalOnly, setLegalOnly] = useState(from?.format ? from.query.includes(`legal:${from.format}`) : true);
  const [commander, setCommander] = useState<Card | null>(from?.commander ?? null);
  const [builder, setBuilder] = useState<Builder>(() => ({ ...emptyBuilder(), ...(from?.builder ?? {}) }));
  const [sort, setSort] = useState<SortKey>(from && SORTS.some((s) => s.v === from.sort) ? from.sort : 'type');
  const [preview, setPreview] = useState<{ total: number; warnings: string[] } | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [way, setWay] = useState<Way | 'hammer'>('hammer');
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(
    () => buildQuery(builder, { format: format || null, legalOnly, commander }),
    [builder, format, legalOnly, commander],
  );
  const dQuery = useDebounced(query, 700);
  const stale = dQuery !== query;

  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    setPreviewError(null);
    api.preview(dQuery)
      .then((p) => { counts.set(dQuery, p.total); if (!cancelled) setPreview(p); })
      .catch((e) => { if (!cancelled) { setPreview(null); setPreviewError(e.message); } })
      .finally(() => !cancelled && setChecking(false));
    return () => { cancelled = true; };
  }, [dQuery]);

  // Every card of the format, before a commander and filters take their share of it.
  const every = useMemo(() => buildQuery(emptyBuilder(), { format: format || null, legalOnly, commander: null }), [format, legalOnly]);
  const [all, setAll] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    const known = counts.get(every);
    if (known || !preview || every === dQuery) { setAll(known ?? null); return; }
    api.preview(every).then((p) => { counts.set(every, p.total); if (!cancelled) setAll(p.total); }).catch(() => {});
    return () => { cancelled = true; };
  }, [every, dQuery, preview]);

  const pickFormat = (f: string) => {
    setFormat(f);
    if (!COMMANDER_FORMATS.includes(f)) setCommander(null);
  };

  const create = async () => {
    setError(null);
    const called = name.trim() || commander?.name;
    if (!called) return setError('Give the project a name.');
    setSaving(true);
    try {
      if (tool && commander) {
        await learn([commander]);
        const id = await decks.create({ name: called, forge: tool, leaders: [commander.id], cards: [{ id: commander.id, name: commander.name, cat: categoryOf(commander.typeLine), n: 1 }] });
        navigate(`/magic/projects/deck/${id}`, { replace: true });
        navigate(toolTo(id, tool)); // back leads to the deck
        return;
      }
      const p = await api.createProject({
        name: called, query, builder, format: format || null,
        commanderId: commander?.id ?? null, sort,
      });
      navigate(`/magic/projects/${p.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  const total = preview?.total ?? 0;
  const pages = Math.ceil(total / 175);
  // The other tools work on one deck around a commander; without one there is only the Hammer.
  const tool: Way | null = way !== 'hammer' && commander && (format || 'commander') === 'commander' ? way : null;
  const canCreate = !saving && (!!tool || (!stale && !checking && !!preview && total > 0));

  const wait = stale || checking || !preview;
  return (
    <main className="page has-footer new-page">
      <Link to="/magic/projects" className="back-link">‹ Forge</Link>
      <Light src={commander?.images.large ?? commander?.images.normal} colors={commander?.colorIdentity} />
      {!format || COMMANDER_FORMATS.includes(format) ? <CommanderPicker value={commander} lit={preview && all ? Math.max(1, Math.min(100, (total / all) * 100)) : null} onChange={setCommander} /> : <h1>New project</h1>}

      {commander && (format || 'commander') === 'commander' && (
        <div className="smiths" role="radiogroup" aria-label="How to forge it">
          {([['hammer', { name: 'Hammer', ico: 'hammer', note: 'Swipe every card' }], ...Object.entries(WAYS)] as [Way | 'hammer', (typeof WAYS)[Way]][]).map(([k, w]) => (
            <button key={k} type="button" role="radio" aria-checked={way === k} className={`smith ${way === k ? 'on' : ''}`} onClick={() => setWay(k)}><i className="ink" data-ico={w.ico} aria-hidden /><b>{w.name}</b><small>{w.note}</small></button>
          ))}
        </div>
      )}

      {!tool && <section className="round-now" aria-live="polite">
        {previewError ? <p className="error mid-line">{previewError}</p> : <>
          <strong className={`figure ${wait ? 'wait' : ''}`}>{preview ? total.toLocaleString() : '…'}</strong>
          <p className="muted">card{total === 1 ? '' : 's'} to go through</p>
          {pages > 8 && !wait && <p className="small faint">Fetching them takes about {pages > 90 ? `${Math.round(pages / 100)} minute${Math.round(pages / 100) === 1 ? '' : 's'}` : `${Math.ceil(pages * 0.6)} seconds`}</p>}
        </>}
        {preview?.warnings.map((w, i) => <p key={i} className="notice small mid-line">{w}</p>)}
      </section>}

      <div className="field new-name">
        <label className="label" htmlFor="p-name">Project name</label>
        <input id="p-name" className="input" value={name} placeholder={commander?.name ?? 'Superfriends'} onChange={(e) => setName(e.target.value)} />
      </div>

      {!tool && <div className="folds">
        <details className="fold">
          <summary>{format ? formatName(format) : 'Any format'}, by {SORTS.find((x) => x.v === sort)!.label.toLowerCase()}</summary>
          <div className="fold-body stack">
            <div className="field">
              <label className="label" htmlFor="p-format">Format</label>
              <select id="p-format" className="input" value={format} onChange={(e) => pickFormat(e.target.value)}>
                <option value="">No format</option>
                {FORMATS.map((f) => <option key={f} value={f}>{formatName(f)}</option>)}
              </select>
            </div>
            {format && <Switch on={legalOnly} onChange={setLegalOnly}>{`Only cards legal in ${formatName(format)}`}</Switch>}
            <div className="field">
              <label className="label" htmlFor="p-sort">Swipe order</label>
              <select id="p-sort" className="input" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
              </select>
            </div>
          </div>
        </details>
        <details className="fold" open={from ? true : undefined}>
          <summary>Search filters</summary>
          <div className="fold-body"><SearchBuilder value={builder} onChange={setBuilder} />
            <div className="field"><span className="label">What Scryfall is asked</span><code className="query">{query}</code></div></div>
        </details>
      </div>}

      <div className="footer-bar">
        <div className="footer-inner">
          {error && <p className="error small mid-line">{error}</p>}
          <button type="button" className="btn primary wide-btn" disabled={!canCreate} onClick={() => { if (tool === 'anvil') wakeKeyboard(); void create(); }}>{saving ? 'Creating…' : 'Create project'}</button>
        </div>
      </div>
    </main>
  );
}
