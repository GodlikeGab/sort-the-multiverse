import { Route } from 'react-router-dom';
import { HealthHelp } from './Help';
import { HealthMeals, MealRecipe } from './Meals';
import { HealthRoutine } from './Routine';
import { HealthRun } from './Run';
import { HealthProgress, HealthTrain, PlanEditor, WorkoutPage } from './Train';

export const HEALTH_TABS: [string, string][] = [['/health', 'Train'], ['/health/run', 'Run'], ['/health/meals', 'Meals'], ['/health/routine', 'Routine'], ['/health/progress', 'Progress']];
export const HEALTH_HOME = '/health';
export const HEALTH_HELP = '/health/help';

export function healthRoutes() {
  return (
    <>
      <Route path="/health" element={<HealthTrain />} />
      <Route path="/health/workout/:id" element={<WorkoutPage />} />
      <Route path="/health/plan/:id" element={<PlanEditor />} />
      <Route path="/health/run" element={<HealthRun />} />
      <Route path="/health/meals" element={<HealthMeals />} />
      <Route path="/health/recipe/:id" element={<MealRecipe />} />
      <Route path="/health/routine" element={<HealthRoutine />} />
      <Route path="/health/progress" element={<HealthProgress />} />
      <Route path="/health/help" element={<HealthHelp />} />
    </>
  );
}
