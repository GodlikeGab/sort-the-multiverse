import { Guide } from '../../../shared/Guide';
import { HelpCommon } from '../../../shared/HelpCommon';

/** The in-app guide: what you can do and how everything works. */
export default function HelpPage() {
  return (
    <Guide>
      <div className="page-head"><h1>Magic guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>
        Look at every card your commander could play, one at a time, narrow them down round by round until only your deck is left, then play it.
      </p>

      <h2>Home</h2>
      <ul>
        <li><strong>Your top project</strong> with today’s count toward the daily goal, this week’s goal days and its swipe buttons.</li>
        <li><strong>Under it</strong>, your other projects, the next set and the latest change to the Commander ban list. A game left open, or a card you keep that has been banned, shows above.</li>
        <li><strong>Hold the logo</strong> (or tap it here) to search every card of every project and every rules word, or type something to do: <em>roll 2d6</em>, <em>flip a coin</em>, <em>who starts</em>, <em>swipe</em>.</li>
      </ul>

      <h2>Create a project</h2>
      <ul>
        <li><strong>Where.</strong> <em>New project</em>, on the Projects tab or in the quick menu.</li>
        <li><strong>Commander first (optional).</strong> Search it by name; the pool is limited to its color identity. Every deck is 100 cards: the commander plus up to 99 others.</li>
        <li><strong>Name.</strong> Left empty, the project takes its commander’s name.</li>
        <li><strong>Search filters</strong> (tap to open). Combine text, types, colors, mana, stats, printing, legality, price and flags. The raw box takes any Scryfall syntax.</li>
        <li><strong>Count before you commit.</strong> The large number is how many cards match; the bar at the bottom shows the exact query.</li>
        <li><strong>Format and swipe order</strong> (tap to open). Card type then A–Z, name, mana value, color or random. You can change the order later.</li>
        <li><strong>Creating it</strong> downloads every matching card. Keep the app open until it finishes. It then checks that it saved as many cards as Scryfall reported.</li>
      </ul>

      <h2>Swipe</h2>
      <table>
        <thead><tr><th>Decision</th><th>Swipe</th><th>Keyboard</th></tr></thead>
        <tbody>
          <tr><td style={{ color: 'var(--keep)' }}>Keep</td><td>right</td><td>Enter or →</td></tr>
          <tr><td style={{ color: 'var(--cut)' }}>Cut</td><td>left</td><td>Space or ←</td></tr>
          <tr><td style={{ color: 'var(--maybe)' }}>Maybe</td><td>up</td><td>↓ or ↑</td></tr>
          <tr><td>Undo</td><td>the wide Undo bar</td><td>Z</td></tr>
          <tr><td>Flip a double-faced card</td><td>tap the card</td><td>F</td></tr>
          <tr><td>Read the card</td><td>long-press or <em>i</em></td><td>I</td></tr>
        </tbody>
      </table>
      <ul style={{ marginTop: 10 }}>
        <li><strong>In order</strong> goes through the round by card type and A–Z (or the order you chose). The chips above the card swipe one type only.</li>
        <li><strong>Daily shuffle</strong> (its own tab) deals 100 random cards you have not decided. Close the app and the same batch resumes.</li>
        <li><strong>By theme.</strong> <em>Find a card → Words on it</em>, type “landfall” or “draw a card”, then swipe just those.</li>
        <li><strong>One progress.</strong> A card decided in any of these is done in all of them, saved at once. Undo has no limit within the round.</li>
        <li><strong>Pictures ahead.</strong> The next 30 cards are fetched early, so a tunnel does not stop you.</li>
        <li><strong>Nothing to sway you.</strong> No price and no popularity, ever, while you decide.</li>
      </ul>

      <h2>Daily goal</h2>
      <ul>
        <li><strong>100 new decisions a day</strong> on your first project, in any mode. The week shows as circles, Monday to Sunday, ticked on the days you made it.</li>
        <li><strong>Goal days count from Monday, January 4, 2027.</strong> Before then today’s count runs, but no day is ticked.</li>
      </ul>

      <h2>A card up close</h2>
      <ul>
        <li><strong>Its sheet</strong> has the full text, Wizards’ rulings and <em>Words on this card</em>: each less common word in one plain sentence. Move your finger over the picture to tilt it.</li>
        <li><strong>Notes.</strong> <em>Add a note</em> to write why a card matters. The note shows on the card when it comes back in the next round.</li>
        <li><strong>Find a card</strong> (project page): by part of its name, or by the words on it. Tap one to read it or change its decision.</li>
        <li><strong>Last decisions</strong>: the last 30 cards you decided this round, to look at again or change.</li>
      </ul>

      <h2>Finish the round</h2>
      <ul>
        <li><strong>Resolve maybes.</strong> Once every card is decided, each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>The story of the round</strong>: what you looked at, cut and kept, one screen at a time.</li>
        <li><strong>This round’s lists</strong> (any time): Keep, Maybe, Cut and Not reviewed, by card type. Tap a card to rescue one you cut by mistake.</li>
        <li><strong>Start the next round.</strong> The kept cards become the new pool. Repeat as many rounds as you like.</li>
        <li><strong>Your pace</strong> draws the last two weeks and the day the round ends at that pace.</li>
      </ul>

      <h2>Kept cards</h2>
      <ul>
        <li><strong>The view</strong> shows how many you kept, how many are lands, the count by type, and the rounds as a funnel.</li>
        <li><strong>Binder</strong>: your kept cards nine to a page, whole.</li>
        <li><strong>Face-off</strong>: two kept cards of the same type, paired at random. Tap the one that stays, or <em>Keep both</em>.</li>
        <li><strong>Make a poster</strong>: the whole deck in one picture, ready to share.</li>
        <li><strong>Basic lands</strong> are not tracked; you add them in ManaBox at the end.</li>
      </ul>

      <h2>Playtest</h2>
      <ul>
        <li><strong>From 20 to 99 kept cards</strong>, on the Play tab or under <em>Kept cards</em>. Basic lands fill the open slots.</li>
        <li><strong>Play a card</strong> by flicking it up out of your hand. An instant or sorcery goes to the graveyard, the rest to the table.</li>
        <li><strong>Tap</strong> a card on the table to tap it. <strong>Hold</strong> it for counters, its text, and everywhere it can go. The commander’s tax is counted for you.</li>
        <li><strong>Tap a pile</strong> to draw, look at the top, search, mill or shuffle.</li>
        <li><strong>The list at the top right</strong> makes tokens, rolls dice and starts over. The table is kept if you close the app.</li>
        <li><strong>A card that disappoints</strong> can be cut from the deck straight from its sheet.</li>
      </ul>

      <h2>Life counter</h2>
      <ul>
        <li><strong>Play → Start a game</strong>: 2 to 6 players, 20 to 40 life, everyone’s side turned toward them. Tap a seat to name it.</li>
        <li><strong>Tap</strong> the right or left half of a panel for one life more or less; <strong>hold</strong> for tens. Several people can tap at once.</li>
        <li><strong>The swords</strong> under a number open damage by commander, poison, commander tax and the monarch. 21 from one commander or 10 poison puts a player out.</li>
        <li><strong>The round button in the middle</strong> has undo, dice, <em>Who starts</em> and the end of the game. The screen stays on, and the game is kept if you leave.</li>
        <li><strong>Your games</strong> keep who won, with which deck, how long it took and everyone’s life drawn over time. A game played without the app can be added by hand.</li>
      </ul>

      <h2>Card words</h2>
      <ul>
        <li><strong>Play → Card words</strong>: every ability and rules word in one plain sentence, without internet.</li>
      </ul>

      <h2>Pick printings</h2>
      <ul>
        <li><strong>Once a round is finished</strong>, every paper printing of each kept card. Tap the one you want; the next card follows.</li>
        <li><strong>Foil</strong> and <strong>I own it</strong> are ticked under the picture you chose.</li>
        <li><strong>Price.</strong> Once every card has a printing, the Deck tab shows what is left to buy and the whole deck, in USD. <em>Share</em> sends the list of what is missing.</li>
      </ul>

      <h2>Export</h2>
      <ul>
        <li><strong>Kept cards → Export to ManaBox</strong> gives a .txt with one card per line under headers such as // COMMANDER and // CREATURES. Chosen printings carry their set and number, e.g. 1 Sol Ring (TRC) 499.</li>
        <li><strong>Copy</strong> puts the same text on the clipboard.</li>
      </ul>

      <h2>News and sets</h2>
      <ul>
        <li><strong>The next set</strong> opens the page with the days left. Open it for every card revealed so far, which ones fit your commander, and what is new since you last looked.</li>
        <li><strong>Ban list</strong>, read twice a day. The page tells you if a card you keep is banned, with a button to cut it.</li>
        <li><strong>Headlines</strong> are about Commander bans only, from the last four months. Price stories are left out.</li>
        <li><strong>Sources.</strong> Cards, sets and legality: Scryfall. Headlines: Bing News.</li>
      </ul>

      <h2>New cards</h2>
      <ul>
        <li><strong>Added automatically.</strong> When the app opens (at most every 12 hours per project) it asks Scryfall for newly revealed cards that match each project’s search and adds them to the current round, marked <em>New</em>.</li>
        <li><strong>Unbanned cards</strong> join every project whose search they match, marked <em>Unbanned</em>.</li>
        <li><strong>Check now</strong> on the project page asks at once. Previews get their final text and picture once the set is out.</li>
      </ul>

      <h2>Manage projects</h2>
      <ul>
        <li><strong>Projects tab.</strong> Swipe sideways through them. <em>Reorder</em> sets the order; the first one is the one on Home.</li>
        <li><strong>Change art</strong> picks any printing of the commander, or of another card. The ✎ renames the project.</li>
        <li><strong>Settings</strong> (third view of a project): the saved search, the order of the cards left, <em>New project from this search</em> and <em>Delete project</em>.</li>
      </ul>

      <HelpCommon />
    </Guide>
  );
}
