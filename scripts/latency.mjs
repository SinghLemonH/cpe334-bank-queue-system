#!/usr/bin/env node
/**
 * TEST-67 / AC-67 (NFR-06): p95 of POST /api/queues/D/entries over 50 sequential joins.
 *
 * Steps: log in loadtest01..loadtest50 (not timed) -> 50 sequential joins, one per user, timed with
 * performance.now() -> cancel all 50 entries (not timed) so the script can run again the same day.
 * Stops on the first non-2xx answer and prints it; it never retries, so no timing is ever a retry.
 *
 * Usage (API running directly on port 3001, users from `npm run db:seed:latency`):
 *   LATENCY_PASSWORD=... node scripts/latency.mjs [--out docs/sprints/sprint-3/evidence/TEST-67-latency.txt]
 * Env: LATENCY_PASSWORD (required), GIT_SHA (optional, else `git rev-parse HEAD`), LATENCY_API_URL (default http://localhost:3001), LATENCY_QUEUE (default D).
 * LOCAL ONLY: the API URL must be on this machine.
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

const COUNT = 50;
const TARGET_MS = 500;
const API = (process.env.LATENCY_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
const QUEUE = process.env.LATENCY_QUEUE ?? 'D';
const PASSWORD = process.env.LATENCY_PASSWORD;
const outIndex = process.argv.indexOf('--out');
const OUT = outIndex > 0 ? process.argv[outIndex + 1] : undefined;

function fail(message) {
  console.error(`latency: ${message}`);
  process.exit(1);
}

if (!PASSWORD) fail('LATENCY_PASSWORD is required (see .env.example)');
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(API).hostname)) {
  fail(`local only: ${API} is not on this machine`);
}

const username = (i) => `loadtest${String(i).padStart(2, '0')}`;

async function call(method, path, sid, body) {
  const headers = {};
  if (sid) headers.Cookie = `sid=${sid}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return fetch(`${API}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

async function stopOn(res, step) {
  if (res.ok) return;
  const text = await res.text().catch(() => '');
  fail(`${step} returned ${res.status} ${text.slice(0, 300)} - stopped, nothing retried`);
}

function sidOf(res) {
  const cookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const line = cookies.find((c) => c.startsWith('sid='));
  return line ? decodeURIComponent(line.split(';')[0].slice(4)) : undefined;
}

function tryRun(cmd) {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

// 1. Log in all users (not timed)
const sessions = [];
for (let i = 1; i <= COUNT; i++) {
  const res = await call('POST', '/api/auth/login', null, { username: username(i), password: PASSWORD });
  await stopOn(res, `login ${username(i)}`);
  const sid = sidOf(res);
  if (!sid) fail(`login ${username(i)} returned no session cookie`);
  sessions.push(sid);
}

// 2. Timed joins, strictly sequential
const durations = [];
const entryIds = [];
for (let i = 0; i < COUNT; i++) {
  const t0 = performance.now();
  const res = await call('POST', `/api/queues/${QUEUE}/entries`, sessions[i], {});
  const t1 = performance.now();
  if (!res.ok) {
    console.error(`(${entryIds.length} entries were created before the failure; cancel them or reset the DB)`);
    await stopOn(res, `join ${username(i + 1)}`);
  }
  const body = await res.json();
  durations.push(t1 - t0);
  entryIds.push(body.id);
}

// 3. Cancel all entries (not timed) so the script can run again today
for (let i = 0; i < COUNT; i++) {
  const res = await call('POST', `/api/entries/${entryIds[i]}/cancel`, sessions[i]);
  await stopOn(res, `cancel ${username(i + 1)}`);
}
for (const sid of sessions) await call('POST', '/api/auth/logout', sid);

// 4. Report (nearest-rank percentiles)
const sorted = [...durations].sort((a, b) => a - b);
const rank = (p) => sorted[Math.ceil(p * sorted.length) - 1];
const ms = (v) => `${v.toFixed(1)} ms`;
const p95 = rank(0.95);
const pgVersion = tryRun('docker exec queue_postgres postgres -V');
const lines = [
  'TEST-67 / AC-67 (NFR-06) join latency',
  `Date:          ${new Date().toISOString()}`,
  `Commit:        ${process.env.GIT_SHA || tryRun('git rev-parse HEAD')}`,
  `Node:          ${process.version}`,
  `Postgres:      ${pgVersion}`,
  `Endpoint:      POST ${API}/api/queues/${QUEUE}/entries (API directly, not through the Next.js proxy)`,
  `Method:        ${COUNT} sequential joins, one per user (loadtest01..loadtest${COUNT}); login and cancel not timed`,
  `count:         ${sorted.length}`,
  `min:           ${ms(sorted[0])}`,
  `p50:           ${ms(rank(0.5))}`,
  `p95:           ${ms(p95)}   (nearest rank: sorted index ceil(0.95 x ${COUNT}) - 1 = ${Math.ceil(0.95 * COUNT) - 1})`,
  `max:           ${ms(sorted[sorted.length - 1])}`,
  `Target:        p95 < ${TARGET_MS} ms`,
  `Result:        ${p95 < TARGET_MS ? 'PASS' : 'FAIL'}`,
  `All samples (ms, in call order): ${durations.map((d) => d.toFixed(1)).join(', ')}`,
];
const report = lines.join('\n') + '\n';
process.stdout.write(report);
if (OUT) writeFileSync(OUT, report);
process.exit(p95 < TARGET_MS ? 0 : 2);
