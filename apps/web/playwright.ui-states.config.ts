import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/**
 * TEST-69 / AC-69 evidence capture only (manual test, D-33). Not part of `npm run test:e2e` or CI.
 * Run: npx playwright test -c playwright.ui-states.config.ts
 * Writes screenshots + captured text to docs/sprints/sprint-3/evidence/TEST-69/.
 */
export default defineConfig({
  ...base,
  testDir: './ui-states',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
