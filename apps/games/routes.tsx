import { Route } from 'react-router-dom';
import { AddGame, GamesCalendar, GamesLibrary, GamesNews, GamesSetup } from './Games';
import { GamesHelp } from './Help';

export const GAMES_TABS: [string, string][] = [['/games', 'Library'], ['/games/calendar', 'Calendar'], ['/games/news', 'News'], ['/games/setup', 'Setup']];
export const GAMES_HOME = '/games';
export const GAMES_HELP = '/games/help';

export function gamesRoutes() {
  return (
    <>
      <Route path="/games" element={<GamesLibrary />} />
      <Route path="/games/add" element={<AddGame />} />
      <Route path="/games/calendar" element={<GamesCalendar />} />
      <Route path="/games/news" element={<GamesNews />} />
      <Route path="/games/setup" element={<GamesSetup />} />
      <Route path="/games/help" element={<GamesHelp />} />
    </>
  );
}
