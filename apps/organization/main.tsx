import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';

import { organizationRoutes, ORGANIZATION_HELP, ORGANIZATION_HOME, ORGANIZATION_TABS } from './routes';

boot(
  <AppFrame logo="calendar" tabs={ORGANIZATION_TABS} home={ORGANIZATION_HOME} help={ORGANIZATION_HELP}>
    {organizationRoutes()}
  </AppFrame>,
  [],
);
