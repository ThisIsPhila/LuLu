import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Trash2, X } from 'lucide-react';
import type {
  HabitRow,
  LeftSectionTab,
  SpreadData,
  TaskItem,
  TimeBlock,
} from './notebook';
import { TIME_SLOTS } from './notebook';
import { StickerArtwork } from './stickers/StickerArtwork';
import type { DailyDockAction } from '../../LuDock';

export interface LeftPageProps {
  spread: SpreadData;
  activeSection: LeftSectionTab;
  onChangeSpread: (updater: (prev: SpreadData) => SpreadData) => void;
  onSelectSection: (section: LeftSectionTab) => void;
  mobileColumn?: 'all' | 'focus' | 'calendar';
  lockLayout?: boolean;
  onSelectDay?: (day: number) => void;
  dailyActionRequest?: { id: number; action: DailyDockAction } | null;
}

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const HABIT_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const BLOCK_COLOR_OPTIONS: Array<'teal' | 'coral' | 'sand' | 'none'> = ['teal', 'coral', 'sand', 'none'];

const BLOCK_BORDER_COLORS: Record<
  'teal' | 'coral' | 'sand' | 'none',
  { border: string; accent: string; bg: string; dot: string; label: string }
> = {
  teal: {
    border: 'rgba(94, 144, 164, 0.45)',
    accent: '#5E90A4',
    bg: 'rgba(94, 144, 164, 0.11)',
    dot: '#5E90A4',
    label: 'Teal',
  },
  coral: {
    border: 'rgba(212, 138, 124, 0.48)',
    accent: '#D48A7C',
    bg: 'rgba(212, 138, 124, 0.12)',
    dot: '#D48A7C',
    label: 'Coral',
  },
  sand: {
    border: 'rgba(212, 190, 120, 0.56)',
    accent: '#D4BE78',
    bg: 'rgba(212, 190, 120, 0.16)',
    dot: '#D4BE78',
    label: 'Sand',
  },
  none: {
    border: 'rgba(124, 138, 147, 0.32)',
    accent: '#7C8A93',
    bg: 'rgba(200, 214, 223, 0.22)',
    dot: '#C4CFD6',
    label: 'Subtle',
  },
};

function getSlotTimeLabel(slotIndex: number): string {
  if (slotIndex >= 0 && slotIndex < TIME_SLOTS.length) {
    return TIME_SLOTS[slotIndex];
  }
  if (slotIndex === TIME_SLOTS.length) {
    return '11:30';
  }
  return TIME_SLOTS[TIME_SLOTS.length - 1];
}

const SECTIONS_STORAGE_KEY = 'notebook-studio-left-sections-v1';

interface SectionNotesState {
  roadmap: {
    threeMonths: string;
    oneYear: string;
    threeYears: string;
    lifetime: string;
  };
  yearFocus: string;
  yearMilestones: Record<string, string>;
  monthlyGoals: string;
  monthlyNotes: Record<string, string>;
  monthlyDays: Record<string, string>;
  reflection: {
    biggestWins: string;
    lessonsLearned: string;
    workedDidnt: string;
    nextMonthFocus: string;
    gratitude: string;
  };
}

const DEFAULT_SECTION_NOTES: SectionNotesState = {
  roadmap: {
    threeMonths:
      '• Ship Notebook Studio v1 with full tactile spread polish\n• Keep 5:30am morning walk & matcha ritual 5x/week\n• Finish 2 design systems case studies',
    oneYear:
      '• Lead product craft for a thoughtful creative tools team\n• Host monthly studio dinners & analog sketching nights\n• Save 6-month creative sabbatical runway',
    threeYears:
      '• Build an independent design & software studio\n• Split autumn months between Kyoto and Lisbon\n• Publish a visual handbook on calm interfaces',
    lifetime:
      '• Stay endlessly curious & make tools that feel human\n• Deep friendships, slow mornings, and a sunlit library\n• Leave every craft room warmer than I found it',
  },
  yearFocus: 'Build with calm momentum, protect deep mornings, and finish what matters.',
  yearMilestones: {
    JAN: 'Reset routines & Q1 sketchbooks',
    FEB: 'Prototype tactile canvas engine',
    MAR: 'Spring studio sprint + 10k run',
    APR: 'Design critique series launch',
    MAY: 'Kyoto notebook field research',
    JUN: 'Mid-year reflection & simplify',
    JUL: 'Summer reading & ocean swims',
    AUG: 'Ship sticker & widget pack',
    SEP: 'Autumn craft residency prep',
    OCT: 'Launch v1 beta with early testers',
    NOV: 'Daily planner rhythm & polish',
    DEC: 'Year-end review & cozy rest',
  },
  monthlyGoals:
    '1. Complete all 20 daily focus sprints\n2. Read 2 books before bed (no phone)\n3. Keep Sunday evenings screen-free',
  monthlyNotes: {
    keyDates: 'Nov 12: Design review\nNov 22: Studio prototype day\nNov 28: Friendsgiving dinner',
    habitFocus: 'Morning sunlight + 20m sketching',
  },
  monthlyDays: {
    'nov-4': 'Kickoff sprint',
    'nov-12': 'Design review',
    'nov-22': 'Notebook Studio!',
    'nov-28': 'Dinner w/ friends',
    'dec-5': 'Planning reset',
    'dec-25': 'Slow holiday',
    'dec-26': 'Year wrap-up',
  },
  reflection: {
    biggestWins:
      '• Protected 2-hour deep work blocks almost every morning\n• Brought warmth and tactile joy back into daily planning\n• Closed open loops before starting shiny new ideas',
    lessonsLearned:
      '• Energy follows clarity. One "gamechanger" beats ten half-tasks\n• Buffer slots between meetings prevent late-afternoon burnout',
    workedDidnt:
      'Worked: Paper habit table, analog music widget, 10pm wind-down.\nDidn’t work: Overbooking 1pm–4pm without a 15m walk break.',
    nextMonthFocus:
      '• Simplify December schedule to 3 priorities per day\n• Archive finished threads & celebrate small milestones weekly',
    gratitude: 'Quiet coffee at 6:30am, rainy window light, and good friends.',
  },
};

function loadSectionNotes(): SectionNotesState {
  try {
    const raw = localStorage.getItem(SECTIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SectionNotesState>;
      return {
        roadmap: { ...DEFAULT_SECTION_NOTES.roadmap, ...parsed.roadmap },
        yearFocus: parsed.yearFocus ?? DEFAULT_SECTION_NOTES.yearFocus,
        yearMilestones: { ...DEFAULT_SECTION_NOTES.yearMilestones, ...parsed.yearMilestones },
        monthlyGoals: parsed.monthlyGoals ?? DEFAULT_SECTION_NOTES.monthlyGoals,
        monthlyNotes: { ...DEFAULT_SECTION_NOTES.monthlyNotes, ...parsed.monthlyNotes },
        monthlyDays: { ...DEFAULT_SECTION_NOTES.monthlyDays, ...parsed.monthlyDays },
        reflection: { ...DEFAULT_SECTION_NOTES.reflection, ...parsed.reflection },
      };
    }
  } catch {
    // Ignore storage issues
  }
  return DEFAULT_SECTION_NOTES;
}

