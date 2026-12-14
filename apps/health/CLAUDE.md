# Health app

Train (workouts picked from a list, strength 5 × 5 and hypertrophy 3 × 8–10 progression, plate picker, exercise sheets), Run (GPS runs toward a goal time), Meals (weekly ideas, recipes, grocery list), Routine (daily steps, food log), Progress (runs and lifts). Routes `#/health/…` (`routes.tsx`); guide in `Help.tsx`. Collections: `exercises`, `templates`, `workouts`, `runs`, `runsettings`, `healthsettings`, `routine`, `food`, `mealweeks`, `mealprefs` (caches `cache:run`, `cache:exercisedb`); listed in `shared/app.ts`.

- Workouts: `Train.tsx`, `plan.ts` (`nextFor` = the progression rules), `data.ts` (types, seeding and one-time plan changes via `HealthSettings.planV`: 2 added Full body and Mid-week, 3 removed the old 4-day split's workouts at the owner's request). Lifting is in lb (gym plates are pounds); runs and recipes are metric.
- The owner's week (a reminder only, never enforced): Mon full body, Tue interval run, Wed mid-week, Thu 30-min run, Fri full body, weekend off.
- History and decisions: the root `CLAUDE.md` sections "Health specifics", "Train overhaul", "Start over", "Run depth", "Progress tab and runs", "Meals" and every meal section after it, "Metric units", "Plate picker", "Workout plan rebuilt".
- Planned (owner, December 2026): a weekday daily-routine checklist with reminders, a meal log, an interval run with beep cues.
