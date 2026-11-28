import React, { useMemo, useState } from 'react';
import { EntryStack, EntrySpread } from './EntryStack';
import {
  Sparkles,
  ArrowRight,
  Calendar,
  Compass,
  StickyNote,
  CheckSquare,
  LockKeyhole,
  PenLine,
  Check,
  X,
} from 'lucide-react';
import type { Entry } from '../domain/journal';
import type { LibraryItem, LibraryItemDraft, LibraryItemKind } from '../domain/libraryItems';
import { filterOrdinaryEntries } from '../domain/ordinaryBrowse';
import { weekMetaForDate, type WeekTabMeta } from '../data/notebookWeeks';
import { OrdinaryEntryCard } from './OrdinaryEntryCard';

type Props = {
  entries: Entry[];
  libraryItems?: LibraryItem[];
  displayName: string;
  activeTab: string;
  activeWeek: WeekTabMeta;
  weekFilterActive: boolean;
  weeklyFocusLine: string;
  onToggleWeekFilter: (active: boolean) => void;
  onUpdateWeeklyFocus: (focus: string) => void;
  onToggleTask?: (item: LibraryItem) => Promise<void>;
  onTabChange: (tab: string) => void;
  onNewEntry: () => void;
  onQuickCreateLibraryItem: (kind: LibraryItemKind) => void;
  onSelectEntry: (entry: Entry) => void;
  onOpenProtectedGate: () => void;
};

