import { boot } from '../shared/boot';
import { initGames } from '../apps/games/data';
import { migrateLb } from '../apps/health/data';
import { initMagicNews } from '../apps/magic/news';
import { initNewCards } from '../apps/magic/newcards';
import { initSports } from '../apps/sports/data';
import App from './App';

boot(<App />, [initNewCards, initGames, initSports, initMagicNews, () => void migrateLb()]);
