export type MonthKey = 'JAN'|'FEB'|'MAR'|'APR'|'MAY'|'JUN'|'JUL'|'AUG'|'SEP'|'OCT'|'NOV'|'DEC';
export type WeekTabMeta = { id: string; month: MonthKey; weekNumber: number; shortLabel: string; weekIndex: number; dateLabel: string; startDate: Date; endDate: Date };

const MONTHS: MonthKey[] = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

export function sundayStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - start.getDay());
  return start;
}

function dateId(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function buildYear(year: number): WeekTabMeta[] {
  const first = sundayStart(new Date(year, 0, 7));
  const last = sundayStart(new Date(year, 11, 31));
  const weeks: WeekTabMeta[] = [];
  for (let start = new Date(first); start <= last; start.setDate(start.getDate()+7)) {
    const end = new Date(start); end.setDate(end.getDate()+6);
    const month = MONTHS[start.getMonth()]!;
    const monthWeek = Math.floor((start.getDate()-1)/7)+1;
    const weekNumber = weeks.length+1;
    weeks.push({ id: `week-${dateId(start)}`, month, weekNumber, shortLabel: `WK${weekNumber}`, weekIndex: monthWeek-1,
      dateLabel: `${start.toLocaleDateString('en-US',{month:'long',day:'numeric'})} – ${end.toLocaleDateString('en-US',{month:'long',day:'numeric'})}`,
      startDate: new Date(start), endDate: end });
  }
  return weeks;
}

const currentYear = new Date().getFullYear();
export const NOTEBOOK_WEEKS: WeekTabMeta[] = [...buildYear(currentYear-1), ...buildYear(currentYear), ...buildYear(currentYear+1)];

export function weekMetaForDate(date: Date): WeekTabMeta {
  const start = sundayStart(date);
  return NOTEBOOK_WEEKS.find(w => w.startDate.getTime()===start.getTime()) ?? buildYear(start.getFullYear()).find(w => w.startDate.getTime()===start.getTime())!;
}
export function resolveCurrentWeekId(): string { return weekMetaForDate(new Date()).id; }
