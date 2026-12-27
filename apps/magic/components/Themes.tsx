import { useEffect, useMemo, useRef, useState } from 'react';
import { list } from '../../../shared/db';
import { Modal } from '../../../shared/Modal';
import { say } from '../../../shared/say';
import { api, type Card } from '../api';
import { DECKS, type OwnDeck } from '../decks';
import { MOST, offer, tidy, toldBy, withTags } from '../themes';

/** What is new since this was first shown: it is struck into its plate. */
function useNew(tags: string[]) {
  const was = useRef(tags);
  return (t: string) => (was.current.includes(t) ? 'hallmark' : 'hallmark hot');
}
/** The line beneath a commander: what the deck is about, each word struck into a plate. A tap changes it. */
export function Themes({ tags = [], onOpen }: { tags?: string[]; onOpen: () => void }) {
  const cut = useNew(tags);
  return (
    <button type="button" className={`themes ${tags.length ? '' : 'none'}`} aria-label={tags.length ? `Themes: ${tags.join(', ')}. Change them` : 'Add themes'} onClick={onOpen}>
      {tags.length ? tags.map((t) => <span key={t} className={cut(t)}>{t}</span>) : <span><i className="ink" data-ico="plus" aria-hidden />Themes</span>}
    </button>
  );
}
/** Where the themes are written: one at a time or several between commas, or taken from what the commander's own text speaks of. Saved with every change. */
export function ThemeSheet({ tags = [], leaders, also = [], save, onClose }: { tags?: string[]; leaders: Card[]; also?: string[]; save: (tags: string[]) => Promise<unknown>; onClose: () => void }) {
  const [now, setNow] = useState(tags), [text, setText] = useState(''), [others, setOthers] = useState<string[]>([]);
  const cut = useNew(now), last = useRef(0), field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([api.projects(), list<OwnDeck>(DECKS)]).then(([ps, ds]) => {
      const n = new Map<string, number>();
      for (const t of [...ps, ...ds].flatMap((x) => x.tags ?? [])) n.set(t, (n.get(t) ?? 0) + 1);
      if (alive) setOthers([...n].sort((a, b) => b[1] - a[1]).map(([t]) => t));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const told = useMemo(() => [...also, ...toldBy(leaders)], [also.join(), leaders]); // eslint-disable-line react-hooks/exhaustive-deps
  const to = (next: string[]) => {
    const turn = ++last.current, was = now;
    setNow(next);
    save(next).catch((e: Error) => { say(e.message); if (turn === last.current) setNow(was); });
  };
  const add = (t: string) => {
    if (!tidy(t)) return;
    if (now.length >= MOST) { say(`${MOST} themes are the most`); return; }
    to(withTags(now, t));
    setText('');
  };
  const some = offer(text, now, told, others);
  return (
    <Modal narrow onClose={onClose}>
      <div className="theme-sheet">
        <h2>Themes</h2>
        <form onSubmit={(e) => { e.preventDefault(); add(text); field.current?.focus(); }}>
          <label className="find-box"><i className="ink" data-ico="tag" aria-hidden />
            <input ref={field} className="input" value={text} placeholder="What is it about?" aria-label="A theme of the deck" autoCorrect="off" autoCapitalize="sentences" enterKeyHint="done" onChange={(e) => (/[,;]$/.test(e.target.value) ? add(e.target.value) : setText(e.target.value))} /></label>
          <button type="submit" className="pebble" aria-label="Add this theme" disabled={!tidy(text)}><i className="ink" data-ico="plus" aria-hidden /></button>
        </form>
        <div className="hallmarks" aria-live="polite">
          {now.length ? now.map((t) => <button key={t} type="button" className={cut(t)} aria-label={`Take out ${t}`} onClick={() => to(now.filter((x) => x !== t))}>{t}<i className="ink" data-ico="cross" aria-hidden /></button>) : <p className="small muted">Nothing written yet</p>}
        </div>
        {some.length > 0 && now.length < MOST && <>
          <h3>{text.trim() ? 'Did you mean' : 'Ideas'}</h3>
          <div className="chips">{some.map((t) => <button key={t} type="button" className="chip" onClick={() => add(t)}>{t}</button>)}</div>
        </>}
      </div>
    </Modal>
  );
}
