import { Navigate, Route } from 'react-router-dom';
import { CalendarPage } from './calendar/Calendar';
import { CalendarHelp } from './Help';

/** One page for now, so no tabs (owner rule: a lone tab is pointless). The task list will add a second. */
export const ORGANIZATION_TABS: [string, string][] = [];
export const ORGANIZATION_HOME = '/calendar';
export const ORGANIZATION_HELP = '/calendar/help';

export function organizationRoutes() {
  return (
    <>
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="/calendar/month" element={<Navigate to="/calendar" replace />} />
      <Route path="/calendar/help" element={<CalendarHelp />} />
    </>
  );
}