const LEFT_PAGE_CSS = `
.lp-shell,
.lp-root {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  color: var(--theme-text, #24323A);
  font-family: var(--font-sans);
}

.lp-daily-surface {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.lp-daily-grid {
  flex: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
  gap: 10px;
}

.lp-root[data-mobile-column='focus'] .lp-daily-surface,
.lp-root[data-mobile-column='calendar'] .lp-daily-surface {
  flex: 0 0 auto;
  min-height: 100%;
  padding-bottom: 72px;
  box-sizing: border-box;
}

.lp-root[data-mobile-column='focus'] .lp-daily-grid,
.lp-root[data-mobile-column='calendar'] .lp-daily-grid {
  grid-template-columns: 1fr;
  flex: 0 0 auto;
  min-height: auto;
  gap: 0;
}

.lp-left-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 2px;
  padding-bottom: 68px;
}

.lp-right-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  padding-bottom: 68px;
  position: relative;
}

.lp-label {
  font-family: var(--font-sans);
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--theme-text, #3A464D);
  line-height: 1.15;
  white-space: nowrap;
  flex-shrink: 0;
  user-select: none;
}

.lp-hand-input {
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  font-family: var(--font-hand);
  font-size: 12px;
  line-height: 1.3;
  color: var(--theme-text, #24323A);
  padding: 0;
  outline: none;
}

.lp-hand-input::placeholder {
  color: var(--ink-faint, #AAB5BE);
}

.lp-hand-textarea {
  width: 100%;
  height: 100%;
  border: none;
  background: transparent;
  font-family: var(--font-hand);
  font-size: 11.5px;
  line-height: 1.32;
  color: var(--theme-text, #24323A);
  padding: 0;
  resize: none;
  outline: none;
}

.lp-hand-textarea::placeholder {
  color: var(--ink-faint, #AAB5BE);
}

.lp-box {
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 5px;
  padding: 4px 7px;
  background: var(--theme-paper-raised, rgba(253, 253, 251, 0.72));
  transition: border-color 140ms ease;
}

.lp-box:focus-within {
  border-color: var(--theme-accent, #5E90A4);
}

.lp-focus-box {
  border: 1px solid var(--theme-border, #C4CFD7);
  border-radius: 5px;
  padding: 3px 7px 4px;
  background: var(--theme-paper-raised, #FDFDFB);
}

.lp-section-block {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.lp-goal-inline {
  display: flex;
  align-items: baseline;
  gap: 5px;
  border-bottom: 1px solid var(--theme-border, #D6DEE4);
  padding-bottom: 2px;
  min-width: 0;
}

.lp-task-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.lp-task-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 18px;
  border-bottom: 1px solid var(--rule, #E3E9EE);
  padding: 1px 0;
  min-width: 0;
}

.lp-task-circle {
  flex-shrink: 0;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  border: none;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: transform 120ms ease, filter 120ms ease;
}

.lp-task-circle:hover {
  transform: scale(1.1);
  filter: brightness(0.96);
}

.lp-task-text {
  font-family: var(--font-hand);
  font-size: 11.5px;
  line-height: 1.25;
  color: var(--theme-text, #24323A);
  transition: opacity 140ms ease;
}

.lp-task-text--done {
  opacity: 0.6;
}

/* Habit tracker table */
.lp-habit-wrap {
  border: 1px solid var(--theme-border, #3A464D);
  border-radius: 4px;
  overflow: hidden;
  background: var(--theme-paper-raised, #FDFDFB);
  flex-shrink: 0;
}

.lp-habit-table {
  display: flex;
  width: 100%;
  align-items: stretch;
}

.lp-habit-col-name {
  flex: 1.75 1 0%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  transition: flex-basis 180ms ease, width 180ms ease;
}

.lp-habit-col-days {
  flex: 0 1 98px;
  min-width: 48px;
  overflow-x: auto;
  overflow-y: hidden;
  display: flex;
  flex-direction: column;
  transition: flex-basis 180ms ease;
  scrollbar-width: thin;
  scrollbar-color: rgba(58, 70, 77, 0.26) transparent;
}

.lp-habit-col-days::-webkit-scrollbar {
  height: 3px;
}

.lp-habit-col-days::-webkit-scrollbar-track {
  background: transparent;
}

.lp-habit-col-days::-webkit-scrollbar-thumb {
  background: rgba(58, 70, 77, 0.28);
  border-radius: 999px;
}

.lp-habit-days-inner {
  width: max(100%, 98px);
  display: flex;
  flex-direction: column;
}

.lp-habit-col-reward {
  flex: 0.85 1 0%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  transition: flex-basis 180ms ease, width 180ms ease;
}

.lp-habit-table[data-expanded='habit'] .lp-habit-col-name {
  flex: 0 0 72%;
  width: 72%;
}

.lp-habit-table[data-expanded='habit'] .lp-habit-col-days {
  flex: 1.25 1 0%;
  min-width: 0;
}

.lp-habit-table[data-expanded='habit'] .lp-habit-col-reward {
  flex: 0.75 1 0%;
  overflow: hidden;
}

.lp-habit-table[data-expanded='reward'] .lp-habit-col-name {
  flex: 1 1 0%;
  overflow: hidden;
}

.lp-habit-table[data-expanded='reward'] .lp-habit-col-days {
  flex: 1.15 1 0%;
  min-width: 0;
}

.lp-habit-table[data-expanded='reward'] .lp-habit-col-reward {
  flex: 0 0 68%;
  width: 68%;
}

.lp-habit-header-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  width: 100%;
  height: 16px;
  padding: 0 5px;
  border: none;
  background: var(--theme-cover, #3A464D);
  color: #FFFFFF;
  font-family: var(--font-sans);
  font-size: 7.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  flex-shrink: 0;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.lp-habit-header-btn:hover {
  background: var(--theme-cover-deep, #4A5962);
}

.lp-habit-header-btn--active {
  background: var(--tab-active, #4F7F92);
  color: #FFFFFF;
  box-shadow: inset 0 -2px 0 #F8E79E;
}

.lp-habit-header-btn--active:hover {
  background: var(--tab-active, #477486);
}

.lp-habit-header-btn--name {
  border-right: 1px solid rgba(255, 255, 255, 0.14);
}

.lp-habit-header-btn--reward {
  border-left: 1px solid rgba(255, 255, 255, 0.14);
}

.lp-habit-expand-hint {
  font-size: 8px;
  line-height: 1;
  opacity: 0.72;
  flex-shrink: 0;
}

.lp-habit-header-btn--active .lp-habit-expand-hint {
  opacity: 1;
}

.lp-habit-days-header {
  display: grid;
  grid-template-columns: repeat(7, minmax(14px, 1fr));
  align-items: center;
  background: var(--theme-cover, #3A464D);
  color: #FFFFFF;
  height: 16px;
  font-size: 7.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  flex-shrink: 0;
}

.lp-habit-days-header > span {
  text-align: center;
  line-height: 1;
  white-space: nowrap;
}

.lp-habit-name {
  border-top: 1px solid var(--rule, #E3E9EE);
  border-right: 1px solid var(--rule, #E3E9EE);
  height: 15.5px;
  display: flex;
  align-items: center;
  padding: 0 5px;
  box-sizing: border-box;
  min-width: 0;
}

.lp-habit-days-row {
  display: grid;
  grid-template-columns: repeat(7, minmax(14px, 1fr));
  align-items: center;
  height: 15.5px;
  border-top: 1px solid var(--rule, #E3E9EE);
  box-sizing: border-box;
}

.lp-habit-cell {
  border-right: 1px solid var(--rule, #E9EEF2);
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border-top: none;
  border-bottom: none;
  border-left: none;
  background: transparent;
  cursor: pointer;
}

.lp-habit-cell:last-child {
  border-right: none;
}

.lp-habit-cell:hover {
  background: rgba(155, 182, 197, 0.14);
}

.lp-habit-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  transition: transform 120ms ease, opacity 120ms ease;
}

.lp-habit-reward {
  border-top: 1px solid var(--rule, #E3E9EE);
  border-left: 1px solid var(--rule, #E3E9EE);
  height: 15.5px;
  display: flex;
  align-items: center;
  padding: 0 5px;
  box-sizing: border-box;
  min-width: 0;
}

.lp-habit-input {
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  font-family: var(--font-hand);
  font-size: 10px;
  line-height: 1;
  color: var(--theme-text, #24323A);
  padding: 0;
  outline: none;
  text-overflow: ellipsis;
}

.lp-habit-input::placeholder {
  color: var(--ink-faint, #C2CBD1);
}

/* Reflection mini boxes */
.lp-notes-trio {
  display: grid;
  grid-template-rows: repeat(3, minmax(34px, 1fr));
  gap: 4px;
  flex: 1;
  min-height: 106px;
}

.lp-note-box {
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 5px;
  padding: 3px 6px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  background: var(--theme-paper-raised, #FDFDFB);
  min-height: 0;
}

.lp-note-box:focus-within {
  border-color: var(--theme-accent, #5E90A4);
}

/* Bottom split row */
.lp-bottom-split {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: 6px;
  flex-shrink: 0;
}

.lp-mood-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  justify-items: center;
  align-items: center;
  row-gap: 3px;
  column-gap: 1px;
  padding-top: 2px;
}

.lp-mood-btn {
  grid-column: span 2;
  width: 23px;
  height: 23px;
  flex-shrink: 0;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--theme-text, #24323A);
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
}

.lp-mood-btn:nth-child(4) {
  grid-column: 2 / span 2;
}

.lp-mood-btn:nth-child(5) {
  grid-column: 4 / span 2;
}

.lp-mood-btn:hover {
  transform: scale(1.1);
}

.lp-mood-btn--active {
  background: #F7E496;
  color: #24323A;
  box-shadow: 0 0 0 2.5px rgba(247, 228, 150, 0.56);
}

/* Right column: Date, Day pills, Schedule */
.lp-date-header {
  display: flex;
  align-items: baseline;
  flex-wrap: nowrap;
  gap: 6px;
  border-bottom: 1px solid var(--theme-border, #D6DEE4);
  padding-bottom: 2px;
  flex-shrink: 0;
  min-width: 0;
}

.lp-day-pills {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  flex-shrink: 0;
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 999px;
  padding: 2px 6px;
  background: var(--theme-paper-raised, #FDFDFB);
}

.lp-day-btn {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  white-space: nowrap;
  border-radius: 999px;
  border: none;
  background: transparent;
  font-family: var(--font-sans);
  font-size: 9px;
  font-weight: 700;
  color: var(--theme-muted, #5D6B74);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms ease;
}

.lp-day-btn:hover {
  color: var(--theme-text, #24323A);
  background: var(--theme-accent-soft, rgba(36, 50, 58, 0.08));
}

.lp-day-btn--active {
  background: var(--theme-cover, #24323A) !important;
  color: #FFFFFF !important;
}

/* Schedule 37 rows */
.lp-schedule-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  border-top: 1px solid var(--theme-border, #D6DEE4);
  border-bottom: 1px solid var(--theme-border, #D6DEE4);
}

.lp-schedule-grid {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-rows: repeat(37, minmax(0, 1fr));
}

.lp-slot-row {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--rule, #E9EEF2);
  cursor: pointer;
  transition: background-color 100ms ease;
  min-height: 0;
}

.lp-slot-row--hour {
  border-bottom-color: var(--theme-border, #D8E0E6);
}

.lp-slot-row:hover {
  background: rgba(94, 144, 164, 0.08);
}

.lp-slot-time {
  width: 28px;
  flex-shrink: 0;
  white-space: nowrap;
  font-family: var(--font-sans);
  font-size: 8px;
  font-weight: 600;
  color: var(--theme-muted, #5D6B74);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  padding-left: 1px;
  user-select: none;
}

.lp-slot-line {
  flex: 1;
  height: 100%;
  border-left: 1px solid var(--rule, #EEF2F5);
}

.lp-blocks-layer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 30px;
  right: 2px;
  pointer-events: none;
}

.lp-time-block {
  position: absolute;
  left: 2px;
  right: 2px;
  border-radius: 5px;
  pointer-events: auto;
  display: flex;
  align-items: center;
  padding: 2px 6px;
  cursor: pointer;
  transition: box-shadow 120ms ease, border-color 120ms ease;
  z-index: 4;
}

.lp-time-block:hover,
.lp-time-block:focus-within {
  z-index: 20;
  box-shadow: 0 2px 8px rgba(36, 50, 58, 0.1);
}

.lp-time-block--editing {
  z-index: 25;
  box-shadow: 0 0 0 2px rgba(94, 144, 164, 0.35), 0 4px 12px rgba(36, 50, 58, 0.14);
}

.lp-time-block-bracket {
  position: absolute;
  left: -13px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--theme-muted, #5D6B74);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  user-select: none;
  pointer-events: none;
}

.lp-block-input {
  width: 100%;
  min-width: 0;
  flex: 1;
  border: none;
  background: transparent;
  font-family: var(--font-hand);
  font-size: 11px;
  line-height: 1.2;
  color: var(--theme-text, #24323A);
  outline: none;
  padding: 0 50px 0 0;
  resize: none;
}

.lp-time-badge {
  position: absolute;
  top: 2px;
  right: 4px;
  font-family: var(--font-sans);
  font-size: 7.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  letter-spacing: 0.01em;
  color: var(--theme-text, #465761);
  background: var(--theme-paper-raised, rgba(253, 253, 251, 0.82));
  border: 1px solid var(--theme-border, rgba(124, 138, 147, 0.25));
  border-radius: 3px;
  padding: 0.5px 3.5px;
  pointer-events: none;
  user-select: none;
  white-space: nowrap;
}

.lp-block-popover {
  position: absolute;
  right: 2px;
  width: 224px;
  z-index: 40;
  background: var(--theme-paper-raised, rgba(253, 253, 251, 0.94));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--theme-border, rgba(58, 70, 77, 0.22));
  border-radius: 10px;
  box-shadow: 0 10px 26px rgba(24, 44, 54, 0.18), 0 2px 6px rgba(24, 44, 54, 0.08);
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: var(--theme-text, #24323A);
  pointer-events: auto;
}

.lp-popover-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 6px;
  background: var(--theme-paper, #FFFFFF);
  font-family: var(--font-hand);
  font-size: 12px;
  line-height: 1.25;
  color: var(--theme-text, #24323A);
  padding: 4px 7px;
  outline: none;
  box-sizing: border-box;
}

.lp-popover-input:focus {
  border-color: var(--theme-accent, #5E90A4);
}

.lp-popover-select {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 6px;
  background: var(--theme-paper, #FFFFFF);
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--theme-text, #24323A);
  padding: 3.5px 5px;
  outline: none;
  cursor: pointer;
}

.lp-popover-select:focus {
  border-color: var(--theme-accent, #5E90A4);
}

.lp-popover-color-btn {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 1.5px solid rgba(36, 50, 58, 0.2);
  padding: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 120ms ease, box-shadow 120ms ease;
}

.lp-popover-color-btn:hover {
  transform: scale(1.08);
}

.lp-popover-color-btn--active {
  border-color: var(--theme-text, #24323A);
  box-shadow: 0 0 0 2px rgba(94, 144, 164, 0.35);
}

.lp-footer-watermark {
  margin-top: 3px;
  text-align: right;
  font-family: var(--font-sans);
  font-size: 7.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-faint, #B2BCC4);
  white-space: nowrap;
  user-select: none;
  flex-shrink: 0;
}

/* Stickers overlay */
.lp-stickers-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 20;
}

.lp-sticker-item {
  position: absolute;
  pointer-events: auto;
  transform-origin: center center;
  user-select: none;
  touch-action: none;
  border-radius: 8px;
  overflow: visible;
}

.lp-sticker-item--active {
  outline: 1.5px dashed rgba(45, 96, 114, 0.45);
  outline-offset: 4px;
}

.lp-sticker-rotate-wrap {
  position: absolute;
  top: -25px;
  left: 50%;
  transform: translateX(-50%);
  padding-bottom: 7px;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 35;
}

.lp-sticker-rotate-knob {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 1.5px solid #2D6072;
  background: rgba(255, 255, 255, 0.96);
  color: #24323A;
  box-shadow: 0 2px 6px rgba(24, 44, 54, 0.18);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  cursor: grab;
  padding: 0;
}

.lp-sticker-rotate-knob:active {
  cursor: grabbing;
}

.lp-sticker-delete-btn {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 1px solid rgba(36, 50, 58, 0.18);
  background: rgba(255, 255, 255, 0.96);
  color: #B5554A;
  box-shadow: 0 2px 6px rgba(24, 44, 54, 0.18);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  z-index: 35;
}

.lp-sticker-delete-btn:hover {
  background: #FFF5F4;
  border-color: #B5554A;
}

.lp-sticker-resize-handle {
  position: absolute;
  right: -7px;
  bottom: -7px;
  width: 11px;
  height: 11px;
  border-radius: 3px;
  background: #FFFFFF;
  border: 1.5px solid #2D6072;
  box-shadow: 0 1px 4px rgba(24, 44, 54, 0.24);
  cursor: nwse-resize;
  z-index: 35;
}

.lp-sticker-art {
  width: 100%;
  height: auto;
  display: block;
}

/* Secondary section views (ROADMAP / YEAR / MONTHLY / REFLECTION) */
.lp-sec-page {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lp-sec-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 8px;
  border-bottom: 1px solid #D6DEE4;
  padding-bottom: 7px;
  flex-shrink: 0;
}

.lp-sec-heading {
  display: flex;
  align-items: baseline;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
}

.lp-sec-title {
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--theme-text, #24323A);
  white-space: nowrap;
  flex-shrink: 0;
}

.lp-sec-sub {
  font-family: var(--font-hand);
  font-size: 12px;
  color: var(--theme-muted, #5D6B74);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lp-back-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--theme-border, #C8D2D9);
  background: var(--theme-paper-raised, #FDFDFB);
  color: var(--theme-text, #24323A);
  border-radius: 999px;
  padding: 4px 11px;
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: 0 1px 4px rgba(24, 44, 54, 0.06);
  transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease;
}

.lp-back-pill:hover {
  background: var(--theme-cover, #1B3644);
  border-color: var(--theme-cover, #1B3644);
  color: #FFFFFF;
  transform: translateY(-1px);
}

.lp-ruled-paper {
  background-image: repeating-linear-gradient(
    to bottom,
    transparent,
    transparent 21px,
    var(--rule, #EAEFF3) 21px,
    var(--rule, #EAEFF3) 22px
  );
  background-position-y: 4px;
}

.lp-quad-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 10px;
}

.lp-sec-card {
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 8px;
  padding: 8px 10px;
  background: var(--theme-paper-raised, #FDFDFB);
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
}

.lp-sec-card-badge {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}

.lp-year-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(4, 1fr);
  gap: 8px;
}

.lp-month-mini {
  border: 1px solid var(--theme-border, #D4DCE2);
  border-radius: 7px;
  padding: 6px 8px;
  background: var(--theme-paper-raised, #FDFDFB);
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-height: 0;
}

.lp-month-mini--active {
  border-color: var(--theme-accent, #5E90A4);
  box-shadow: inset 0 0 0 1px rgba(94, 144, 164, 0.25);
}

.lp-mini-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  font-size: 7.5px;
  text-align: center;
  color: var(--theme-muted, #5D6B74);
  font-variant-numeric: tabular-nums;
}

.lp-monthly-layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 152px;
  gap: 10px;
}

.lp-monthly-cal {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--theme-border, #C8D2D9);
  border-radius: 7px;
  overflow: hidden;
  background: var(--theme-paper-raised, #FDFDFB);
}

.lp-monthly-dow {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  background: var(--theme-cover, #3A464D);
  color: #FFFFFF;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-align: center;
  padding: 4px 0;
}

.lp-monthly-dow > span {
  white-space: nowrap;
}

.lp-monthly-cells {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: 1fr;
}

.lp-monthly-cell {
  border-right: 1px solid var(--rule, #E6ECF0);
  border-bottom: 1px solid var(--rule, #E6ECF0);
  padding: 3px 4px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.lp-monthly-cell:nth-child(7n) {
  border-right: none;
}

.lp-monthly-cell--empty {
  background: rgba(220, 229, 236, 0.22);
}

.lp-monthly-cell--today {
  background: rgba(248, 231, 158, 0.28);
}

.lp-ref-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 10px;
}

/* Mobile single-column refinements */
.lp-root[data-mobile-column='focus'] .lp-left-col {
  gap: 12px;
  overflow-y: visible;
  padding-right: 0;
  flex: 0 0 auto;
}

.lp-root[data-mobile-column='focus'] .lp-label,
.lp-root[data-mobile-column='calendar'] .lp-label {
  font-size: 10.5px;
  letter-spacing: 0.08em;
}

.lp-root[data-mobile-column='focus'] .lp-hand-input,
.lp-root[data-mobile-column='calendar'] .lp-hand-input {
  font-size: 15px;
  line-height: 1.4;
}

.lp-root[data-mobile-column='focus'] .lp-hand-textarea {
  font-size: 14px;
  line-height: 1.45;
  min-height: 56px;
}

.lp-root[data-mobile-column='focus'] .lp-focus-box {
  padding: 9px 12px 10px;
  border-radius: 8px;
}

.lp-root[data-mobile-column='focus'] .lp-box {
  padding: 9px 12px;
  border-radius: 8px;
}

.lp-root[data-mobile-column='focus'] .lp-section-block {
  gap: 5px;
}

.lp-root[data-mobile-column='focus'] .lp-goal-inline {
  gap: 6px;
  padding-bottom: 5px;
  flex-wrap: wrap;
}

.lp-root[data-mobile-column='focus'] .lp-task-row {
  min-height: 30px;
  padding: 4px 0;
  gap: 9px;
}

.lp-root[data-mobile-column='focus'] .lp-task-circle {
  width: 18px;
  height: 18px;
}

.lp-root[data-mobile-column='focus'] .lp-task-text {
  font-size: 14.5px;
  line-height: 1.35;
}

.lp-root[data-mobile-column='focus'] .lp-habit-wrap {
  border-radius: 7px;
}

.lp-root[data-mobile-column='focus'] .lp-habit-header-btn,
.lp-root[data-mobile-column='focus'] .lp-habit-days-header {
  height: 24px;
  font-size: 9px;
  padding: 0 7px;
}

.lp-root[data-mobile-column='focus'] .lp-habit-col-days {
  flex: 0 1 126px;
}

.lp-root[data-mobile-column='focus'] .lp-habit-days-inner {
  width: max(100%, 126px);
}

.lp-root[data-mobile-column='focus'] .lp-habit-name,
.lp-root[data-mobile-column='focus'] .lp-habit-days-row,
.lp-root[data-mobile-column='focus'] .lp-habit-reward {
  height: 26px;
}

.lp-root[data-mobile-column='focus'] .lp-habit-input {
  font-size: 12.5px;
}

.lp-root[data-mobile-column='focus'] .lp-habit-dot {
  width: 12px;
  height: 12px;
}

.lp-root[data-mobile-column='focus'] .lp-notes-trio {
  grid-template-rows: none;
  grid-auto-rows: minmax(78px, auto);
  gap: 10px;
  flex: 0 0 auto;
  min-height: auto;
}

.lp-root[data-mobile-column='focus'] .lp-note-box {
  padding: 9px 11px;
  border-radius: 8px;
  gap: 4px;
}

.lp-root[data-mobile-column='focus'] .lp-bottom-split {
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 10px;
}

.lp-root[data-mobile-column='focus'] .lp-mood-row {
  row-gap: 6px;
  padding-top: 4px;
}

.lp-root[data-mobile-column='focus'] .lp-mood-btn {
  width: 28px;
  height: 28px;
}

.lp-root[data-mobile-column='calendar'] .lp-right-col {
  gap: 10px;
  flex: 0 0 auto;
  min-height: auto;
}

.lp-root[data-mobile-column='calendar'] .lp-date-header {
  gap: 8px;
  padding-bottom: 5px;
}

.lp-root[data-mobile-column='calendar'] .lp-day-pills {
  padding: 4px 10px;
}

.lp-root[data-mobile-column='calendar'] .lp-day-btn {
  width: 28px;
  height: 28px;
  font-size: 11px;
}

.lp-root[data-mobile-column='calendar'] .lp-schedule-wrap {
  flex: 0 0 auto;
  min-height: auto;
}

.lp-root[data-mobile-column='calendar'] .lp-schedule-grid {
  height: auto;
  grid-template-rows: repeat(37, minmax(24px, auto));
}

.lp-root[data-mobile-column='calendar'] .lp-slot-row {
  min-height: 24px;
}

.lp-root[data-mobile-column='calendar'] .lp-slot-time {
  width: 36px;
  font-size: 10px;
  padding-left: 2px;
}

.lp-root[data-mobile-column='calendar'] .lp-blocks-layer {
  left: 38px;
  right: 2px;
}

.lp-root[data-mobile-column='calendar'] .lp-block-input {
  font-size: 13px;
  padding: 0 64px 0 0;
}

.lp-root[data-mobile-column='calendar'] .lp-time-badge {
  font-size: 9px;
  padding: 1px 5px;
}

.lp-root[data-mobile-column='calendar'] .lp-block-popover {
  width: min(260px, calc(100% - 8px));
}

.lp-root[data-mobile-column='focus'] .lp-footer-watermark,
.lp-root[data-mobile-column='calendar'] .lp-footer-watermark {
  margin-top: 10px;
  font-size: 8.5px;
}
`;

