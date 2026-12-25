import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { OracleText } from '../components/Mana';
import { findWords, WORDS, type Word } from '../glossary';

/** What the words on cards mean (December 2026), to look one up in the middle of a game. Works offline. */
export function WordText({ w }: { w: Word }) {
  return <p className="word"><strong>{w.name}</strong><span><OracleText text={w.text} /></span></p>;
}

export default function Words() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const hits = q.trim() ? findWords(q) : WORDS;
  return (
    <main className="page words-page">
      <Link to="/magic/play" className="back-link">‹ Play</Link>
      <h1>Card words</h1>
      <label className="quick-find"><i className="ink" data-ico="search" /><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ward, connive, monarch…" aria-label="Find a word" autoCorrect="off" enterKeyHint="search" /></label>
      {hits.length ? <div className="words">{hits.map((w) => <WordText key={w.name} w={w} />)}</div> : <p className="muted mid-line">That word isn’t in the list. The card itself may explain it.</p>}
      <p className="small muted mid-line">In plain words. <b>N</b> is the number written after the word on the card.</p>
    </main>
  );
}
