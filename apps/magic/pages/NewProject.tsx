import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, FORMATS, formatName, type Card, type Project, type SortKey } from '../api';
import { ManaCost } from '../components/Mana';
import { SearchBuilder } from '../components/SearchBuilder';
import { useDebounced } from '../../../shared/hooks';
import { buildQuery, emptyBuilder, type Builder } from '../query';

const SORTS: { v: SortKey; label: string }[] = [
  { v: 'type', label: 'Card type, then A–Z' },
  { v: 'name', label: 'Name' },
  { v: 'cmc', label: 'Mana value' },
  { v: 'color', label: 'Color' },
  { v: 'random', label: 'Random' },
];
const COMMANDER_FORMATS = ['commander', 'brawl', 'standardbrawl', 'duel', 'oathbreaker', 'paupercommander', 'predh'];

function CommanderPicker({ value, onChange }: { value: Card | null; onChange: (c: Card | null) => void }) {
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
      <div className="deck-hero new-hero">
        {value.images.large && <span className="deck-light" style={{ backgroundImage: `url("${value.images.large}")` }} aria-hidden />}
        {value.images.large && <span className="deck-card"><i /><i /><img src={value.images.large} alt="" /></span>}
        <strong className="new-cmd">{value.name}</strong>
        <span className="small muted">Cards in its colours <ManaCost cost={value.colorIdentity.length ? value.colorIdentity.map((c) => `{${c}}`).join('') : '{C}'} /></span>
        <button type="button" className="btn ghost sm" onClick={() => onChange(null)}>Another commander</button>
      </div>
    );
  }
  return (
    <div className="suggest new-pick">
      {!results && <span className="deck-card new-blank" aria-hidden><i /><i /><b>?</b></span>}
      <strong className="new-cmd">Who leads the deck?</strong>
      <input className="input" value={q} placeholder="Search a commander by name…" autoCorrect="off"
        onChange={(e) => setQ(e.target.value)} />
      {dq.length >= 2 && (
        <ul>
          {busy && !results && <li className="muted small" style={{ padding: 8 }}>Searching…</li>}
          {results?.length === 0 && <li className="muted small" style={{ padding: 8 }}>No commander found</li>}
          {results?.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => { onChange(c); setQ(''); setResults(null); }}>
                {c.images.artCrop && <img src={c.images.artCrop} alt="" />}
                <span style={{ flex: 1 }}>{c.name}</span>
                <ManaCost cost={c.manaCost} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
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
      .then((p) => !cancelled && setPreview(p))
      .catch((e) => { if (!cancelled) { setPreview(null); setPreviewError(e.message); } })
      .finally(() => !cancelled && setChecking(false));
    return () => { cancelled = true; };
  }, [dQuery]);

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
        name: called, query, builder, format: format || null, deckSize: 100,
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

  return (
    <main className="page has-footer">
      <div className="page-head"><h1>New project</h1></div>

      {(!format || COMMANDER_FORMATS.includes(format)) && <CommanderPicker value={commander} onChange={setCommander} />}

      <div className="new-count" aria-live="polite">
        {previewError ? <span className="error">{previewError}</span> : <>
          <b className={stale || checking || !preview ? 'wait' : ''}>{preview ? total.toLocaleString() : '…'}</b>
          <span className="small muted">card{total === 1 ? '' : 's'} to go through{pages > 8 && !stale && !checking ? ` · about ${pages > 90 ? `${Math.round(pages / 100)} min` : `${Math.ceil(pages * 0.6)} s`} to download` : ''}</span>
        </>}
      </div>

      <div className="field new-name">
        <label className="label" htmlFor="p-name">Project name</label>
        <input id="p-name" className="input" value={name} placeholder={commander?.name ?? 'e.g. Atraxa superfriends'}
          onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="folds">
        <details className="fold">
          <summary>{format ? formatName(format) : 'Any format'} · {SORTS.find((x) => x.v === sort)!.label}</summary>
          <div className="fold-body stack">
            <div className="field">
              <label className="label" htmlFor="p-format">Format</label>
              <select id="p-format" className="input" value={format} onChange={(e) => pickFormat(e.target.value)}>
                <option value="">No format</option>
                {FORMATS.map((f) => <option key={f} value={f}>{formatName(f)}</option>)}
              </select>
              {format && (
                <label className="check small">
                  <input type="checkbox" checked={legalOnly} onChange={(e) => setLegalOnly(e.target.checked)} />
                  Only cards legal in {formatName(format)}
                </label>
              )}
            </div>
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
          <div className="fold-body"><SearchBuilder value={builder} onChange={setBuilder} /></div>
        </details>
      </div>

      <div className="footer-bar">
        <div className="footer-inner">
          <div style={{ flex: 1, minWidth: 0 }}>
            <code className="query" title={query}>{query}</code>
            {preview?.warnings.map((w, i) => <div key={i} className="small" style={{ color: 'var(--maybe)' }}>{w}</div>)}
            {error && <div className="error small">{error}</div>}
          </div>
          <button className="btn primary" disabled={!canCreate} onClick={create}>
            {saving ? 'Creating…' : 'Create project'}
          </button>
        </div>
      </div>
    </main>
  );
}
