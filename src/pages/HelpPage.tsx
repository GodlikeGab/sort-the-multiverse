import { Link } from 'react-router-dom';

/** The in-app guide: what you can do and how everything works. */
export default function HelpPage() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>How it works</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>
        Look at every card your commander could play, one at a time, and narrow them down round by round until only your deck is left.
      </p>

      <h2>1. Create a project</h2>
      <ul>
        <li><strong>Name and format.</strong> Every deck is 100 cards: the commander plus up to 99 others.</li>
        <li><strong>Commander (optional).</strong> The pool is limited to its color identity automatically.</li>
        <li><strong>Search builder.</strong> Combine text, types, colors, mana, stats, printing, legality, price and flags. The raw box takes any Scryfall syntax.</li>
        <li><strong>Count before you commit.</strong> The bar at the bottom shows how many cards match and the exact query.</li>
        <li><strong>Swipe order.</strong> Card type then A–Z, name, mana value, color or random. You can change it later.</li>
      </ul>
      <p className="muted small">Creating the project downloads every matching card. Keep the app open until it finishes.</p>

      <h2>2. Two ways to swipe</h2>
      <ul>
        <li><strong>In order.</strong> Every card of the round, grouped by card type and A–Z (or the order you chose).</li>
        <li><strong>Daily shuffle.</strong> A batch of 100 random cards you have not decided yet. The header shows the batch (37/100) and the project overall. Close the app and the same batch resumes; when it is done you can deal another, or stop.</li>
        <li><strong>Shared progress.</strong> A card decided in either mode is done in both and never comes back.</li>
      </ul>

      <h2>Swipe directions</h2>
      <table>
        <thead><tr><th>Decision</th><th>Swipe</th><th>Keyboard</th></tr></thead>
        <tbody>
          <tr><td style={{ color: 'var(--keep)' }}>Keep</td><td>right</td><td>Enter or →</td></tr>
          <tr><td style={{ color: 'var(--cut)' }}>Cut</td><td>left</td><td>Space or ←</td></tr>
          <tr><td style={{ color: 'var(--maybe)' }}>Maybe</td><td>up</td><td>↓ or ↑</td></tr>
          <tr><td style={{ color: 'var(--bad)' }}>Bad</td><td>down</td><td>B</td></tr>
          <tr><td>Undo</td><td>the wide Undo bar</td><td>Z</td></tr>
          <tr><td>Flip a double-faced card</td><td>tap the card</td><td>F</td></tr>
          <tr><td>Oracle text</td><td>long-press or <em>i</em></td><td>I</td></tr>
        </tbody>
      </table>
      <ul style={{ marginTop: 10 }}>
        <li><strong>Saved as you go.</strong> Every swipe is stored at once. Close the app and resume on the same card.</li>
        <li><strong>Undo is unlimited</strong> within the current round.</li>
        <li><strong>Type filter.</strong> The chips above the card show reviewed/total per card type. Tap one to swipe only that type.</li>
        <li><strong>Nothing to sway you.</strong> The app never shows a card's price or how popular it is, so each card is judged on what it does. The header estimates the time left at your pace.</li>
        <li><strong>Bad</strong> adds the card to a global list. Those cards are hidden from all your projects, unless a project is set to ignore the list.</li>
      </ul>

      <h2>3. Finish the round</h2>
      <ul>
        <li><strong>Resolve maybes.</strong> Each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>Summary.</strong> Pool size → kept count, and how many are still to cut to reach your target.</li>
        <li><strong>Review lists.</strong> Keep, Maybe, Cut and Bad, grouped by card type. Search by name, tap a card to move it to another list.</li>
        <li><strong>Start the next round.</strong> The kept cards become the new pool. Repeat until the kept count equals the target.</li>
        <li><strong>History.</strong> Every round's lists stay available from the project page.</li>
      </ul>

      <h2>4. Target and stats</h2>
      <ul>
        <li><strong>Target.</strong> A deck is 100 cards, so you can keep at most 99 besides the commander.</li>
        <li><strong>Basic lands</strong> are not tracked here. Whatever slots your kept cards leave open are for basics, which you add in ManaBox. The summary tells you how many slots are left.</li>
        <li><strong>Kept cards.</strong> How many cards you kept, lands kept, and counts by card type.</li>
        <li><strong>Deck ready</strong> appears when a finished round's kept cards fit in the deck. You can still start another round to trim further.</li>
      </ul>

      <h2>5. Pick printings</h2>
      <ul>
        <li><strong>When the deck is ready</strong>, <em>Pick printings</em> shows every paper printing of each card: arts, variants and treatments such as borderless, showcase or foil-only. Tap the one you want; the next card follows.</li>
        <li><strong>Foil.</strong> Where a printing exists in regular and foil, tick “I'll buy this one foil”.</li>
        <li><strong>Price.</strong> Once every card has a printing, the Deck tab shows the deck's total in USD for exactly those printings, with each card's price. Prices never appear while swiping.</li>
      </ul>

      <h2>6. Export</h2>
      <ul>
        <li><strong>Export to ManaBox</strong> downloads a .txt with one card per line under headers such as // COMMANDER and // CREATURES. Basic lands are not included; add them in ManaBox. Cards with a chosen printing carry its set code and collector number, e.g. 1 Sol Ring (TRC) 499.</li>
        <li><strong>Copy</strong> puts the same text on the clipboard.</li>
      </ul>

      <h2>Managing projects</h2>
      <ul>
        <li><strong>Priority order.</strong> Reorder on the projects list sets the order you work in; new projects go to the end, and the first one shows on the home screen.</li>
        <li><strong>Project art.</strong> Change art on the project page picks any printing of the commander, or of another card by name.</li>
        <li><strong>Rename</strong> with the ✎ next to the project name.</li>
        <li><strong>Re-sort</strong> the cards still to review from the project page.</li>
        <li><strong>New project from this search</strong> opens the builder pre-filled, to tweak the search. A project's own search cannot be changed once created.</li>
        <li><strong>Delete</strong> removes the project and its progress.</li>
      </ul>

      <h2>New cards</h2>
      <ul>
        <li><strong>Added automatically.</strong> When you open the app it asks Scryfall for newly revealed cards that match each project's search, including previews of sets that are not out yet, and adds them to the current round.</li>
        <li><strong>In their place.</strong> A new card joins its card type. If planeswalkers were done at 38/38, the chip reads 38/39 and the card comes up next, marked New.</li>
        <li><strong>Check now</strong> on the project page runs the check on demand and lists what was added.</li>
      </ul>

      <h2>Your data and backups</h2>
      <ul>
        <li><strong>Saved instantly.</strong> Every swipe is written to this phone the moment you make it.</li>
        <li><strong>Automatic snapshots.</strong> A few seconds after you stop swiping, the app keeps a snapshot on the phone: the latest state and one per day. Deleting a project or restoring sets the previous state aside first.</li>
        <li><strong>Automatic copy outside the phone.</strong> Connect GitHub once on the <Link to="/data">Data</Link> page and every snapshot is also uploaded to your own account. A lost, reset or wiped phone can then be restored completely.</li>
        <li><strong>Status.</strong> The home screen shows when the last backup was made, and a red notice if one ever fails.</li>
        <li><strong>Internet</strong> is needed to search Scryfall, load card images and upload backups, not to open the app.</li>
      </ul>
    </main>
  );
}
