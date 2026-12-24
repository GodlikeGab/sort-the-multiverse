import { Guide } from '../../../shared/Guide';
import { HelpCommon } from '../../../shared/HelpCommon';

/** The in-app guide: what you can do and how everything works. */
export default function HelpPage() {
  return (
    <Guide>
      <div className="page-head"><h1>Magic guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>
        Look at every card your commander could play, one at a time, and narrow them down round by round until only your deck is left.
      </p>

      <h2>Home</h2>
      <ul>
        <li>The app opens on <strong>Home</strong> (the logo in the middle of the bottom bar brings you back): your top project with today's count toward the daily goal, the week's goal days and its swipe buttons; your other projects; the next set and the latest Commander ban-list change. Every project is on the <em>Projects</em> tab, and the ＋ at the top left starts a new one.</li>
      </ul>
      <h2>1. Create a project</h2>
      <ul>
        <li><strong>Commander first (optional).</strong> Search it by name; the pool is limited to its color identity automatically. Every deck is 100 cards: the commander plus up to 99 others.</li>
        <li><strong>Name.</strong> Left empty, the project takes its commander's name.</li>
        <li><strong>Search filters</strong> (tap to open). Combine text, types, colors, mana, stats, printing, legality, price and flags. The raw box takes any Scryfall syntax.</li>
        <li><strong>Count before you commit.</strong> The large number is how many cards match; the bar at the bottom shows the exact query.</li>
        <li><strong>Format and swipe order</strong> (tap to open). Card type then A–Z, name, mana value, color or random. You can change it later.</li>
        <li><strong>Basic lands are left out</strong> of every search; you add them in ManaBox at the end.</li>
      </ul>
      <p className="muted small">Creating the project downloads every matching card. Keep the app open until it finishes (the screen stays awake meanwhile). Afterwards the app checks it saved as many cards as Scryfall reported, and warns on the project page if not.</p>

      <h2>2. Two ways to swipe</h2>
      <ul>
        <li><strong>In order</strong> (<em>Start / Continue in order</em> on the project page). Every card of the round, grouped by card type and A–Z (or the order you chose).</li>
        <li><strong>Daily shuffle</strong> (<em>Daily shuffle / Resume shuffle</em>). A batch of 100 random cards you have not decided yet. The header shows the batch (37/100) and the project overall. Close the app and the same batch resumes; when it is done you can deal another, or stop.</li>
        <li><strong>Shuffle tab.</strong> Opens the daily shuffle of your first project straight away.</li>
        <li><strong>Daily goal.</strong> 100 new decisions a day on your first project in the priority order (in either mode). The 100th card brings up a green check, and the project shows this week, Monday to Sunday, as dots, ticked on the days the goal was met. No streak counter, no reminders. Goal days count from Monday, January 4, 2027 (a fresh start for the new year); before then today's count still runs, but no day is ticked.</li>
        <li><strong>Shared progress.</strong> A card decided in either mode is done in both and never comes back.</li>
      </ul>

      <h2>Swipe directions</h2>
      <table>
        <thead><tr><th>Decision</th><th>Swipe</th><th>Keyboard</th></tr></thead>
        <tbody>
          <tr><td style={{ color: 'var(--keep)' }}>Keep</td><td>right</td><td>Enter or →</td></tr>
          <tr><td style={{ color: 'var(--cut)' }}>Cut</td><td>left</td><td>Space or ←</td></tr>
          <tr><td style={{ color: 'var(--maybe)' }}>Maybe</td><td>up</td><td>↓ or ↑</td></tr>
          <tr><td>Undo</td><td>the wide Undo bar</td><td>Z</td></tr>
          <tr><td>Flip a double-faced card</td><td>tap the card</td><td>F</td></tr>
          <tr><td>Oracle text</td><td>long-press or <em>i</em></td><td>I</td></tr>
        </tbody>
      </table>
      <ul style={{ marginTop: 10 }}>
        <li><strong>Saved as you go.</strong> Every swipe is stored at once. Close the app and resume on the same card.</li>
        <li><strong>Undo is unlimited</strong> within the current round (Backspace works too on a keyboard).</li>
        <li><strong>Info button</strong> (the square beside Undo) shows the card's full text, like a long-press.</li>
        <li><strong>Type filter.</strong> The chips above the card show reviewed/total per card type. Tap one to swipe only that type.</li>
        <li><strong>Nothing to sway you.</strong> The app never shows a card's price or how popular it is, so each card is judged on what it does. The header estimates the time left at your pace.</li>
      </ul>

      <h2>3. Finish the round</h2>
      <ul>
        <li><strong>Resolve maybes.</strong> Once every card is decided, the project page offers <em>Resolve maybes</em>: each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>Summary.</strong> Pool size → kept count for the round.</li>
        <li><strong>This round's lists</strong> (any time, from the project page): every card of the round sorted into Keep, Maybe, Cut and Not reviewed, grouped by card type. Search by name, and tap a card to change your decision, e.g. to rescue a card you cut by mistake before the next round. <em>In progress</em> means the round is still going.</li>
        <li><strong>Start the next round.</strong> The kept cards become the new pool; cut cards are gone from it. Repeat as many rounds as you like.</li>
        <li><strong>History.</strong> The project page draws the rounds as a funnel down to the cards you kept; tap a round for its lists.</li>
      </ul>

      <h2>4. Kept cards</h2>
      <ul>
        <li><strong>Basic lands</strong> are not tracked here; add them in ManaBox.</li>
        <li><strong>Kept cards.</strong> How many cards you kept, lands kept, and counts by card type.</li>
        <li><strong>Test hands</strong> (from 20 to 99 kept cards): seven cards off the shuffled deck, with basic lands in the open slots. <em>New hand</em> shuffles again.</li>
        <li><strong>Binder</strong>: your kept cards nine to a page, whole. Tap one to read it or move it.</li>
        <li><strong>Face-off</strong>: two kept cards of the same type, paired at random. Tap the one that stays and the other is cut, or <em>Keep both</em>. <em>Undo</em> takes back the last one.</li>
        <li><strong>The story of a round</strong>, once it is finished: what you looked at, cut and kept, one screen at a time.</li>
      </ul>

      <h2>5. Pick printings</h2>
      <ul>
        <li><strong>Once a round is finished</strong>, <em>Pick printings</em> shows every paper printing of each card: arts, variants and treatments such as borderless, showcase or foil-only. Tap the one you want; the next card follows.</li>
        <li><strong>Foil.</strong> Where a printing exists in regular and foil, tick “I'll buy this one foil”.</li>
        <li><strong>Price.</strong> Once every card has a printing, the Deck tab shows the deck's total in USD for exactly those printings, with each card's price. Prices never appear while swiping.</li>
      </ul>

      <h2>6. Export</h2>
      <ul>
        <li><strong>Where:</strong> <em>Decklist export</em> under <em>Kept cards</em> on the project page.</li>
        <li><strong>Export to ManaBox</strong> downloads a .txt with one card per line under headers such as // COMMANDER and // CREATURES. Basic lands are not included; add them in ManaBox. Cards with a chosen printing carry its set code and collector number, e.g. 1 Sol Ring (TRC) 499.</li>
        <li><strong>Copy</strong> puts the same text on the clipboard.</li>
      </ul>

      <h2>Managing projects</h2>
      <ul>
        <li><strong>Projects list.</strong> Tap a project's art or name to open it. Under the list, three totals: cards decided today across your projects, cards kept, and the days this week the daily goal was met.</li>
        <li><strong>Priority order.</strong> Swipe sideways through your projects; <em>Reorder</em> sets the order you work in; new projects go to the end, and the first one shows on the home screen.</li>
        <li><strong>Project art.</strong> Change art on the project page picks any printing of the commander, or of another card by name.</li>
        <li><strong>Rename</strong> with the ✎ next to the project name.</li>
        <li><strong>Settings</strong> (the project page's third view; the others are <em>This round</em> and <em>Kept cards</em>): the saved search, the order of the cards still to review (takes effect at once; decided cards stay as they are), <em>New project from this search</em> and <em>Delete project</em>.</li>
        <li><strong>New project from this search</strong> opens the builder pre-filled, to tweak the search. A project's own search cannot be changed once created.</li>
        <li><strong>Delete</strong> removes the project and its progress.</li>
        <li><strong>Find a card</strong> (project page): type part of a name to see where any card of the project stands, and tap it to change its decision.</li>
        <li><strong>By card type:</strong> a ring per type with the cards left; tap one to swipe only that type.</li>
        <li><strong>Your pace:</strong> cards decided per day over the last two weeks, and the day the round ends at that pace (at the daily goal until there are three days to go by). Counted from this version on.</li>
        <li><strong>Last decisions</strong> (project page): the last 30 cards you decided this round, to look at again or change.</li>
        <li><strong>Rulings</strong> on a card’s sheet opens Wizards’ published rulings for it.</li>
      </ul>

      <h2>New cards</h2>
      <ul>
        <li><strong>Added automatically.</strong> When you open the app it asks Scryfall for newly revealed cards that match each project's search, including previews of sets that are not out yet, and adds them to the current round.</li>
        <li><strong>In their place.</strong> A new card joins its card type. If planeswalkers were done at 38/38, the chip reads 38/39 and the card comes up next, marked New.</li>
        <li><strong>How often.</strong> At most every 12 hours per project, and only while the app is open (there is no server). The project page shows when it last checked and what was last added.</li>
        <li><strong>Unbanned cards.</strong> When the Commander ban list changes, each project searches its whole pool once more, so a card that was just unbanned joins every project whose search it matches, marked Unbanned.</li>
        <li><strong>Check now</strong> on the project page runs the check on demand and lists what was added.</li>
        <li><strong>Previews</strong> get their final text and image automatically once the set is out.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>Commander bans and unbans.</strong> The ban list is read from Scryfall twice a day; each change it sees is listed with the date (banned in red, unbanned in green). Changes count from the first check on this phone; <em>Current ban list</em> shows the whole list.</li>
        <li><strong>Sources.</strong> Bans: Scryfall's Commander legality. Headlines: Bing News, ban and unban stories only. Sets: Scryfall.</li>
        <li><strong>In the news.</strong> Headlines about Commander ban announcements from the last four months. Price stories are left out.</li>
        <li><strong>Upcoming sets.</strong> The next expansion opens the page with the days left. Paper sets not out yet, soonest first, with their Commander decks, release date, cards revealed so far and a countdown; recent sets follow under <em>Just released</em>. Tap one to open it on Scryfall. The next set also shows on Home.</li>
      </ul>

      <h2>Good to know</h2>
      <ul>
        <li><strong>Prices</strong> only appear in Pick printings, once every card has a printing. The search builder's price filter offers USD and EUR (Scryfall has no CAD).</li>
        <li><strong>Different devices</strong> each have their own projects; restoring a backup is how you move them.</li>
        <li><strong>Card images</strong> load from Scryfall, so a new pool needs internet for its pictures.</li>
      </ul>

      <HelpCommon />
    </Guide>
  );
}
