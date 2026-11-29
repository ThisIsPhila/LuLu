import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Entry } from '../../domain/journal';
import type { LibraryItem } from '../../domain/libraryItems';
import { filterOrdinaryEntries, findCuratedDecks } from '../../domain/ordinaryBrowse';
import { weekMetaForDate, type WeekTabMeta } from '../../data/notebookWeeks';
import type { WeeklyNotebookSpread } from '../../types/notebookCanvas';
import { StickerArtwork } from './StickerArtwork';
import './NotebookViews.css';

type Props = {
  entries: Entry[];
  libraryItems: LibraryItem[];
  activeWeek: WeekTabMeta;
  weeklySpread: WeeklyNotebookSpread;
  protectedMode: boolean;
  onSelectWeek: (weekId: string) => void;
  onOpenCanvas: () => void;
  onOpenLibrary: () => void;
  onOpenPrivate: () => void;
  onUpdateMood: (mood: number | null) => void;
};

const MOOD_LABELS = ['Heavy', 'Low', 'Steady', 'Good', 'Bright'] as const;
const DAY_SHORT = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Yest', 'Today'] as const;

export const NotebookDashboardView: React.FC<Props> = ({
  entries,
  libraryItems,
  activeWeek,
  weeklySpread,
  protectedMode,
  onSelectWeek,
  onOpenCanvas,
  onOpenLibrary,
  onOpenPrivate,
  onUpdateMood,
}) => {
  const ordinaryEntries = useMemo(() => filterOrdinaryEntries(entries), [entries]);
  const journalEntries = useMemo(() => ordinaryEntries.filter(e => e.kind === 'Journal'), [ordinaryEntries]);
  const storyEntries = useMemo(() => ordinaryEntries.filter(e => e.kind === 'Story'), [ordinaryEntries]);
  const collections = useMemo(() => findCuratedDecks(ordinaryEntries), [ordinaryEntries]);

  const tasks = useMemo(() => libraryItems.filter(item => item.kind === 'task'), [libraryItems]);
  const notes = useMemo(() => libraryItems.filter(item => item.kind === 'note'), [libraryItems]);
  const tasksDone = tasks.filter(t => t.completed).length;
  const taskCompletionPct = tasks.length > 0 ? Math.round((tasksDone / tasks.length) * 100) : 0;

  const dailyRhythm = useMemo(() => {
    const dayMs = 86_400_000;
    const nowMs = Date.now();
    const counts = Array.from({ length: 7 }, () => 0);
    for (const entry of ordinaryEntries) {
      const ts = Date.parse(entry.date);
      const age = nowMs - ts;
      if (!Number.isFinite(ts) || age < 0 || age >= 7 * dayMs) continue;
      counts[6 - Math.floor(age / dayMs)] += 1;
    }
    const maxCount = Math.max(1, ...counts);
    return {
      counts,
      total: counts.reduce((acc, v) => acc + v, 0),
      maxCount,
    };
  }, [ordinaryEntries]);

  const habitStats = useMemo(() => {
    const checked = weeklySpread.habits.reduce(
      (sum, row) => sum + row.days.filter(Boolean).length,
      0,
    );
    const total = Math.max(1, weeklySpread.habits.length * 7);
    return {
      checked,
      total,
      pct: Math.round((checked / total) * 100),
    };
  }, [weeklySpread.habits]);

  const today = new Date();
  const recentWeeks = [-1, 0, 1].map(offset => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset * 7);
    const week = weekMetaForDate(date);
    const entryCount = ordinaryEntries.filter(entry => {
      const timestamp = new Date(entry.date);
      return Number.isFinite(timestamp.getTime()) && weekMetaForDate(timestamp).id === week.id;
    }).length;
    return { ...week, entryCount, label: offset < 0 ? 'Last week' : offset > 0 ? 'Next week' : 'This week' };
  });

  const barColors = ['var(--cover-bg)', 'var(--tab-bottom-1)', 'var(--coral)', 'var(--tab-bottom-2)', 'var(--tab-bottom-3)', 'var(--warm-cream)', 'var(--cover-bg)'];

  return (
    <div className="nb-two-page-spread" data-ordinary-page-scroll="dashboard">
      {/* Left Page: KPI Cards, 7-Day Writing Rhythm & Mood Pulse */}
      <section className="notebook-page notebook-page-left nb-scroll-page" aria-label="Notebook dashboard overview">
        <header className="nb-page-header">
          <div>
            <span className="nb-kicker">NOTEBOOK DASHBOARD</span>
            <h1 className="nb-title">
              <span className="highlighter-strip">Writing &amp; Rhythm</span>
            </h1>
          </div>
          <span className="nb-week-pill">
            <Calendar size={12} aria-hidden="true" />
            {activeWeek.shortLabel} · {activeWeek.month}
          </span>
        </header>

        <section className="nb-kpi-grid" aria-label="Notebook metrics">
          <article className="nb-kpi-card nb-kpi-card--blue">
            <div className="nb-kpi-top">
              <span>7-DAY WRITING</span>
              <span className="nb-tag">Entries</span>
            </div>
            <strong className="nb-kpi-val">{dailyRhythm.total}</strong>
            <span className="nb-kpi-sub">{ordinaryEntries.length} total ordinary pages</span>
          </article>

          <article className="nb-kpi-card nb-kpi-card--cream">
            <div className="nb-kpi-top">
              <span>TASKS COMPLETED</span>
              <span className="nb-tag">{taskCompletionPct}%</span>
            </div>
            <strong className="nb-kpi-val">
              {tasksDone}/{tasks.length}
            </strong>
            <span className="nb-kpi-sub">{notes.length} quick notes saved</span>
          </article>

          <article className="nb-kpi-card nb-kpi-card--sage">
            <div className="nb-kpi-top">
              <span>STORIES &amp; SETS</span>
              <span className="nb-tag">{collections.length} sets</span>
            </div>
            <strong className="nb-kpi-val">{storyEntries.length}</strong>
            <span className="nb-kpi-sub">{journalEntries.length} daily journal entries</span>
          </article>

          <article className="nb-kpi-card nb-kpi-card--blush">
            <div className="nb-kpi-top">
              <span>PRIVACY STATUS</span>
              <span className="nb-tag">{protectedMode ? 'Unlocked' : 'Discreet'}</span>
            </div>
            <strong className="nb-kpi-val">{protectedMode ? 'Active' : 'Guarded'}</strong>
            <button type="button" className="nb-kpi-link" onClick={onOpenPrivate}>
              <LockKeyhole size={12} aria-hidden="true" />
              <span>{protectedMode ? 'Open private view' : 'Unlock with passkey'}</span>
            </button>
          </article>
        </section>

        <section className="nb-card" aria-label="7-day writing rhythm chart">
          <div className="nb-card-head">
            <span className="nb-field-label">7-Day Writing Rhythm</span>
            <span className="nb-muted-meta">{dailyRhythm.total} entries in 7 days</span>
          </div>

          <div className="nb-chart-wrap">
            <svg viewBox="0 0 440 164" width="100%" height="164" role="img" aria-label="7-day ordinary entry counts">
              <line x1="24" y1="126" x2="420" y2="126" stroke="var(--rule-strong)" strokeWidth="1.5" />
              <line x1="24" y1="68" x2="420" y2="68" stroke="var(--rule)" strokeWidth="1.2" strokeDasharray="4 4" />
              {dailyRhythm.counts.map((count, idx) => {
                const x = 40 + idx * 54;
                const barW = 32;
                const barH = count === 0 ? 6 : Math.max(16, Math.round((count / dailyRhythm.maxCount) * 86));
                const y = 126 - barH;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="7"
                      fill={barColors[idx % barColors.length]}
                      opacity={count === 0 ? 0.25 : 0.9}
                    />
                    <text x={x + barW / 2} y={y - 7} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
                      {count}
                    </text>
                    <text x={x + barW / 2} y={145} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink-muted)">
                      {DAY_SHORT[idx]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <section className="nb-card" aria-label="Mood and energy pulse">
          <div className="nb-card-head">
            <span className="nb-field-label">Mood &amp; Energy Pulse ({activeWeek.shortLabel})</span>
            <span className="nb-muted-meta">{weeklySpread.vibeWord || 'Check in gently'}</span>
          </div>
          <div className="nb-mood-strip">
            {MOOD_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                className={`nb-mood-pill ${weeklySpread.mood === idx ? 'is-active' : ''}`}
                aria-pressed={weeklySpread.mood === idx}
                onClick={() => onUpdateMood(weeklySpread.mood === idx ? null : idx)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      </section>

      {/* Right Page: Breakdown, Weekly Focus Summary & Three-week overview */}
      <section className="notebook-page notebook-page-right nb-scroll-page" aria-label="Task breakdown and week switcher">
        <section className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Notebook Breakdown</span>
            <button type="button" className="nb-inline-btn" onClick={onOpenLibrary}>
              <CheckSquare size={12} aria-hidden="true" />
              <span>Open Library</span>
            </button>
          </div>

          <div className="nb-progress-list">
            <div className="nb-progress-row">
              <div className="nb-progress-meta">
                <span>Library Tasks</span>
                <span>
                  {tasksDone} / {tasks.length} ({taskCompletionPct}%)
                </span>
              </div>
              <div className="nb-progress-track">
                <div className="nb-progress-fill" style={{ width: `${taskCompletionPct}%`, background: 'var(--cover-bg)' }} />
              </div>
            </div>

            <div className="nb-progress-row">
              <div className="nb-progress-meta">
                <span>{activeWeek.shortLabel} Rhythm Habits</span>
                <span>
                  {habitStats.checked} / {habitStats.total} ({habitStats.pct}%)
                </span>
              </div>
              <div className="nb-progress-track">
                <div className="nb-progress-fill" style={{ width: `${habitStats.pct}%`, background: 'var(--tab-bottom-2)' }} />
              </div>
            </div>

            <div className="nb-progress-row">
              <div className="nb-progress-meta">
                <span>Journal vs Stories</span>
                <span>
                  {journalEntries.length} Journal · {storyEntries.length} Stories
                </span>
              </div>
              <div className="nb-progress-track">
                <div
                  className="nb-progress-fill"
                  style={{
                    width: `${ordinaryEntries.length ? Math.round((journalEntries.length / ordinaryEntries.length) * 100) : 0}%`,
                    background: 'var(--sage-dark)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Active Week Focus • {activeWeek.shortLabel}</span>
            <button type="button" className="nb-inline-btn" onClick={onOpenCanvas}>
              <Sparkles size={12} aria-hidden="true" />
              <span>Edit Canvas</span>
            </button>
          </div>
          <div className="nb-focus-preview-grid">
            <div className="nb-focus-box nb-focus-box--yellow">
              <small>TODAY&apos;S ANCHOR</small>
              <p>{weeklySpread.focusLine.trim() || 'Open Canvas to set a gentle anchor for this week.'}</p>
            </div>
            <div className="nb-focus-box nb-focus-box--blue">
              <small>WEEKLY INTENTION</small>
              <p>{weeklySpread.intention.trim() || 'Keep your notes, tasks, and stories grounded.'}</p>
            </div>
          </div>
        </section>

        <section className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Three-week overview</span>
            <span className="nb-muted-meta">Or scroll right-edge rail</span>
          </div>
          <div className="nb-week-jump-list">
            {recentWeeks.map(w => (
              <div key={w.id} className={`nb-week-jump-row ${w.id === activeWeek.id ? 'is-current' : ''}`}>
                <div>
                  <strong>{w.label}</strong>
                  <span>{w.dateLabel} · {w.entryCount ? `${w.entryCount} ${w.entryCount === 1 ? 'entry' : 'entries'}` : 'No entries yet'}</span>
                </div>
                <button
                  type="button"
                  className="nb-open-week-btn"
                  onClick={() => {
                    onSelectWeek(w.id);
                    onOpenCanvas();
                  }}
                >
                  <span>Open</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="nb-sticker-accent">
          <div>
            <strong>
              <ShieldCheck size={15} aria-hidden="true" /> Your notebook stays yours
            </strong>
            <p>
              Ordinary pages, weekly canvases, and private encrypted documentation stay cleanly separated.
            </p>
          </div>
          <div className="nb-sticker-accent-art" aria-hidden="true">
            <StickerArtwork variant="you-are-doing-amazing" />
          </div>
        </div>
      </section>
    </div>
  );
};
