import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { hasFresh, openFresh } from './Fresh';
import { HelpCommon } from './HelpCommon';

type El = ReactElement<{ children?: ReactNode }>;

/** Children with fragments (and the shared HelpCommon ending) opened up, so headings can be found. */
function flat(nodes: ReactNode): ReactNode[] {
  return Children.toArray(nodes).flatMap((n) => {
    if (!isValidElement(n)) return [n];
    if (n.type === HelpCommon) return flat(HelpCommon());
    return n.type === Fragment ? flat((n as El).props.children) : [n];
  });
}

/**
 * A guide: every <h2> and what follows it becomes one folded section, and opening one closes the
 * others, so the whole guide fits on a screen or two and you open only what you want to read.
 */
export function Guide({ children }: { children: ReactNode }) {
  const intro: ReactNode[] = [];
  const parts: { head: ReactNode; body: ReactNode[] }[] = [];
  for (const n of flat(children)) {
    if (isValidElement(n) && n.type === 'h2') parts.push({ head: (n as El).props.children, body: [] });
    else if (parts.length) parts[parts.length - 1].body.push(n);
    else intro.push(n);
  }
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      {intro}
      {hasFresh() && <button type="button" className="btn wide-btn guide-new" onClick={openFresh}>What’s new</button>}
      <div className="folds">
        {parts.map((p, i) => (
          <details key={i} className="fold" name="guide">
            <summary>{p.head}</summary>
            <div className="fold-body">{p.body}</div>
          </details>
        ))}
      </div>
    </main>
  );
}
