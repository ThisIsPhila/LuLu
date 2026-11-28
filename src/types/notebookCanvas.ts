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
  | 'sticky-note'
  | 'goal-card'
  | 'reward-card'
  | 'checklist-card';

export type CanvasChecklistRow = {
  id: string;
  text: string;
  done: boolean;
};

export type NotebookCanvasItem = {
  id: string;
  kind: CanvasItemKind;
  x: number;
  y: number;
  width: number;
  rotation?: number;
  zIndex?: number;
  sticker?: StickerVariant;
  title?: string;
  subtitle?: string;
  minutes?: string;
  body?: string;
  tone?: 'yellow' | 'blue' | 'sage' | 'blush';
  items?: CanvasChecklistRow[];
};

export type WeeklyNotebookSpread = {
  weekId: string;
  focusLine: string;
  intention: string;
  habits: { id: string; label: string; days: [boolean, boolean, boolean, boolean, boolean, boolean, boolean] }[];
  mood: number | null;
  vibeWord: string;
  canvasItems: NotebookCanvasItem[];
};
