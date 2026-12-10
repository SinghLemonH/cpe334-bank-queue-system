import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { NotFoundError, QueueNotAssignedError } from '../common/errors';

export interface ServiceSummaryView {
  queueCode: string;
  from: string;
  to: string;
  servedCount: number;
  averageWaitSeconds: number | null;
  averageServiceSeconds: number | null;
  noShowCount: number;
  cancelCount: number;
}

interface SummaryAggregateRow {
  served_count: number | string;
  avg_wait_seconds: number | string | null;
  avg_service_seconds: number | string | null;
  no_show_count: number | string;
  cancel_count: number | string;
}

/**
 * F-10 Service summary (FR-11, docs/sprints/sprint-3/README.md section 2).
 * Read-only aggregate over queue_entries for an assigned queue and inclusive date range.
 */
@Injectable()
export class SummaryService {
  constructor(private readonly dataSource: DataSource) {}

  async getSummary(operatorId: string, code: string, from: string, to: string): Promise<ServiceSummaryView> {
    const queues: Array<{ id: string; code: string }> = await this.dataSource.query(
      `SELECT id, code FROM queues WHERE code = $1`,
      [code],
    );
    if (!queues[0]) throw new NotFoundError('This queue does not exist.');

    const assigned: unknown[] = await this.dataSource.query(
      `SELECT 1 FROM operator_queue_assignment WHERE operator_id = $1 AND queue_id = $2`,
      [operatorId, queues[0].id],
    );
    if (assigned.length === 0) throw new QueueNotAssignedError();

    const rows: SummaryAggregateRow[] = await this.dataSource.query(
      `
      SELECT
        COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS served_count,
        ROUND(
          AVG(EXTRACT(EPOCH FROM (called_at - joined_at)))
          FILTER (WHERE status IN ('COMPLETED', 'NO_SHOW') AND called_at IS NOT NULL)
        ) AS avg_wait_seconds,
        ROUND(
          AVG(EXTRACT(EPOCH FROM (ended_at - started_at)))
          FILTER (WHERE status = 'COMPLETED' AND started_at IS NOT NULL AND ended_at IS NOT NULL)
        ) AS avg_service_seconds,
        COUNT(*) FILTER (WHERE status = 'NO_SHOW')::int AS no_show_count,
        COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancel_count
      FROM queue_entries
      WHERE queue_id = $1
        AND queue_date BETWEEN $2::date AND $3::date
      `,
      [queues[0].id, from, to],
    );

    const row = rows[0];
    return {
      queueCode: queues[0].code,
      from,
      to,
      servedCount: Number(row?.served_count ?? 0),
      averageWaitSeconds:
        row?.avg_wait_seconds === null || row?.avg_wait_seconds === undefined ? null : Number(row.avg_wait_seconds),
      averageServiceSeconds:
        row?.avg_service_seconds === null || row?.avg_service_seconds === undefined
          ? null
          : Number(row.avg_service_seconds),
      noShowCount: Number(row?.no_show_count ?? 0),
      cancelCount: Number(row?.cancel_count ?? 0),
    };
  }
}
