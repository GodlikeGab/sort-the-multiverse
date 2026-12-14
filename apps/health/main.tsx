import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';
import { migrateLb } from './data';
import { healthRoutes, HEALTH_HELP, HEALTH_HOME, HEALTH_TABS } from './routes';

boot(
  <AppFrame logo="health" tabs={HEALTH_TABS} home={HEALTH_HOME} help={HEALTH_HELP}>
    {healthRoutes()}
  </AppFrame>,
  [() => void migrateLb()],
);
