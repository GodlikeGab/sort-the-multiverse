import { useNavigate } from 'react-router-dom';

/** The two kinds of deck behind one tab: the ones being sorted, and the ones that are simply yours. */
export function Views({ at }: { at: 'projects' | 'decks' }) {
  const nav = useNavigate();
  return (
    <div className="seg views shelf-views" role="group" aria-label="Show">
      <button type="button" className={at === 'projects' ? 'on' : ''} aria-pressed={at === 'projects'} onClick={() => at === 'projects' || nav('/magic/projects', { replace: true })}>Projects</button>
      <button type="button" className={at === 'decks' ? 'on' : ''} aria-pressed={at === 'decks'} onClick={() => at === 'decks' || nav('/magic/projects/decks', { replace: true })}>Decks</button>
    </div>
  );
}
