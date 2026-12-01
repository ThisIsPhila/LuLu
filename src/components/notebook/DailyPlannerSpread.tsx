import React, { useEffect, useMemo, useState } from 'react';
import { LeftPage } from './ref/LeftPage';
import { RightPage } from './ref/RightPage';
import { createBlankSpread, createDefaultSpreads } from './ref/spreads';
import { NOTEBOOK_WEEKS, weekMetaForDate } from '../../data/notebookWeeks';
import type { LeftSectionTab, PaperStyle, SpreadData } from './ref/notebook';
import type { NotebookPaperStyle } from '../OrdinaryNavigationHeader';
import type { DailyDockAction } from '../LuDock';

const DEMO_STORAGE_KEY = 'lulu-notebook-ref-spreads-v2';
const PERSONAL_STORAGE_KEY = 'lulu-notebook-personal-spreads-v1';

function loadRefSpreads(storageKey: string): Record<string, SpreadData> {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {
    // Fall back to a fresh planner.
  }
  return {};
}

const DEMO_FOCUS_BY_DAY = [
  'Plan the week and leave one evening free',
  'Walk outside before the first meeting',
  'Write a note after lunch',
  'Finish the outline and take a screen break',
  'Check in with a friend',
  'Wrap up the week and pick a film',
  'Read outside and prepare for Sunday',
];

function plannerDayKey(weekId: string, weekday: number): string {
  return `${weekId}:${weekday}`;
}

function demoSpreadsForToday(today: Date): Record<string, SpreadData> {
  const fixtures = createDefaultSpreads();
  return Object.fromEntries([-1, 0, 1].flatMap(offset => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset * 7);
    const week = weekMetaForDate(date);
    const fixture = fixtures[offset === 1 ? 'dec-5' : 'nov-4']!;
    return DEMO_FOCUS_BY_DAY.map((todaysFocus, dayOfWeek) => {
      const target = new Date(week.startDate);
      target.setDate(target.getDate() + dayOfWeek);
      return [plannerDayKey(week.id, dayOfWeek), {
        ...fixture,
        tabId: week.id,
        dateLabel: target.toLocaleDateString('en-ZA', { weekday: 'long', month: 'long', day: 'numeric' }),
        dayOfWeek,
        todaysFocus,
      }];
    });
  }));
}

function plannerStorageKey(demoEnabled: boolean, accountId: string): string {
  return demoEnabled ? DEMO_STORAGE_KEY : `${PERSONAL_STORAGE_KEY}:${accountId}`;
}

export function readTodayPlannerFocus(demoEnabled: boolean, accountId: string, today = new Date()): string {
  const id = weekMetaForDate(today).id;
  const key = plannerDayKey(id, today.getDay());
  const saved = loadRefSpreads(plannerStorageKey(demoEnabled, accountId));
  return saved[key]?.todaysFocus
    ?? (saved[id]?.dayOfWeek === today.getDay() ? saved[id].todaysFocus : undefined)
    ?? (demoEnabled ? demoSpreadsForToday(today)[key]?.todaysFocus : '')
    ?? '';
}

type Props = {
  activeWeekId: string;
  demoEnabled: boolean;
  accountId: string;
  paperStyle: NotebookPaperStyle;
  stickerDrawerOpen: boolean;
  onCloseStickerDrawer: () => void;
  viewportTier?: 'desktop' | 'tablet' | 'mobile';
  tabletSide?: 'planner' | 'canvas';
  mobileTab?: 'focus' | 'calendar' | 'canvas';
  dailyActionRequest?: { id: number; action: DailyDockAction } | null;
};

export const DailyPlannerSpread: React.FC<Props> = ({
  activeWeekId,
  demoEnabled,
  accountId,
  paperStyle,
  stickerDrawerOpen,
  onCloseStickerDrawer,
  viewportTier = 'desktop',
  tabletSide = 'planner',
  mobileTab = 'focus',
  dailyActionRequest = null,
}) => {
  const storageKey = plannerStorageKey(demoEnabled, accountId);
  const [spreads, setSpreads] = useState<Record<string, SpreadData>>(() => loadRefSpreads(storageKey));
  const [demoSpreads] = useState(() => demoEnabled ? demoSpreadsForToday(new Date()) : {});
  const [leftSection, setLeftSection] = useState<LeftSectionTab>('DAILY');

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(spreads));
    } catch {
      // Ignore quota errors
    }
  }, [spreads, storageKey]);

  const [chosenDays, setChosenDays] = useState<Record<string, number>>({});
  const activeWeek = useMemo(
    () => NOTEBOOK_WEEKS.find(week => week.id === activeWeekId) ?? weekMetaForDate(new Date()),
    [activeWeekId],
  );
  const now = new Date();
  const dayOfWeek = chosenDays[activeWeek.id] ?? (weekMetaForDate(now).id === activeWeek.id ? now.getDay() : 0);
  const dayKey = plannerDayKey(activeWeek.id, dayOfWeek);
  const selectedDate = new Date(activeWeek.startDate);
  selectedDate.setDate(selectedDate.getDate() + dayOfWeek);
  const dateLabel = selectedDate.toLocaleDateString('en-ZA', { weekday: 'long', month: 'long', day: 'numeric' });
  const legacy = spreads[activeWeek.id];
  const currentSpread = {
    ...(spreads[dayKey] ?? (legacy?.dayOfWeek === dayOfWeek ? legacy : undefined)
      ?? demoSpreads[dayKey] ?? createBlankSpread({ ...activeWeek, dateLabel, dayOfWeek })),
    paperStyle: paperStyle as PaperStyle,
  };

  const updateCurrentSpread = (updater: (prev: SpreadData) => SpreadData) => {
    setSpreads(prev => ({ ...prev, [dayKey]: updater(prev[dayKey] ?? currentSpread) }));
  };

  const isDesktop = viewportTier === 'desktop';
  const isTablet = viewportTier === 'tablet';
  const isMobile = viewportTier === 'mobile';
  const showLeft = isDesktop || (isTablet && tabletSide === 'planner') || (isMobile && (mobileTab === 'focus' || mobileTab === 'calendar'));
  const showRight = isDesktop || (isTablet && tabletSide === 'canvas') || (isMobile && mobileTab === 'canvas');

  return (
    <main className="home-decoupled-spread ref-daily-spread" aria-label="Daily planner and freeform canvas">
      {showLeft && (
        <div className="notebook-page notebook-page-left ref-daily-left-page">
          <LeftPage
            spread={currentSpread}
            activeSection={leftSection}
            lockLayout
            onSelectDay={day => setChosenDays(previous => ({ ...previous, [activeWeek.id]: day }))}
            mobileColumn={isMobile ? (mobileTab === 'calendar' ? 'calendar' : 'focus') : 'all'}
            onChangeSpread={updateCurrentSpread}
            onSelectSection={setLeftSection}
            dailyActionRequest={dailyActionRequest}
          />
        </div>
      )}
      {showRight && (
        <div className={`notebook-page notebook-page-right ref-daily-right-page paper-${paperStyle.toLowerCase()}`}>
          <RightPage
            key={dayKey}
            spread={currentSpread}
            enableZoomPan={false}
            isStickerDrawerOpen={stickerDrawerOpen}
            onCloseStickerDrawer={onCloseStickerDrawer}
            onChangeSpread={updateCurrentSpread}
            dailyActionRequest={dailyActionRequest}
          />
        </div>
      )}
    </main>
  );
};
