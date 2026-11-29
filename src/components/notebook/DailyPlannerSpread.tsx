import React, { useEffect, useMemo, useState } from 'react';
import { LeftPage } from './ref/LeftPage';
import { RightPage } from './ref/RightPage';
import { createBlankSpread, createDefaultSpreads } from './ref/spreads';
import { NOTEBOOK_WEEKS, weekMetaForDate } from '../../data/notebookWeeks';
import type { LeftSectionTab, PaperStyle, SpreadData } from './ref/notebook';
import type { NotebookPaperStyle } from '../OrdinaryNavigationHeader';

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

function demoSpreadsForToday(today: Date): Record<string, SpreadData> {
  const fixtures = createDefaultSpreads();
  return Object.fromEntries([-1, 0, 1].map(offset => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset * 7);
    const week = weekMetaForDate(date);
    const fixture = fixtures[offset === 1 ? 'dec-5' : 'nov-4']!;
    return [week.id, { ...fixture, tabId: week.id, dateLabel: week.dateLabel, dayOfWeek: today.getDay() }];
  }));
}

function plannerStorageKey(demoEnabled: boolean, accountId: string): string {
  return demoEnabled ? DEMO_STORAGE_KEY : `${PERSONAL_STORAGE_KEY}:${accountId}`;
}

export function readTodayPlannerFocus(demoEnabled: boolean, accountId: string, today = new Date()): string {
  const id = weekMetaForDate(today).id;
  return loadRefSpreads(plannerStorageKey(demoEnabled, accountId))[id]?.todaysFocus
    ?? (demoEnabled ? demoSpreadsForToday(today)[id]?.todaysFocus : '')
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

  const activeTabMeta = useMemo(
    () => {
      const week = NOTEBOOK_WEEKS.find(t => t.id === activeWeekId) ?? weekMetaForDate(new Date());
      return { ...week, dayOfWeek: week.startDate.getDay() };
    },
    [activeWeekId],
  );

  const currentSpread: SpreadData = useMemo(() => {
    const base = spreads[activeTabMeta.id] ?? demoSpreads[activeTabMeta.id] ?? createBlankSpread(activeTabMeta);
    return {
      ...base,
      paperStyle: paperStyle as PaperStyle,
    };
  }, [spreads, demoSpreads, activeTabMeta, paperStyle]);

  const updateCurrentSpread = (updater: (prev: SpreadData) => SpreadData) => {
    setSpreads(prev => {
      const existing = prev[activeTabMeta.id] ?? demoSpreads[activeTabMeta.id] ?? createBlankSpread(activeTabMeta);
      return {
        ...prev,
        [activeTabMeta.id]: updater({ ...existing, paperStyle: paperStyle as PaperStyle }),
      };
    });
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
            mobileColumn={isMobile ? (mobileTab === 'calendar' ? 'calendar' : 'focus') : 'all'}
            onChangeSpread={updateCurrentSpread}
            onSelectSection={setLeftSection}
          />
        </div>
      )}
      {showRight && (
        <div className={`notebook-page notebook-page-right ref-daily-right-page paper-${paperStyle.toLowerCase()}`}>
          <RightPage
            spread={currentSpread}
            enableZoomPan={false}
            isStickerDrawerOpen={stickerDrawerOpen}
            onCloseStickerDrawer={onCloseStickerDrawer}
            onChangeSpread={updateCurrentSpread}
          />
        </div>
      )}
    </main>
  );
};
