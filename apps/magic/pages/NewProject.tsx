import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, FORMATS, formatName, type Card, type Project, type SortKey } from '../api';
import { Light, Stack } from '../components/Deck';
import { OnTable } from '../components/TableTop';
import { ManaCost } from '../components/Mana';
import { SearchBuilder } from '../components/SearchBuilder';
import { Switch } from '../../../shared/bits';
import { useDebounced } from '../../../shared/hooks';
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

function CommanderPicker({ value, lit, onChange }: { value: Card | null; /** How much of all the format's cards the search holds, in a hundred. */ lit: number | null; onChange: (c: Card | null) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Card[] | null>(null);
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q.trim(), 400);

  useEffect(() => {
    if (dq.length < 2) { setResults(null); return; }
    let cancelled = false;
    setBusy(true);
    api.commanders(dq)
      .then((r) => !cancelled && setResults(r))
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setBusy(false));
    return () => { cancelled = true; };
  }, [dq]);

  if (value) {
    return (
      <section className="lead">
        <OnTable colors={value.colorIdentity} lit={lit}><span className="lead-card"><Stack art={value.images.large ?? value.images.normal} /></span></OnTable>
        <h1>{value.name}</h1>
        <p className="muted identity">Every card in its colors <ManaCost cost={value.colorIdentity.length ? value.colorIdentity.map((c) => `{${c}}`).join('') : '{C}'} /></p>
        <button type="button" className="btn ghost sm" onClick={() => onChange(null)}>Another commander</button>
      </section>
    );
  }
  return (
    <section className={`lead first ${results ? 'found' : ''}`}>
      {!results && <OnTable lit={lit}><span className="lead-card"><Stack art={null} /></span></OnTable>}
      <h1>Who leads the deck?</h1>
      <div className="suggest">
        <label className="find-box"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} placeholder="A commander’s name" aria-label="A commander’s name" autoCorrect="off" enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)} /></label>
        {dq.length >= 2 && (
          <ul>
            {busy && !results && <li className="muted small say">Looking…</li>}
            {results?.length === 0 && <li className="muted small say">No commander by that name</li>}
            {results?.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { onChange(c); setQ(''); setResults(null); }}>
                  {c.images.artCrop && <img src={c.images.artCrop} alt="" />}
                  <span>{c.name}</span>
                  <ManaCost cost={c.manaCost} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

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
  const canCreate = !saving && !stale && !checking && !!preview && total > 0;

  const wait = stale || checking || !preview;
  return (
    <main className="page has-footer new-page">
      <Light src={commander?.images.large ?? commander?.images.normal} />
      {!format || COMMANDER_FORMATS.includes(format) ? <CommanderPicker value={commander} lit={preview && all ? Math.max(1, Math.min(100, (total / all) * 100)) : null} onChange={setCommander} /> : <h1>New project</h1>}

      <section className="round-now" aria-live="polite">
        {previewError ? <p className="error mid-line">{previewError}</p> : <>
          <strong className={`figure ${wait ? 'wait' : ''}`}>{preview ? total.toLocaleString() : '…'}</strong>
          <p className="muted">card{total === 1 ? '' : 's'} to go through</p>
          {pages > 8 && !wait && <p className="small faint">Fetching them takes about {pages > 90 ? `${Math.round(pages / 100)} minute${Math.round(pages / 100) === 1 ? '' : 's'}` : `${Math.ceil(pages * 0.6)} seconds`}</p>}
        </>}
        {preview?.warnings.map((w, i) => <p key={i} className="notice small mid-line">{w}</p>)}
      </section>

      <div className="field new-name">
        <label className="label" htmlFor="p-name">Project name</label>
        <input id="p-name" className="input" value={name} placeholder={commander?.name ?? 'Superfriends'} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="folds">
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
      </div>

      <div className="footer-bar">
        <div className="footer-inner">
          {error && <p className="error small mid-line">{error}</p>}
          <button type="button" className="btn primary wide-btn" disabled={!canCreate} onClick={create}>{saving ? 'Creating…' : 'Create project'}</button>
        </div>
      </div>
    </main>
  );
}
