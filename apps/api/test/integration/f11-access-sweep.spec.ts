import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ManualClock } from '../../src/common/clock';
import { createTestApp, DEFAULT_TEST_TIME } from '../helpers/test-app';
import { getTestDataSource } from '../helpers/test-db';
import { Fixture } from '../helpers/fixture';

/**
 * F-11 Hardening - TEST-66 / AC-66: access sweep over every endpoint of Sprints 1 to 3.
 * Contract: docs/sprints/sprint-3/README.md section 3; team spec 4.1 (18-row table).
 *
 * Actors (fixture names in brackets):
 *   anon = no cookie; C1 = owner customer (c1); C2 = other customer (c2);
 *   T1 = teller1, assigned to D and the operator who called the entry;
 *   T2 = teller2, assigned to D but not the caller; LX = loanofficer1, assigned to L only.
 *
 * Every test starts from a fresh fixture, so a request that ends a session (logout) or changes
 * a row cannot leak into the next case. A denied request must also leave C1's entry unchanged.
 */
type Actor = 'anon' | 'C1' | 'C2' | 'T1' | 'T2' | 'LX';
type EntrySetup = 'none' | 'waiting' | 'called' | 'serving';

interface Expected {
  status: number;
  /** Error code for a non-2xx answer; the body must then be exactly `{ error }`. */
  code?: string;
}

interface Row {
  n: number;
  method: 'get' | 'post' | 'patch';
  /** `:id` is replaced with the id of C1's entry on queue D. */
  path: string;
  body?: Record<string, unknown>;
  entry: EntrySetup;
  expect: Partial<Record<Actor, Expected>>;
}

const LOGIN: Record<Exclude<Actor, 'anon'>, string> = {
  C1: 'c1',
  C2: 'c2',
  T1: 'teller1',
  T2: 'teller2',
  LX: 'loanofficer1',
};

const ok = (status: number): Expected => ({ status });
const ANON: Expected = { status: 401, code: 'UNAUTHENTICATED' };
const FORBIDDEN: Expected = { status: 403, code: 'FORBIDDEN' };
const NOT_FOUND: Expected = { status: 404, code: 'NOT_FOUND' };
/** Another operator called the entry (F-03 contract BR-07 / D-14). */
const NOT_OWNER: Expected = { status: 403, code: 'NOT_ENTRY_OWNER' };

const SUMMARY = '/api/queues/D/summary?from=2026-12-01&to=2026-12-01';

export const ACCESS_TABLE: Row[] = [
  // F-01 Auth
  {
    n: 1,
    method: 'post',
    path: '/api/auth/logout',
    entry: 'none',
    expect: { anon: ANON, C1: ok(204), T1: ok(204) },
  },
  {
    n: 2,
    method: 'get',
    path: '/api/auth/me',
    entry: 'none',
    expect: { anon: ANON, C1: ok(200), T1: ok(200) },
  },
  // F-02 Join queue and my ticket
  {
    n: 3,
    method: 'get',
    path: '/api/queues',
    entry: 'none',
    expect: { anon: ANON, C1: ok(200), T1: ok(200) },
  },
  {
    n: 4,
    method: 'post',
    path: '/api/queues/D/entries',
    body: {},
    entry: 'none',
    expect: { anon: ANON, C1: ok(201), T1: FORBIDDEN },
  },
  {
    n: 5,
    method: 'get',
    path: '/api/me/entries',
    entry: 'waiting',
    expect: { anon: ANON, C1: ok(200), T1: FORBIDDEN },
  },
  {
    n: 6,
    method: 'get',
    path: '/api/entries/:id',
    entry: 'waiting',
    expect: { anon: ANON, C1: ok(200), C2: NOT_FOUND, T1: FORBIDDEN },
  },
  // F-03 Operator service desk
  {
    n: 7,
    method: 'get',
    path: '/api/operator/queues',
    entry: 'none',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200) },
  },
  {
    n: 8,
    method: 'get',
    path: '/api/operator/current-entry',
    entry: 'called',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200) },
  },
  {
    n: 9,
    method: 'post',
    path: '/api/queues/D/call-next',
    entry: 'waiting',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), LX: FORBIDDEN },
  },
  {
    n: 10,
    method: 'post',
    path: '/api/entries/:id/start',
    entry: 'called',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), T2: NOT_OWNER, LX: FORBIDDEN },
  },
  {
    n: 11,
    method: 'post',
    path: '/api/entries/:id/complete',
    entry: 'serving',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), T2: NOT_OWNER, LX: FORBIDDEN },
  },
  // F-04 Customer cancel
  {
    n: 12,
    method: 'post',
    path: '/api/entries/:id/cancel',
    entry: 'waiting',
    expect: { anon: ANON, C1: ok(200), C2: NOT_FOUND, T1: FORBIDDEN },
  },
  // F-05 No-show (T1 is allowed, but the grace period has not passed yet)
  {
    n: 13,
    method: 'post',
    path: '/api/entries/:id/no-show',
    entry: 'called',
    expect: {
      anon: ANON,
      C1: FORBIDDEN,
      T1: { status: 409, code: 'NO_SHOW_TOO_EARLY' },
      T2: NOT_OWNER,
      LX: FORBIDDEN,
    },
  },
  // F-07 Counters
  {
    n: 14,
    method: 'get',
    path: '/api/queues/D/counters',
    entry: 'none',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), LX: FORBIDDEN },
  },
  // F-08 Open/close and end-of-day
  {
    n: 15,
    method: 'patch',
    path: '/api/queues/D',
    body: { isOpen: true },
    entry: 'none',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), LX: FORBIDDEN },
  },
  {
    n: 16,
    method: 'post',
    path: '/api/queues/D/end-day',
    entry: 'waiting',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), LX: FORBIDDEN },
  },
  // F-10 Service summary (valid query, so the assigned operator gets 200 and not 400)
  {
    n: 17,
    method: 'get',
    path: SUMMARY,
    entry: 'none',
    expect: { anon: ANON, C1: FORBIDDEN, T1: ok(200), LX: FORBIDDEN },
  },
  // F-06 Public board
  { n: 18, method: 'get', path: '/api/public/board', entry: 'none', expect: { anon: ok(200) } },
];

