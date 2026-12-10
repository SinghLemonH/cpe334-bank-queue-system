/**
 * Pure date-range rules for F-10 Service summary (FR-11, AC-63).
 * Format: YYYY-MM-DD, real calendar dates (including leap years), from <= to,
 * and inclusive span <= 31 days (e.g. 2026-12-01..2026-12-31 = 31 days is valid;
 * 2026-12-01..2027-01-01 = 32 days is rejected).
 */
export const DEFAULT_MAX_RANGE_DAYS = 31;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Parses YYYY-MM-DD into UTC midnight ms, or null if format or calendar date is invalid. */
function parseUtcDateMs(value: string): number | null {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const ms = Date.UTC(year, month - 1, day);
  const d = new Date(ms);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) {
    return null;
  }
  return ms;
}

export function isValidCalendarDate(value: string): boolean {
  return parseUtcDateMs(value) !== null;
}

/** Inclusive day count between two valid YYYY-MM-DD dates (1 when from === to). */
export function inclusiveDaySpan(from: string, to: string): number {
  const fromMs = parseUtcDateMs(from);
  const toMs = parseUtcDateMs(to);
  if (fromMs === null || toMs === null) return Number.NaN;
  return Math.round((toMs - fromMs) / MS_PER_DAY) + 1;
}

export function isValidDateRange(from: string, to: string, maxDays = DEFAULT_MAX_RANGE_DAYS): boolean {
  const span = inclusiveDaySpan(from, to);
  if (Number.isNaN(span)) return false;
  return span >= 1 && span <= maxDays;
}
