import { HelpCommon } from '../../shared/HelpCommon';

/** Games: lists, search, calendar, news, setup. */
export function GamesHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Games guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Your library, what you are waiting for, when it comes out, and the news about it.</p>

      <h2>Library</h2>
      <ul>
        <li><strong>Four lists.</strong> Playing, Backlog, Wishlist and Completed, as tabs at the top of the Library.</li>
        <li><strong>Backlog</strong> notes why a game is there: never played, unfinished, or a replay.</li>
        <li><strong>Wishlist</strong> games get a hype level from 1 to 5.</li>
        <li><strong>Completed</strong> games keep the date you finished them and can be marked Favourite. Completions per year show on this tab once dates exist.</li>
        <li><strong>Platforms.</strong> Each game records what you own it on (Steam, PS5, Switch 2).</li>
        <li><strong>Tap a game</strong> to move it to another list, change anything, follow its news or remove it.</li>
      </ul>

      <h2>Adding a game</h2>
      <ul>
        <li><strong>Add a game</strong> opens with the list you were looking at already chosen.</li>
        <li><strong>Search as you type.</strong> Results come from Wikipedia and Wikidata, and from Steam, with the box art, release date and platforms, closest names first. A game shows up as soon as either has a page: an announced game with no Steam page yet comes from Wikipedia, and a game on Steam with no Wikipedia article yet is marked <em>from Steam</em> (Steam results take a few seconds longer). No account or key needed.</li>
        <li><strong>Steam app id</strong> is filled in automatically when Wikidata or the Steam search knows it; it is what brings official Steam news, DLC and updates.</li>
        <li><strong>Add by hand</strong> for a game neither Wikipedia nor Steam knows.</li>
      </ul>

      <h2>Calendar</h2>
      <ul>
        <li><strong>Month grid.</strong> ‹ › change month, <em>Today</em> comes back. Each day shows a cover with a coloured edge: <span style={{ color: '#fff' }}>white</span> release, <span style={{ color: 'var(--accent)' }}>cyan</span> DLC, <span style={{ color: 'var(--maybe)' }}>yellow</span> update; +n means more that day.</li>
        <li><strong>Tap a day</strong> to list only that day; tap it again for the whole month.</li>
        <li><strong>Releases</strong> are your wishlisted games' dates. They refresh once a day; a game announced only for a year stays under <em>Not dated yet</em> until it has a day.</li>
        <li><strong>DLC and updates</strong> come from Steam for the games you own (every list but the Wishlist). Small patches are left out. Tap one to open it on Steam. Games not on Steam get none.</li>
        <li><strong>Past months</strong> go back about four months.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>Follow</strong> a game from its sheet, with <em>Everything</em> or <em>Major news only</em> (leaves out patch notes, guides, deals and merchandise).</li>
        <li><strong>From the developers</strong> (top): official Steam announcements.</li>
        <li><strong>Press</strong> (below): headlines from Bing News of the last 45 days. A headline that only mentions the game in passing ("delayed to avoid…", "better than…", "a …-like") is left out.</li>
        <li><strong>Refresh.</strong> News updates when the app opens, at most every six hours per game. The first load of a newly followed game takes a few seconds, since requests are spaced out.</li>
      </ul>

      <h2>Setup</h2>
      <ul>
        <li><strong>A to-do list</strong> for your gaming setup, each item tagged Do, Buy or Someday. Tick items off as you go.</li>
      </ul>

      <HelpCommon />
    </main>
  );
}
