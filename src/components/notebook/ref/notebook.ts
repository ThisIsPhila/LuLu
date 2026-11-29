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

export type LeftSectionTab =
  | 'DAILY'
  | 'DASHBOARD'
  | 'ROADMAP'
  | 'YEAR'
  | 'MONTHLY'
  | 'REFLECTION';

export type PaperStyle = 'BLANK' | 'DOT' | 'GRID';

export interface DateTabMeta {
  id: string;
  month: MonthKey;
  weekNumber: number; // 1..52
  shortLabel: string; // e.g. "W47/NOV"
  weekIndex: number; // 0..4 within month
  dateLabel: string; // e.g. "Wednesday, november 22"
  dayOfWeek: number; // 0=S, 1=M, 2=T, 3=W, 4=T, 5=F, 6=S
}

export interface TaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface HabitRow {
  id: string;
  habit: string;
  days: [boolean, boolean, boolean, boolean, boolean, boolean, boolean]; // M..S
  reward: string;
}

export interface TimeBlock {
  id: string;
  startSlot: number; // index into TIME_SLOTS (0 = 5:00, ..., 36 = 11:00)
  span: number; // number of 30-min slots
  label: string;
  borderColor?: 'teal' | 'coral' | 'sand' | 'none';
  hasBracket?: boolean;
}

export interface WatchlistEntry {
  id: string;
  title: string;
  done: boolean;
  rating: number; // 0..5
}

export interface ChecklistGroup {
  id: string;
  heading?: string;
  items: { id: string; text: string; done: boolean; indent?: boolean; arrow?: boolean }[];
}

export type StickerVariant =
  | 'love-what-u-do'
  | 'i-got-this-lift'
  | 'you-are-doing-amazing'
  | 'i-got-this-pill'
  | 'i-did-it-star'
  | 'i-am-here-pin'
  | 'close-my-tabs';

export type CanvasItemKind =
  | 'sticker'
  | 'image-sticker'
  | 'music'
  | 'goal-card'
  | 'reward-card'
  | 'note-to-self'
  | 'journal-block'
  | 'watchlist'
  | 'checklist-block'
  | 'table'
  | 'braindump';

export interface CanvasItem {
  id: string;
  kind: CanvasItemKind;
  x: number; // percentage 0..100 of right page width
  y: number; // percentage 0..100 of right page height
  width: number; // percentage 10..95 of right page width
  height?: number; // optional percentage height when user resizes vertically
  rotation?: number; // degrees
  zIndex?: number;
  // Kind-specific payload
  sticker?: StickerVariant;
  // Custom uploaded / GIPHY sticker
  imageUrl?: string;
  caption?: string;
  // Music widget
  trackTitle?: string;
  trackArtist?: string;
  trackDuration?: string;
  trackElapsed?: string;
  trackProgress?: number; // 0..100
  musicTheme?: 'stone' | 'sage';
  // Goal / Reward / Note-to-self / Journal / Highlighter blocks
  title?: string;
  subtitle?: string;
  handle?: string;
  minutes?: string;
  body?: string;
  lines?: string[];
  highlightColor?: 'yellow' | 'none';
  // Watchlist
  watchlist?: WatchlistEntry[];
  // Checklist / Braindump
  groups?: ChecklistGroup[];
  table?: string[][];
}

export interface SpreadData {
  tabId: string;
  dateLabel: string;
  dayOfWeek: number;
  paperStyle: PaperStyle;
  // Left Page Daily Planner
  todaysFocus: string;
  gamechangerGoal: string;
  gamechangerTasks: TaskItem[];
  personalTasks: TaskItem[];
  workTasks: TaskItem[];
  habits: HabitRow[];
  selfMaintenance: string;
  bestThing: string;
  todayILearned: string;
  todayInOneWord: string;
  mood: number | null; // 0..4
  timeBlocks: TimeBlock[];
  leftStickers: {
    id: string;
    sticker: StickerVariant;
    x: number;
    y: number;
    width: number;
    rotation?: number;
  }[];
  rightItems: CanvasItem[];
}

export const TIME_SLOTS: string[] = [
  '5:00', '5:30', '6:00', '6:30', '7:00', '7:30',
  '8:00', '8:30', '9:00', '9:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '1:00', '1:30',
  '2:00', '2:30', '3:00', '3:30', '4:00', '4:30',
  '5:00', '5:30', '6:00', '6:30', '7:00', '7:30',
  '8:00', '8:30', '9:00', '9:30', '10:00', '10:30',
  '11:00',
];
