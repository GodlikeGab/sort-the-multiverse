import { Link } from 'react-router-dom';
import { APP_ID } from './app';

/** The part every guide ends with: getting around the app and what happens to your data. */
export function HelpCommon() {
  return (
    <>
      <h2>Getting around</h2>
      <ul>
        {APP_ID === 'magic' ? <li><strong>The app’s name</strong>, at the top, goes back to its home page. The bar at the bottom has the five places; tap the one you’re on to jump back to the top.</li>
        : <li><strong>The logo</strong>, in the middle of the bar at the bottom, goes back to this app’s home page. The tabs sit on both sides of it; tap the one you’re on to jump back to the top.</li>}
        <li><strong>?</strong> at the top right opens this guide. On an inner page, the arrow at the top left goes back; in the home-screen app, a swipe from the left edge of the screen does too.</li>
        <li><strong>The top line</strong> takes the name of what you are looking at once you scroll past it. Tap it to go back up.</li>
        <li><strong>Pull down</strong> a sheet to close it, or a page of news or scores to refresh it.</li>
        <li><strong>Undo.</strong> Deleting something shows a line above the bar at the bottom with <em>Undo</em> for a few seconds.</li>
        <li><strong>Separate apps.</strong> Sort the Multiverse, Games, Sports and Health each have their own data and their own backups.</li>
        <li><strong>New version.</strong> Updates arrive the next time the app opens. If something seems old, <Link to="/data">Data</Link> shows which version you have, and <em>Get the newest version</em> there fetches it (your data is not touched).</li>
        <li><strong>Internet</strong> is needed for fresh data (cards, news, scores, game search, exercise pictures), not to open the app or to log anything.</li>
      </ul>

      <h2>Your data and backups</h2>
      <ul>
        <li><strong>Saved on the phone instantly.</strong> Everything is written the moment you make it.</li>
        <li><strong>Automatic snapshots.</strong> About 20 seconds after you stop (and when you leave the app) a snapshot is kept on the phone: the latest state and one per day for five days. Deleting or restoring sets the previous state aside first. <em>Snapshots on this phone</em>, on the Data page, restores any of them.</li>
        <li><strong>Copy outside the phone.</strong> Connect GitHub once on the <Link to="/data">Data</Link> page of each app and its snapshots are also uploaded to a secret gist in your own account (one backup file per app). A lost or wiped phone can then be restored completely.</li>
        <li><strong>Safety rules.</strong> An empty app never uploads. A backup from another device, or one that holds far more than this phone suddenly does, is never overwritten without asking.</li>
        <li><strong>A red dot</strong> on the Data button means the backup needs you: a choice to make, or a new token. Being offline is not a problem; the upload waits for a connection.</li>
        <li><strong>Backup file</strong> on the Data page: <em>Save backup file</em> keeps a copy by hand, <em>Restore from file</em> loads one (a backup of the old all-in-one app works too: each app takes only its own part).</li>
        <li><strong>Not backed up</strong> (fetched again when needed): news, scores, the exercise library and card images.</li>
      </ul>
      <p><Link className="btn wide-btn" to="/data">Data and backups</Link></p>
    </>
  );
}
