import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';
import { initSports } from './data';
import { sportsRoutes, SPORTS_HELP, SPORTS_HOME, SPORTS_TABS } from './routes';

boot(
  <AppFrame logo="sports" tabs={SPORTS_TABS} home={SPORTS_HOME} help={SPORTS_HELP}>
    {sportsRoutes()}
  </AppFrame>,
  [initSports],
);
