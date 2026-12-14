# Organization app

The calendar (say an event once, see it whenever: `calendar/Calendar.tsx`, `calendar/parse.ts`, `calendar/data.ts`), and later a task list. Routes `#/calendar/…` (`routes.tsx`); guide in `Help.tsx`. One page for now, so the bar has no tabs (owner rule: no lone tab); the task list will add tabs. Collections: `calevents`; listed in `shared/app.ts` (add the task list's collections there).

History and decisions: the root `CLAUDE.md` section "Calendar section". The hub's "Coming up" list (week's events with games, sets and game releases) lived on the hub home and does not exist in this app.
- Planned (owner, December 2026): a task list split into categories (chores, objectives, personal challenges), alongside the calendar.
