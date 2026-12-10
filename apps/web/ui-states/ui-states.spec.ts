import { expect, Page, Route, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * TEST-69 / AC-69 evidence capture (manual test, D-33): for every screen, force the loading,
 * empty and error states by intercepting the screen's data request, then save a screenshot and
 * the text shown for that state. The checklist (TEST-69-checklist.md) is filled in by a person
 * from this output; this file asserts nothing about the wording on purpose.
 *
 * Not part of `npm run test:e2e` (different testDir). Run with the local API + web app up:
 *   npx playwright test -c playwright.ui-states.config.ts
 * Accounts: seed users customer2 (customer screens) and teller1 (operator screens).
 */
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'demo_password_1234';
const OUT = join(__dirname, '..', '..', '..', 'docs', 'sprints', 'sprint-3', 'evidence', 'TEST-69');
mkdirSync(OUT, { recursive: true });

type State = 'loading' | 'empty' | 'error' | 'error-server';
const results: Record<string, Record<string, string>> = {};

const SERVER_ERROR = { status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'forced by TEST-69' } }) };
const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

async function login(page: Page, username: string) {
  const res = await page.request.post('/api/auth/login', { data: { username, password: PASSWORD } });
  expect(res.status()).toBe(200);
}

/** Holds matching requests until `release()` so the screen stays in its loading state. */
async function hold(page: Page, pattern: RegExp) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(pattern, async (route: Route) => {
    await gate;
    await route.continue().catch(() => undefined);
  });
  return () => release();
}

async function record(page: Page, screen: string, state: State) {
  await page.waitForTimeout(400);
  const file = `${screen.replace(/\//g, '_').replace(/^_/, '')}-${state}.png`;
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  const text = (await page.locator('main').first().innerText().catch(() => page.locator('body').innerText())).trim();
  (results[screen] ??= {})[state] = `${file}\n${text}`;
}

test.afterAll(() => {
  writeFileSync(join(OUT, 'captured-text.json'), JSON.stringify(results, null, 2) + '\n');
});

// ---------- /login ----------
test('/login loading (sign-in in progress)', async ({ page }) => {
  await page.goto('/login');
  const release = await hold(page, /\/api\/auth\/login$/);
  await page.getByLabel('Username').fill('customer2');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: /Sign in/ }).click();
  await record(page, '/login', 'loading');
  release();
});

test('/login error (wrong password)', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill('customer2');
  await page.getByLabel('Password').fill('wrong-password-for-test-69');
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page.getByTestId('login-error')).toBeVisible();
  await record(page, '/login', 'error');
});

test('/login error (server down)', async ({ page }) => {
  await page.goto('/login');
  await page.route(/\/api\/auth\/login$/, (r) => r.fulfill(SERVER_ERROR));
  await page.getByLabel('Username').fill('customer2');
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page.getByTestId('login-error')).toBeVisible();
  await record(page, '/login', 'error-server');
});

// ---------- customer screens ----------
const customerScreens: Array<{ path: string; data: RegExp; empty: unknown }> = [
  { path: '/queues', data: /\/api\/queues$/, empty: [] },
  { path: '/my-ticket', data: /\/api\/me\/entries$/, empty: [] },
];

for (const s of customerScreens) {
  test(`${s.path} loading`, async ({ page }) => {
    await login(page, 'customer2');
    const release = await hold(page, s.data);
    await page.goto(s.path, { waitUntil: 'domcontentloaded' });
    await record(page, s.path, 'loading');
    release();
  });
  test(`${s.path} empty`, async ({ page }) => {
    await login(page, 'customer2');
    await page.route(s.data, (r) => r.fulfill(json(s.empty)));
    await page.goto(s.path);
    await record(page, s.path, 'empty');
  });
  test(`${s.path} error`, async ({ page }) => {
    await login(page, 'customer2');
    await page.route(s.data, (r) => r.fulfill(SERVER_ERROR));
    await page.goto(s.path);
    await record(page, s.path, 'error');
  });
}

// ---------- /operator ----------
test('/operator loading', async ({ page }) => {
  await login(page, 'teller1');
  const release = await hold(page, /\/api\/operator\/queues$/);
  await page.goto('/operator', { waitUntil: 'domcontentloaded' });
  await record(page, '/operator', 'loading');
  release();
});
test('/operator empty (no assigned queues, no current entry)', async ({ page }) => {
  await login(page, 'teller1');
  await page.route(/\/api\/operator\/queues$/, (r) => r.fulfill(json([])));
  await page.route(/\/api\/operator\/current-entry$/, (r) => r.fulfill(json({ entry: null })));
  await page.goto('/operator');
  await record(page, '/operator', 'empty');
});
test('/operator error', async ({ page }) => {
  await login(page, 'teller1');
  await page.route(/\/api\/operator\/queues$/, (r) => r.fulfill(SERVER_ERROR));
  await page.goto('/operator');
  await record(page, '/operator', 'error');
});

// ---------- /operator/summary ----------
const SUMMARY = /\/api\/queues\/[^/]+\/summary\?/;
test('/operator/summary loading', async ({ page }) => {
  await login(page, 'teller1');
  const release = await hold(page, SUMMARY);
  await page.goto('/operator/summary', { waitUntil: 'domcontentloaded' });
  await record(page, '/operator/summary', 'loading');
  release();
});
test('/operator/summary empty (no tickets in range)', async ({ page }) => {
  await login(page, 'teller1');
  await page.route(SUMMARY, (r) =>
    r.fulfill(json({ queueCode: 'D', from: '2026-12-10', to: '2026-12-10', servedCount: 0, averageWaitSeconds: null, averageServiceSeconds: null, noShowCount: 0, cancelCount: 0 })),
  );
  await page.goto('/operator/summary');
  await record(page, '/operator/summary', 'empty');
});
test('/operator/summary error', async ({ page }) => {
  await login(page, 'teller1');
  await page.route(SUMMARY, (r) => r.fulfill(SERVER_ERROR));
  await page.goto('/operator/summary');
  await record(page, '/operator/summary', 'error');
});

// ---------- /board (public) ----------
const BOARD = /\/api\/public\/board$/;
test('/board loading', async ({ page }) => {
  const release = await hold(page, BOARD);
  await page.goto('/board', { waitUntil: 'domcontentloaded' });
  await record(page, '/board', 'loading');
  release();
});
test('/board empty', async ({ page }) => {
  await page.route(BOARD, (r) => r.fulfill(json({ generatedAt: new Date().toISOString(), queues: [] })));
  await page.goto('/board');
  await record(page, '/board', 'empty');
});
test('/board error', async ({ page }) => {
  await page.route(BOARD, (r) => r.fulfill(SERVER_ERROR));
  await page.goto('/board');
  await record(page, '/board', 'error');
});
