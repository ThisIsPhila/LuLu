import test from 'node:test';
import assert from 'node:assert/strict';
import { weekMetaForDate } from './notebookWeeks.ts';

test('a Sunday week stays together across New Year', () => {
  const december = weekMetaForDate(new Date(2026, 11, 27, 10));
  const january = weekMetaForDate(new Date(2027, 0, 2, 23));
  assert.equal(december.id, 'week-2026-12-27');
  assert.equal(january.id, december.id);
  assert.equal(january.startDate.getDay(), 0);
  assert.equal(january.endDate.getDay(), 6);
  assert.equal(weekMetaForDate(new Date(2027, 0, 3)).id, 'week-2027-01-03');
});

test('a week keeps its Sunday and Saturday when clocks change', () => {
  const week = weekMetaForDate(new Date(2026, 2, 10, 12));
  assert.equal(week.id, 'week-2026-03-08');
  assert.equal(week.endDate.getDate(), 14);
});
