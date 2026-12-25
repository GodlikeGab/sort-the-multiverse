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
        <li><strong>Your first project</strong> as a deck on the table, its commander on top, and its swipe buttons. Turn the deck with a finger. The hundred marks around the table light up with today’s decisions; the stones set in it are your deck’s colors.</li>
        <li><strong>Under it</strong>, your other projects, the next set, the latest change to the Commander ban list and this week’s goal days. A game left open, or a card you keep that has been banned, shows above.</li>
        <li><strong>Hold the logo</strong> (or tap it here) to search every card of every project and every rules word, or type something to do: <em>roll 2d6</em>, <em>flip a coin</em>, <em>who starts</em>, <em>swipe</em>, <em>playtest</em>.</li>
      </ul>

      <h2>Create a project</h2>
      <ul>
        <li><strong>Where.</strong> <em>New project</em>, on the Projects tab or in the quick menu.</li>
        <li><strong>Who leads the deck?</strong> Search your commander by name (you can also leave it out); the pool is limited to its color identity. Every deck is 100 cards: the commander plus up to 99 others.</li>
        <li><strong>Name.</strong> Left empty, the project takes its commander’s name.</li>
        <li><strong>Count before you commit.</strong> The large number is how many cards you would go through.</li>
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
        <li><strong>Daily shuffle</strong> (its own tab) deals 100 random cards you have not decided. Close the app and the same batch resumes.</li>
        <li><strong>By theme.</strong> In a project, <em>Find a card</em>, then <em>Words on it</em>: type “landfall” or “draw a card”, then swipe just those.</li>
        <li><strong>On the page:</strong> what is left and about how long it takes, today’s count in the ring, and how many cards each pile holds.</li>
        <li><strong>A quick flick</strong> decides as well as a long swipe. Let go early and slowly, and the card comes back.</li>
        <li><strong>One progress.</strong> A card decided in any of these is done in all of them, saved at once. Undo has no limit within the round.</li>
        <li><strong>Pictures ahead.</strong> The next 30 cards are fetched early, so a tunnel does not stop you.</li>
        <li><strong>Nothing to sway you.</strong> No price and no popularity, ever, while you decide.</li>
      </ul>

      <h2>Daily goal</h2>
      <ul>
        <li><strong>100 new decisions a day</strong> on your first project, in any mode. The week shows as rings, Monday to Sunday, full on the days you made it.</li>
        <li><strong>Goal days count from Monday, January 4, 2027.</strong> Before then today’s count runs, but no day is ticked.</li>
      </ul>

      <h2>A card up close</h2>
      <ul>
        <li><strong>Its sheet</strong> has the full text, Wizards’ rulings and <em>Words on this card</em>: each less common word in one plain sentence. Turn the card with a finger, or tap it, to see its back; the light runs over a foil.</li>
        <li><strong>Notes.</strong> <em>Add a note</em> to write why a card matters. The note shows on the card when it comes back in the next round.</li>
        <li><strong>Your commander:</strong> tap the card at the top of a project to read it. <em>Change the picture</em> there takes any printing of it, or another card.</li>
        <li><strong>Find a card</strong> (in a project): by part of its name, or by the words on it. Tap one to read it or change its decision.</li>
        <li><strong>Last decisions</strong>: the last 30 cards you decided this round, to look at again or change.</li>
      </ul>

      <h2>Finish the round</h2>
      <ul>
        <li><strong>Resolve maybes.</strong> Once every card is decided, each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>The story of the round</strong>: what you looked at, cut and kept, one screen at a time.</li>
        <li><strong>The lists</strong> (any time): Keep, Maybe, Cut and what is left, by card type. Tap a card to rescue one you cut by mistake; the numbers on a project’s page open them too.</li>
        <li><strong>Start the next round.</strong> The kept cards become the new pool. Repeat as many rounds as you like.</li>
        <li><strong>Your pace</strong> draws the last two weeks and the day the round ends at that pace.</li>
      </ul>

      <h2>Kept cards</h2>
      <ul>
        <li><strong>The view</strong> shows them side by side (tap one to read it or move it), how many of each type, and the rounds as threads: the cards you kept draw together, the ones you cut fall away.</li>
        <li><strong>Binder</strong>: your kept cards nine to a page, whole. Swipe to turn a page about its rings, or tap a dot.</li>
        <li><strong>Face-off</strong>: two kept cards of the same type, paired at random. Tap the one that stays, or <em>Keep both</em>.</li>
        <li><strong>Poster</strong>: the whole deck in one picture, ready to share.</li>
        <li><strong>Basic lands</strong> are not tracked; you add them in ManaBox at the end.</li>
      </ul>

      <h2>Playtest</h2>
      <ul>
        <li><strong>From 20 to 99 kept cards</strong>, on the Play tab or under <em>Kept cards</em>. Basic lands fill the open slots.</li>
        <li><strong>Play a card</strong> by flicking it up out of your hand. An instant or sorcery goes to the graveyard, the rest to the table.</li>
        <li><strong>Tap</strong> a card on the table to tap it. <strong>Hold</strong> it for counters, its text, and everywhere it can go. The commander’s tax is counted for you.</li>
        <li><strong>Tap a pile</strong> to draw, look at the top, search, mill or shuffle. The lit marks around the table are the cards left in your library.</li>
        <li><strong>The list at the top right</strong> makes tokens, rolls dice and starts over. The table is kept if you close the app.</li>
        <li><strong>A card that disappoints</strong> can be cut from the deck straight from its sheet.</li>
      </ul>

      <h2>Life counter</h2>
      <ul>
        <li><strong>On the Play tab</strong>, choose 2 to 6 players and tap <em>Start a game</em>: everyone’s side is turned toward them. Tap a seat to name it; tap the stone in the middle for the starting life, how you sit and your deck.</li>
        <li><strong>Tap</strong> the right or left half of a panel for one life more or less; <strong>hold</strong> for tens. Several people can tap at once.</li>
        <li><strong>The swords</strong> under a number open damage by commander, poison, commander tax and the monarch. 21 from one commander or 10 poison puts a player out.</li>
        <li><strong>The round button in the middle</strong> has undo, dice (thrown on the table, they roll and settle on their number), <em>Who starts</em> and the end of the game. The screen stays on, and the game is kept if you leave.</li>
        <li><strong>Your games</strong> keep who won, with which deck, how long it took and everyone’s life drawn over time. <em>Add a game</em> is for one played without the app.</li>
      </ul>

      <h2>Card words</h2>
      <ul>
        <li><strong>On the Play tab</strong>: every ability and rules word in one plain sentence, without internet. Slide a finger along the letters at the top to run through them.</li>
      </ul>

      <h2>Pick printings</h2>
      <ul>
        <li><strong>Once a round is decided</strong>, <em>Printings</em> shows every paper printing of each kept card. Tap the one you want; the next card follows.</li>
        <li><strong>Foil</strong> and <strong>I own it</strong> stand under the name of a card that has its printing.</li>
        <li><strong>Price.</strong> Once every card has a printing, <em>The deck</em> becomes <em>Deck and price</em>: what is left to buy and the whole deck, in USD. The button at the end shares the list of what is missing.</li>
      </ul>

      <h2>Export</h2>
      <ul>
        <li><strong>The decklist</strong> (under <em>Kept cards</em>, and at the end of a round): <em>Export to ManaBox</em> gives a .txt with one card per line under headers such as // COMMANDER and // CREATURES. Chosen printings carry their set and number, e.g. 1 Sol Ring (TRC) 499.</li>
        <li><strong>Copy the list</strong> puts the same text on the clipboard.</li>
      </ul>

      <h2>News and sets</h2>
      <ul>
        <li><strong>The next set</strong> opens the page with the days left, the later ones under it. Open one for every card revealed so far, which ones fit your commander, and what is new since you last looked.</li>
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
        <li><strong>Projects tab.</strong> Swipe sideways through them. <em>Order</em> sets which comes first; that one has the daily goal and stands on Home.</li>
        <li><strong>Settings</strong> (third view of a project): its name, its picture, the order of the cards left, the search behind it, <em>New project from this search</em> and <em>Delete project</em>.</li>
      </ul>

      <HelpCommon />
    </Guide>
  );
}
