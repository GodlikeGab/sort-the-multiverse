import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';
import { initGames } from './data';
import { gamesRoutes, GAMES_HELP, GAMES_HOME, GAMES_TABS } from './routes';

boot(
  <AppFrame logo="games" tabs={GAMES_TABS} home={GAMES_HOME} help={GAMES_HELP}>
    {gamesRoutes()}
  </AppFrame>,
  [initGames],
);
