import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { tick } from '../../../shared/boot';
import { OracleText } from '../components/Mana';
import { findWords, WORDS, type Word } from '../glossary';

/** What the words on cards mean (December 2026), to look one up in the middle of a game. Works offline. */
export function WordText({ w }: { w: Word }) {
  return <p className="word"><strong>{w.name}</strong><span><OracleText text={w.text} /></span></p>;
}

const firstOf = (w: Word) => w.name[0].normalize('NFD')[0].toUpperCase();
/** Degrees of the rim from one letter to the next, and how far a finger goes for one. */
const STEP = 5.6, REACH = 26;

/**
 * The letters cut into the rim of the table, which hangs from the header: it turns as the page is
 * read, a letter tapped comes round, and a finger drawn along it runs through the alphabet.
 */
function Rim({ letters, at, go }: { letters: string[]; at: number; go: (i: number, glide?: boolean) => void }) {
  const from = useRef<{ x: number; at: number; last: number } | null>(null);
  const [turning, setTurning] = useState(false);
  const down = (e: PointerEvent<HTMLDivElement>) => { from.current = { x: e.clientX, at, last: at }; };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const f = from.current;
    if (!f || Math.abs(e.clientX - f.x) < 8 && !turning) return;
    if (!turning) { setTurning(true); e.currentTarget.setPointerCapture(e.pointerId); }
    const i = Math.max(0, Math.min(letters.length - 1, f.at - Math.round((e.clientX - f.x) / REACH)));
    if (i !== f.last) { f.last = i; tick(); go(i); }
  };
  const up = () => { from.current = null; if (turning) window.setTimeout(() => setTurning(false)); };
  return (
    <div className="rim" role="group" aria-label="Letters" data-quiet onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="rim-disc" style={{ transform: `rotate(${at * STEP}deg)` }}>
        {letters.map((l, i) => (
          <button key={l} type="button" className={i === at ? 'on' : ''} hidden={Math.abs(i - at) > 7} style={{ transform: `rotate(${-i * STEP}deg)` }}
            aria-label={`Words in ${l}`} aria-current={i === at || undefined} onClick={() => { if (!turning) go(i, true); }}><span>{l}</span></button>
        ))}
      </div>
      <i aria-hidden />
    </div>
  );
}

export default function Words() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const hits = q.trim() ? findWords(q) : null;
  const groups = useMemo(() => {
    const by = new Map<string, Word[]>();
    for (const w of WORDS) { const l = firstOf(w); by.set(l, [...(by.get(l) ?? []), w]); }
    return [...by];
  }, []);
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const all = !hits;
  // The letter being read is the one whose words cross a line just under the rim.
  useEffect(() => {
    const el = list.current;
    if (!all || !el) return;
    const bar = (document.querySelector('.rim')?.getBoundingClientRect().height ?? 90) + (document.querySelector('.top-bar')?.getBoundingClientRect().height ?? 56) + 40;
    const io = new IntersectionObserver((seen) => { for (const s of seen) if (s.isIntersecting) setAt([...el.children].indexOf(s.target)); }, { rootMargin: `-${Math.round(bar)}px 0px -${Math.round(innerHeight - bar - 1)}px 0px` });
    for (const c of el.children) io.observe(c);
    return () => io.disconnect();
  }, [all]);
  const go = useCallback((i: number, glide?: boolean) => {
    list.current?.children[i]?.scrollIntoView({ block: 'start', behavior: glide && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  }, []);
  return (
    <main className="page words-page">
      <Link to="/magic/play" className="back-link">‹ Play</Link>
      <h1>Card words</h1>
      <label className="quick-find"><i className="ink" data-ico="search" aria-hidden /><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ward, connive, monarch…" aria-label="Find a word" autoCorrect="off" enterKeyHint="search" /></label>
      {hits ? (hits.length ? <div className="words">{hits.map((w) => <WordText key={w.name} w={w} />)}</div> : <p className="muted mid-line none">No such word here. The card itself may explain it.</p>) : <>
        <Rim letters={groups.map(([l]) => l)} at={at} go={go} />
        <div className="letters" ref={list}>
          {groups.map(([l, ws]) => <section key={l}><h2 aria-label={l}><span aria-hidden>{l}</span></h2><div className="words">{ws.map((w) => <WordText key={w.name} w={w} />)}</div></section>)}
        </div>
      </>}
      <p className="small faint mid-line">N is the number written after the word on the card</p>
    </main>
  );
}
