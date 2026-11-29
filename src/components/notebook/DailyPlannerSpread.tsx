import React, { useEffect, useMemo, useState } from 'react';
import { LeftPage } from './ref/LeftPage';
import { RightPage } from './ref/RightPage';
import { createBlankSpread, createDefaultSpreads, DATE_TABS, DEFAULT_TAB_ID } from './ref/spreads';
import type { LeftSectionTab, PaperStyle, SpreadData } from './ref/notebook';
import type { NotebookPaperStyle } from '../OrdinaryNavigationHeader';

const DEMO_STORAGE_KEY = 'lulu-notebook-ref-spreads-v2';
const PERSONAL_STORAGE_KEY = 'lulu-notebook-personal-spreads-v1';

function loadRefSpreads(currentWeekId: string, demoEnabled: boolean, storageKey: string): Record<string, SpreadData> {
  const defaults = demoEnabled ? createDefaultSpreads() : {};
  const sampleNov4 = defaults[DEFAULT_TAB_ID];
  const existingCurrent = currentWeekId ? defaults[currentWeekId] : undefined;
  if (
    sampleNov4 &&
    currentWeekId &&
    (!existingCurrent || (!existingCurrent.todaysFocus && existingCurrent.rightItems.length === 0))
  ) {
    const meta = DATE_TABS.find(t => t.id === currentWeekId);
    defaults[currentWeekId] = {
      ...sampleNov4,
      tabId: currentWeekId,
      dateLabel: meta?.dateLabel ?? sampleNov4.dateLabel,
      dayOfWeek: meta?.dayOfWeek ?? sampleNov4.dayOfWeek,
    };
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, SpreadData>;
      if (parsed && typeof parsed === 'object') {
        return { ...defaults, ...parsed };
      }
    }
  } catch {
    // Fall back to defaults
  }
  return defaults;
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
  const storageKey = demoEnabled ? DEMO_STORAGE_KEY : `${PERSONAL_STORAGE_KEY}:${accountId}`;
  const [spreads, setSpreads] = useState<Record<string, SpreadData>>(() => loadRefSpreads(activeWeekId, demoEnabled, storageKey));
  const [leftSection, setLeftSection] = useState<LeftSectionTab>('DAILY');

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(spreads));
    } catch {
      // Ignore quota errors
    }
  }, [spreads, storageKey]);

  const activeTabMeta = useMemo(
    () => DATE_TABS.find(t => t.id === activeWeekId) ?? DATE_TABS.find(t => t.id === DEFAULT_TAB_ID) ?? DATE_TABS[0]!,
    [activeWeekId],
  );

  const currentSpread: SpreadData = useMemo(() => {
    const base = spreads[activeTabMeta.id] ?? createBlankSpread(activeTabMeta);
    return {
      ...base,
      paperStyle: paperStyle as PaperStyle,
    };
  }, [spreads, activeTabMeta, paperStyle]);

  const updateCurrentSpread = (updater: (prev: SpreadData) => SpreadData) => {
    setSpreads(prev => {
      const existing = prev[activeTabMeta.id] ?? createBlankSpread(activeTabMeta);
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
            enableZoomPan={!isDesktop}
            isStickerDrawerOpen={stickerDrawerOpen}
            onCloseStickerDrawer={onCloseStickerDrawer}
            onChangeSpread={updateCurrentSpread}
          />
        </div>
      )}
    </main>
  );
};
