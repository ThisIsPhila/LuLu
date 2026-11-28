export type MonthKey =
  | 'JAN'
  | 'FEB'
  | 'MAR'
  | 'APR'
  | 'MAY'
  | 'JUN'
  | 'JUL'
  | 'AUG'
  | 'SEP'
  | 'OCT'
  | 'NOV'
  | 'DEC';

export type WeekTabMeta = {
  id: string;
  month: MonthKey;
  weekNumber: number;
  shortLabel: string;
  weekIndex: number;
  dateLabel: string;
};

export const NOTEBOOK_WEEKS: WeekTabMeta[] = [
  { id: 'jan-1', month: 'JAN', weekNumber: 1, shortLabel: 'WK1', weekIndex: 0, dateLabel: 'Week 1 · January' },
  { id: 'jan-2', month: 'JAN', weekNumber: 2, shortLabel: 'WK2', weekIndex: 1, dateLabel: 'Week 2 · January' },
  { id: 'jan-3', month: 'JAN', weekNumber: 3, shortLabel: 'WK3', weekIndex: 2, dateLabel: 'Week 3 · January' },
  { id: 'jan-4', month: 'JAN', weekNumber: 4, shortLabel: 'WK4', weekIndex: 3, dateLabel: 'Week 4 · January' },
  { id: 'jan-5', month: 'JAN', weekNumber: 5, shortLabel: 'WK5', weekIndex: 4, dateLabel: 'Week 5 · January' },
  { id: 'feb-1', month: 'FEB', weekNumber: 6, shortLabel: 'WK6', weekIndex: 0, dateLabel: 'Week 6 · February' },
  { id: 'feb-2', month: 'FEB', weekNumber: 7, shortLabel: 'WK7', weekIndex: 1, dateLabel: 'Week 7 · February' },
  { id: 'feb-3', month: 'FEB', weekNumber: 8, shortLabel: 'WK8', weekIndex: 2, dateLabel: 'Week 8 · February' },
  { id: 'feb-4', month: 'FEB', weekNumber: 9, shortLabel: 'WK9', weekIndex: 3, dateLabel: 'Week 9 · February' },
  { id: 'mar-1', month: 'MAR', weekNumber: 10, shortLabel: 'WK10', weekIndex: 0, dateLabel: 'Week 10 · March' },
  { id: 'mar-2', month: 'MAR', weekNumber: 11, shortLabel: 'WK11', weekIndex: 1, dateLabel: 'Week 11 · March' },
  { id: 'mar-3', month: 'MAR', weekNumber: 12, shortLabel: 'WK12', weekIndex: 2, dateLabel: 'Week 12 · March' },
  { id: 'mar-4', month: 'MAR', weekNumber: 13, shortLabel: 'WK13', weekIndex: 3, dateLabel: 'Week 13 · March' },
  { id: 'apr-1', month: 'APR', weekNumber: 14, shortLabel: 'WK14', weekIndex: 0, dateLabel: 'Week 14 · April' },
  { id: 'apr-2', month: 'APR', weekNumber: 15, shortLabel: 'WK15', weekIndex: 1, dateLabel: 'Week 15 · April' },
  { id: 'apr-3', month: 'APR', weekNumber: 16, shortLabel: 'WK16', weekIndex: 2, dateLabel: 'Week 16 · April' },
  { id: 'apr-4', month: 'APR', weekNumber: 17, shortLabel: 'WK17', weekIndex: 3, dateLabel: 'Week 17 · April' },
  { id: 'may-1', month: 'MAY', weekNumber: 18, shortLabel: 'WK18', weekIndex: 0, dateLabel: 'Week 18 · May' },
  { id: 'may-2', month: 'MAY', weekNumber: 19, shortLabel: 'WK19', weekIndex: 1, dateLabel: 'Week 19 · May' },
  { id: 'may-3', month: 'MAY', weekNumber: 20, shortLabel: 'WK20', weekIndex: 2, dateLabel: 'Week 20 · May' },
  { id: 'may-4', month: 'MAY', weekNumber: 21, shortLabel: 'WK21', weekIndex: 3, dateLabel: 'Week 21 · May' },
  { id: 'may-5', month: 'MAY', weekNumber: 22, shortLabel: 'WK22', weekIndex: 4, dateLabel: 'Week 22 · May' },
  { id: 'jun-1', month: 'JUN', weekNumber: 23, shortLabel: 'WK23', weekIndex: 0, dateLabel: 'Week 23 · June' },
  { id: 'jun-2', month: 'JUN', weekNumber: 24, shortLabel: 'WK24', weekIndex: 1, dateLabel: 'Week 24 · June' },
  { id: 'jun-3', month: 'JUN', weekNumber: 25, shortLabel: 'WK25', weekIndex: 2, dateLabel: 'Week 25 · June' },
  { id: 'jun-4', month: 'JUN', weekNumber: 26, shortLabel: 'WK26', weekIndex: 3, dateLabel: 'Week 26 · June' },
  { id: 'jul-1', month: 'JUL', weekNumber: 27, shortLabel: 'WK27', weekIndex: 0, dateLabel: 'Week 27 · July' },
  { id: 'jul-2', month: 'JUL', weekNumber: 28, shortLabel: 'WK28', weekIndex: 1, dateLabel: 'Week 28 · July' },
  { id: 'jul-3', month: 'JUL', weekNumber: 29, shortLabel: 'WK29', weekIndex: 2, dateLabel: 'Week 29 · July' },
  { id: 'jul-4', month: 'JUL', weekNumber: 30, shortLabel: 'WK30', weekIndex: 3, dateLabel: 'Week 30 · July' },
  { id: 'aug-1', month: 'AUG', weekNumber: 31, shortLabel: 'WK31', weekIndex: 0, dateLabel: 'Week 31 · August' },
  { id: 'aug-2', month: 'AUG', weekNumber: 32, shortLabel: 'WK32', weekIndex: 1, dateLabel: 'Week 32 · August' },
  { id: 'aug-3', month: 'AUG', weekNumber: 33, shortLabel: 'WK33', weekIndex: 2, dateLabel: 'Week 33 · August' },
  { id: 'aug-4', month: 'AUG', weekNumber: 34, shortLabel: 'WK34', weekIndex: 3, dateLabel: 'Week 34 · August' },
  { id: 'aug-5', month: 'AUG', weekNumber: 35, shortLabel: 'WK35', weekIndex: 4, dateLabel: 'Week 35 · August' },
  { id: 'sep-1', month: 'SEP', weekNumber: 36, shortLabel: 'WK36', weekIndex: 0, dateLabel: 'Week 36 · September' },
  { id: 'sep-2', month: 'SEP', weekNumber: 37, shortLabel: 'WK37', weekIndex: 1, dateLabel: 'Week 37 · September' },
  { id: 'sep-3', month: 'SEP', weekNumber: 38, shortLabel: 'WK38', weekIndex: 2, dateLabel: 'Week 38 · September' },
  { id: 'sep-4', month: 'SEP', weekNumber: 39, shortLabel: 'WK39', weekIndex: 3, dateLabel: 'Week 39 · September' },
  { id: 'oct-1', month: 'OCT', weekNumber: 40, shortLabel: 'WK40', weekIndex: 0, dateLabel: 'Week 40 · October' },
  { id: 'oct-2', month: 'OCT', weekNumber: 41, shortLabel: 'WK41', weekIndex: 1, dateLabel: 'Week 41 · October' },
  { id: 'oct-3', month: 'OCT', weekNumber: 42, shortLabel: 'WK42', weekIndex: 2, dateLabel: 'Week 42 · October' },
  { id: 'oct-4', month: 'OCT', weekNumber: 43, shortLabel: 'WK43', weekIndex: 3, dateLabel: 'Week 43 · October' },
  { id: 'nov-1', month: 'NOV', weekNumber: 44, shortLabel: 'WK44', weekIndex: 0, dateLabel: 'Week 44 · November' },
  { id: 'nov-2', month: 'NOV', weekNumber: 45, shortLabel: 'WK45', weekIndex: 1, dateLabel: 'Week 45 · November' },
  { id: 'nov-3', month: 'NOV', weekNumber: 46, shortLabel: 'WK46', weekIndex: 2, dateLabel: 'Week 46 · November' },
  { id: 'nov-4', month: 'NOV', weekNumber: 47, shortLabel: 'WK47', weekIndex: 3, dateLabel: 'Week 47 · November' },
  { id: 'dec-1', month: 'DEC', weekNumber: 48, shortLabel: 'WK48', weekIndex: 0, dateLabel: 'Week 48 · December' },
  { id: 'dec-2', month: 'DEC', weekNumber: 49, shortLabel: 'WK49', weekIndex: 1, dateLabel: 'Week 49 · December' },
  { id: 'dec-3', month: 'DEC', weekNumber: 50, shortLabel: 'WK50', weekIndex: 2, dateLabel: 'Week 50 · December' },
  { id: 'dec-4', month: 'DEC', weekNumber: 51, shortLabel: 'WK51', weekIndex: 3, dateLabel: 'Week 51 · December' },
  { id: 'dec-5', month: 'DEC', weekNumber: 52, shortLabel: 'WK52', weekIndex: 4, dateLabel: 'Week 52 · December' },
];

export const DEFAULT_WEEK_ID = 'nov-4';

export function getIsoWeekNumber(date: Date): number {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return Math.min(52, Math.max(1, weekNo));
}

export function weekMetaForDate(date: Date): WeekTabMeta {
  const weekNumber = getIsoWeekNumber(date);
  return NOTEBOOK_WEEKS.find(w => w.weekNumber === weekNumber) ?? NOTEBOOK_WEEKS[NOTEBOOK_WEEKS.length - 1];
}

export function resolveCurrentWeekId(): string {
  return weekMetaForDate(new Date()).id;
}
