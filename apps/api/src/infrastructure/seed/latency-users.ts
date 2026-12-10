import * as dotenv from 'dotenv';
dotenv.config();

import { AppDataSource } from '../data-source';
import { PasswordHasher } from '../password-hasher';

/**
 * TEST-67 / AC-67 (NFR-06) helper: creates customers loadtest01..loadtest50 for scripts/latency.mjs.
 * LOCAL ONLY. Never called by the main seed or by the deploy job; it refuses to run against a
 * database that is not on this machine or when NODE_ENV=production.
 */
export const LATENCY_USER_COUNT = 50;

export function latencyUsername(i: number): string {
  return `loadtest${String(i).padStart(2, '0')}`;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export async function seedLatencyUsers(): Promise<number> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed:latency is local only and refuses to run with NODE_ENV=production');
  }
  const host = process.env.DATABASE_HOST ?? 'localhost';
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`seed:latency is local only; DATABASE_HOST=${host} is not a local database`);
  }
  const password = process.env.LATENCY_PASSWORD;
  if (!password) {
    throw new Error('LATENCY_PASSWORD environment variable is required (see .env.example)');
  }

  const dataSource = AppDataSource.isInitialized ? AppDataSource : await AppDataSource.initialize();
  const passwordHash = await PasswordHasher.hash(password);
  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();
  try {
    for (let i = 1; i <= LATENCY_USER_COUNT; i++) {
      const username = latencyUsername(i);
      await queryRunner.query(
        `INSERT INTO users (username, password_hash, display_name, role, date_of_birth)
         VALUES ($1, $2, $3, 'CUSTOMER', '1990-01-01')
         ON CONFLICT (username) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, display_name = EXCLUDED.display_name,
             role = 'CUSTOMER', date_of_birth = EXCLUDED.date_of_birth`,
        [username, passwordHash, `Load Test ${String(i).padStart(2, '0')}`],
      );
    }
    await queryRunner.commitTransaction();
    return LATENCY_USER_COUNT;
  } catch (err) {
    await queryRunner.rollbackTransaction();
    throw err;
  } finally {
    await queryRunner.release();
    if (require.main === module) await dataSource.destroy();
  }
}

if (require.main === module) {
  seedLatencyUsers()
    .then((n) => {
      console.log(`seed:latency: ${n} users ${latencyUsername(1)}..${latencyUsername(n)} ready`);
      process.exit(0);
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
