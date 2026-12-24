import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal';

/** One shortcut of the quick menu; `ico` is an icon name from decor.ts. */
export interface QuickAction { label: string; ico: string; to: string }
/** Something found by name: where it lives in the app (`to`), or a page outside it (`href`). */
export interface Hit { key: string; title: string; sub?: string; img?: string | null; ico?: string; to: string }
export interface Quick { hint: string; actions: QuickAction[]; find: (q: string) => Promise<Hit[]> }

/** Lower-case, without accents, for matching only (names are shown exactly as stored). */
export const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Every typed word is somewhere in the name. */
export const matches = (name: string, q: string) => { const n = bare(name); return bare(q).split(/\s+/).filter(Boolean).every((w) => n.includes(w)); };
/** Names that start with what was typed first, then the shorter ones. */
export const byCloseness = <T,>(list: T[], name: (x: T) => string, q: string) => {
  const b = bare(q.trim());
  return [...list].sort((x, y) => Number(bare(name(y)).startsWith(b)) - Number(bare(name(x)).startsWith(b)) || name(x).length - name(y).length);
};

/**
 * The quick menu (December 2026): hold the logo on any page, or tap it on Home, to find anything
 * in the app by name or jump straight to what you do most.
 */
export function QuickMenu({ quick, onClose }: { quick: Quick; onClose: () => void }) {
  const navigate = useNavigate();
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
  const go = (to: string) => { onClose(); navigate(to); };
  return (
    <Modal onClose={onClose} narrow>
      <div className="quick">
        <form className="quick-find" role="search" onSubmit={(e) => { e.preventDefault(); if (hits?.list[0]) go(hits.list[0].to); }}>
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
        ) : hits && !hits.list.length ? <p className="muted mid-line">Nothing by that name.</p> : (
          <div className="quick-hits">
            {hits?.list.map((h) => (
              <button key={h.key} type="button" className="quick-hit" onClick={() => go(h.to)}>
                {h.img ? <img src={h.img} alt="" /> : <span className="quick-ico"><span className="ink" data-ico={h.ico ?? 'arrow'} aria-hidden /></span>}
                <span><strong>{h.title}</strong>{h.sub && <span className="small muted">{h.sub}</span>}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