const CASES = ACCESS_TABLE.flatMap((row) =>
  (Object.entries(row.expect) as [Actor, Expected][]).map(
    ([actor, exp]) =>
      [row.n, row.method.toUpperCase(), row.path, actor, exp.status, row, exp] as const,
  ),
);

describe('F-11 Access sweep (integration)', () => {
  let app: INestApplication;
  let clock: ManualClock;
  let db: DataSource;
  let fx: Fixture;

  beforeAll(async () => {
    db = await getTestDataSource();
    ({ app, clock } = await createTestApp());
    fx = new Fixture(db, () => app.getHttpServer());
  });

  beforeEach(async () => {
    clock.setTime(DEFAULT_TEST_TIME);
    await fx.reset();
  });

  afterAll(async () => {
    await app.close();
    await db.destroy();
  });

  async function setupEntry(kind: EntrySetup): Promise<string | undefined> {
    if (kind === 'none') return undefined;
    if (kind === 'waiting') return fx.insertEntry('D', 1, 'c1');
    return fx.insertEntry('D', 1, 'c1', {
      status: kind === 'called' ? 'CALLED' : 'SERVING',
      operator: 'teller1',
    });
  }

  it('TEST-66 / AC-66: the table covers every protected endpoint plus the public board', () => {
    const paths = ACCESS_TABLE.map((r) => `${r.method} ${r.path.split('?')[0]}`);
    expect(new Set(paths).size).toBe(ACCESS_TABLE.length);
    expect(ACCESS_TABLE.map((r) => r.n)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    // every row checks the anonymous caller
    expect(ACCESS_TABLE.every((r) => r.expect.anon)).toBe(true);
  });

  it.each(CASES)(
    'TEST-66 / AC-66: row %i %s %s as %s returns %i',
    async (_n, _m, _p, actor, _s, row, exp) => {
      const id = await setupEntry(row.entry);
      const before = id ? await fx.row(id) : undefined;
      const sid = actor === 'anon' ? null : await fx.login(LOGIN[actor]);
      const path = row.path.replace(':id', id ?? '');

      let req = fx[row.method](sid, path);
      if (row.body) req = req.set('Content-Type', 'application/json').send(row.body);
      const res = await req;

      expect({ status: res.status, code: res.body?.error?.code }).toEqual({
        status: exp.status,
        code: exp.code,
      });
      if (exp.status >= 400) {
        expect(Object.keys(res.body)).toEqual(['error']);
        // a rejected request never changes C1's entry
        if (id) expect(await fx.row(id)).toEqual(before);
      }
    },
  );
});
