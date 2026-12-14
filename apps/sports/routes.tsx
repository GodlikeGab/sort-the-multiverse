import { Route } from 'react-router-dom';
import { SportsHelp } from './Help';
import { SportsFantasy, SportsHome, SportsNews, SportsTeam } from './Sports';

export const SPORTS_TABS: [string, string][] = [['/sports', 'Teams'], ['/sports/news', 'News'], ['/sports/fantasy', 'Fantasy']];
export const SPORTS_HOME = '/sports';
export const SPORTS_HELP = '/sports/help';

export function sportsRoutes() {
  return (
    <>
      <Route path="/sports" element={<SportsHome />} />
      <Route path="/sports/news" element={<SportsNews />} />
      <Route path="/sports/fantasy" element={<SportsFantasy />} />
      <Route path="/sports/help" element={<SportsHelp />} />
      <Route path="/sports/:key" element={<SportsTeam />} />
    </>
  );
}