export const JournalHome: React.FC<Props> = ({
  entries,
  libraryItems = [],
  displayName,
  activeTab,
  activeWeek,
  weekFilterActive,
  weeklyFocusLine,
  onToggleWeekFilter,
  onUpdateWeeklyFocus,
  onToggleTask,
  onTabChange,
  onNewEntry,
  onQuickCreateLibraryItem,
  onSelectEntry,
  onOpenProtectedGate,
}) => {
  const [openCollection, setOpenCollection] = useState<'Journal' | 'Stories' | null>(null);
  const spreadId = React.useId();
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const ordinaryEntries = filterOrdinaryEntries(entries);
  const journalCount = ordinaryEntries.filter(e => e.kind === 'Journal').length;
  const storyCount = ordinaryEntries.filter(e => e.kind === 'Story').length;
  const dayMs = 86400000;
  const nowMs = now.getTime();
  const dailyCounts = Array.from({ length: 7 }, () => 0);
  for (const entry of ordinaryEntries) {
    const timestamp = Date.parse(entry.date);
    const age = nowMs - timestamp;
    if (!Number.isFinite(timestamp) || age < 0 || age >= 7 * dayMs) continue;
    dailyCounts[6 - Math.floor(age / dayMs)] += 1;
  }
  const weeklyCount = dailyCounts.reduce((total, count) => total + count, 0);
  const maxDailyCount = Math.max(1, ...dailyCounts);

  const filteredEntries = useMemo(() => {
    return ordinaryEntries.filter((e) => {
      if (activeTab === 'Journal' && e.kind !== 'Journal') return false;
      if (activeTab === 'Stories' && e.kind !== 'Story') return false;
      if (weekFilterActive) {
        const ts = Date.parse(e.date);
        if (!Number.isFinite(ts)) return false;
        if (weekMetaForDate(new Date(ts)).id !== activeWeek.id) return false;
      }
      return true;
    });
  }, [ordinaryEntries, activeTab, weekFilterActive, activeWeek.id]);

  const visibleEntries = filterOrdinaryEntries(filteredEntries);
  const quickTasks = useMemo(
    () => libraryItems.filter(item => item.kind === 'task').slice(0, 4),
    [libraryItems],
  );
  const quickNotes = useMemo(
    () => libraryItems.filter(item => item.kind === 'note').slice(0, 2),
    [libraryItems],
  );

  return (
    <div className="stitch-journal-home">
      <div className="home-decoupled-spread" data-ordinary-page-scroll="home" data-testid="ordinary-page-scroll-home">
        {/* Left Page: Greeting, Reflection Prompt, Interactive Journal & Stories Cards, Focus */}
        <section className="notebook-page notebook-page-left home-page-scroll" aria-label="Home overview and collections">
          <section className="temporal-greeting-section">
            <div className="temporal-date-row">
              <span className="temporal-date">
                {new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)}
              </span>
              <span className="home-week-context-chip">
                <Calendar size={11} aria-hidden="true" />
                <span>{activeWeek.shortLabel}</span>
              </span>
            </div>

            <h1 className="greeting-headline">
              <span className="highlighter-strip">{greeting}{displayName.trim() ? `, ${displayName.trim()}` : ''}</span>
            </h1>
            <p className="greeting-sub">
              A quiet notebook for everyday thoughts, stories, and protected space.
            </p>
          </section>

          {/* Stacked Journal & Stories Cards on Left — click to display entries on Right */}
          <section className="home-collection-stacks home-left-stacks" aria-label="Your collections">
            {(['Journal', 'Stories'] as const).map(title => (
              <EntryStack
                key={title}
                title={title}
                entries={ordinaryEntries.filter(e => e.kind === (title === 'Journal' ? 'Journal' : 'Story'))}
                expanded={activeTab === title}
                onToggle={() => onTabChange(activeTab === title ? 'All' : title)}
                controls={spreadId}
              />
            ))}
          </section>

          {/* Reflection question & quick capture */}
          <section className="daily-reflection-card">
            <div className="reflection-card-header">
              <span className="reflection-tag">
                <Sparkles size={11} />
                <span>Reflection prompt</span>
              </span>
            </div>

            <blockquote className="reflection-quote">
              “What felt quiet today, even while everything else was moving?”
            </blockquote>

            <button type="button" className="quick-entry-well" onClick={onNewEntry}>
              <div className="well-left">
                <span className="well-pen-icon">✎</span>
                <span className="well-placeholder">Begin quick entry...</span>
              </div>
              <div className="well-right">
                <kbd className="enter-kbd">Write</kbd>
                <ArrowRight size={13} className="arrow-well" />
              </div>
            </button>

            <div className="home-quick-actions" role="group" aria-label="Quick actions">
              <button type="button" className="home-quick-action" onClick={() => onQuickCreateLibraryItem('note')}>
                <StickyNote size={14} aria-hidden="true" />
                <span>Quick note</span>
              </button>
              <button type="button" className="home-quick-action" onClick={() => onQuickCreateLibraryItem('task')}>
                <CheckSquare size={14} aria-hidden="true" />
                <span>Task</span>
              </button>
              <button type="button" className="home-quick-action" onClick={onOpenProtectedGate}>
                <LockKeyhole size={14} aria-hidden="true" />
                <span>Private access</span>
              </button>
            </div>
          </section>

          {/* Today's Focus & Interactive Quick Tasks/Notes */}
          <section className="home-focus-card" aria-label="Today's focus and quick tasks">
            <div className="home-focus-head">
              <label htmlFor="home-weekly-focus-input">TODAY&apos;S FOCUS · {activeWeek.shortLabel}</label>
            </div>
            <input
              id="home-weekly-focus-input"
              type="text"
              className="home-focus-input"
              value={weeklyFocusLine}
              placeholder="Write one gentle anchor for today..."
              onChange={e => onUpdateWeeklyFocus(e.target.value)}
            />

            {quickTasks.length > 0 && (
              <div className="home-quick-tasks-list">
                {quickTasks.map(task => (
                  <button
                    key={task.id}
                    type="button"
                    className={`home-quick-task-row ${task.completed ? 'is-done' : ''}`}
                    aria-pressed={task.completed}
                    onClick={() => void onToggleTask?.(task)}
                  >
                    <span className="home-quick-task-dot" aria-hidden="true">
                      {task.completed && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span className="home-quick-task-title">{task.title}</span>
                  </button>
                ))}
              </div>
            )}

            {quickNotes.length > 0 && (
              <div className="home-quick-notes-strip">
                {quickNotes.map(note => (
                  <div key={note.id} className="home-quick-note-pill">
                    <strong>{note.title}</strong>
                    {note.body && <span>{note.body}</span>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </section>

        {/* Right Page: Selected Collection / Writing List & 7-Day Activity */}
        <section className="notebook-page notebook-page-right home-page-scroll" aria-label="Selected collection entries">
          <nav className="tactile-filters-row" aria-label="Journal Filters">
            <button
              type="button"
              className={`filter-pill-stitch ${activeTab === 'All' ? 'active' : ''}`}
              onClick={() => onTabChange('All')}
            >
              <span>All</span>
              <span className="count-pill-stitch">{ordinaryEntries.length}</span>
            </button>

            <button
              type="button"
              className={`filter-pill-stitch ${activeTab === 'Journal' ? 'active' : ''}`}
              onClick={() => onTabChange('Journal')}
            >
              <span>Journal</span>
            </button>

            <button
              type="button"
              className={`filter-pill-stitch ${activeTab === 'Stories' ? 'active' : ''}`}
              onClick={() => onTabChange('Stories')}
            >
              <span>Stories</span>
            </button>

            <button
              type="button"
              className={`filter-pill-stitch ${weekFilterActive ? 'active' : ''}`}
              onClick={() => onToggleWeekFilter(!weekFilterActive)}
              title={weekFilterActive ? 'Show all weeks' : `Filter entries by ${activeWeek.shortLabel}`}
            >
              <Calendar size={12} aria-hidden="true" />
              <span>{weekFilterActive ? `${activeWeek.shortLabel} · Reset` : 'All weeks'}</span>
              {weekFilterActive && <X size={11} aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="filter-pill-stitch is-write-pill"
              onClick={onNewEntry}
            >
              <PenLine size={13} aria-hidden="true" />
              <span>Write</span>
            </button>
          </nav>

          <section className="home-latest-writing" aria-labelledby="home-latest-writing-title">
            <div className="home-latest-writing-heading">
              <h2 id="home-latest-writing-title">
                <span className="highlighter-strip">
                  {activeTab === 'Journal' ? 'Journal entries' : activeTab === 'Stories' ? 'Stories & pieces' : 'Your latest writing'}
                </span>
              </h2>
              <span>{visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}</span>
            </div>
            {visibleEntries.length ? (
              <div className="home-latest-writing-list">
                {visibleEntries.map(entry => (
                  <OrdinaryEntryCard key={`latest-${entry.id}`} entry={entry} onSelect={onSelectEntry} />
                ))}
              </div>
            ) : (
              <p className="home-latest-writing-empty">
                {weekFilterActive
                  ? `No saved entries in ${activeWeek.shortLabel}. Select "All weeks" to view all entries.`
                  : 'Your saved entries will appear here.'}
              </p>
            )}
          </section>

          {/* Recent writing count and seven rolling 24-hour buckets */}
          <section className="clarity-rhythm-card">
            <div className="clarity-left">
              <div className="clarity-icon-circle">
                <Compass size={17} />
              </div>
              <div className="clarity-text">
                <h4>Recent writing</h4>
                <p>{weeklyCount} {weeklyCount === 1 ? 'entry' : 'entries'} in the past 7 days</p>
              </div>
            </div>

            <div
              className="clarity-bars-visualizer"
              role="img"
              aria-label={`Entry counts by rolling 24-hour period, oldest to newest: ${dailyCounts.map((count) => `${count} ${count === 1 ? 'entry' : 'entries'}`).join(', ')}`}
            >
              {dailyCounts.map((count, index) => (
                <span key={index} style={{ height: count === 0 ? '4px' : `${Math.max(6, Math.round((count / maxDailyCount) * 28))}px`, opacity: count === 0 ? 0.28 : 1 }} />
              ))}
            </div>
          </section>
        </section>
      </div>
    </div>
  );
};
