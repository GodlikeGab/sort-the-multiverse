/**
 * Icons on section headings, buttons and empty screens (owner request, December 2026), in the same
 * line style as the tab icons (icons.tsx). Shared by every app, without touching their pages: this
 * reads an element's words ("Workouts", "Start", "None yet.") and sets data-ico (and data-empty for
 * empty lines); premium.css draws the icon from it as a mask, in the element's own colour. Only an
 * attribute is added, never a node, so React's own elements are left as they are. Words it does not
 * know leave the element as it was. To give a new heading or button an icon, add its words below.
 */
const D = (s: string) => s;
const PATHS: Record<string, string> = {
  dumbbell: D('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>'),
  shoe: D('<path d="M3.5 16.5c0-3.2.9-7.2 2-9.5l3.2 1.1c.2 1.9 1.9 3 4 3 3 0 6.3 2 7.3 5.4z"/><path d="M3.5 19h17"/>'),
  calendar: D('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  flame: D('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.2 1.6 1 2.6 2.1 2.9C11 9 11 6 12 3z"/>'),
  trophy: D('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>'),
  list: D('<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4 7l1 1 2-2M4 12l1 1 2-2M4 17l1 1 2-2"/>'),
  basket: D('<path d="M4 10h16l-1.6 8.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z"/><path d="M8 10l3-6M16 10l-3-6M9.5 14v3M14.5 14v3"/>'),
  bulb: D('<path d="M9 17h6M10 20h4M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.1V17h4v-1.4c0-.8.5-1.6 1.2-2.1A5.5 5.5 0 0 0 12 3.5z"/>'),
  history: D('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4l2.8 2"/>'),
  cart: D('<path d="M3.5 4.5h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.6a1.5 1.5 0 0 0 1.5-1.1L20 8H6.4"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="17" cy="19.5" r="1.2"/>'),
  heart: D('<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>'),
  news: D('<path d="M5 5.5h11v13.5H6.5A1.5 1.5 0 0 1 5 17.5z"/><path d="M16 9h3v8.5a1.5 1.5 0 0 1-3 0M8 9h5M8 12h5M8 15h3"/>'),
  megaphone: D('<path d="M4 10v4h3l7 4V6L7 10zM17.5 9.5a3.5 3.5 0 0 1 0 5M7 14l1.5 5h2.5L10 15"/>'),
  shield: D('<path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z"/>'),
  shieldcheck: D('<path d="M12 3.5l7 2.6v5.4c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6.1z"/><path d="M9 12l2.2 2.2L15.5 10"/>'),
  ticket: D('<path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2z"/><path d="M10 6.5v2M10 11v2M10 15.5v2"/>'),
  user: D('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5a7 7 0 0 1 14 0"/>'),
  cards: D('<rect x="8" y="3.5" width="11" height="15" rx="2"/><path d="M5.8 6.3l-.9.3a1.6 1.6 0 0 0-1 2l3.6 10.7a1.6 1.6 0 0 0 2 1l3.7-1.3"/>'),
  sparkle: D('<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2L5 10.5l5.2-1.8zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'),
  ban: D('<circle cx="12" cy="12" r="8"/><path d="M6.4 6.4l11.2 11.2"/>'),
  library: D('<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M9 9.5v5M6.5 12h5M15.5 10.5h.01M16.5 13.5h.01"/>'),
  play: D('<path d="M8 5.5v13l10.5-6.5z"/>'),
  pause: D('<path d="M8.5 5.5v13M15.5 5.5v13"/>'),
  check: D('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  flag: D('<path d="M5.5 20.5V4.5M5.5 5h11l-2 4 2 4h-11"/>'),
  plus: D('<path d="M12 5v14M5 12h14"/>'),
  book: D('<path d="M4.5 5.5c2.5-1 5-1 7.5.5v13c-2.5-1.5-5-1.5-7.5-.5zM19.5 5.5c-2.5-1-5-1-7.5.5v13c2.5-1.5 5-1.5 7.5-.5z"/>'),
  search: D('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>'),
  refresh: D('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>'),
  download: D('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>'),
  upload: D('<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19.5h14"/>'),
  link: D('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>'),
  trash: D('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 10.5v6M14 10.5v6"/>'),
  pencil: D('<path d="M4.5 19.5l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3l-10 10z"/><path d="M13.5 7l3 3"/>'),
  undo: D('<path d="M9 8.5H15a4.5 4.5 0 0 1 0 9H9M9 8.5l3.5-3.5M9 8.5l3.5 3.5"/>'),
  shuffle: D('<path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.5 0 2.5-1.4 3.3-3.2M13.2 10.2C14 8.4 15 7 16.5 7H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>'),
  cloud: D('<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17 18.5z"/>'),
  arrow: D('<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>'),
  inbox: D('<path d="M4 13.5l2.4-7.2A2 2 0 0 1 8.3 5h7.4a2 2 0 0 1 1.9 1.3l2.4 7.2v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>'),
  dice: D('<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>'),
  hand: D('<rect x="9" y="4" width="8" height="12" rx="1.5" transform="rotate(14 13 10)"/><path d="M7.5 6.5L4.5 8.200a1.500 1.500 0 0 0-.5 2l4.500 8.300a1.500 1.500 0 0 0 2 .6l2-1"/>'),
  clock: D('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
  chart: D('<path d="M4 19.5h16M5 15l4.5-4.5 3.5 3L19 7.5M15 7.5h4v4"/>'),
  sun: D('<circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>'),
  bowl: D('<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 8c0-1.4 1-1.6 1-3M13 8c0-1.4 1-1.6 1-3"/>'),
  gear: D('<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6"/>'),
  tv: D('<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><path d="M8.5 3.5L12 7l3.5-3.5"/>'),
  note: D('<path d="M6 4h12v11l-5 5H6z"/><path d="M18 15h-5v5M9 8.5h6M9 12h4"/>'),
  stretch: D('<circle cx="14.500" cy="4.800" r="1.800"/><path d="M13 8.500c-2 2.500-3 4-3 6.500M13 8.500L18.500 6M12 10l5.500 1.500M10 15l-5 3.500M10 15l4 1.500 1 4"/>'),
  drop: D('<path d="M12 3.500c3.600 4.200 6 7 6 10.200a6 6 0 0 1-12 0c0-3.200 2.400-6 6-10.200z"/>'),
  target: D('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.01"/>'),
  versus: D('<rect x="3.500" y="6" width="7" height="12" rx="1.800"/><rect x="13.500" y="6" width="7" height="12" rx="1.800"/><path d="M7 3.500v0M17 20.500v0"/>'),
  binder: D('<rect x="4" y="4" width="16" height="16" rx="2.500"/><path d="M4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>'),
  controller: D('<path d="M8 8h8a5 5 0 0 1 4.800 3.800l.7 3.200a2.300 2.300 0 0 1-4 2L15.500 15h-7l-2 2a2.300 2.300 0 0 1-4-2l.7-3.200A5 5 0 0 1 8 8z"/><path d="M8.500 10.500v2.500M7.200 11.800h2.600M15.500 11.800h.01"/>'),
  scale: D('<rect x="3.5" y="4.500" width="17" height="15.500" rx="4"/><path d="M8 9.500a5.500 5.500 0 0 1 8 0l-2.300 2.300a2.400 2.400 0 0 0-3.400 0zM12 9.200l1-2"/>'),
  swap: D('<path d="M4 8.500h14M14.500 5L18 8.500 14.500 12M20 15.500H6M9.500 12L6 15.500 9.500 19"/>'),
  route: D('<circle cx="6" cy="18" r="2.200"/><circle cx="18" cy="6" r="2.200"/><path d="M8.200 18h7a3.500 3.500 0 0 0 0-7h-6.400a2.500 2.500 0 0 1 0-5h7"/>'),
  bell: D('<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500h4"/>'),
  tag: D('<path d="M4 12.500V5.500A1.500 1.500 0 0 1 5.500 4h7L20 11.500a1.800 1.800 0 0 1 0 2.500L14 20a1.800 1.800 0 0 1-2.500 0z"/><circle cx="8.500" cy="8.500" r="1.200"/>'),
  crown: D('<path d="M4 8l4 4 4-7 4 7 4-4-1.500 10.500h-13zM6 21h12"/>'),
  swords: D('<path d="M4 4l10.500 10.500M20 4L9.500 14.500M12.500 16.500l4-4M7.500 12.500l4 4M15.500 15.500L19 19M8.500 15.500L5 19"/>'),
  table: D('<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M7.500 9h2.500v3.500H7.500zM14 9h2.500v3.500H14zM7.500 15.500h9"/>'),
  rink: D('<rect x="3" y="6" width="18" height="12" rx="5"/><path d="M12 6v12M8 6v12M16 6v12"/><circle cx="12" cy="12" r="1.600"/>'),
  image: D('<rect x="4" y="4.500" width="16" height="15" rx="3"/><circle cx="9" cy="9.500" r="1.500"/><path d="M4.500 17l4.500-4 3.500 3 3-2.500 4 3.500"/>'),
  grid: D('<rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>'),
  eye: D('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
};

/** Section headings: first match wins (words are lower-case, without leading symbols). */
const HEADINGS: [RegExp, string][] = [
  [/^achievements/, 'trophy'],
  [/^try your deck/, 'table'],
  [/^finished by year|^still to come/, 'calendar'],
  [/^what you come back to/, 'heart'],
  [/^where they stand/, 'library'],
  [/^most played/, 'clock'],
  [/^body weight|^weigh/, 'scale'],
  [/^how you train/, 'clock'],
  [/^muscles/, 'dumbbell'],
  [/^reminders/, 'bell'],
  [/^(your )?(route|path)\b/, 'route'],
  [/^(on sale|sales?\b|free (now|to keep))/, 'tag'],
  [/^(play next|up next|next to play)/, 'play'],
  [/^(shot map|shots\b|every shot)/, 'target'],
  [/^(every )?drives?\b/, 'route'],
  [/^chance of winning/, 'chart'],
  [/^box score/, 'table'],
  [/^(forwards|defence|goalies|offence|special teams)$/, 'user'],
  [/^(playoff|title chances|the race|road to)/, 'trophy'],
  [/^(roster|players|out\b|injur|injured)/, 'user'],
  [/^(games? played|table games|your games|last games?$)/, 'swords'],
  [/^(revealed|first look|gallery)/, 'image'],
  [/^(the words|keywords)/, 'book'],
  [/^(other )?workouts?\b|^lifting/, 'dumbbell'],
  [/^(walks?|runs?|running|outings?)\b/, 'shoe'],
  [/^(this|next|last) (week|month)|^coming (soon|up)|^calendar|^upcoming(?! sets)|^(in )?(january|february|march|april|may|june|july|august|september|october|november|december)\b|^not dated|^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/, 'calendar'],
  [/^goals?\b/, 'target'],
  [/^your players/, 'user'],
  [/^career/, 'trophy'],
  [/^(from the game|screenshots|pictures)/, 'eye'],
  [/^more (from|by)/, 'library'],
  [/^(his|her|their|last) (last )?\d* ?games/, 'history'],
  [/^on your (tv|channels)/, 'tv'],
  [/^(this season|season)/, 'chart'],
  [/^just decided|^last decisions/, 'history'],
  [/^streaks?|^in a row|^most hyped/, 'flame'],
  [/^(around the league|scores|how it went|by period)/, 'shield'],
  [/^(scoring|key plays|latest plays)/, 'flag'],
  [/^(the numbers|who led|best so far)/, 'chart'],
  [/^by card type/, 'cards'],
  [/^(yesterday|earlier$|(mon|tue|wed|thu|fri|sat|sun),)/, 'calendar'],
  [/^all time|^records?|^best|^track record/, 'trophy'],
  [/^steps|^routine|^checklist/, 'list'],
  [/^ingredients/, 'basket'],
  [/^ideas|^suggest/, 'bulb'],
  [/^earlier|^history|^past|^recent|^latest$/, 'history'],
  [/^grocery|^shopping|^to buy/, 'cart'],
  [/^favou?rites?/, 'heart'],
  [/^press|^in the news|^(magic |latest |game |team )?news|^headlines/, 'news'],
  [/^from the developers|^official/, 'megaphone'],
  [/^your teams|^teams?\b|^standings|conference$|division$|^(nhl|nfl|nba)\b|^overall/, 'shield'],
  [/^safe/, 'shieldcheck'],
  [/^a game, this season|, last \d+ games$/, 'chart'],
  [/^your parlay|^parlay|^bets?\b|^slip/, 'ticket'],
  [/^player|^leaders/, 'user'],
  [/^upcoming sets|^sets\b|^decks?\b|^kept|^cards?\b|^(other )?projects/, 'cards'],
  [/^just released|^new\b/, 'sparkle'],
  [/^commander bans|^bans?\b|^banned/, 'ban'],
  [/^from your backlog|^backlog|^library|^playing|^wishlist|^on steam/, 'library'],
  [/^meals?\b|^this week'?s meals|^our meals/, 'bowl'],
  [/^progress|^stats|^charts?\b/, 'chart'],
  [/^today\b|^morning/, 'sun'],
  [/^settings|^options|^your tv/, 'gear'],
  [/^search\b/, 'search'],
];

/** Buttons: the whole label, first match wins. Labels that start with a symbol (+ ↻ ✕ ‹ ›) already have one. */
const BUTTONS: [RegExp, string][] = [
  [/^what.s new|^discover/, 'sparkle'],
  [/^(start a game|back to the game)/, 'crown'],
  [/^(drop this game|cut it from)/, 'trash'],
  [/^see the \d* ?cards?/, 'image'],
  [/^add a note/, 'note'],
  [/^card words/, 'book'],
  [/^last decisions/, 'history'],
  [/^this round.s lists/, 'list'],
  [/^change printing/, 'cards'],
  [/^put into your hand/, 'hand'],
  [/^put on the bottom/, 'download'],
  [/^cast it/, 'sparkle'],
  [/^onto the battlefield/, 'table'],
  [/^(un)?tap$/, 'refresh'],
  [/^(in numbers|your games in numbers)/, 'chart'],
  [/^(play next|play it$)/, 'play'],
  [/^look again/, 'refresh'],
  [/^steam\b/, 'link'],
  [/^add all \d+ releases/, 'calendar'],
  [/^(swap exercise|machine taken|something else)/, 'swap'],
  [/^(remind me|reminders|set reminders)/, 'bell'],
  [/^(log weight|weigh in|save weight)/, 'scale'],
  [/^(playtest|play test|play a hand|play it out)/, 'table'],
  [/^(life counter|new game|play a game)/, 'crown'],
  [/^(poster|make a poster|deck poster)/, 'image'],
  [/^(share|send the)\b/, 'upload'],
  [/^(compare)\b/, 'versus'],
  [/^(roll|flip)\b/, 'dice'],
  [/^(read|open the post)/, 'book'],
  [/^(roster|players)\b/, 'user'],
  [/^(first look|see the cards|gallery)/, 'image'],
  [/^stretch|^start stretching/, 'stretch'],
  [/^(set a|change) goal/, 'target'],
  [/^add (to|it to|these games to|all \d+ to) calendar/, 'calendar'],
  [/^follow player/, 'heart'],
  [/^face-?off/, 'versus'],
  [/^binder/, 'binder'],
  [/^rulings/, 'book'],
  [/^(watch|play the|your year|see the)/, 'play'],
  [/^surprise|^spin|^another one/, 'dice'],
  [/^\d+ min$/, 'clock'],
  [/^warm-up/, 'flame'],
  [/^(test hand|draw|new hand)/, 'hand'],
  [/^share|^save picture/, 'upload'],
  [/^save (a |the )?backup|^save .*\bfile\b/, 'download'],
  [/^start\b|^resume|^continue|^keep going|^swipe/, 'play'],
  [/^finish/, 'flag'],
  [/^(done|save|use \d|pick|picked|confirm|ok)\b/, 'check'],
  [/^recipe/, 'book'],
  [/^(find|search)\b/, 'search'],
  [/^refresh|^check (for|now)|^get the newest/, 'refresh'],
  [/^(export|download)\b/, 'download'],
  [/^(import|restore|load)\b/, 'upload'],
  [/^connect|^link\b|^sign in/, 'link'],
  [/^(delete|remove|clear)\b/, 'trash'],
  [/^secondary$/, 'swap'],
  [/^(edit|change|rename)\b/, 'pencil'],
  [/^undo\b/, 'undo'],
  [/^(swap|shuffle|deal|daily shuffle)\b/, 'shuffle'],
  [/^track\b/, 'flag'],
  [/^back up|^backup/, 'cloud'],
  [/^(add|new|create|build)\b/, 'plus'],
  [/^(library|backlog)\b/, 'library'],
  [/^(next|open|go|view|see|show|other)\b/, 'arrow'],
  [/^(pick printings|printings)/, 'cards'],
];

/** "Nothing yet" lines, and which icon fits what is missing. */
const EMPTY = /^(nothing|none yet|no (?!change)[a-z]|not yet|shows up after|follow a game|add a game to|your .* will show)/;
const EMPTY_ICON: [RegExp, string][] = [
  [/workout|lift|exercise/, 'dumbbell'], [/\brun|walk|outing/, 'shoe'], [/game|library|backlog|wishlist/, 'library'],
  [/project|card|deck/, 'cards'], [/news|headline|stor/, 'news'], [/upcoming|schedule|event/, 'calendar'],
  [/team/, 'shield'], [/meal|recipe|idea/, 'bowl'], [/grocer/, 'cart'], [/favou?rite/, 'heart'], [/bet|parlay|leg/, 'ticket'],
];

const words = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const plain = (t: string) => t.toLowerCase().replace(/^[^a-z0-9]+/, '');
const pick = (rules: [RegExp, string][], t: string) => rules.find(([re]) => re.test(t))?.[1];
const seen = new WeakMap<Element, string>();

function set(el: Element, attr: string, value: string | undefined) {
  if (value) { if (el.getAttribute(attr) !== value) el.setAttribute(attr, value); }
  else if (el.hasAttribute(attr)) el.removeAttribute(attr);
}

function decorate() {
  document.querySelectorAll('.sec-head, .news-head, .coming-up h2').forEach((el) => {
    const t = words(el);
    if (seen.get(el) === t) return;
    seen.set(el, t);
    set(el, 'data-ico', pick(HEADINGS, plain(t)));
  });
  document.querySelectorAll('.btn').forEach((el) => {
    const t = words(el);
    if (seen.get(el) === t) return;
    seen.set(el, t);
    // Labels that start with a symbol or emoji, carry a picture, or are long keep their look.
    const own = !/^[A-Za-z]/.test(t) || t.length > 30 || el.querySelector('svg, img') !== null || el.classList.contains('close') || el.closest('.no-ico') !== null;
    set(el, 'data-ico', own ? undefined : pick(BUTTONS, plain(t)));
  });
  document.querySelectorAll('.empty h2, .empty p, p.muted, span.muted, div.muted, p.faint, div.faint, p.small').forEach((el) => {
    const t = words(el);
    if (seen.get(el) === t) return;
    seen.set(el, t);
    const p = plain(t);
    const isEmpty = el.children.length === 0 && t.length < 80 && (EMPTY.test(p) || el.matches('.empty h2'));
    if (!isEmpty || el.closest('.btn, .modal .close')) { set(el, 'data-empty', undefined); set(el, 'data-ico', undefined); return; }
    set(el, 'data-empty', el.matches('.empty h2') || (el.matches('.empty p') && !el.parentElement?.querySelector('h2')) ? 'big' : 'line');
    // What is missing is often named by the button beside the line ("Nothing here yet." + "Add a game").
    const around = el.closest('.empty') ? plain(words(el.closest('.empty')!)) : p;
    set(el, 'data-ico', pick(EMPTY_ICON, p) ?? pick(EMPTY_ICON, around) ?? 'inbox');
  });
  document.querySelectorAll(SCROLLERS).forEach(fade);
  document.querySelectorAll('img:not([data-seen])').forEach((img) => {
    img.setAttribute('data-seen', '');
    if (!(img as HTMLImageElement).complete) img.setAttribute('data-wait', '');
  });
}

/** Rows of chips that scroll sideways fade out at the edge that has more to show. */
const SCROLLERS = '.chip-scroll, .tabs:not(.lists), .type-bar';
function fade(el: Element) {
  const { scrollLeft: x, scrollWidth: w, clientWidth: c } = el as HTMLElement;
  const v = w - c > 4 ? (x > 4 ? 'l' : '') + (x < w - c - 4 ? 'r' : '') : '';
  set(el, 'data-fade', v || undefined);
}

/** Icon shapes as CSS variables, then a watch on the page so new screens get their icons too. */
export function initDecor() {
  const svg = (body: string) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${body.replace(/"/g, "'")}</svg>`)}")`;
  const style = document.createElement('style');
  style.textContent = Object.entries(PATHS).map(([k, b]) => `[data-ico="${k}"]{--ico:${svg(b)}}`).join('\n');
  document.head.appendChild(style);
  let queued = false;
  const run = () => { queued = false; decorate(); };
  const observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } });
  const start = () => { observer.observe(document.body, { childList: true, subtree: true, characterData: true }); decorate(); };
  document.addEventListener('scroll', (e) => { const t = e.target; if (t instanceof Element && t.matches(SCROLLERS)) fade(t); }, { capture: true, passive: true });
  // A picture that fails to load is hidden instead of showing the browser's broken-image icon.
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t instanceof HTMLImageElement) { t.setAttribute('data-broken', ''); t.removeAttribute('data-wait'); }
  }, true);
  // A picture still downloading shimmers (data-wait); when it arrives it fades in (data-arrived).
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLImageElement)) return;
    t.removeAttribute('data-broken');
    if (t.hasAttribute('data-wait')) { t.removeAttribute('data-wait'); t.setAttribute('data-arrived', ''); }
  }, true);
  window.addEventListener('resize', () => document.querySelectorAll(SCROLLERS).forEach(fade));
  if (document.body) start(); else window.addEventListener('DOMContentLoaded', start);
}
