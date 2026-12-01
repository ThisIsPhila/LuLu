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
  Pencil,
  Plus,
  Check,
  X,
} from 'lucide-react';
import type { Entry } from '../domain/journal';
import type { LibraryItem, LibraryItemKind } from '../domain/libraryItems';
import { filterOrdinaryEntries } from '../domain/ordinaryBrowse';
import { weekMetaForDate, type WeekTabMeta } from '../data/notebookWeeks';
import { OrdinaryEntryCard } from './OrdinaryEntryCard';
import './JournalHome.css';

type FocusItem = {
  id: string;
  text: string;
  done: boolean;
};

type StoredFocusState = {
  date: string;
  text?: string;
  done: boolean;
};

const FOCUS_STORAGE_KEY = 'lulu-home-focus-override-v1';
const FOCUS_ITEMS_STORAGE_KEY = 'lulu-home-focus-items-v1';

function readStoredFocus(todayKey: string): StoredFocusState | null {
  try {
    const raw = localStorage.getItem(FOCUS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredFocusState;
    if (parsed && parsed.date === todayKey) return parsed;
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

function writeStoredFocus(state: StoredFocusState): void {
  try {
    localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors.
  }
}

function readStoredFocusItems(todayKey: string): FocusItem[] {
  try {
    const raw = localStorage.getItem(FOCUS_ITEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { date?: string; items?: FocusItem[] };
    if (parsed && parsed.date === todayKey && Array.isArray(parsed.items)) {
      return parsed.items.filter(item => item && typeof item.id === 'string' && typeof item.text === 'string');
    }
  } catch {
    // Ignore storage read errors.
  }
  return [];
}

function writeStoredFocusItems(todayKey: string, items: FocusItem[]): void {
  try {
    localStorage.setItem(FOCUS_ITEMS_STORAGE_KEY, JSON.stringify({ date: todayKey, items }));
  } catch {
    // Ignore storage write errors.
  }
}

type Props = {
  entries: Entry[];
  libraryItems?: LibraryItem[];
  displayName: string;
  activeTab: string;
  activeWeek: WeekTabMeta;
  weekFilterActive: boolean;
  todayFocus: string;
  onToggleWeekFilter: (active: boolean) => void;
  onOpenDaily: () => void;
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
  todayFocus,
  onToggleWeekFilter,
  onOpenDaily,
  onToggleTask,
  onTabChange,
  onNewEntry,
  onQuickCreateLibraryItem,
  onSelectEntry,
  onOpenProtectedGate,
}) => {
  const spreadId = React.useId();
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const [storedFocus, setStoredFocus] = useState<StoredFocusState | null>(() => readStoredFocus(todayKey));
  const [isEditingFocus, setIsEditingFocus] = useState(false);
  const [focusDraft, setFocusDraft] = useState('');
  const [focusItems, setFocusItems] = useState<FocusItem[]>(() => readStoredFocusItems(todayKey));
  const [newFocusItemText, setNewFocusItemText] = useState('');

  const effectiveFocus = (storedFocus?.text !== undefined ? storedFocus.text : todayFocus).trim();
  const focusDone = Boolean(storedFocus?.done && effectiveFocus);

  const handleStartEditFocus = () => {
    setFocusDraft(effectiveFocus);
    setIsEditingFocus(true);
  };

  const handleSaveFocus = (e: React.FormEvent) => {
    e.preventDefault();
    const nextText = focusDraft.trim();
    const nextState: StoredFocusState = { date: todayKey, text: nextText, done: nextText ? focusDone : false };
    setStoredFocus(nextState);
    writeStoredFocus(nextState);
    setIsEditingFocus(false);
  };

  const handleTogglePrimaryFocus = () => {
    if (!effectiveFocus) {
      handleStartEditFocus();
      return;
    }
    const nextState: StoredFocusState = { date: todayKey, text: storedFocus?.text, done: !focusDone };
    setStoredFocus(nextState);
    writeStoredFocus(nextState);
  };

  const handleAddFocusItem = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newFocusItemText.trim();
    if (!text) return;
    const next = [...focusItems, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, done: false }];
    setFocusItems(next);
    writeStoredFocusItems(todayKey, next);
    setNewFocusItemText('');
  };

  const handleToggleFocusItem = (id: string) => {
    const next = focusItems.map(item => (item.id === id ? { ...item, done: !item.done } : item));
    setFocusItems(next);
    writeStoredFocusItems(todayKey, next);
  };

  const handleRemoveFocusItem = (id: string) => {
    const next = focusItems.filter(item => item.id !== id);
    setFocusItems(next);
    writeStoredFocusItems(todayKey, next);
  };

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
  const activeCollection = activeTab === 'Journal' || activeTab === 'Stories' ? activeTab : null;
  const expandedCollectionEntries = useMemo(() => {
    if (!activeCollection) return [];
    const targetKind = activeCollection === 'Journal' ? 'Journal' : 'Story';
    return ordinaryEntries.filter(e => e.kind === targetKind);
  }, [ordinaryEntries, activeCollection]);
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
        {/* Left Page: Greeting, Today's Focus, Interactive Journal & Stories Cards, Reflection Prompt */}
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

          {/* Today's Focus & Interactive Quick Focus Items */}
          <section className="home-focus-card" aria-label="Today's focus and quick tasks">
            <div className="home-focus-head">
              <span className="home-focus-label">TODAY&apos;S FOCUS</span>
              <div className="home-focus-head-actions">
                {!isEditingFocus && (
                  <button
                    type="button"
                    className="home-focus-meta-btn"
                    onClick={handleStartEditFocus}
                    aria-label="Edit today's focus"
                  >
                    <Pencil size={11} aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                )}
                <button type="button" className="home-focus-meta-btn" onClick={onOpenDaily}>
                  <span>Daily</span>
                  <ArrowRight size={11} aria-hidden="true" />
                </button>
              </div>
            </div>

            {isEditingFocus ? (
              <form className="home-focus-edit-form" onSubmit={handleSaveFocus}>
                <input
                  type="text"
                  className="home-focus-input"
                  value={focusDraft}
                  onChange={e => setFocusDraft(e.target.value)}
                  placeholder="What matters most today?"
                  aria-label="Today's focus"
                  autoFocus
                />
                <div className="home-focus-edit-actions">
                  <button
                    type="button"
                    className="home-focus-btn"
                    onClick={() => setIsEditingFocus(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="home-focus-btn is-primary">
                    Save focus
                  </button>
                </div>
              </form>
            ) : (
              <div className={`home-focus-primary-row ${focusDone ? 'is-done' : ''}`}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={focusDone}
                  aria-label={focusDone ? "Mark today's focus as incomplete" : "Mark today's focus as complete"}
                  className={`home-focus-check-btn ${focusDone ? 'is-checked' : ''}`}
                  onClick={handleTogglePrimaryFocus}
                >
                  {focusDone && <Check size={11} strokeWidth={3} aria-hidden="true" />}
                </button>
                <p
                  className={`home-focus-primary-text ${!effectiveFocus ? 'is-placeholder' : ''}`}
                  onClick={handleStartEditFocus}
                  title="Click to edit today's focus"
                >
                  {effectiveFocus || 'Set an intention for today…'}
                </p>
              </div>
            )}

            {(focusItems.length > 0 || quickTasks.length > 0) && (
              <div className="home-focus-items-list" role="list" aria-label="Focus steps and tasks">
                {focusItems.map(item => (
                  <div key={item.id} role="listitem" className={`home-focus-item-row ${item.done ? 'is-done' : ''}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.done}
                      className="home-focus-item-toggle"
                      onClick={() => handleToggleFocusItem(item.id)}
                    >
                      <span className={`home-focus-check-btn ${item.done ? 'is-checked' : ''}`} aria-hidden="true">
                        {item.done && <Check size={10} strokeWidth={3} />}
                      </span>
                      <span className="home-quick-task-title">{item.text}</span>
                    </button>
                    <button
                      type="button"
                      className="home-focus-item-remove"
                      aria-label={`Remove ${item.text}`}
                      onClick={() => handleRemoveFocusItem(item.id)}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {quickTasks.map(task => (
                  <div key={task.id} role="listitem" className={`home-focus-item-row ${task.completed ? 'is-done' : ''}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.completed}
                      className="home-focus-item-toggle"
                      onClick={() => void onToggleTask?.(task)}
                    >
                      <span className={`home-focus-check-btn ${task.completed ? 'is-checked' : ''}`} aria-hidden="true">
                        {task.completed && <Check size={10} strokeWidth={3} />}
                      </span>
                      <span className="home-quick-task-title">{task.title}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form className="home-focus-add-form" onSubmit={handleAddFocusItem}>
              <input
                type="text"
                className="home-focus-add-input"
                value={newFocusItemText}
                onChange={e => setNewFocusItemText(e.target.value)}
                placeholder="Add a focus step or aspect…"
                aria-label="Add a focus step or aspect"
              />
              <button
                type="submit"
                className="home-focus-add-btn"
                disabled={!newFocusItemText.trim()}
              >
                <Plus size={13} aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>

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

          {/* Stacked Journal & Stories Cards on Left — click to reveal entries underneath on mobile/overview and on Right on desktop */}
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

          {activeCollection && (
            <div className="home-inline-collection-spread">
              <EntrySpread
                id={spreadId}
                title={activeCollection}
                entries={expandedCollectionEntries}
                onSelectEntry={onSelectEntry}
                onClose={() => onTabChange('All')}
              />
            </div>
          )}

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
