import { HelpCommon } from '../../shared/HelpCommon';

/** Sports: teams, TV channels, news. */
export function SportsHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Sports guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>The Sharks, Bears and Raptors: scores, schedules, where to watch in Canada, and the news. Scores, schedules and news come from ESPN.</p>

      <h2>Teams</h2>
      <ul>
        <li><strong>A card per team</strong> with its record and standing, the last result and the next game.</li>
        <li><strong>Live score.</strong> While a game is on, the card shows the score and the period; it refreshes every minute while the app is open.</li>
        <li><strong>Tap a team</strong> for its page: <em>Schedule</em> (the rest of the season by month), <em>Results</em> (latest first) and <em>News</em>.</li>
      </ul>

      <h2>Where to watch</h2>
      <ul>
        <li><strong>Your TV channels</strong> (bottom of Teams): the Canadian channels you get, preset to your package: Sportsnet (East, Ontario, West, Pacific, One), TSN (1 to 5), RDS and RDS 2, TVA Sports and TVA Sports 2, and Prime Video. Tap to add or remove one.</li>
        <li><strong>📺 badge.</strong> An upcoming game on one of your channels shows 📺 and the channel under it. A game on none of them shows nothing.</li>
        <li><strong>Sharks</strong>: the NHL's own Canadian listings, national and regional (RDS for games against the Canadiens, for example; a regional channel such as Sportsnet West only counts if you tick it).</li>
        <li><strong>Raptors</strong>: nba.com's listings, which say TSN or Sportsnet but not which Sportsnet channel.</li>
        <li><strong>Bears</strong>: no source lists Canadian channels for NFL games. Prime-time games (kickoff 7 PM Eastern or later: Thursday, Sunday and Monday nights) show <em>RDS / RDS 2 (prime time, usually)</em>, since that is where they usually are; other Bears games show nothing.</li>
        <li><strong>Refresh.</strong> Listings are read at most every 12 hours; a channel added late may take that long to appear.</li>
      </ul>

      <h2>News</h2>
      <ul>
        <li><strong>Team news</strong> on each team page, and <strong>League news</strong> (NHL, NFL, NBA) on the News tab: breaking and major stories only, such as trades, injuries and signings.</li>
        <li><strong>Tap a story</strong> to read it on ESPN.</li>
      </ul>

      <h2>Fantasy</h2>
      <ul>
        <li><strong>Not built yet.</strong> A placeholder for the 2027 draft prep, to plan before next season.</li>
      </ul>

      <HelpCommon />
    </main>
  );
}
