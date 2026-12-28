import { Guide } from '../../../shared/Guide';
import { HelpCommon } from '../../../shared/HelpCommon';

/** The in-app guide: what you can do and how everything works. */
export default function HelpPage() {
  return (
    <Guide>
      <div className="page-head"><h1>Magic guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>
        Look at every card your commander could play, one at a time, and narrow them down temper by temper until only your deck is left. What you already own has a place too.
      </p>

      <h2>The five places</h2>
      <ul>
        <li><strong>Forge</strong>: where decks are made, in four ways.</li>
        <li><strong>Collection</strong>: what you own, with what it is worth. Cards, decks, precons and other formats.</li>
        <li><strong>Search</strong>, the magnifier in the middle: any card, and everything Scryfall can be asked.</li>
        <li><strong>Proving Ground</strong> is for playing. It opens with a code, asked for once.</li>
        <li><strong>Sparks</strong> is the news: the next set, the year’s timeline of sets and Secret Lair sales, and bans.</li>
        <li><strong>Home</strong> is where the app opens. Tap the app’s name at the top to come back to it.</li>
      </ul>

      <h2>Home</h2>
      <ul>
        <li><strong>Your first project</strong> stands on its iron mold as a deck, as thick as what it keeps. Turn it with a finger, tap it to open the project. The mold has a channel for each temper, the first one outside, and metal runs in as you decide. The flames behind it burn in your deck’s colors, and higher as the day’s hundred cards come nearer.</li>
        <li><strong>Continue</strong> goes on where you stopped. <strong>Shuffle</strong> deals the day’s hundred, <strong>Tempers</strong> opens the project.</li>
        <li><strong>Further down</strong>, this week’s goal days and your other projects. A card you keep that has been banned shows at the top.</li>
      </ul>

      <h2>Create a project</h2>
      <ul>
        <li><strong>New project</strong> is in the Forge.</li>
        <li><strong>Who leads the deck?</strong> Search your commander by name (you can also leave it out); the pool is limited to its color identity. Every deck is 100 cards.</li>
        <li><strong>Four ways to forge it</strong> stand under the commander. The <strong>Hammer</strong> is the swiping: every card there is, one at a time. The other three are below, under <em>Forge without swiping</em>.</li>
        <li><strong>Count before you commit.</strong> The large number is how many cards you would go through; the metal in the mold shows what part that is of all the format allows.</li>
        <li><strong>Name.</strong> Left empty, the project takes its commander’s name.</li>
        <li><strong>Format and order</strong> are the first line to open: card type then name, name, mana value, color or random. You can change the order later.</li>
        <li><strong>Search filters</strong> are the second. The same ones the Search tab has: colors, types, mana, what a card does, words, stats, sets, legality, price, and Scryfall’s own words. The exact question asked stands at the end.</li>
        <li><strong>Creating it</strong> downloads every matching card, and the first metal is poured. Keep the app open until it finishes. It then checks that it saved as many cards as Scryfall reported.</li>
      </ul>

      <h2>Forge without swiping</h2>
      <ul>
        <li><strong>Blueprint</strong> is the commander’s page at EDHREC, with its parts in EDHREC’s order. Under each card: how many of the decks that could play it do, its <em>synergy</em> (how much more often this commander plays it than others of its colors) and its <em>lift</em> (how many times as often). A tap reads the card and shows its trend. <em>Theme</em> keeps to one kind of deck, <em>Order</em> sorts.</li>
        <li><strong>Anvil</strong> is the free way: type a name, tap the card, and it is in. With nothing typed, the deck stands there written out.</li>
        <li><strong>Apprentice</strong> starts from an idea in a few words, such as mini-games, dragons or chaos. It shows cards for it, part by part, and under <em>The foundation</em> what every deck needs. <em>Fill the other …</em> finishes the deck for you with well-played cards that cost little, its lands included. You can undo it, or change any card. It knows EDHREC’s themes and searches Scryfall; words it does not know, it looks for on the cards.</li>
        <li><strong>The iron button on a card’s edge</strong> puts it into the deck, and takes it out again.</li>
        <li><strong>All three work on the same deck.</strong> Change from one to the other on its page, where <em>Basic lands</em> shares lands among its colors by what the cards cost.</li>
        <li><strong>At a hundred cards</strong> the deck moves from the Forge to your collection by itself.</li>
      </ul>

      <h2>Search</h2>
      <ul>
        <li><strong>Type anything:</strong> a name, or a type, an ability, a color, a set, an artist, a precon or a deck of yours. What the word could mean stands in a row over the cards; one tap makes it a filter, and the next word goes on from there.</li>
        <li><strong>Filters</strong>, the round button, has everything Scryfall can be asked. In most lists a second tap leaves a thing out. The button at the foot always says how many cards are left.</li>
        <li><strong>Every filter chosen</strong> stands under the field, and a tap takes it away.</li>
        <li><strong>Show</strong> turns each card into every artwork or every printing, with prices. <strong>Best match</strong> puts the card you typed first, then what is played most in Commander.</li>
        <li><strong>A card</strong> opens with its price, how many are yours, where it is legal, its rulings and every printing. From there it goes into your collection or a deck, or the search goes on with its artist, its set or its type.</li>
        <li><strong>Spelled wrong?</strong> The nearest name is offered. Scryfall’s own words, such as <em>t:goblin pow&gt;3</em>, work in the field as well.</li>
        <li><strong>The card on the mold</strong> turns up a random one. Your last eight searches stand under it.</li>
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
          <tr><td>Read the card, its printings and prices</td><td>long-press or <em>i</em></td><td>I</td></tr>
        </tbody>
      </table>
      <ul style={{ marginTop: 10 }}>
        <li><strong>In order</strong> goes through the temper by card type and name (or the order you chose). The chips above the card say how many of each type are left; tap one to swipe that type only.</li>
        <li><strong>Shuffle</strong> deals 100 random cards you have not decided. Close the app and the same batch resumes.</li>
        <li><strong>On the page:</strong> what is left and about how long it takes, a channel of metal for the temper, today’s count in the ring, and how many cards each pile holds.</li>
        <li><strong>The hammer.</strong> Each decision has its own blow and its own sparks: a kept card rings on the anvil, a maybe is a light tap, a cut the heavy blow. Sounds can be turned off under <em>Backup</em>, behind the cloud.</li>
        <li><strong>A quick flick</strong> decides as well as a long swipe. Let go early and slowly, and the card comes back.</li>
        <li><strong>Low Power Mode</strong> (the yellow battery) halves the frame rate of every web app on an iPhone. If the cards do not move smoothly, look there first.</li>
        <li><strong>One progress.</strong> A card decided in either way is done in both, saved at once. Undo has no limit within the temper.</li>
        <li><strong>Pictures ahead.</strong> The next 30 cards are fetched early, so a tunnel does not stop you.</li>
        <li><strong>Nothing to sway you.</strong> The card to decide shows no price and no popularity. Prices stand behind the <em>i</em>, for when you ask.</li>
      </ul>

      <h2>Printings and prices</h2>
      <ul>
        <li><strong>In a card’s sheet</strong>, under its rules, every paper printing stands on a ledge, the newest first, with its market price on the tag, foil and etched too.</li>
        <li><strong>Tap one</strong> and it is the card in your hand: large, turned over with a finger, with its set, number and price.</li>
        <li><strong>The price after “from”</strong> leads to the cheapest one.</li>
        <li><strong>Canadian dollars.</strong> Scryfall has US market prices, renewed once a day. They are shown at the Bank of Canada’s rate, which is kept for when you are offline. It is not what a shop in Canada asks.</li>
      </ul>

      <h2>Daily goal</h2>
      <ul>
        <li><strong>100 new decisions a day</strong> on your first project, in order or shuffled. A day you made it gets a seal of hot metal in the week, Monday to Sunday.</li>
        <li><strong>Goal days count from Monday, January 4, 2027.</strong> Before then today’s count runs, but no day is ticked.</li>
        <li><strong>The streak</strong> under the week counts goal days in a row, and the longest so far. It goes on when another project becomes the first, and today counts as missed only once it is over.</li>
      </ul>

      <h2>Tempers</h2>
      <ul>
        <li><strong>A temper</strong> is once through all your cards; what you keep goes into the next one. Steel gets tougher the same way.</li>
        <li><strong>The mold on a project’s page</strong> holds all its tempers: a channel for each, the first one outside, full of metal once that temper is done. A finished deck fills the whole mold. The names under it choose which temper you look at.</li>
        <li><strong>Its cards</strong> stand on ledges under it: kept, maybe and cut, the last decided first. The plate in front of a ledge opens the whole list, by card type.</li>
        <li><strong>Tap a card</strong> to read it, turn it over, or change your mind: Cut, Maybe or Keep. An earlier temper can be looked at, not changed.</li>
        <li><strong>Themes</strong>, under the commander: what the deck is about, in your own words, such as <em>landfall</em> or <em>creature tokens</em>. Several go in at once between commas. The ideas come from the text on the commander. A tap on the line changes it, and decks in the Collection have it too.</li>
        <li><strong>Find</strong> looks for a card by a part of its name in the whole project, also through what you cut in an earlier temper.</li>
        <li><strong>Settle the maybes.</strong> Once every card is decided, each Maybe comes back for a final Keep or Cut.</li>
        <li><strong>The next temper.</strong> The kept cards become the new pool. Repeat until what you keep fits in a deck.</li>
      </ul>

      <h2>The deck</h2>
      <ul>
        <li><strong>A hundred cards.</strong> Once what you keep fits, a last ring lights up inside the others: your commander, the cards you keep and the basic lands.</li>
        <li><strong>Plan your basic lands</strong> at any time: tap the hills beside Undo, or the button under the temper on a project’s page. With 30 of them there are 69 cards to keep. Take one away, and there is room for one card more.</li>
        <li><strong>Basic lands</strong> fill the deck up by themselves, shared out by the mana your cards cost. Change them with − and +; <em>Make it 100</em> shares them out again.</li>
        <li><strong>Printings</strong> goes through the deck card by card. Tap the printing you want; the next card follows. <em>Foil</em> stands under the name of a card whose printing comes both ways.</li>
        <li><strong>What it costs.</strong> Once every card has a printing, <em>The deck</em> there becomes <em>Deck and price</em>: what the whole deck costs today.</li>
        <li><strong>Export</strong> gives a .txt for ManaBox, one card per line under headers such as // COMMANDER, // CREATURES and // LANDS. Chosen printings carry their set and number, e.g. 1 Sol Ring (TRC) 499. <em>Copy</em> puts the same text on the clipboard.</li>
        <li><strong>Not happy yet?</strong> Start another temper from the deck’s page. Before the deck is finished, <em>Export</em> under Settings gives what you keep so far.</li>
      </ul>

      <h2>The collection</h2>
      <ul>
        <li><strong>Four parts</strong>, each with its total at the top. <em>Cards</em>: the single ones. <em>Decks</em>: your own, and every project you finished. <em>Precons</em>: the Commander decks Wizards sold. <em>Other</em>: decks for other ways to play, such as the Secret Lair deck of Dandân.</li>
        <li><strong>Add cards</strong> finds a card by its name, in the printing you have. Tap it, then count with − and +; foil and not foil are counted apart.</li>
        <li><strong>Bring a list</strong> reads the file another app exports (ManaBox, Moxfield, Archidekt, Dragon Shield…) or a pasted list. What it did not find is named, and nothing is added before you say so.</li>
        <li><strong>The two arrows</strong> beside the search set the order (newest, name, price, mana value, set) and show one color or type only.</li>
        <li><strong>New deck</strong> takes a precon by its name, its set or its commander, a pasted list, or begins card by card. The list keeps its printings when it names them.</li>
        <li><strong>On a deck’s page</strong> its cards stand on ledges by type. The slab above them orders them by name, mana value, price, color, rarity or set instead, the arrows beside it turn that round, and the button on the left writes them out as a list. Every card has its price under it, every group its sum. <em>Add cards</em> searches all of Magic; tap a card to change how many there are, take it out, make it the commander, or choose its printing. <em>Stands with</em> moves the deck to another part.</li>
        <li><strong>What it is worth</strong> is the sum of today’s prices, each card in your printing; without one chosen, in the printing Scryfall shows. Cards without a price are not counted.</li>
        <li><strong>Copy and Export</strong> give the same list as for a finished project. Where a round button has made room for another, <em>Copy</em> is under Settings.</li>
      </ul>

      <h2>New cards</h2>
      <ul>
        <li><strong>Added automatically.</strong> When the app opens (at most every 12 hours per project) it asks Scryfall for newly revealed cards that match each project’s search and adds them to the current temper, marked <em>New</em>.</li>
        <li><strong>Unbanned cards</strong> join every project whose search they match, marked <em>Unbanned</em>.</li>
        <li><strong>Check now</strong> on the project page asks at once. Previews get their final text and picture once the set is out.</li>
      </ul>

      <h2>Sparks</h2>
      <ul>
        <li><strong>The next set</strong> opens the page with the days left. One button shows each card revealed so far, the last one first; the other shows every print of them.</li>
        <li><strong>The timeline</strong> is a whole year of Magic along one line, lit up to today. Large plates are sets, small ones are Secret Lair sales. A question mark is a set nobody has seen a card of, or one Wizards have only said there will be. The arrows lead to other years.</li>
        <li><strong>A tap on a set</strong> shows its cards, and those of its Commander decks. <strong>A tap on a sale</strong> shows every drop in it with its own art and what it costs. A card opens as in Search.</li>
        <li><strong>Ban list</strong>, read twice a day. The page tells you if a card you keep is banned, with a button to cut it.</li>
        <li><strong>Headlines</strong> are about Commander bans only, from the last four months. Price stories are left out.</li>
        <li><strong>Sources.</strong> Cards, sets and legality: Scryfall. Coming sets and Secret Lair sales: Wizards of the Coast. Headlines: Bing News.</li>
      </ul>

      <h2>Manage projects</h2>
      <ul>
        <li><strong>The Forge.</strong> Your projects stand side by side, each on its mold with its deck’s flames behind it, and after them the decks forged without swiping: one swipe moves on by one deck, which always comes to rest in the middle. <em>Order</em> sets which comes first: that one has the daily goal and stands on Home.</li>
        <li><strong>Settings</strong>, at the end of a project’s page: its name, its picture, the order of the cards left, the search behind it, <em>New project from this search</em> and <em>Delete project</em>.</li>
      </ul>

      <HelpCommon />
      <h2>About</h2>
      <p className="small muted mid-line">Sort the Multiverse is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.</p>
      <p><a className="btn ghost wide-btn" href="./play/">Open with a code</a></p>
    </Guide>
  );
}
