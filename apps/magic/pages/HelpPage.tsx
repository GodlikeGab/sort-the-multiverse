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
        <li><strong>Your first project</strong> stands on the table as a deck, as thick as what it keeps, with its two swipe buttons. Turn it with a finger, tap it to open the project. The hundred marks around the table light up with today’s decisions; the stones set in it are your deck’s colors.</li>
        <li><strong>Under it</strong>, this week’s goal days and your other projects. A card you keep that has been banned shows above.</li>
      </ul>

      <h2>Create a project</h2>
      <ul>
        <li><strong>New project</strong> is on the Projects tab.</li>
        <li><strong>Who leads the deck?</strong> Search your commander by name (you can also leave it out); the pool is limited to its color identity. Every deck is 100 cards: the commander plus up to 99 others.</li>
        <li><strong>Count before you commit.</strong> The large number is how many cards you would go through.</li>
        <li><strong>Name.</strong> Left empty, the project takes its commander’s name.</li>
        <li><strong>Format and order</strong> are the first line to open: card type then name, name, mana value, color or random. You can change the order later.</li>
        <li><strong>Search filters</strong> are the second. Combine text, types, colors, mana, stats, printing, legality, price and flags; the raw box takes any Scryfall syntax. The exact question asked stands at the end.</li>
        <li><strong>Creating it</strong> downloads every matching card. Keep the app open until it finishes. It then checks that it saved as many cards as Scryfall reported.</li>
      </ul>

      <h2>Swipe</h2>
      <table>
        <thead><tr><th>Decision</th><th>Swipe</th><th>Keyboard</th></tr></thead>
        <tbody>
          <tr><td style={{ color: 'var(--keep)' }}>Keep</td><td>right</td><td>Enter or the right arrow</td></tr>
          <tr><td style={{ color: 'var(--cut)' }}>Cut</td><td>left</td><td>Space or the left arrow</td></tr>
          <tr><td style={{ color: 'var(--maybe)' }}>Maybe</td><td>up</td><td>the up or down arrow</td></tr>
          <tr><td>Undo</td><td>the wide Undo bar</td><td>Z</td></tr>
          <tr><td>Flip a double-faced card</td><td>tap the card</td><td>F</td></tr>
          <tr><td>Read the card</td><td>long-press or <em>i</em></td><td>I</td></tr>
        </tbody>
      </table>
      <ul style={{ marginTop: 10 }}>
        <li><strong>In order</strong> goes through the round by card type and name (or the order you chose). The chips above the card say how many of each type are left; tap one to swipe that type only.</li>
        <li><strong>Daily shuffle</strong> (its own tab, for your first project) deals 100 random cards you have not decided. Close the app and the same batch resumes.</li>
        <li><strong>On the page:</strong> what is left and about how long it takes, today’s count in the ring, and how many cards each pile holds.</li>
        <li><strong>A quick flick</strong> decides as well as a long swipe. Let go early and slowly, and the card comes back.</li>
        <li><strong>One progress.</strong> A card decided in either way is done in both, saved at once. Undo has no limit within the round.</li>
        <li><strong>Pictures ahead.</strong> The next 30 cards are fetched early, so a tunnel does not stop you.</li>
        <li><strong>Nothing to sway you.</strong> No price and no popularity, ever, while you decide.</li>
      </ul>

      <h2>Daily goal</h2>
      <ul>
        <li><strong>100 new decisions a day</strong> on your first project, in order or shuffled. The week shows as rings, Monday to Sunday, full on the days you made it.</li>
        <li><strong>Goal days count from Monday, January 4, 2027.</strong> Before then today’s count runs, but no day is ticked.</li>
      </ul>

      <h2>Your cards</h2>
      <ul>
        <li><strong>The Kept tab</strong> shows what your first project keeps, by card type. The tiles at the top switch to the maybes, the cuts and what is left; the chips count each type and show only one.</li>
        <li><strong>Any project</strong> has the same page: tap <em>kept</em>, <em>maybe</em> or <em>cut</em> under its name. Its earlier rounds are listed further down.</li>
        <li><strong>Tap a card</strong> to read it, turn it over, or change your mind: Cut, Maybe or Keep.</li>
        <li><strong>Find a card</strong> by a part of its name. It looks through the whole project, also through what you cut in an earlier round.</li>
        <li><strong>Basic lands</strong> are not tracked; you add them in ManaBox at the end.</li>
      </ul>

      <h2>Finish the round</h2>
      <ul>
        <li><strong>Settle the maybes.</strong> Once every card is decided, each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>Look over the cuts</strong>, and bring one back if you want to.</li>
        <li><strong>Start the next round.</strong> The kept cards become the new pool. Repeat as many rounds as you like.</li>
      </ul>

      <h2>Choose printings</h2>
      <ul>
        <li><strong>Once a round is decided</strong>, <em>Choose the printings</em> on the Kept page shows every paper printing of each card you kept. Tap the one you want; the next card follows.</li>
        <li><strong>Foil</strong> stands under the name of a card whose printing comes both ways.</li>
        <li><strong>Price.</strong> Once every card has a printing, <em>The deck</em> becomes <em>Deck and price</em>: what the whole deck costs today, in US dollars.</li>
      </ul>

      <h2>Export</h2>
      <ul>
        <li><strong>Export to ManaBox</strong>, on the Kept page, gives a .txt with one card per line under headers such as // COMMANDER and // CREATURES. Chosen printings carry their set and number, e.g. 1 Sol Ring (TRC) 499.</li>
        <li><strong>Copy the list</strong> puts the same text on the clipboard.</li>
      </ul>

      <h2>New cards</h2>
      <ul>
        <li><strong>Added automatically.</strong> When the app opens (at most every 12 hours per project) it asks Scryfall for newly revealed cards that match each project’s search and adds them to the current round, marked <em>New</em>.</li>
        <li><strong>Unbanned cards</strong> join every project whose search they match, marked <em>Unbanned</em>.</li>
        <li><strong>Check now</strong> on the project page asks at once. Previews get their final text and picture once the set is out.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>The next set</strong> opens the page with the days left; the later ones and the last ones stand at the end. A tap opens a set on Scryfall.</li>
        <li><strong>Ban list</strong>, read twice a day. The page tells you if a card you keep is banned, with a button to cut it.</li>
        <li><strong>Headlines</strong> are about Commander bans only, from the last four months. Price stories are left out.</li>
        <li><strong>Sources.</strong> Cards, sets and legality: Scryfall. Headlines: Bing News.</li>
      </ul>

      <h2>Manage projects</h2>
      <ul>
        <li><strong>Projects tab.</strong> Swipe sideways through them. <em>Order</em> sets which comes first: that one has the daily goal, Home, Shuffle and Kept.</li>
        <li><strong>Settings</strong>, at the end of a project’s page: its name, its picture, the order of the cards left, the search behind it, <em>New project from this search</em> and <em>Delete project</em>.</li>
      </ul>

      <HelpCommon />
    </Guide>
  );
}
