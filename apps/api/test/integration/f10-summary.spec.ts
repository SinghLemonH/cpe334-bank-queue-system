import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { ManualClock } from '../../src/common/clock';
import { EntryStatus } from '../../src/domain/queue-entry';
import { PasswordHasher } from '../../src/infrastructure/password-hasher';
import { createTestApp, DEFAULT_TEST_TIME, sidFrom } from '../helpers/test-app';
import { clearDatabase, getTestDataSource } from '../helpers/test-db';

/**
 * F-10 Service summary - API/integration tests TEST-61..TEST-64.
 * Contract: docs/sprints/sprint-3/README.md (section 2), docs/sprints/sprint-3/sts.md (2.2).
 * TEST-61 and TEST-63 are part of the TDD red commit (before the implementation).
 */
const PASSWORD = 'test_password_123';

describe('F-10 Service summary (integration)', () => {
  let app: INestApplication;
  let clock: ManualClock;
  let db: DataSource;
  let passwordHash: string;
  const users: Record<string, string> = {};

  beforeAll(async () => {
    db = await getTestDataSource();
    passwordHash = await PasswordHasher.hash(PASSWORD);
    ({ app, clock } = await createTestApp());
  });

  beforeEach(async () => {
    clock.setTime(DEFAULT_TEST_TIME);
    await clearDatabase(db);

    users.customer1 = await insertUser('customer1', 'CUSTOMER', '1948-03-15');
    users.customer2 = await insertUser('customer2', 'CUSTOMER', '1995-07-02');
    users.teller1 = await insertUser('teller1', 'OPERATOR', null);
    users.loanofficer1 = await insertUser('loanofficer1', 'OPERATOR', null);

    await db.query(
      `INSERT INTO queues (code, name, is_open) VALUES
         ('D', 'Deposit & Withdrawal', true),
         ('L', 'Loans', true)`,
    );
    await db.query(
      `
      INSERT INTO operator_queue_assignment (operator_id, queue_id)
      SELECT u.id, q.id
      FROM users u
      JOIN queues q ON (u.username = 'teller1' AND q.code = 'D')
                    OR (u.username = 'loanofficer1' AND q.code = 'L')
      `,
    );
  });

  afterAll(async () => {
    await app.close();
    await db.destroy();
  });

  const server = () => app.getHttpServer();

  async function insertUser(
    username: string,
    role: 'CUSTOMER' | 'OPERATOR',
    dateOfBirth: string | null,
  ): Promise<string> {
    const rows = await db.query(
      `INSERT INTO users (username, password_hash, display_name, role, date_of_birth)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [username, passwordHash, username, role, dateOfBirth],
    );
    return rows[0].id as string;
  }

  async function login(username: string): Promise<string> {
    const res = await request(server()).post('/api/auth/login').send({ username, password: PASSWORD }).expect(200);
    const sid = sidFrom(res.headers['set-cookie']);
    expect(sid).toBeDefined();
    return sid as string;
  }

  async function insertEntry(opts: {
    queueCode: string;
    queueDate: string;
    seq: number;
    status: EntryStatus;
    waitSeconds?: number;
    serviceSeconds?: number;
  }): Promise<void> {
    const baseMs = new Date(`${opts.queueDate}T02:00:00.000Z`).getTime() + opts.seq * 1000;
    const joinedAt = new Date(baseMs);
    const calledAt = opts.waitSeconds !== undefined ? new Date(baseMs + opts.waitSeconds * 1000) : null;
    const startedAt =
      opts.status === 'COMPLETED' && calledAt ? new Date(calledAt.getTime() + 10_000) : null;
    const endedAt =
      opts.status === 'COMPLETED' && startedAt && opts.serviceSeconds !== undefined
        ? new Date(startedAt.getTime() + opts.serviceSeconds * 1000)
        : opts.status === 'NO_SHOW' && calledAt
          ? new Date(calledAt.getTime() + 120_000)
          : opts.status === 'CANCELLED' || opts.status === 'EXPIRED'
            ? new Date(baseMs + 30_000)
            : null;
    const operatorId =
      opts.status === 'COMPLETED' || opts.status === 'NO_SHOW'
        ? opts.queueCode === 'D'
          ? users.teller1
          : users.loanofficer1
        : null;
    const displayNumber = `${opts.queueCode}${String(opts.seq).padStart(3, '0')}`;

    await db.query(
      `
      INSERT INTO queue_entries
        (queue_id, queue_date, seq, display_number, customer_id, lane, status, operator_id,
         joined_at, called_at, started_at, ended_at)
      SELECT q.id, $2, $3, $4, $5, 'REGULAR', $6, $7, $8, $9, $10, $11
      FROM queues q WHERE q.code = $1
      `,
      [
        opts.queueCode,
        opts.queueDate,
        opts.seq,
        displayNumber,
        users.customer2,
        opts.status,
        operatorId,
        joinedAt,
        calledAt,
        startedAt,
        endedAt,
      ],
    );
  }

  it('TEST-61 (AC-61, FR-11) [TDD]: returns exact counts and rounded averages over inclusive date range for the queue', async () => {
    // Queue D, 2026-12-01..2026-12-02:
    // 3 COMPLETED (waits 60/120/180 s, service 30/60/90 s), 1 NO_SHOW (wait 240 s), 2 CANCELLED, 1 EXPIRED
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-01', seq: 1, status: 'COMPLETED', waitSeconds: 60, serviceSeconds: 30 });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-01', seq: 2, status: 'COMPLETED', waitSeconds: 120, serviceSeconds: 60 });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-02', seq: 1, status: 'COMPLETED', waitSeconds: 180, serviceSeconds: 90 });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-02', seq: 2, status: 'NO_SHOW', waitSeconds: 240 });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-01', seq: 3, status: 'CANCELLED' });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-02', seq: 3, status: 'CANCELLED' });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-02', seq: 4, status: 'EXPIRED' });

    // Excluded rows: different queue (L) and outside date range (2026-12-03)
    await insertEntry({ queueCode: 'L', queueDate: '2026-12-01', seq: 1, status: 'COMPLETED', waitSeconds: 500, serviceSeconds: 500 });
    await insertEntry({ queueCode: 'D', queueDate: '2026-12-03', seq: 1, status: 'COMPLETED', waitSeconds: 500, serviceSeconds: 500 });

    const tellerSid = await login('teller1');
    const res = await request(server())
      .get('/api/queues/D/summary?from=2026-12-01&to=2026-12-02')
      .set('Cookie', `sid=${tellerSid}`)
      .expect(200);

    expect(Object.keys(res.body).sort()).toEqual([
      'averageServiceSeconds',
      'averageWaitSeconds',
      'cancelCount',
      'from',
      'noShowCount',
      'queueCode',
      'servedCount',
      'to',
    ]);
    expect(res.body).toEqual({
      queueCode: 'D',
      from: '2026-12-01',
      to: '2026-12-02',
      servedCount: 3,
      averageWaitSeconds: 150,
      averageServiceSeconds: 60,
      noShowCount: 1,
      cancelCount: 2,
    });
    expect(typeof res.body.averageWaitSeconds).toBe('number');
    expect(typeof res.body.averageServiceSeconds).toBe('number');
  });

  it('TEST-63 (AC-63, FR-11) [TDD]: validates query dates, order, 31-day span, and rejection check order', async () => {
    const tellerSid = await login('teller1');
    const loanSid = await login('loanofficer1');
    const customerSid = await login('customer1');

    const badQueries = [
      'to=2026-12-01', // missing from
      'from=2026-12-01', // missing to
      'from=2026-13-01&to=2026-13-01', // invalid month
      'from=2026-02-30&to=2026-03-01', // non-existent calendar date
      'from=2026-12-05&to=2026-12-01', // from > to
      'from=2026-12-01&to=2027-01-01', // 32-day inclusive span
    ];

    for (const qs of badQueries) {
      const res = await request(server())
        .get(`/api/queues/D/summary?${qs}`)
        .set('Cookie', `sid=${tellerSid}`)
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_FAILED');
    }

    // 31-day inclusive span (2026-12-01..2026-12-31) is allowed
    await request(server())
      .get('/api/queues/D/summary?from=2026-12-01&to=2026-12-31')
      .set('Cookie', `sid=${tellerSid}`)
      .expect(200);

    // Check order: 400 query validation BEFORE 403 not-assigned and 404 unknown queue
    const unassignedBad = await request(server())
      .get('/api/queues/D/summary?from=2026-12-05&to=2026-12-01')
      .set('Cookie', `sid=${loanSid}`)
      .expect(400);
    expect(unassignedBad.body.error.code).toBe('VALIDATION_FAILED');

    const unknownQueueBad = await request(server())
      .get('/api/queues/Z/summary?from=2026-02-30&to=2026-03-01')
      .set('Cookie', `sid=${tellerSid}`)
      .expect(400);
    expect(unknownQueueBad.body.error.code).toBe('VALIDATION_FAILED');

    // Check order: 403 wrong role BEFORE 400 query validation
    const customerBad = await request(server())
      .get('/api/queues/D/summary?from=2026-12-05&to=2026-12-01')
      .set('Cookie', `sid=${customerSid}`)
      .expect(403);
    expect(customerBad.body.error.code).toBe('FORBIDDEN');
  });

  it('TEST-62 (AC-62, FR-11): returns zero counts and null averages when no entries exist in range', async () => {
    const tellerSid = await login('teller1');
    const res = await request(server())
      .get('/api/queues/D/summary?from=2026-12-10&to=2026-12-12')
      .set('Cookie', `sid=${tellerSid}`)
      .expect(200);

    expect(res.body).toEqual({
      queueCode: 'D',
      from: '2026-12-10',
      to: '2026-12-12',
      servedCount: 0,
      averageWaitSeconds: null,
      averageServiceSeconds: null,
      noShowCount: 0,
      cancelCount: 0,
    });
  });

  it('TEST-64 (AC-64, FR-11): enforces 401 unauthenticated, 403 customer/unassigned operator, and 404 unknown queue', async () => {
    const tellerSid = await login('teller1');
    const loanSid = await login('loanofficer1');
    const customerSid = await login('customer1');
    const validQs = 'from=2026-12-01&to=2026-12-01';

    // No session -> 401
    const unauth = await request(server()).get(`/api/queues/D/summary?${validQs}`).expect(401);
    expect(unauth.body.error.code).toBe('UNAUTHENTICATED');

    // Customer -> 403
    const cust = await request(server())
      .get(`/api/queues/D/summary?${validQs}`)
      .set('Cookie', `sid=${customerSid}`)
      .expect(403);
    expect(cust.body.error.code).toBe('FORBIDDEN');

    // Unassigned operator (loanofficer1 on D) -> 403
    const unassigned = await request(server())
      .get(`/api/queues/D/summary?${validQs}`)
      .set('Cookie', `sid=${loanSid}`)
      .expect(403);
    expect(unassigned.body.error.code).toBe('FORBIDDEN');

    // Unknown queue Z as teller1 -> 404
    const unknown = await request(server())
      .get(`/api/queues/Z/summary?${validQs}`)
      .set('Cookie', `sid=${tellerSid}`)
      .expect(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
  });
});
