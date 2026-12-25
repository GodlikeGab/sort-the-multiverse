import { AppFrame } from '../../shared/AppFrame';
import { boot } from '../../shared/boot';
import './look.css';
import './play/play.css';
import { magicFresh } from './fresh';
import { initNewCards } from './newcards';
import { initMagicNews } from './news';
import { magicQuick } from './quick';
import { magicRoutes, MAGIC_HELP, MAGIC_HOME, MAGIC_TABS } from './routes';

boot(
  <AppFrame logo="magic" tabs={MAGIC_TABS} home={MAGIC_HOME} help={MAGIC_HELP} quick={magicQuick} fresh={magicFresh}>
    {magicRoutes()}
  </AppFrame>,
  [initNewCards, initMagicNews],
);
