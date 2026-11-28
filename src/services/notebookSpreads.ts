import { NOTEBOOK_WEEKS, weekMetaForDate, type WeekTabMeta } from '../data/notebookWeeks';
import type { WeeklyNotebookSpread } from '../types/notebookCanvas';

const STORAGE_KEY = 'lulu.notebook.canvas.v2';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultWeeklySpread(week: WeekTabMeta): WeeklyNotebookSpread {
  const currentWeekId = weekMetaForDate(new Date()).id;
  const isDefaultSample = week.id === currentWeekId || week.id === 'nov-4';
  return {
    weekId: week.id,
    focusLine: isDefaultSample ? 'Outline and film youtube video' : '',
    intention: isDefaultSample ? 'Spend more time outside & protect quiet morning focus' : '',
    habits: [
      { id: `${week.id}-h1`, label: 'Meditate', days: [true, true, true, false, false, false, false] },
      { id: `${week.id}-h2`, label: 'Go for a walk', days: [true, true, true, false, false, false, false] },
      { id: `${week.id}-h3`, label: 'Journal page', days: [true, true, true, false, false, false, false] },
      { id: `${week.id}-h4`, label: 'Record mood', days: [true, true, true, false, false, false, false] },
      { id: `${week.id}-h5`, label: 'Sleep before 11', days: [true, true, false, false, false, false, false] },
    ],
    mood: isDefaultSample ? 3 : null,
    vibeWord: isDefaultSample ? 'Jazzy' : '',
    canvasItems: isDefaultSample
      ? [
          {
            id: uid('stk'),
            kind: 'sticker',
            sticker: 'you-are-doing-amazing',
            x: 6,
            y: 5,
            width: 36,
            rotation: -3,
            zIndex: 2,
          },
          {
            id: uid('goal'),
            kind: 'goal-card',
            x: 50,
            y: 6,
            width: 44,
            rotation: 1,
            zIndex: 2,
            title: 'TODAY, I WILL SPEND',
            minutes: '20',
            subtitle: 'MINS ON',
            body: 'quiet writing',
          },
          {
            id: uid('reward'),
            kind: 'reward-card',
            x: 50,
            y: 28,
            width: 44,
            rotation: -1,
            zIndex: 2,
            title: 'I WILL REWARD MYSELF WITH:',
            body: 'Warm tea & a slow walk',
            tone: 'yellow',
          },
          {
            id: uid('note'),
            kind: 'sticky-note',
            x: 7,
            y: 44,
            width: 42,
            rotation: -1,
            zIndex: 3,
            title: 'note to self',
            body: 'Small steady pages count. You decide what stays yours and what is ever shared.',
            tone: 'sage',
          },
          {
            id: uid('chk'),
            kind: 'checklist-card',
            x: 50,
            y: 52,
            width: 44,
            rotation: 0,
            zIndex: 2,
            title: 'braindump',
            tone: 'blue',
            items: [
              { id: uid('r'), text: 'Finish today’s reflection', done: true },
              { id: uid('r'), text: 'Back up important notes', done: false },
              { id: uid('r'), text: 'Take a screen break at 8pm', done: false },
            ],
          },
          {
            id: uid('stk2'),
            kind: 'sticker',
            sticker: 'i-got-this-pill',
            x: 8,
            y: 74,
            width: 35,
            rotation: -2,
            zIndex: 4,
          },
        ]
      : [
          {
            id: uid('note'),
            kind: 'sticky-note',
            x: 8,
            y: 10,
            width: 44,
            rotation: -1,
            zIndex: 2,
            title: `${week.shortLabel} notes`,
            body: 'Drag notes, checklists, and stickers anywhere on this page.',
            tone: 'yellow',
          },
        ],
  };
}

export function loadWeeklySpreads(): Record<string, WeeklyNotebookSpread> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, WeeklyNotebookSpread>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore storage errors and fall back to defaults.
  }
  const initialWeek = NOTEBOOK_WEEKS.find(w => w.id === 'nov-4') ?? NOTEBOOK_WEEKS[0];
  return { [initialWeek.id]: createDefaultWeeklySpread(initialWeek) };
}

export function saveWeeklySpreads(spreads: Record<string, WeeklyNotebookSpread>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(spreads));
  } catch {
    // Ignore quota errors.
  }
}
