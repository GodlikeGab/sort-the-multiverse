import { Link } from 'react-router-dom';
import { HelpCommon } from '../shared/HelpCommon';

/** The guide behind ? on the home screen: the five sections and the shared parts. */
export function HubHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>How it works</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Five sections, one app. Each section has its own guide behind the ? in its top bar.</p>
      <h2>Sections</h2>
      <ul>
        <li><strong><Link to="/magic/help">Magic</Link></strong>: swipe through every card your commander could play and narrow them down to a deck.</li>
        <li><strong><Link to="/games/help">Games</Link></strong>: library, wishlist, release calendar, news, setup list.</li>
        <li><strong><Link to="/health/help">Health</Link></strong>: workouts with automatic progression, runs, meal ideas, daily routine.</li>
        <li><strong><Link to="/sports/help">Sports</Link></strong>: Sharks, Bears and Raptors scores, schedules, where to watch, news.</li>
        <li><strong><Link to="/calendar/help">Calendar</Link></strong>: say what is coming up and when, and it is saved.</li>
      </ul>
      <h2>Home screen</h2>
      <ul>
        <li><strong>Each tile</strong> shows a status and a detail: your first Magic project with its round progress and today's goal; the covers of what you are playing; your training phase and today's (or the next) workout; the latest Sharks, Bears or Raptors result; your next calendar event.</li>
        <li><strong>Coming up</strong> (below the tiles) covers this week, Monday to Sunday: in date and time order, your own calendar events, each team's next game (with 📺 and the channel when it is on one you get), the next Magic set, and the next thing arriving in Games (a wishlist release, or a DLC or update of a game you own), each only if it happens before the end of Sunday. Tap a line to open it.</li>
        <li><strong>Backup line</strong> above the tiles says when the last backup was made, in red if one failed.</li>
      </ul>
      <HelpCommon />
    </main>
  );
}
