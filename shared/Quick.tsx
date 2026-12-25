import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TabIcon } from './icons';
import { Modal } from './Modal';
import { say } from './say';

/** One shortcut of the quick menu; `ico` is an icon name from decor.ts. */
export interface QuickAction { label: string; ico: string; to: string }
/** What doing something at once leads to: a line to show, how to take it back, a page to open. */
export interface Did { text?: string; undo?: () => unknown; to?: string }
/** Something found: where it lives in the app (`to`), or something to do at once (`run`). */
export interface Hit { key: string; title: string; sub?: string; img?: string | null; ico?: string; /** A tab's name, for its own icon. */ tab?: string; to?: string; run?: () => Promise<string | Did> }
export interface Quick {
  hint: string; actions: QuickAction[]; find: (q: string) => Promise<Hit[]>;
  /** Everyday words for a place that is called something else: the words, then the name, where it is, icon and address shown. */
  also?: [words: string, title: string, sub: string, ico: string, to: string][];
}
const ALSO: NonNullable<Quick['also']> = [['backup restore copy export import sounds mute', 'Data', 'Backup and sounds', 'cloud', '/data']];

/** Lower-case, without accents and with plain quotes (a phone types ’ “ ”), for matching only: names are shown exactly as stored. */
export const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();
/** An apostrophe may be left out: "urzas" finds Urza’s. */
const line = (s: string) => bare(s).replace(/'/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Is every word typed in a name? A short one has to start a word ("run" is not in "crunches"). For a long list; `matches` for one name. */
export const matcher = (q: string) => {
  const want = line(q).split(' ').filter(Boolean).map((w) => (w.length < 4 ? ` ${w}` : w));
  return (name: string) => want.length > 0 && ((n) => want.every((w) => n.includes(w)))(` ${line(name)}`);
};
export const matches = (name: string, q: string) => matcher(q)(name);
/** Names that start with what was typed first, then the shorter ones. */
export const byCloseness = <T,>(list: T[], name: (x: T) => string, q: string) => {
  const b = bare(q.trim());
  return [...list].sort((x, y) => Number(bare(name(y)).startsWith(b)) - Number(bare(name(x)).startsWith(b)) || name(x).length - name(y).length);
};

/**
 * The quick menu (December 2026): hold the logo on any page, or tap it on Home, to find anything
 * in the app by name (its pages too), jump straight to what you do most, or type a thing to do ("182 lb").
 */
export function QuickMenu({ quick, places, onClose }: { quick: Quick; /** The app's pages: address and name. */ places: [string, string][]; onClose: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<{ q: string; list: Hit[] } | null>(null);
  const seq = useRef(0);
  const text = q.trim();
  useEffect(() => {
    const n = ++seq.current;
    if (text.length < 2) { setHits(null); return; }
    const t = window.setTimeout(() => {
      quick.find(text).then((list) => { if (n === seq.current) setHits({ q: text, list }); }).catch(() => { if (n === seq.current) setHits({ q: text, list: [] }); });
    }, 140);
    return () => window.clearTimeout(t);
  }, [text, quick]);
  // Things to do lead, then the pages and shortcuts by that name, then what was found.
  const mine: Hit[] = text.length < 2 ? [] : [
    ...places.filter(([, label]) => matches(label, text)).map(([to, label]) => ({ key: `p${to}`, title: label, sub: 'Page', tab: label, ico: 'book', to })),
    ...quick.actions.filter((a) => matches(a.label, text) && !places.some(([to, label]) => to === a.to && matches(label, text))).map((a) => ({ key: `a${a.to}`, title: a.label, sub: 'Shortcut', ico: a.ico, to: a.to })),
  ];
  // "groceries" is Shopping: a word from three letters on, unless its page is there already.
  const typed = bare(text).split(/[^a-z0-9]+/).filter(Boolean);
  if (text.length > 2) for (const [say, title, sub, ico, to] of [...(quick.also ?? []), ...ALSO, ['help manual how', 'Guide', 'Page', 'bulb', places[places.length - 1][0]] as const]) {
    if (typed.length && !mine.some((m) => m.to === to) && typed.every((w) => ` ${say}`.includes(` ${w}`))) mine.push({ key: `w${to}`, title, sub, ico, to });
  }
  const found = hits?.list ?? [];
  const all = [...found.filter((h) => h.run), ...mine, ...found.filter((h) => !h.run && !mine.some((m) => m.to === h.to && matches(h.title, m.title)))]; // a shortcut and what it leads to are one
  // The page opens afresh (AppFrame), also when it is another view of the one you are on: Back then leads out of it.
  const go = (to: string) => {
    const here = to.split('?')[0] === pathname;
    onClose();
    if (here) window.scrollTo({ top: 0, behavior: 'instant' });
    navigate(to, { replace: here, state: { jump: Date.now() } });
  };
  const take = (h: Hit) => {
    if (h.to) return go(h.to);
    onClose();
    void h.run?.().then((r) => {
      const d = typeof r === 'string' ? { text: r } : r;
      if (d.to) go(d.to);
      if (d.text) say(d.text, d.undo);
    });
  };
  return (
    <Modal onClose={onClose} narrow>
      <div className="quick">
        <form className="quick-find" role="search" onSubmit={(e) => { e.preventDefault(); if (all[0] && (hits?.q === text || mine.length)) take(all[0]); }}>
          <span className="ink" data-ico="search" aria-hidden />
          <input className="input" type="search" value={q} placeholder={quick.hint} aria-label={quick.hint} autoComplete="off" autoCorrect="off" enterKeyHint="go" onChange={(e) => setQ(e.target.value)} />
        </form>
        {text.length < 2 ? (
          <div className="quick-tiles">
            {quick.actions.map((a, i) => (
              <button key={a.label} type="button" className="quick-tile" style={{ animationDelay: `${i * 28}ms` }} onClick={() => go(a.to)}>
                <span className="ink" data-ico={a.ico} aria-hidden /><span>{a.label}</span>
              </button>
            ))}
          </div>
        ) : hits && !all.length ? <p className="muted mid-line">Nothing by that name.</p> : (
          <div className="quick-hits">
            {all.map((h) => (
              <button key={h.key} type="button" className={`quick-hit ${h.run ? 'does' : ''}`} onClick={() => take(h)}>
                {h.img ? <img src={h.img} alt="" /> : <span className="quick-ico">{h.tab && h.tab !== 'Guide' ? <TabIcon label={h.tab} /> : <span className="ink" data-ico={h.ico ?? 'arrow'} aria-hidden />}</span>}
                <span><strong>{h.title}</strong>{h.sub && <span className="small muted">{h.sub}</span>}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
