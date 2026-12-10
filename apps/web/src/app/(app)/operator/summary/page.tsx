'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError, getServiceSummary, QueueSummary, ServiceSummary } from '@/lib/api';
import { FriendlyMessage, messageForSummary } from '@/lib/errors';
import { AlertCircleIcon, SpinnerIcon } from '@/components/icons';

function todayInBangkok(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '–';
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function isEmptySummary(summary: ServiceSummary): boolean {
  return summary.servedCount === 0 && summary.noShowCount === 0 && summary.cancelCount === 0;
}

function ErrorAlert({ message, testId }: { message: FriendlyMessage; testId: string }) {
  return (
    <div
      role="alert"
      data-testid={testId}
      className="flex gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
    >
      <AlertCircleIcon size={18} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-medium">{message.en}</p>
        <p className="text-red-600/80">{message.th}</p>
      </div>
    </div>
  );
}

/**
 * Operator service summary (F-10 contract: docs/sprints/sprint-3/README.md section 2).
 * Shows served count, average wait, average service, no-show and cancel counts for an assigned
 * queue and inclusive date range. Includes loading, empty and error states in EN + TH (AC-69).
 */
export default function OperatorSummaryPage() {
  const defaultDate = todayInBangkok();
  const [queues, setQueues] = useState<QueueSummary[] | null>(null);
  const [queueCode, setQueueCode] = useState<string>('');
  const [from, setFrom] = useState<string>(defaultDate);
  const [to, setTo] = useState<string>(defaultDate);

  const [loadingQueues, setLoadingQueues] = useState(true);
  const [queuesError, setQueuesError] = useState<FriendlyMessage | null>(null);

  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<FriendlyMessage | null>(null);
  const [summary, setSummary] = useState<ServiceSummary | null>(null);

  const fetchSummary = useCallback(async (code: string, fromDate: string, toDate: string) => {
    setLoadingSummary(true);
    setSummaryError(null);
    try {
      const data = await getServiceSummary(code, fromDate, toDate);
      setSummary(data);
    } catch (err) {
      setSummary(null);
      setSummaryError(messageForSummary(err instanceof ApiError ? err.code : undefined));
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadQueues = useCallback(async () => {
    setLoadingQueues(true);
    setQueuesError(null);
    try {
      const assigned = await api<QueueSummary[]>('/operator/queues');
      setQueues(assigned);
      if (assigned.length > 0) {
        const firstCode = assigned[0].code;
        setQueueCode(firstCode);
        await fetchSummary(firstCode, defaultDate, defaultDate);
      }
    } catch (err) {
      setQueuesError(messageForSummary(err instanceof ApiError ? err.code : undefined));
    } finally {
      setLoadingQueues(false);
    }
  }, [defaultDate, fetchSummary]);

  useEffect(() => {
    loadQueues();
  }, [loadQueues]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!queueCode) return;
    fetchSummary(queueCode, from, to);
  }

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Service summary</h1>
          <p className="mt-1 text-xs text-stone-500">สรุปผลการให้บริการตามคิวและช่วงวันที่</p>
        </div>
        <Link
          href="/operator"
          className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
        >
          Back to service desk · กลับหน้าเรียกคิว
        </Link>
      </div>

      {loadingQueues && (
        <div
          data-testid="summary-loading"
          className="mt-8 flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-600"
        >
          <SpinnerIcon size={18} />
          <div>
            <p className="font-medium text-stone-800">Loading assigned queues...</p>
            <p className="text-xs text-stone-500">กำลังโหลดรายการคิวที่ได้รับมอบหมาย...</p>
          </div>
        </div>
      )}

      {!loadingQueues && queuesError && (
        <div className="mt-8">
          <ErrorAlert message={queuesError} testId="summary-load-error" />
          <button
            type="button"
            onClick={loadQueues}
            className="mt-4 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Retry · ลองใหม่
          </button>
        </div>
      )}

      {!loadingQueues && !queuesError && queues && queues.length === 0 && (
        <div
          data-testid="summary-no-queues"
          className="mt-8 rounded-xl border border-stone-200 bg-white p-6 text-center"
        >
          <p className="text-sm font-medium text-stone-900">No queues are assigned to you.</p>
          <p className="mt-1 text-xs text-stone-500">ยังไม่มีคิวที่ได้รับมอบหมายสำหรับบัญชีนี้</p>
        </div>
      )}

      {!loadingQueues && !queuesError && queues && queues.length > 0 && (
        <>
          <form
            onSubmit={onSubmit}
            className="mt-6 grid gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-4 sm:items-end"
          >
            <div>
              <label htmlFor="summary-queue" className="block text-xs font-medium text-stone-700">
                Queue · คิว
              </label>
              <select
                id="summary-queue"
                name="queueCode"
                value={queueCode}
                onChange={(e) => setQueueCode(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              >
                {queues.map((q) => (
                  <option key={q.code} value={q.code}>
                    {q.code} — {q.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="summary-from" className="block text-xs font-medium text-stone-700">
                From · ตั้งแต่วันที่
              </label>
              <input
                id="summary-from"
                name="from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="summary-to" className="block text-xs font-medium text-stone-700">
                To · ถึงวันที่
              </label>
              <input
                id="summary-to"
                name="to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              data-testid="summary-show"
              disabled={loadingSummary}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingSummary ? (
                <>
                  <SpinnerIcon size={16} /> Loading...
                </>
              ) : (
                'Show · แสดง'
              )}
            </button>
          </form>

          {loadingSummary && (
            <div
              data-testid="summary-fetching"
              className="mt-6 flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-600"
            >
              <SpinnerIcon size={18} />
              <div>
                <p className="font-medium text-stone-800">Loading summary...</p>
                <p className="text-xs text-stone-500">กำลังโหลดสรุปผลการให้บริการ...</p>
              </div>
            </div>
          )}

          {!loadingSummary && summaryError && (
            <div className="mt-6">
              <ErrorAlert message={summaryError} testId="summary-error" />
            </div>
          )}

          {!loadingSummary && !summaryError && summary && (
            <div className="mt-6 space-y-4">
              {isEmptySummary(summary) && (
                <div
                  data-testid="summary-empty"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-5 py-4 text-center"
                >
                  <p className="text-sm font-medium text-stone-900">No tickets in this range</p>
                  <p className="mt-0.5 text-xs text-stone-500">ไม่มีรายการคิวในช่วงวันที่ที่เลือก</p>
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                <div className="border-b border-stone-200 bg-stone-50 px-5 py-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Queue {summary.queueCode} · {summary.from} to {summary.to}
                  </p>
                </div>
                <table data-testid="summary-table" className="w-full text-left text-sm">
                  <tbody className="divide-y divide-stone-200">
                    <tr>
                      <th scope="row" className="px-5 py-3.5 font-medium text-stone-700">
                        <span>Served</span>
                        <span className="ml-2 text-xs font-normal text-stone-500">ให้บริการแล้ว</span>
                      </th>
                      <td
                        data-testid="summary-served"
                        className="px-5 py-3.5 text-right font-semibold tabular-nums text-stone-900"
                      >
                        {summary.servedCount}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-5 py-3.5 font-medium text-stone-700">
                        <span>Average wait</span>
                        <span className="ml-2 text-xs font-normal text-stone-500">เวลารอเฉลี่ย (m:ss)</span>
                      </th>
                      <td
                        data-testid="summary-avg-wait"
                        className="px-5 py-3.5 text-right font-semibold tabular-nums text-stone-900"
                      >
                        {formatDuration(summary.averageWaitSeconds)}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-5 py-3.5 font-medium text-stone-700">
                        <span>Average service</span>
                        <span className="ml-2 text-xs font-normal text-stone-500">เวลาให้บริการเฉลี่ย (m:ss)</span>
                      </th>
                      <td
                        data-testid="summary-avg-service"
                        className="px-5 py-3.5 text-right font-semibold tabular-nums text-stone-900"
                      >
                        {formatDuration(summary.averageServiceSeconds)}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-5 py-3.5 font-medium text-stone-700">
                        <span>No-show</span>
                        <span className="ml-2 text-xs font-normal text-stone-500">ไม่มาแสดงตัว</span>
                      </th>
                      <td
                        data-testid="summary-no-show"
                        className="px-5 py-3.5 text-right font-semibold tabular-nums text-stone-900"
                      >
                        {summary.noShowCount}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-5 py-3.5 font-medium text-stone-700">
                        <span>Cancelled</span>
                        <span className="ml-2 text-xs font-normal text-stone-500">ยกเลิก</span>
                      </th>
                      <td
                        data-testid="summary-cancelled"
                        className="px-5 py-3.5 text-right font-semibold tabular-nums text-stone-900"
                      >
                        {summary.cancelCount}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
