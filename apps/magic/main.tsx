import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';
import './look.css';
import { magicFresh } from './fresh';
import { initNewCards } from './newcards';
import { initMagicNews } from './news';
import { forgeSounds } from './ring';
import { magicRoutes, MAGIC_HELP, MAGIC_HOME, MAGIC_MID, MAGIC_TABS } from './routes';

forgeSounds();
boot(
  <AppFrame logo="magic" tabs={MAGIC_TABS} mid={MAGIC_MID} home={MAGIC_HOME} help={MAGIC_HELP} fresh={magicFresh}>
    {magicRoutes()}
  </AppFrame>,
  [initNewCards, initMagicNews],
);
