import {
  DEFAULT_MAX_RANGE_DAYS,
  inclusiveDaySpan,
  isValidCalendarDate,
  isValidDateRange,
} from '../../src/domain/date-range';

/** UT-09 / AC-63, FR-11: calendar date validation, leap years, ordering and 31-day inclusive span. */
describe('UT-09 date-range domain rules', () => {
  it('UT-09: accepts real calendar dates and rejects invalid format or non-existent dates', () => {
    expect(isValidCalendarDate('2026-12-01')).toBe(true);
    expect(isValidCalendarDate('2028-02-29')).toBe(true); // leap year
    expect(isValidCalendarDate('2024-02-29')).toBe(true); // leap year

    expect(isValidCalendarDate('2026-02-29')).toBe(false); // non-leap year
    expect(isValidCalendarDate('2026-02-30')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);
    expect(isValidCalendarDate('2026-00-10')).toBe(false);
    expect(isValidCalendarDate('2026-04-31')).toBe(false);
    expect(isValidCalendarDate('2026-12-1')).toBe(false);
    expect(isValidCalendarDate('not-a-date')).toBe(false);
    expect(isValidCalendarDate('')).toBe(false);
  });

  it('UT-09: computes inclusive day span accurately across month and year boundaries', () => {
    expect(DEFAULT_MAX_RANGE_DAYS).toBe(31);
    expect(inclusiveDaySpan('2026-12-01', '2026-12-01')).toBe(1);
    expect(inclusiveDaySpan('2026-12-01', '2026-12-02')).toBe(2);
    expect(inclusiveDaySpan('2026-12-01', '2026-12-31')).toBe(31);
    expect(inclusiveDaySpan('2026-12-01', '2027-01-01')).toBe(32);
    expect(inclusiveDaySpan('2026-12-05', '2026-12-01')).toBe(-3);
  });

  it('UT-09: validates date ranges (order and <= 31 inclusive days)', () => {
    expect(isValidDateRange('2026-12-01', '2026-12-01')).toBe(true);
    expect(isValidDateRange('2026-12-01', '2026-12-31')).toBe(true); // 31 days inclusive
    expect(isValidDateRange('2028-02-01', '2028-02-29')).toBe(true); // 29 days in leap year

    expect(isValidDateRange('2026-12-01', '2027-01-01')).toBe(false); // 32 days inclusive
    expect(isValidDateRange('2026-12-05', '2026-12-01')).toBe(false); // from > to
    expect(isValidDateRange('2026-02-29', '2026-03-01')).toBe(false); // invalid from
    expect(isValidDateRange('2026-02-28', '2026-02-30')).toBe(false); // invalid to
  });
});
