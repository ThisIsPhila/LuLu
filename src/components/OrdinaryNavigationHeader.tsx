import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { LuLuLogo } from './Logo';
import { OwnerAccountActivity } from './OwnerAccountActivity';
import { ProfileAvatar } from './ProfileAvatar';

export type HeaderNavigationView = 'home' | 'leaves' | 'stories' | 'library' | 'canvas' | 'dashboard' | 'compose';
export type HeaderNavigationRequest = { type: 'back' } | { type: 'settings' } | { type: 'navigate'; view: HeaderNavigationView };
export type NotebookPaperStyle = 'BLANK' | 'DOT' | 'GRID';

type Props = {
  notificationUid?: string;
  photoUrl?: string;
  onOpenSettings: () => void;
  onHome: () => void;
  currentView: string;
  activeWeekLabel?: string;
  showMobileMenu: boolean;
  onNavigate: (view: HeaderNavigationView) => void;
  isDark?: boolean;
  onToggleAppearance?: () => void;
};

const VIEW_LABELS: Record<string, string> = {
  home: 'Home',
  leaves: 'Journal',
  stories: 'Stories',
  library: 'Library',
  canvas: 'Daily',
  dashboard: 'Insights',
  compose: 'Write',
  reader: 'Reader',
  settings: 'Settings',
  'local-private': 'Private',
  'model-settings': 'Privacy',
  'privacy-demo': 'Local Model',
  'cloud-privacy-demo': 'Cloud Review',
  'ai-access': 'AI Access',
  support: 'Support',
};

/** Minimal studio navigation header for LuLu's canonical book frame. */
export const OrdinaryNavigationHeader: React.FC<Props> = ({
  notificationUid,
  photoUrl,
  onOpenSettings,
  onHome,
  currentView,
  activeWeekLabel,
  isDark = false,
  onToggleAppearance,
}) => {
  const [isFloating, setIsFloating] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const update = (event: Event) => {
      const target = event.target;
      const scrollTop = target instanceof Document
        ? target.scrollingElement?.scrollTop ?? window.scrollY
        : target instanceof HTMLElement ? target.scrollTop : 0;
      const next = scrollTop > 14;
      setIsFloating(current => current === next ? current : next);
    };
    document.addEventListener('scroll', update, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', update, true);
  }, []);

  useEffect(() => {
    setIsFloating(false);
  }, [currentView]);

  const todayLabel = new Intl.DateTimeFormat('en-ZA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());
  const viewLabel = VIEW_LABELS[currentView] ?? 'Notebook';

  return (
    <header
      className={`stitch-topbar ordinary-navigation-header studio-topbar-nav${isFloating ? ' is-floating' : ''}`}
      data-ordinary-navigation-header="true"
      data-testid="ordinary-navigation-header"
      data-view={currentView}
      data-floating={isFloating ? 'true' : 'false'}
    >
      <div className="topbar-container">
        <div className="studio-topbar-left">
          <div className="studio-pill">
            <button
              type="button"
              className="ordinary-header-logo"
              aria-label="LuLu home"
              title="LuLu home"
              onClick={onHome}
            >
              <LuLuLogo size="sm" dark={isDark} />
            </button>
            <span style={{ opacity: 0.38 }} aria-hidden="true">•</span>
            <span>{viewLabel}</span>
            {activeWeekLabel && (
              <>
                <span className="studio-pill-meta" aria-hidden="true">·</span>
                <span className="studio-pill-meta">{activeWeekLabel}</span>
              </>
            )}
            <span className="studio-pill-meta" aria-hidden="true">·</span>
            <span className="studio-pill-meta">{todayLabel}</span>
          </div>
        </div>

        <div className="studio-topbar-right">
          {onToggleAppearance && <button
            type="button"
            className="topbar-circle-btn"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={onToggleAppearance}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>}
          <OwnerAccountActivity
            uid={notificationUid ?? 'local-preview'}
            enabled={Boolean(notificationUid)}
            onOpenSettings={onOpenSettings}
            open={notifOpen}
            onOpenChange={setNotifOpen}
          />
          <button
            type="button"
            className="user-avatar-circle ordinary-profile-button"
            aria-label="Profile and settings"
            onClick={onOpenSettings}
          >
            <ProfileAvatar photoUrl={photoUrl} />
          </button>
        </div>
      </div>
    </header>
  );
};
