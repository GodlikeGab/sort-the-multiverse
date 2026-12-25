import { Link } from 'react-router-dom';

/** The part every guide ends with: getting around the app and what happens to your data. */
export function HelpCommon() {
  return (
    <>
      <h2>Getting around</h2>
      <ul>
        <li><strong>The logo</strong>, in the middle of the bar at the bottom, goes back to this app’s home page.</li>
        <li><strong>Quick menu.</strong> Hold the logo on any page, or tap it on Home, for shortcuts and a search of the whole app. Everyday words lead somewhere too, such as <em>backup</em> or <em>help</em>.</li>
        <li><strong>Tabs</strong> sit on both sides of it. <strong>?</strong> at the top right opens this guide; on an inner page, the arrow at the top left goes back.</li>
        <li><strong>The top line</strong> takes the name of what you are looking at once you scroll past it, with the figure that matters: a score, what is left to buy, the time on a clock. Tap it to go back up.</li>
        <li><strong>Gestures.</strong> In the home-screen app, swipe from the left edge of the screen to go back. Pull a sheet down to close it. Pull a page of news, scores or prices down to refresh it. Tap the tab you’re on to jump back to the top.</li>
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
