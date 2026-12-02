import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, isDateKey, monthDays, shiftMonth } from '../src/calendarDates.ts';

test('validates real dates, including leap days', () => {
  assert.equal(isDateKey('2028-02-29'), true);
  for (const date of ['2026-02-29', '2026-02-31', '2026-13-01', '2026-1-01', 'invalid', '0000-01-01', null]) assert.equal(isDateKey(date), false);
});
test('shifts months with year rollover and clamps month-end', () => {
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-31');
  assert.equal(shiftMonth('2027-01-31', 1), '2027-02-28');
  assert.equal(shiftMonth('2028-01-31', 1), '2028-02-29');
  assert.equal(shiftMonth('2026-01-15', -1), '2025-12-15');
});
test('renders a stable 6-week calendar beginning on Sunday', () => {
  const days = monthDays('2026-12-02');
  assert.equal(days.length, 42);
  assert.equal(days[0], '2026-11-29');
  assert.equal(days[41], '2027-01-09');
  assert.equal(new Set(days).size, 42);
  assert.equal(days.filter(day => day.startsWith('2026-12')).length, 31);
});
test('formats the local date without converting to UTC', () => {
  assert.equal(dateKey(new Date(2026, 11, 2, 0, 1)), '2026-12-02');
});
