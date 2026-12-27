import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { say } from '../../../shared/say';
import { partTo } from '../collection';
import { readCards } from '../decklist';
import { findSingles, type Singles } from '../decks';
import { owned } from '../owned';

const fail = (e: unknown) => say((e as Error).message, undefined, { ms: 5000 });

/** Many cards at once: a file another app exports, or a list pasted in. What was found is said before anything is saved. */
export default function BringCards() {
  const nav = useNavigate();
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [so, setSo] = useState<number | null>(null); // lines found so far, while it looks
  const [got, setGot] = useState<Singles | null>(null);
  const lines = useMemo(() => (text.trim() ? readCards(text) : []), [text]);
  const n = lines.reduce((a, l) => a + l.n, 0);
  const look = async () => {
    setSo(0);
    try {
      const f = await findSingles(lines, setSo);
      if (!f.cards.length) say('No card in this list was found'); else { setGot(f); window.scrollTo({ top: 0 }); }
    } catch (e) { fail(e); } finally { setSo(null); }
  };
  if (got) {
    const count = got.cards.reduce((a, c) => a + c.n, 0);
    return (
      <main className="page has-footer new-deck">
        <button type="button" className="back-link" onClick={() => setGot(null)}>‹ The list</button>
        <section className="round-now"><strong className="figure">{count.toLocaleString()}</strong><p className="muted">{count === 1 ? 'card' : 'cards'} found, in {got.cards.length.toLocaleString()} printing{got.cards.length === 1 ? '' : 's'}</p></section>
        {got.lost.length > 0 && <div className="notice lost"><strong>Not found</strong><p className="small">{got.lost.join(', ')}</p></div>}
        {got.moved.length > 0 && <div className="notice moved"><strong>In another printing</strong><p className="small">{got.moved.join(', ')}</p></div>}
        <div className="card-wall">{got.cards.slice(0, 30).map((c) => <span key={c.pick.scryfallId + c.pick.foil} className="tile">{c.pick.image ? <img src={c.pick.image} alt={c.card.name} loading="lazy" /> : <span className="plain-card">{c.card.name}</span>}{c.n > 1 && <span className="count">{c.n}</span>}</span>)}</div>
        {got.cards.length > 30 && <p className="small muted mid-line">And {(got.cards.length - 30).toLocaleString()} more</p>}
        <div className="footer-bar"><div className="footer-inner"><button type="button" className="btn primary wide-btn" onClick={() => void owned.addAll(got.cards).then(() => { say(`${count.toLocaleString()} card${count === 1 ? '' : 's'} added`); nav(partTo('cards'), { replace: true }); }).catch(fail)}>{got.lost.length ? 'Add them without those' : 'Add them to your cards'}</button></div></div>
      </main>
    );
  }
  return (
    <main className="page has-footer new-deck">
      <Link to={partTo('cards')} className="back-link">‹ Your cards</Link>
      <h1>Bring a list</h1>
      <p className="muted mid-line">The export of ManaBox, Moxfield, Archidekt or Dragon Shield, or a card on every line.</p>
      <input ref={file} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void f.text().then(setText).catch(() => say('The file could not be read')); }} />
      <div className="lead-acts"><button type="button" className="btn" onClick={() => file.current?.click()}><i className="ink" data-ico="upload" aria-hidden />Choose a file</button></div>
      <textarea className="input list-in" value={text.length > 20_000 ? `${text.slice(0, 20_000)}\n…` : text} readOnly={text.length > 20_000} onChange={(e) => setText(e.target.value)} aria-label="The list" spellCheck={false} autoCorrect="off" autoCapitalize="off" placeholder={'2 Sol Ring (C21) 263\n1 Rhystic Study *F*\n4 Counterspell'} />
      {text.length > 20_000 && <button type="button" className="btn ghost sm" onClick={() => setText('')}>Another list</button>}
      <div className="footer-bar"><div className="footer-inner">
        <button type="button" className="btn primary wide-btn" disabled={so !== null || !n} onClick={() => void look()}>{so !== null ? `Finding the cards… ${so ? `${Math.round((so / lines.length) * 100)}%` : ''}` : n ? `Find ${n === 1 ? 'the card' : `these ${n.toLocaleString()} cards`}` : 'Find the cards'}</button>
      </div></div>
    </main>
  );
}