function HandCircleSlash({ done, color }: { done: boolean; color: string }) {
  return (
    <span
      style={{
        width: '100%',
        height: '100%',
        borderRadius: '999px',
        backgroundColor: color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      {done && (
        <svg
          width="15"
          height="15"
          viewBox="0 0 15 15"
          fill="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -1,
            width: 'calc(100% + 2px)',
            height: 'calc(100% + 2px)',
            pointerEvents: 'none',
          }}
        >
          <path
            d="M3 12.2C5.4 9.1 8.8 5.3 12.2 2.6"
            stroke="#24323A"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}

function MoodFaceIcon({ index }: { index: number }) {
  // 0: very sad, 1: sad, 2: neutral, 3: happy, 4: beaming
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.5" />
      {index === 0 && (
        <>
          <path d="M8 9.2L9.8 10.3M16 9.2L14.2 10.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="9" cy="11.3" r="0.8" fill="currentColor" />
          <circle cx="15" cy="11.3" r="0.8" fill="currentColor" />
          <path d="M8.3 16.4C9.5 14.3 14.5 14.3 15.7 16.4" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </>
      )}
      {index === 1 && (
        <>
          <circle cx="9.2" cy="10.2" r="1" fill="currentColor" />
          <circle cx="14.8" cy="10.2" r="1" fill="currentColor" />
          <path d="M8.8 15.8C10.1 14.4 13.9 14.4 15.2 15.8" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </>
      )}
      {index === 2 && (
        <>
          <circle cx="9.2" cy="10.2" r="1" fill="currentColor" />
          <circle cx="14.8" cy="10.2" r="1" fill="currentColor" />
          <path d="M8.8 15.1H15.2" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </>
      )}
      {index === 3 && (
        <>
          <circle cx="9.2" cy="10" r="1" fill="currentColor" />
          <circle cx="14.8" cy="10" r="1" fill="currentColor" />
          <path d="M8.5 14.3C9.8 16.2 14.2 16.2 15.5 14.3" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </>
      )}
      {index === 4 && (
        <>
          <path d="M8.1 10.4C8.6 9.3 9.9 9.3 10.4 10.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13.6 10.4C14.1 9.3 15.4 9.3 15.9 10.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M8.2 13.8C9.2 17.1 14.8 17.1 15.8 13.8Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

function normalizeHabitRows(habits: HabitRow[]): HabitRow[] {
  const rows: HabitRow[] = [];
  for (let i = 0; i < 10; i++) {
    if (habits[i]) {
      rows.push(habits[i]);
    } else {
      rows.push({
        id: `habit-slot-${i}`,
        habit: '',
        days: [false, false, false, false, false, false, false],
        reward: '',
      });
    }
  }
  return rows;
}

const MONTHS_2026: Array<{
  key: string;
  label: string;
  days: number;
  startDow: number; // 0=Sun..6=Sat
}> = [
  { key: 'JAN', label: 'January', days: 31, startDow: 4 },
  { key: 'FEB', label: 'February', days: 28, startDow: 0 },
  { key: 'MAR', label: 'March', days: 31, startDow: 0 },
  { key: 'APR', label: 'April', days: 30, startDow: 3 },
  { key: 'MAY', label: 'May', days: 31, startDow: 5 },
  { key: 'JUN', label: 'June', days: 30, startDow: 1 },
  { key: 'JUL', label: 'July', days: 31, startDow: 3 },
  { key: 'AUG', label: 'August', days: 31, startDow: 6 },
  { key: 'SEP', label: 'September', days: 30, startDow: 2 },
  { key: 'OCT', label: 'October', days: 31, startDow: 4 },
  { key: 'NOV', label: 'November', days: 30, startDow: 0 },
  { key: 'DEC', label: 'December', days: 31, startDow: 2 },
];

export function LeftPage({
  spread,
  activeSection,
  onChangeSpread,
  onSelectSection,
  mobileColumn = 'all',
  lockLayout = false,
  onSelectDay,
  dailyActionRequest = null,
}: LeftPageProps) {
  const [newlyAddedBlockId, setNewlyAddedBlockId] = useState<string | null>(null);
  const [newlyAddedTaskId, setNewlyAddedTaskId] = useState<string | null>(null);
  const [expandedHabitCol, setExpandedHabitCol] = useState<'none' | 'habit' | 'reward'>('none');
  const [sectionNotes, setSectionNotes] = useState<SectionNotesState>(loadSectionNotes);
  const [selectedCalendarMonth, setSelectedCalendarMonth] = useState<'NOV' | 'DEC'>(() =>
    spread.tabId.startsWith('dec') ? 'DEC' : 'NOV',
  );
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [hoveredStickerId, setHoveredStickerId] = useState<string | null>(null);
  const [stickerDrag, setStickerDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [stickerResize, setStickerResize] = useState<{ id: string; width: number } | null>(null);
  const [stickerRotate, setStickerRotate] = useState<{ id: string; rotation: number } | null>(null);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const popoverLabelInputRef = useRef<HTMLInputElement | null>(null);
  const stickerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const blockInputRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});
  const taskInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const habitInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const selfMaintenanceRef = useRef<HTMLTextAreaElement | null>(null);
  const bestThingRef = useRef<HTMLTextAreaElement | null>(null);
  const todayLearnedRef = useRef<HTMLTextAreaElement | null>(null);
  const scheduleWrapRef = useRef<HTMLDivElement | null>(null);
  const handledActionIdRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(sectionNotes));
    } catch {
      // Ignore quota errors
    }
  }, [sectionNotes]);

  useEffect(() => {
    if (spread.tabId.startsWith('dec')) {
      setSelectedCalendarMonth('DEC');
    } else if (spread.tabId.startsWith('nov')) {
      setSelectedCalendarMonth('NOV');
    }
    setEditingBlockId(null);
    setSelectedStickerId(null);
  }, [spread.tabId]);

  useEffect(() => {
    if (newlyAddedBlockId) {
      if (popoverLabelInputRef.current) {
        popoverLabelInputRef.current.focus();
        setNewlyAddedBlockId(null);
      } else if (blockInputRefs.current[newlyAddedBlockId]) {
        blockInputRefs.current[newlyAddedBlockId]?.focus();
        setNewlyAddedBlockId(null);
      }
    }
  }, [newlyAddedBlockId, editingBlockId, spread.timeBlocks]);

  useEffect(() => {
    if (newlyAddedTaskId && taskInputRefs.current[newlyAddedTaskId]) {
      taskInputRefs.current[newlyAddedTaskId]?.focus();
      setNewlyAddedTaskId(null);
    }
  }, [newlyAddedTaskId, spread.gamechangerTasks, spread.personalTasks, spread.workTasks]);

  useEffect(() => {
    if (!dailyActionRequest || dailyActionRequest.id === handledActionIdRef.current) return;
    handledActionIdRef.current = dailyActionRequest.id;
    const { action } = dailyActionRequest;

    if (action === 'add-task') {
      const emptyTask = spread.gamechangerTasks.find(t => !t.text.trim())
        ?? spread.personalTasks.find(t => !t.text.trim())
        ?? spread.workTasks.find(t => !t.text.trim());
      if (emptyTask && taskInputRefs.current[emptyTask.id]) {
        const el = taskInputRefs.current[emptyTask.id];
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.focus();
      } else {
        const newId = `personalTasks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        onChangeSpread(prev => ({
          ...prev,
          personalTasks: [...prev.personalTasks, { id: newId, text: '', done: false }],
        }));
        setNewlyAddedTaskId(newId);
      }
      return;
    }

    if (action === 'add-habit') {
      const rows = normalizeHabitRows(spread.habits);
      const emptyIdx = rows.findIndex(r => !r.habit.trim());
      const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
      const el = habitInputRefs.current[targetIdx];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }

    if (action === 'focus-self-maintenance') {
      selfMaintenanceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      selfMaintenanceRef.current?.focus();
      return;
    }

    if (action === 'focus-best-thing') {
      bestThingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      bestThingRef.current?.focus();
      return;
    }

    if (action === 'focus-today-learned') {
      todayLearnedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      todayLearnedRef.current?.focus();
      return;
    }

    if (action === 'add-schedule-block') {
      const occupied = new Set<number>();
      for (const b of spread.timeBlocks) {
        for (let s = b.startSlot; s < b.startSlot + b.span; s++) occupied.add(s);
      }
      const preferredStart = Math.min(TIME_SLOTS.length - 1, Math.max(0, (new Date().getHours() - 5) * 2));
      let chosenSlot = -1;
      for (let s = preferredStart; s < TIME_SLOTS.length; s++) {
        if (!occupied.has(s)) { chosenSlot = s; break; }
      }
      if (chosenSlot < 0) {
        for (let s = 0; s < preferredStart; s++) {
          if (!occupied.has(s)) { chosenSlot = s; break; }
        }
      }
      handleAddTimeBlock(chosenSlot >= 0 ? chosenSlot : 8);
      scheduleWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    if (action === 'schedule-today') {
      onSelectDay?.(new Date().getDay());
    }
  }, [dailyActionRequest]);

  useEffect(() => {
    if (!editingBlockId) return;

    const handleDocPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (popoverRef.current?.contains(target)) return;
      if (target?.closest(`[data-time-block-id="${editingBlockId}"]`)) return;
      setEditingBlockId(null);
    };

    const handleDocKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingBlockId(null);
      }
    };

    document.addEventListener('pointerdown', handleDocPointerDown);
    document.addEventListener('keydown', handleDocKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleDocPointerDown);
      document.removeEventListener('keydown', handleDocKeyDown);
    };
  }, [editingBlockId]);

  useEffect(() => {
    if (!selectedStickerId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedStickerId(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedStickerId]);

  const updateTaskList = (
    field: 'gamechangerTasks' | 'personalTasks' | 'workTasks',
    taskId: string,
    patch: Partial<TaskItem>,
  ) => {
    onChangeSpread((prev) => ({
      ...prev,
      [field]: prev[field].map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  };

  const handleTaskKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    field: 'gamechangerTasks' | 'personalTasks' | 'workTasks',
    index: number,
  ) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) {
      return;
    }
    e.preventDefault();
    const newId = `${field}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onChangeSpread((prev) => {
      const next = [...prev[field]];
      next.splice(index + 1, 0, { id: newId, text: '', done: false });
      return { ...prev, [field]: next };
    });
    setNewlyAddedTaskId(newId);
  };

  const updateHabitRow = (rowIndex: number, updater: (row: HabitRow) => HabitRow) => {
    onChangeSpread((prev) => {
      const normalized = normalizeHabitRows(prev.habits);
      normalized[rowIndex] = updater(normalized[rowIndex]);
      return { ...prev, habits: [...normalized, ...prev.habits.slice(10)] };
    });
  };

  const handleAddTimeBlock = (slotIndex: number) => {
    const newId = `tb-${Date.now()}`;
    const span = slotIndex >= TIME_SLOTS.length - 1 ? 1 : 2;
    const newBlock: TimeBlock = {
      id: newId,
      startSlot: slotIndex,
      span,
      label: '',
      borderColor: 'teal',
      hasBracket: false,
    };
    onChangeSpread((prev) => ({
      ...prev,
      timeBlocks: [...prev.timeBlocks, newBlock],
    }));
    setSelectedStickerId(null);
    setEditingBlockId(newId);
    setNewlyAddedBlockId(newId);
  };

  const updateTimeBlock = (blockId: string, patch: Partial<TimeBlock>) => {
    onChangeSpread((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const removeTimeBlock = (blockId: string) => {
    onChangeSpread((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((b) => b.id !== blockId),
    }));
    if (editingBlockId === blockId) {
      setEditingBlockId(null);
    }
  };

  type LeftSticker = SpreadData['leftStickers'][number];

  const deleteLeftSticker = (stickerId: string) => {
    onChangeSpread((prev) => ({
      ...prev,
      leftStickers: prev.leftStickers.filter((st) => st.id !== stickerId),
    }));
    if (selectedStickerId === stickerId) setSelectedStickerId(null);
    if (hoveredStickerId === stickerId) setHoveredStickerId(null);
  };

  const handleStartStickerDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: LeftSticker,
  ) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-sticker-control="true"]')) return;

    const shell = shellRef.current;
    if (!shell) return;

    e.preventDefault();
    e.stopPropagation();
    setEditingBlockId(null);
    setSelectedStickerId(sticker.id);

    const shellRect = shell.getBoundingClientRect();
    const stickerRect = e.currentTarget.getBoundingClientRect();
    const stickerHeightPct =
      shellRect.height > 0 ? (stickerRect.height / shellRect.height) * 100 : 12;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = sticker.x;
    const origY = sticker.y;
    const maxX = Math.max(2, 100 - sticker.width);
    const maxY = Math.max(2, 98 - Math.min(stickerHeightPct, 90));

    let latestX = origX;
    let latestY = origY;
    let moved = false;

    setStickerDrag({ id: sticker.id, x: origX, y: origY });

    const handlePointerMove = (moveEv: PointerEvent) => {
      const dxPx = moveEv.clientX - startClientX;
      const dyPx = moveEv.clientY - startClientY;
      if (!moved && Math.hypot(dxPx, dyPx) < 2) return;
      moved = true;

      const dxPct = shellRect.width > 0 ? (dxPx / shellRect.width) * 100 : 0;
      const dyPct = shellRect.height > 0 ? (dyPx / shellRect.height) * 100 : 0;
      latestX = Math.round(Math.min(maxX, Math.max(0, origX + dxPct)) * 10) / 10;
      latestY = Math.round(Math.min(maxY, Math.max(0, origY + dyPct)) * 10) / 10;
      setStickerDrag({ id: sticker.id, x: latestX, y: latestY });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setStickerDrag(null);
      if (!moved) return;
      onChangeSpread((prev) => ({
        ...prev,
        leftStickers: prev.leftStickers.map((st) =>
          st.id === sticker.id ? { ...st, x: latestX, y: latestY } : st,
        ),
      }));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleStartStickerResize = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: LeftSticker,
  ) => {
    if (e.button !== 0) return;
    const shell = shellRef.current;
    const stickerEl = stickerRefs.current.get(sticker.id);
    if (!shell || !stickerEl) return;

    e.preventDefault();
    e.stopPropagation();
    setSelectedStickerId(sticker.id);

    const shellRect = shell.getBoundingClientRect();
    const origWpx = stickerEl.offsetWidth;
    const origHpx = stickerEl.offsetHeight;
    const origWidth = sticker.width;
    const maxW = Math.max(10, Math.min(60, 100 - sticker.x));
    const minW = 8;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const rad = (-(sticker.rotation ?? 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const aspect = origHpx / Math.max(1, origWpx);

    let latestWidth = origWidth;
    let resized = false;

    setStickerResize({ id: sticker.id, width: origWidth });

    const handlePointerMove = (moveEv: PointerEvent) => {
      const dxPx = moveEv.clientX - startClientX;
      const dyPx = moveEv.clientY - startClientY;
      if (!resized && Math.hypot(dxPx, dyPx) < 1.5) return;
      resized = true;

      const localDxPx = dxPx * cos - dyPx * sin;
      const localDyPx = dxPx * sin + dyPx * cos;
      const scaleDeltaPx = (localDxPx + localDyPx * aspect) / (1 + aspect * aspect);
      const dWidthPct = shellRect.width > 0 ? (scaleDeltaPx / shellRect.width) * 100 : 0;

      latestWidth = Math.round(Math.min(maxW, Math.max(minW, origWidth + dWidthPct)) * 10) / 10;
      setStickerResize({ id: sticker.id, width: latestWidth });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setStickerResize(null);
      if (!resized) return;
      onChangeSpread((prev) => ({
        ...prev,
        leftStickers: prev.leftStickers.map((st) =>
          st.id === sticker.id ? { ...st, width: latestWidth } : st,
        ),
      }));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleStartStickerRotate = (
    e: React.PointerEvent<HTMLButtonElement>,
    sticker: LeftSticker,
  ) => {
    if (e.button !== 0) return;
    const stickerEl = stickerRefs.current.get(sticker.id);
    if (!stickerEl) return;

    e.preventDefault();
    e.stopPropagation();
    setSelectedStickerId(sticker.id);

    const rect = stickerEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let latestRotation = sticker.rotation ?? 0;
    let rotated = false;
    const startClientX = e.clientX;
    const startClientY = e.clientY;

    setStickerRotate({ id: sticker.id, rotation: latestRotation });

    const handlePointerMove = (moveEv: PointerEvent) => {
      if (
        !rotated &&
        Math.hypot(moveEv.clientX - startClientX, moveEv.clientY - startClientY) < 1.5
      ) {
        return;
      }
      rotated = true;

      const dx = moveEv.clientX - centerX;
      const dy = moveEv.clientY - centerY;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;
      latestRotation = deg;
      setStickerRotate({ id: sticker.id, rotation: latestRotation });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setStickerRotate(null);
      if (!rotated) return;
      onChangeSpread((prev) => ({
        ...prev,
        leftStickers: prev.leftStickers.map((st) =>
          st.id === sticker.id ? { ...st, rotation: latestRotation } : st,
        ),
      }));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const editingBlock = editingBlockId
    ? spread.timeBlocks.find((b) => b.id === editingBlockId) ?? null
    : null;

  const habitRows = normalizeHabitRows(spread.habits);

  if (activeSection !== 'DAILY') {
    return (
      <div className="lp-shell lp-root" data-mobile-column={mobileColumn}>
        <style>{LEFT_PAGE_CSS}</style>
        {activeSection === 'ROADMAP' && (
          <div className="lp-sec-page">
            <div className="lp-sec-header">
              <div className="lp-sec-heading">
                <span className="lp-sec-title highlighter-strip">Passion Roadmap</span>
                <span className="lp-sec-sub">Dream across horizons</span>
              </div>
              <button
                type="button"
                className="lp-back-pill"
                onClick={() => onSelectSection('DAILY')}
              >
                <ArrowLeft size={11} />
                Daily Spread
              </button>
            </div>

            <div className="lp-quad-grid">
              {(
                [
                  {
                    key: 'threeMonths',
                    label: '3 Months',
                    bg: '#CFDCE4',
                    prompt: 'Immediate experiments & craft',
                  },
                  {
                    key: 'oneYear',
                    label: '1 Year',
                    bg: '#F8E79E',
                    prompt: 'Momentum & creative direction',
                  },
                  {
                    key: 'threeYears',
                    label: '3 Years',
                    bg: '#EFE5B8',
                    prompt: 'Projects, lifestyle & community',
                  },
                  {
                    key: 'lifetime',
                    label: 'Lifetime',
                    bg: '#DDD8CA',
                    prompt: 'North star & enduring values',
                  },
                ] as const
              ).map((q) => (
                <div key={q.key} className="lp-sec-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, minWidth: 0 }}>
                    <span className="lp-sec-card-badge" style={{ background: q.bg, color: '#24323A' }}>
                      {q.label}
                    </span>
                    <span
                      className="lp-label"
                      style={{
                        fontSize: 7.5,
                        color: '#8E9CA6',
                        flexShrink: 1,
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {q.prompt}
                    </span>
                  </div>
                  <textarea
                    className="lp-hand-textarea lp-ruled-paper"
                    value={sectionNotes.roadmap[q.key]}
                    onChange={(e) =>
                      setSectionNotes((prev) => ({
                        ...prev,
                        roadmap: { ...prev.roadmap, [q.key]: e.target.value },
                      }))
                    }
                    placeholder={`Write your ${q.label.toLowerCase()} vision...`}
                  />
                </div>
              ))}
            </div>

            <div className="lp-footer-watermark">© 2026 NOTEBOOK STUDIO</div>
          </div>
        )}

        {activeSection === 'YEAR' && (
          <div className="lp-sec-page">
            <div className="lp-sec-header">
              <div className="lp-sec-heading">
                <span className="lp-sec-title highlighter-strip">2026 Year Overview</span>
                <span className="lp-sec-sub">Key milestones & seasonal rhythm</span>
              </div>
              <button
                type="button"
                className="lp-back-pill"
                onClick={() => onSelectSection('DAILY')}
              >
                <ArrowLeft size={11} />
                Daily Spread
              </button>
            </div>

            <div className="lp-box" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <span className="lp-label" style={{ whiteSpace: 'nowrap' }}>
                YEAR THEME:
              </span>
              <input
                type="text"
                className="lp-hand-input"
                value={sectionNotes.yearFocus}
                onChange={(e) =>
                  setSectionNotes((prev) => ({ ...prev, yearFocus: e.target.value }))
                }
              />
            </div>

            <div className="lp-year-grid">
              {MONTHS_2026.map((m) => {
                const isHighlight = m.key === 'NOV' || m.key === 'DEC';
                const totalCells = m.startDow + m.days;
                const cells = Array.from({ length: totalCells }, (_, i) =>
                  i < m.startDow ? null : i - m.startDow + 1,
                );
                return (
                  <div
                    key={m.key}
                    className={`lp-month-mini ${isHighlight ? 'lp-month-mini--active' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="lp-label" style={{ color: isHighlight ? '#1B3644' : '#3A464D' }}>
                        {m.label}
                      </span>
                      {isHighlight && (
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 999,
                            background: m.key === 'NOV' ? '#8DA2AF' : '#2D6072',
                          }}
                        />
                      )}
                    </div>
                    <div className="lp-mini-cal-grid">
                      {cells.map((day, idx) => (
                        <span
                          key={idx}
                          style={{
                            lineHeight: 1.15,
                            fontWeight:
                              (m.key === 'NOV' && day === 22) || (m.key === 'DEC' && day === 26)
                                ? 800
                                : 500,
                            background:
                              (m.key === 'NOV' && day === 22) || (m.key === 'DEC' && day === 26)
                                ? '#F8E79E'
                                : 'transparent',
                            borderRadius: 3,
                            color: day ? '#3A464D' : 'transparent',
                          }}
                        >
                          {day ?? '.'}
                        </span>
                      ))}
                    </div>
                    <input
                      type="text"
                      className="lp-habit-input"
                      style={{
                        marginTop: 'auto',
                        borderTop: '1px solid #EAEFF3',
                        paddingTop: 3,
                        fontSize: 10,
                      }}
                      value={sectionNotes.yearMilestones[m.key] ?? ''}
                      onChange={(e) =>
                        setSectionNotes((prev) => ({
                          ...prev,
                          yearMilestones: {
                            ...prev.yearMilestones,
                            [m.key]: e.target.value,
                          },
                        }))
                      }
                      placeholder="Milestone..."
                    />
                  </div>
                );
              })}
            </div>

            <div className="lp-footer-watermark">© 2026 NOTEBOOK STUDIO</div>
          </div>
        )}

        {activeSection === 'MONTHLY' && (() => {
          const monthInfo =
            selectedCalendarMonth === 'DEC'
              ? MONTHS_2026[11]
              : MONTHS_2026[10];
          const totalSlots = Math.ceil((monthInfo.startDow + monthInfo.days) / 7) * 7;
          const prefix = selectedCalendarMonth.toLowerCase();
          return (
            <div className="lp-sec-page">
              <div className="lp-sec-header">
                <div className="lp-sec-heading" style={{ alignItems: 'center', gap: 10 }}>
                  <span className="lp-sec-title highlighter-strip">
                    {monthInfo.label} 2026
                  </span>
                  <div style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
                    {(['NOV', 'DEC'] as const).map((mk) => (
                      <button
                        key={mk}
                        type="button"
                        onClick={() => setSelectedCalendarMonth(mk)}
                        style={{
                          border: '1px solid var(--theme-border, #C8D2D9)',
                          background: selectedCalendarMonth === mk ? 'var(--theme-cover, #24323A)' : 'var(--theme-paper-raised, #FDFDFB)',
                          color: selectedCalendarMonth === mk ? '#FFFFFF' : 'var(--theme-text, #3A464D)',
                          borderRadius: 999,
                          padding: '2px 8px',
                          fontSize: 9,
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          cursor: 'pointer',
                        }}
                      >
                        {mk}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="lp-back-pill"
                  onClick={() => onSelectSection('DAILY')}
                >
                  <ArrowLeft size={11} />
                  Daily Spread
                </button>
              </div>

              <div className="lp-monthly-layout">
                <div className="lp-monthly-cal">
                  <div className="lp-monthly-dow">
                    {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>
                  <div className="lp-monthly-cells">
                    {Array.from({ length: totalSlots }, (_, idx) => {
                      const dayNum = idx - monthInfo.startDow + 1;
                      const inMonth = dayNum >= 1 && dayNum <= monthInfo.days;
                      const cellKey = `${prefix}-${dayNum}`;
                      const isFeatured =
                        (prefix === 'nov' && dayNum === 22) ||
                        (prefix === 'dec' && dayNum === 26);

                      if (!inMonth) {
                        return <div key={idx} className="lp-monthly-cell lp-monthly-cell--empty" />;
                      }

                      return (
                        <div
                          key={idx}
                          className={`lp-monthly-cell ${isFeatured ? 'lp-monthly-cell--today' : ''}`}
                        >
                          <span
                            style={{
                              fontSize: 8.5,
                              fontWeight: isFeatured ? 800 : 700,
                              color: isFeatured ? '#1B3644' : '#5D6B74',
                              lineHeight: 1.1,
                            }}
                          >
                            {dayNum}
                          </span>
                          <textarea
                            className="lp-hand-textarea"
                            style={{ fontSize: 9.5, lineHeight: 1.15, marginTop: 1 }}
                            value={sectionNotes.monthlyDays[cellKey] ?? ''}
                            onChange={(e) =>
                              setSectionNotes((prev) => ({
                                ...prev,
                                monthlyDays: {
                                  ...prev.monthlyDays,
                                  [cellKey]: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
                  <div className="lp-sec-card" style={{ flex: 1 }}>
                    <span className="lp-label">Monthly Goals</span>
                    <textarea
                      className="lp-hand-textarea lp-ruled-paper"
                      value={sectionNotes.monthlyGoals}
                      onChange={(e) =>
                        setSectionNotes((prev) => ({ ...prev, monthlyGoals: e.target.value }))
                      }
                    />
                  </div>
                  <div className="lp-sec-card" style={{ flex: 0.9 }}>
                    <span className="lp-label">Key Dates</span>
                    <textarea
                      className="lp-hand-textarea lp-ruled-paper"
                      value={sectionNotes.monthlyNotes.keyDates ?? ''}
                      onChange={(e) =>
                        setSectionNotes((prev) => ({
                          ...prev,
                          monthlyNotes: { ...prev.monthlyNotes, keyDates: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="lp-sec-card" style={{ flex: 'none' }}>
                    <span className="lp-label">Habit Focus</span>
                    <input
                      type="text"
                      className="lp-hand-input"
                      value={sectionNotes.monthlyNotes.habitFocus ?? ''}
                      onChange={(e) =>
                        setSectionNotes((prev) => ({
                          ...prev,
                          monthlyNotes: { ...prev.monthlyNotes, habitFocus: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="lp-footer-watermark">© 2026 NOTEBOOK STUDIO</div>
            </div>
          );
        })()}

        {activeSection === 'REFLECTION' && (
          <div className="lp-sec-page">
            <div className="lp-sec-header">
              <div className="lp-sec-heading">
                <span className="lp-sec-title highlighter-strip">Monthly Reflection</span>
                <span className="lp-sec-sub">Pause, notice, and reset gently</span>
              </div>
              <button
                type="button"
                className="lp-back-pill"
                onClick={() => onSelectSection('DAILY')}
              >
                <ArrowLeft size={11} />
                Daily Spread
              </button>
            </div>

            <div className="lp-ref-grid">
              {(
                [
                  {
                    key: 'biggestWins',
                    title: 'Biggest Wins',
                    tint: '#CFDCE4',
                  },
                  {
                    key: 'lessonsLearned',
                    title: 'Lessons Learned',
                    tint: '#EFE5B8',
                  },
                  {
                    key: 'workedDidnt',
                    title: "What Worked / Didn't Work",
                    tint: '#DDD8CA',
                  },
                  {
                    key: 'nextMonthFocus',
                    title: 'Next Month Focus',
                    tint: '#F8E79E',
                  },
                ] as const
              ).map((item) => (
                <div key={item.key} className="lp-sec-card">
                  <span className="lp-sec-card-badge" style={{ background: item.tint, color: '#24323A' }}>
                    {item.title}
                  </span>
                  <textarea
                    className="lp-hand-textarea lp-ruled-paper"
                    value={sectionNotes.reflection[item.key]}
                    onChange={(e) =>
                      setSectionNotes((prev) => ({
                        ...prev,
                        reflection: { ...prev.reflection, [item.key]: e.target.value },
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="lp-box" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <span className="lp-label" style={{ whiteSpace: 'nowrap' }}>
                GRATITUDE NOTE:
              </span>
              <input
                type="text"
                className="lp-hand-input"
                value={sectionNotes.reflection.gratitude}
                onChange={(e) =>
                  setSectionNotes((prev) => ({
                    ...prev,
                    reflection: { ...prev.reflection, gratitude: e.target.value },
                  }))
                }
              />
            </div>

            <div className="lp-footer-watermark">© 2026 NOTEBOOK STUDIO</div>
          </div>
        )}
      </div>
    );
  }

  const showFocusCol = mobileColumn === 'all' || mobileColumn === 'focus';
  const showCalendarCol = mobileColumn === 'all' || mobileColumn === 'calendar';
  const showStickers = !lockLayout && (mobileColumn === 'all' || mobileColumn === 'calendar');

  return (
    <div
      className={`lp-shell lp-root${mobileColumn !== 'all' ? ` lp-root--${mobileColumn}` : ''}`}
      data-mobile-column={mobileColumn}
      onClick={() => setSelectedStickerId(null)}
    >
      <style>{LEFT_PAGE_CSS}</style>

      <div ref={shellRef} className="lp-daily-surface">
        <div className="lp-daily-grid">
          {/* LEFT COLUMN (56%) */}
          {showFocusCol && (
            <div className="lp-left-col">
          {/* 1. TODAY'S FOCUS */}
          <div className="lp-focus-box">
            <div className="lp-label" style={{ marginBottom: 2 }}>
              TODAY&apos;S FOCUS
            </div>
            <input
              type="text"
              className="lp-hand-input"
              aria-label="Today's Focus"
              value={spread.todaysFocus}
              onChange={(e) =>
                onChangeSpread((prev) => ({ ...prev, todaysFocus: e.target.value }))
              }
              placeholder="Write your main intention for today..."
            />
          </div>

          {/* 2. MY GAMECHANGER GOAL */}
          <div className="lp-section-block">
            <div className="lp-goal-inline">
              <span className="lp-label" style={{ whiteSpace: 'nowrap' }}>
                MY GAMECHANGER GOAL:
              </span>
              <input
                type="text"
                className="lp-hand-input"
                aria-label="My Gamechanger Goal"
                value={spread.gamechangerGoal}
                onChange={(e) =>
                  onChangeSpread((prev) => ({ ...prev, gamechangerGoal: e.target.value }))
                }
                placeholder="One needle-moving outcome..."
              />
            </div>
            <div className="lp-task-list">
              {spread.gamechangerTasks.map((task, idx) => (
                <div key={task.id} className="lp-task-row">
                  <button
                    type="button"
                    className="lp-task-circle"
                    aria-label={`Toggle gamechanger task ${idx + 1}`}
                    aria-pressed={task.done}
                    onClick={() =>
                      updateTaskList('gamechangerTasks', task.id, { done: !task.done })
                    }
                  >
                    <HandCircleSlash done={task.done} color="#C4D4DE" />
                  </button>
                  <input
                    ref={(el) => {
                      taskInputRefs.current[task.id] = el;
                    }}
                    type="text"
                    className={`lp-hand-input lp-task-text ${task.done ? 'lp-task-text--done' : ''}`}
                    value={task.text}
                    onChange={(e) =>
                      updateTaskList('gamechangerTasks', task.id, { text: e.target.value })
                    }
                    onKeyDown={(e) => handleTaskKeyDown(e, 'gamechangerTasks', idx)}
                    placeholder="Action step..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 3. PERSONAL */}
          <div className="lp-section-block">
            <div className="lp-label">PERSONAL</div>
            <div className="lp-task-list">
              {spread.personalTasks.map((task, idx) => (
                <div key={task.id} className="lp-task-row">
                  <button
                    type="button"
                    className="lp-task-circle"
                    aria-label={`Toggle personal task ${idx + 1}`}
                    aria-pressed={task.done}
                    onClick={() => updateTaskList('personalTasks', task.id, { done: !task.done })}
                  >
                    <HandCircleSlash done={task.done} color="#EFE5BA" />
                  </button>
                  <input
                    ref={(el) => {
                      taskInputRefs.current[task.id] = el;
                    }}
                    type="text"
                    className={`lp-hand-input lp-task-text ${task.done ? 'lp-task-text--done' : ''}`}
                    value={task.text}
                    onChange={(e) =>
                      updateTaskList('personalTasks', task.id, { text: e.target.value })
                    }
                    onKeyDown={(e) => handleTaskKeyDown(e, 'personalTasks', idx)}
                    placeholder="Personal task..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 4. WORK */}
          <div className="lp-section-block">
            <div className="lp-label">WORK</div>
            <div className="lp-task-list">
              {spread.workTasks.map((task, idx) => (
                <div key={task.id} className="lp-task-row">
                  <button
                    type="button"
                    className="lp-task-circle"
                    aria-label={`Toggle work task ${idx + 1}`}
                    aria-pressed={task.done}
                    onClick={() => updateTaskList('workTasks', task.id, { done: !task.done })}
                  >
                    <HandCircleSlash done={task.done} color="#C8D6DF" />
                  </button>
                  <input
                    ref={(el) => {
                      taskInputRefs.current[task.id] = el;
                    }}
                    type="text"
                    className={`lp-hand-input lp-task-text ${task.done ? 'lp-task-text--done' : ''}`}
                    value={task.text}
                    onChange={(e) =>
                      updateTaskList('workTasks', task.id, { text: e.target.value })
                    }
                    onKeyDown={(e) => handleTaskKeyDown(e, 'workTasks', idx)}
                    placeholder="Work task..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 5. FREE SPACE TO GROW (Habit Tracker Table — 10 rows) */}
          <div className="lp-section-block">
            <div className="lp-label">FREE SPACE TO GROW</div>
            <div className="lp-habit-wrap">
              <div className="lp-habit-table" data-expanded={expandedHabitCol}>
                <div className="lp-habit-col-name">
                  <button
                    type="button"
                    className={`lp-habit-header-btn lp-habit-header-btn--name ${
                      expandedHabitCol === 'habit' ? 'lp-habit-header-btn--active' : ''
                    }`}
                    aria-expanded={expandedHabitCol === 'habit'}
                    title={
                      expandedHabitCol === 'habit'
                        ? 'Collapse HABIT column'
                        : 'Expand HABIT column'
                    }
                    onClick={() =>
                      setExpandedHabitCol((prev) => (prev === 'habit' ? 'none' : 'habit'))
                    }
                  >
                    <span>HABIT</span>
                    <span className="lp-habit-expand-hint" aria-hidden="true">
                      ↔
                    </span>
                  </button>
                  {habitRows.map((row, rIdx) => (
                    <div key={row.id} className="lp-habit-name">
                      <input
                        ref={(el) => { habitInputRefs.current[rIdx] = el; }}
                        type="text"
                        className="lp-habit-input"
                        aria-label={`Habit ${rIdx + 1}`}
                        value={row.habit}
                        onChange={(e) =>
                          updateHabitRow(rIdx, (curr) => ({ ...curr, habit: e.target.value }))
                        }
                        placeholder={rIdx === 0 ? 'Habit...' : ''}
                      />
                    </div>
                  ))}
                </div>

                <div className="lp-habit-col-days">
                  <div className="lp-habit-days-inner">
                    <div className="lp-habit-days-header">
                      {HABIT_DAYS.map((d, i) => (
                        <span key={i}>{d}</span>
                      ))}
                    </div>
                    {habitRows.map((row, rIdx) => {
                      const dotColor = rIdx % 2 === 0 ? '#9BB6C5' : '#E9D99B';
                      return (
                        <div key={row.id} className="lp-habit-days-row">
                          {row.days.map((checked, dIdx) => (
                            <button
                              key={dIdx}
                              type="button"
                              className="lp-habit-cell"
                              aria-label={`${row.habit || `Habit ${rIdx + 1}`} ${HABIT_DAYS[dIdx]}`}
                              aria-pressed={checked}
                              onClick={() =>
                                updateHabitRow(rIdx, (curr) => {
                                  const nextDays: HabitRow['days'] = [
                                    ...curr.days,
                                  ] as HabitRow['days'];
                                  nextDays[dIdx] = !nextDays[dIdx];
                                  return { ...curr, days: nextDays };
                                })
                              }
                            >
                              <span
                                className="lp-habit-dot"
                                style={{
                                  backgroundColor: checked ? dotColor : 'transparent',
                                  border: checked ? 'none' : '1px solid rgba(155, 182, 197, 0.25)',
                                }}
                              />
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lp-habit-col-reward">
                  <button
                    type="button"
                    className={`lp-habit-header-btn lp-habit-header-btn--reward ${
                      expandedHabitCol === 'reward' ? 'lp-habit-header-btn--active' : ''
                    }`}
                    aria-expanded={expandedHabitCol === 'reward'}
                    title={
                      expandedHabitCol === 'reward'
                        ? 'Collapse REWARD column'
                        : 'Expand REWARD column'
                    }
                    onClick={() =>
                      setExpandedHabitCol((prev) => (prev === 'reward' ? 'none' : 'reward'))
                    }
                  >
                    <span>REWARD</span>
                    <span className="lp-habit-expand-hint" aria-hidden="true">
                      ↔
                    </span>
                  </button>
                  {habitRows.map((row, rIdx) => (
                    <div key={row.id} className="lp-habit-reward">
                      <input
                        ref={(el) => { habitInputRefs.current[rIdx] = el; }}
                        type="text"
                        className="lp-habit-input"
                        aria-label={`Reward ${rIdx + 1}`}
                        value={row.reward}
                        onChange={(e) =>
                          updateHabitRow(rIdx, (curr) => ({ ...curr, reward: e.target.value }))
                        }
                        placeholder={rIdx === 0 ? 'Reward...' : ''}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 6. SELF-MAINTENANCE / BEST THING THAT HAPPENED / TODAY I LEARNED */}
          <div className="lp-notes-trio">
            <div className="lp-note-box">
              <div className="lp-label">SELF-MAINTENANCE</div>
              <textarea
                ref={selfMaintenanceRef}
                className="lp-hand-textarea"
                aria-label="Self-Maintenance"
                value={spread.selfMaintenance}
                onChange={(e) =>
                  onChangeSpread((prev) => ({ ...prev, selfMaintenance: e.target.value }))
                }
                placeholder="Rest, movement, nourishment..."
              />
            </div>

            <div className="lp-note-box">
              <div className="lp-label">BEST THING THAT HAPPENED</div>
              <textarea
                ref={bestThingRef}
                className="lp-hand-textarea"
                aria-label="Best Thing That Happened"
                value={spread.bestThing}
                onChange={(e) =>
                  onChangeSpread((prev) => ({ ...prev, bestThing: e.target.value }))
                }
                placeholder="A bright moment today..."
              />
            </div>

            <div className="lp-note-box">
              <div className="lp-label">TODAY I LEARNED</div>
              <textarea
                ref={todayLearnedRef}
                className="lp-hand-textarea"
                aria-label="Today I Learned"
                value={spread.todayILearned}
                onChange={(e) =>
                  onChangeSpread((prev) => ({ ...prev, todayILearned: e.target.value }))
                }
                placeholder="One insight to keep..."
              />
            </div>
          </div>

          {/* 7. Bottom split row: TODAY IN ONE WORD + MOOD */}
          <div className="lp-bottom-split">
            <div className="lp-box" style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <div className="lp-label" style={{ textAlign: 'center' }}>
                TODAY IN ONE WORD
              </div>
              <input
                type="text"
                className="lp-hand-input"
                aria-label="Today in one word"
                style={{ textAlign: 'center', fontSize: mobileColumn === 'focus' ? 16 : 13 }}
                value={spread.todayInOneWord}
                onChange={(e) =>
                  onChangeSpread((prev) => ({ ...prev, todayInOneWord: e.target.value }))
                }
                placeholder="focused"
              />
            </div>

            <div className="lp-box" style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
              <div className="lp-label">MOOD:</div>
              <div className="lp-mood-row" role="radiogroup" aria-label="Daily Mood">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const isActive = spread.mood === idx;
                  const labels = ['Very sad', 'Sad', 'Neutral', 'Happy', 'Beaming'];
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={labels[idx]}
                      title={labels[idx]}
                      className={`lp-mood-btn ${isActive ? 'lp-mood-btn--active' : ''}`}
                      onClick={() => onChangeSpread((prev) => ({ ...prev, mood: idx }))}
                    >
                      <MoodFaceIcon index={idx} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
            </div>
          )}

          {/* RIGHT COLUMN (44%) */}
          {showCalendarCol && (
            <div className="lp-right-col">
          {/* 1. DATE */}
          <div className="lp-date-header">
            <span className="lp-label">DATE</span>
            <input
              type="text"
              className="lp-hand-input"
              aria-label="Date"
              style={{ fontSize: mobileColumn === 'calendar' ? 15.5 : 12.5 }}
              value={spread.dateLabel}
              onChange={(e) =>
                onChangeSpread((prev) => ({ ...prev, dateLabel: e.target.value }))
              }
            />
          </div>

          {/* 2. S M T W T F S pill bar */}
          <div className="lp-day-pills" role="radiogroup" aria-label="Day of week">
            {WEEKDAY_LETTERS.map((letter, idx) => {
              const active = spread.dayOfWeek === idx;
              return (
                <button
                  key={`${letter}-${idx}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`lp-day-btn ${active ? 'lp-day-btn--active' : ''}`}
                  onClick={() => onSelectDay ? onSelectDay(idx) : onChangeSpread((prev) => ({ ...prev, dayOfWeek: idx }))}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          {/* 3. 30-Minute Time-Blocking Schedule (5:00 to 11:00, 37 rows) */}
          <div className="lp-schedule-wrap" ref={scheduleWrapRef}>
            <div className="lp-schedule-grid">
              {TIME_SLOTS.map((time, idx) => {
                const isHour = idx % 2 === 0;
                return (
                  <div
                    key={`${time}-${idx}`}
                    className={`lp-slot-row ${isHour ? 'lp-slot-row--hour' : ''}`}
                    onClick={() => handleAddTimeBlock(idx)}
                    title={`Add time block at ${time}`}
                  >
                    <span className="lp-slot-time">{time}</span>
                    <div className="lp-slot-line" />
                  </div>
                );
              })}
            </div>

            {/* Positioned Time Blocks */}
            <div className="lp-blocks-layer">
              {spread.timeBlocks.map((block) => {
                const clampedStart = Math.max(0, Math.min(TIME_SLOTS.length - 1, block.startSlot));
                const maxSpan = TIME_SLOTS.length - clampedStart;
                const clampedSpan = Math.max(1, Math.min(maxSpan, block.span));
                const topPct = (clampedStart / TIME_SLOTS.length) * 100;
                const heightPct = (clampedSpan / TIME_SLOTS.length) * 100;
                const tone = BLOCK_BORDER_COLORS[block.borderColor ?? 'none'];
                const isTall = clampedSpan >= 3;
                const isEditing = editingBlockId === block.id;
                const timeRangeLabel = `${getSlotTimeLabel(clampedStart)}–${getSlotTimeLabel(
                  clampedStart + clampedSpan,
                )}`;

                return (
                  <div
                    key={block.id}
                    data-time-block-id={block.id}
                    className={`lp-time-block ${isEditing ? 'lp-time-block--editing' : ''}`}
                    style={{
                      top: `calc(${topPct}% + 1px)`,
                      height: `calc(${heightPct}% - 2px)`,
                      border: `1px solid ${tone.border}`,
                      borderLeft: `3px solid ${tone.accent}`,
                      backgroundColor: tone.bg,
                      alignItems: isTall ? 'flex-start' : 'center',
                      paddingTop: isTall ? 3 : 1,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStickerId(null);
                      setEditingBlockId(block.id);
                    }}
                  >
                    {block.hasBracket && (
                      <span className="lp-time-block-bracket" aria-hidden="true">
                        ↕
                      </span>
                    )}

                    {isTall ? (
                      <textarea
                        ref={(el) => {
                          blockInputRefs.current[block.id] = el;
                        }}
                        className="lp-block-input"
                        style={{ height: '100%' }}
                        value={block.label}
                        onChange={(e) => updateTimeBlock(block.id, { label: e.target.value })}
                        placeholder="Schedule block..."
                      />
                    ) : (
                      <input
                        ref={(el) => {
                          blockInputRefs.current[block.id] = el;
                        }}
                        type="text"
                        className="lp-block-input"
                        value={block.label}
                        onChange={(e) => updateTimeBlock(block.id, { label: e.target.value })}
                        placeholder="Schedule block..."
                      />
                    )}

                    <span className="lp-time-badge">{timeRangeLabel}</span>
                  </div>
                );
              })}
            </div>

            {/* Compact Floating Popover Editor */}
            {editingBlock &&
              (() => {
                const clampedStart = Math.max(
                  0,
                  Math.min(TIME_SLOTS.length - 1, editingBlock.startSlot),
                );
                const maxSpan = TIME_SLOTS.length - clampedStart;
                const clampedSpan = Math.max(1, Math.min(maxSpan, editingBlock.span));
                const endSlot = clampedStart + clampedSpan;
                const topPct = (clampedStart / TIME_SLOTS.length) * 100;
                const heightPct = (clampedSpan / TIME_SLOTS.length) * 100;
                const placeAbove = topPct >= 45;
                const currentColor = editingBlock.borderColor ?? 'none';

                return (
                  <div
                    ref={popoverRef}
                    className="lp-block-popover"
                    role="dialog"
                    aria-label="Edit time block"
                    style={
                      placeAbove
                        ? { bottom: `calc(${Math.max(4, 100 - topPct)}% + 6px)` }
                        : { top: `calc(${Math.min(72, topPct + heightPct)}% + 6px)` }
                    }
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span className="lp-label">TIME BLOCK</span>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: '#5D6B74',
                        }}
                      >
                        {getSlotTimeLabel(clampedStart)}–{getSlotTimeLabel(endSlot)}
                      </span>
                    </div>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className="lp-label" style={{ fontSize: 7.5, color: '#5D6B74' }}>
                        LABEL
                      </span>
                      <input
                        ref={popoverLabelInputRef}
                        type="text"
                        className="lp-popover-input"
                        value={editingBlock.label}
                        onChange={(e) =>
                          updateTimeBlock(editingBlock.id, { label: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            setEditingBlockId(null);
                          }
                        }}
                        placeholder="Schedule block..."
                      />
                    </label>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 6,
                      }}
                    >
                      <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span className="lp-label" style={{ fontSize: 7.5, color: '#5D6B74' }}>
                          START
                        </span>
                        <select
                          className="lp-popover-select"
                          aria-label="Start time"
                          value={clampedStart}
                          onChange={(e) => {
                            const nextStart = Number(e.target.value);
                            const nextMaxSpan = TIME_SLOTS.length - nextStart;
                            const nextSpan = Math.max(1, Math.min(nextMaxSpan, clampedSpan));
                            updateTimeBlock(editingBlock.id, {
                              startSlot: nextStart,
                              span: nextSpan,
                            });
                          }}
                        >
                          {TIME_SLOTS.map((time, idx) => (
                            <option key={`${time}-${idx}`} value={idx}>
                              {time}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span className="lp-label" style={{ fontSize: 7.5, color: '#5D6B74' }}>
                          END
                        </span>
                        <select
                          className="lp-popover-select"
                          aria-label="End time"
                          value={endSlot}
                          onChange={(e) => {
                            const nextEnd = Number(e.target.value);
                            const nextSpan = Math.max(1, nextEnd - clampedStart);
                            updateTimeBlock(editingBlock.id, { span: nextSpan });
                          }}
                        >
                          {Array.from(
                            { length: TIME_SLOTS.length - clampedStart },
                            (_, offset) => clampedStart + 1 + offset,
                          ).map((slotIdx) => (
                            <option key={slotIdx} value={slotIdx}>
                              {getSlotTimeLabel(slotIdx)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span className="lp-label" style={{ fontSize: 7.5, color: '#5D6B74' }}>
                        COLOR
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        {BLOCK_COLOR_OPTIONS.map((colorKey) => {
                          const opt = BLOCK_BORDER_COLORS[colorKey];
                          const isSelectedColor = currentColor === colorKey;
                          return (
                            <button
                              key={colorKey}
                              type="button"
                              aria-label={`${opt.label} frame color`}
                              aria-pressed={isSelectedColor}
                              title={opt.label}
                              className={`lp-popover-color-btn ${
                                isSelectedColor ? 'lp-popover-color-btn--active' : ''
                              }`}
                              style={{ background: opt.dot }}
                              onClick={() =>
                                updateTimeBlock(editingBlock.id, { borderColor: colorKey })
                              }
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        paddingTop: 4,
                        borderTop: '1px solid rgba(58, 70, 77, 0.12)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => removeTimeBlock(editingBlock.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          border: '1px solid rgba(181, 85, 74, 0.25)',
                          background: 'rgba(181, 85, 74, 0.08)',
                          color: '#B5554A',
                          borderRadius: 6,
                          padding: '3px 7px',
                          fontSize: 9.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={10} />
                        Delete
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingBlockId(null)}
                        style={{
                          border: 'none',
                          background: 'var(--theme-cover, #24323A)',
                          color: '#FFFFFF',
                          borderRadius: 6,
                          padding: '3.5px 10px',
                          fontSize: 9.5,
                          fontWeight: 700,
                          letterSpacing: '0.03em',
                          cursor: 'pointer',
                        }}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                );
              })()}
          </div>
            </div>
          )}
        </div>

        {/* 4. Left-page interactive floating stickers overlay */}
        {showStickers && spread.leftStickers.length > 0 && (
          <div className="lp-stickers-overlay">
          {spread.leftStickers.map((s) => {
            const isDragging = stickerDrag?.id === s.id;
            const isResizing = stickerResize?.id === s.id;
            const isRotating = stickerRotate?.id === s.id;
            const isSelected = selectedStickerId === s.id;
            const isActive =
              isSelected ||
              hoveredStickerId === s.id ||
              isDragging ||
              isResizing ||
              isRotating;

            const posX = isDragging ? stickerDrag.x : s.x;
            const posY = isDragging ? stickerDrag.y : s.y;
            const widthPct = isResizing ? stickerResize.width : s.width;
            const rotation = isRotating ? stickerRotate.rotation : s.rotation ?? 0;

            return (
              <div
                key={s.id}
                ref={(el) => {
                  if (el) {
                    stickerRefs.current.set(s.id, el);
                  } else {
                    stickerRefs.current.delete(s.id);
                  }
                }}
                className={`lp-sticker-item ${isActive ? 'lp-sticker-item--active' : ''}`}
                onPointerDown={(e) => handleStartStickerDrag(e, s)}
                onPointerEnter={() => setHoveredStickerId(s.id)}
                onPointerLeave={() =>
                  setHoveredStickerId((prev) => (prev === s.id ? null : prev))
                }
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingBlockId(null);
                  setSelectedStickerId(s.id);
                }}
                style={{
                  left: `${posX}%`,
                  top: `${posY}%`,
                  width: `${widthPct}%`,
                  zIndex: isDragging || isResizing || isRotating ? 35 : isSelected ? 28 : 22,
                  transform: `rotate(${rotation}deg) scale(${isDragging ? 1.03 : 1})`,
                  cursor: isDragging ? 'grabbing' : 'grab',
                  filter: isDragging
                    ? 'drop-shadow(0 10px 18px rgba(24, 44, 54, 0.22))'
                    : undefined,
                }}
              >
                {isActive && (
                  <>
                    {/* Direct drag-to-rotate knob extending strictly above sticker */}
                    <div className="lp-sticker-rotate-wrap" data-sticker-control="true">
                      <button
                        type="button"
                        data-sticker-control="true"
                        className="lp-sticker-rotate-knob"
                        title="Drag to rotate"
                        aria-label="Drag to rotate sticker"
                        onPointerDown={(e) => handleStartStickerRotate(e, s)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        ↻
                      </button>
                      {isRotating && (
                        <span
                          style={{
                            position: 'absolute',
                            top: -17,
                            fontSize: 9,
                            fontWeight: 700,
                            fontVariantNumeric: 'tabular-nums',
                            color: '#FFFFFF',
                            background: '#24323A',
                            borderRadius: 999,
                            padding: '1px 5px',
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                          }}
                        >
                          {rotation}°
                        </span>
                      )}
                    </div>

                    {/* Delete button strictly outside top-right bounds */}
                    <button
                      type="button"
                      data-sticker-control="true"
                      className="lp-sticker-delete-btn"
                      title="Delete sticker"
                      aria-label="Delete sticker"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteLeftSticker(s.id);
                      }}
                    >
                      <X size={10} />
                    </button>

                    {/* Aspect-ratio locked bottom-right resize handle strictly outside bounds */}
                    <div
                      data-sticker-control="true"
                      className="lp-sticker-resize-handle"
                      title="Drag to resize"
                      aria-label="Resize sticker"
                      onPointerDown={(e) => handleStartStickerResize(e, s)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </>
                )}

                <StickerArtwork variant={s.sticker} className="lp-sticker-art" />
              </div>
            );
          })}
          </div>
        )}

        {/* Footer watermark */}
        <div className="lp-footer-watermark">© 2026 NOTEBOOK STUDIO</div>
      </div>
    </div>
  );
}

export default LeftPage;
