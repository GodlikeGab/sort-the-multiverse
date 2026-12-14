import { HelpCommon } from '../../shared/HelpCommon';

/** Calendar: say it, see it. */
export function CalendarHelp() {
  return (
    <main className="page help" style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Calendar guide</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Say what is coming up once, then look at it whenever you want.</p>

      <h2>Adding</h2>
      <ul>
        <li><strong>Tap the big microphone</strong> at the bottom and say it the way you would tell someone: “I have a haircut next Thursday at 10 am”, “dinner with Marie Saturday at 7:30”, “work meeting tomorrow from 2 to 4”, “ski trip from January 9 to 11”. It is saved as soon as you stop talking.</li>
        <li><strong>On the iPhone home-screen app</strong> the app can't use the microphone itself, so the big button opens the keyboard on a text box: tap the 🎤 key on the keyboard, speak, then <em>Add</em> or the keyboard's Done. Elsewhere, if the app's microphone turns out not to work, it switches to the same box by itself; the ↻ button beside the microphone tries it again.</li>
        <li><strong>Rather type?</strong> The keyboard button beside the microphone opens the same box.</li>
        <li><strong>Several at once:</strong> “dentist Thursday at 3 and dinner Saturday at 7” adds two events.</li>
        <li><strong>What it understands:</strong> today, tonight, tomorrow, weekdays (“Thursday” is the next one coming; “next Thursday” too), dates (“December 12”, “the 15th”), times with or without am/pm (1 to 7 without am/pm mean afternoon or evening), “noon”, ranges (“from 2 to 4”, “January 9 to 11”). Without a time, the event is all day.</li>
        <li><strong>The title</strong> is what is left once the date words and filler (“I have a”, “add”, “to my calendar”) are taken out.</li>
        <li><strong>Check it:</strong> what was added shows in green in the microphone panel, with the day it understood, and appears on its day. <em>Undo</em> takes it back, <em>OK</em> puts it away; tap it to fix anything.</li>
        <li><strong>For one day:</strong> tap the day, then its own microphone: anything you say without a day (“dentist at 3”) goes on that day.</li>
        <li><strong>No reminders.</strong> An app installed from the web can't ping you at a set time without a server, so the calendar is for looking at.</li>
      </ul>

      <h2>Looking</h2>
      <ul>
        <li><strong>One month at a time:</strong> the month fills the screen above the microphone panel, each day showing its events (+n for more; lighter ones are all day; an event over several days shows on each). Swipe up (or scroll down) for the next month, swipe down (or scroll up) for the one before; <em>Today</em> brings you back to this month.</li>
        <li><strong>Tap a day</strong> to see its events with their times.</li>
        <li><strong>Tap an event</strong> to change its title, day, time, end, add a note, or delete it. It also shows the sentence you said.</li>
      </ul>
      <HelpCommon />
    </main>
  );
}
