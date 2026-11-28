import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Plus,
  RotateCw,
  Sparkles,
  StickyNote,
  Sticker,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { WeekTabMeta } from '../../data/notebookWeeks';
import type { NotebookPaperStyle } from '../OrdinaryNavigationHeader';
import type {
  CanvasItemKind,
  NotebookCanvasItem,
  StickerVariant,
  WeeklyNotebookSpread,
} from '../../types/notebookCanvas';
import { STICKER_CATALOG, StickerArtwork } from './StickerArtwork';
import './NotebookViews.css';

type Props = {
  week: WeekTabMeta;
  spread: WeeklyNotebookSpread;
  paperStyle: NotebookPaperStyle;
  stickerDrawerOpen?: boolean;
  onToggleStickerDrawer?: (open: boolean) => void;
  onChangeSpread: (updater: (prev: WeeklyNotebookSpread) => WeeklyNotebookSpread) => void;
};

const HABIT_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const MOOD_LABELS = ['Heavy', 'Low', 'Steady', 'Good', 'Bright'] as const;
const DAILY_SCHEDULE_SLOTS = [
  { time: '07:00', label: 'Morning check-in & quiet coffee', tone: 'teal' },
  { time: '09:30', label: 'Deep focus work block', tone: 'sand' },
  { time: '13:00', label: 'Walk & reset outside', tone: 'coral' },
  { time: '17:30', label: 'Evening journal & reflection', tone: 'teal' },
] as const;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const NotebookCanvasView: React.FC<Props> = ({
  week,
  spread,
  paperStyle,
  stickerDrawerOpen,
  onToggleStickerDrawer,
  onChangeSpread,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [localDrawerOpen, setLocalDrawerOpen] = useState(false);
  const drawerOpen = stickerDrawerOpen ?? localDrawerOpen;
  const setDrawerOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(drawerOpen) : next;
    setLocalDrawerOpen(resolved);
    onToggleStickerDrawer?.(resolved);
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ id: string; x: number; y: number } | null>(null);

  const paperClass = `paper-${paperStyle.toLowerCase()}`;

  const sortedItems = useMemo(
    () => [...spread.canvasItems].sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1)),
    [spread.canvasItems],
  );

  const updateItem = (id: string, patch: Partial<NotebookCanvasItem>) => {
    onChangeSpread(prev => ({
      ...prev,
      canvasItems: prev.canvasItems.map(item => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const deleteItem = (id: string) => {
    onChangeSpread(prev => ({
      ...prev,
      canvasItems: prev.canvasItems.filter(item => item.id !== id),
    }));
    if (selectedId === id) setSelectedId(null);
  };

  const addCanvasItem = (kind: CanvasItemKind, sticker?: StickerVariant) => {
    const id = makeId(kind);
    onChangeSpread(prev => {
      const maxZ = prev.canvasItems.reduce((acc, it) => Math.max(acc, it.zIndex ?? 1), 1);
      const count = prev.canvasItems.length;
      const x = 8 + ((count * 17) % 44);
      const y = 8 + ((count * 15) % 58);

      let item: NotebookCanvasItem;
      if (kind === 'sticker' && sticker) {
        const meta = STICKER_CATALOG.find(s => s.variant === sticker);
        item = {
          id,
          kind: 'sticker',
          sticker,
          x,
          y,
          width: meta?.defaultWidth ?? 30,
          rotation: ((count % 5) - 2) * 2,
          zIndex: maxZ + 1,
        };
      } else if (kind === 'goal-card') {
        item = {
          id,
          kind: 'goal-card',
          x,
          y,
          width: 44,
          rotation: 0.5,
          zIndex: maxZ + 1,
          title: 'TODAY, I WILL SPEND',
          minutes: '25',
          subtitle: 'MINS ON',
          body: 'my reflection',
        };
      } else if (kind === 'reward-card') {
        item = {
          id,
          kind: 'reward-card',
          x,
          y,
          width: 44,
          rotation: -0.5,
          zIndex: maxZ + 1,
          title: 'I WILL REWARD MYSELF WITH:',
          body: 'Quiet tea & music',
          tone: 'yellow',
        };
      } else if (kind === 'checklist-card') {
        item = {
          id,
          kind: 'checklist-card',
          x,
          y,
          width: 45,
          rotation: 0,
          zIndex: maxZ + 1,
          title: 'checklist',
          tone: 'blue',
          items: [
            { id: makeId('chk'), text: 'First small step', done: false },
            { id: makeId('chk'), text: 'Check in with myself', done: false },
          ],
        };
      } else {
        item = {
          id,
          kind: 'sticky-note',
          x,
          y,
          width: 44,
          rotation: -1,
          zIndex: maxZ + 1,
          title: 'note to self',
          body: 'Write anything you want to remember for this week.',
          tone: 'sage',
        };
      }
      return { ...prev, canvasItems: [...prev.canvasItems, item] };
    });
    setSelectedId(id);
    setDrawerOpen(false);
  };

  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const handleStartDrag = (e: React.PointerEvent<HTMLDivElement>, item: NotebookCanvasItem) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, button, [data-no-drag="true"]')) return;
    const container = canvasRef.current;
    if (!container) return;

    e.preventDefault();
    dragCleanupRef.current?.();
    const rect = container.getBoundingClientRect();
    const cardRect = e.currentTarget.getBoundingClientRect();
    const cardHeightPct = rect.height > 0 ? (cardRect.height / rect.height) * 100 : 20;
    const maxY = Math.max(8, Math.min(78, 96 - cardHeightPct));
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;
    setSelectedId(item.id);

    const clampCoords = (clientX: number, clientY: number) => {
      const dxPct = ((clientX - startX) / Math.max(1, rect.width)) * 100;
      const dyPct = ((clientY - startY) / Math.max(1, rect.height)) * 100;
      return {
        nextX: Math.max(2, Math.min(96 - item.width, origX + dxPct)),
        nextY: Math.max(2, Math.min(maxY, origY + dyPct)),
      };
    };

    const onMove = (moveEvent: PointerEvent) => {
      const { nextX, nextY } = clampCoords(moveEvent.clientX, moveEvent.clientY);
      setDragState({ id: item.id, x: nextX, y: nextY });
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      dragCleanupRef.current = null;
    };

    const onUp = (upEvent: PointerEvent) => {
      cleanup();
      const { nextX, nextY } = clampCoords(upEvent.clientX, upEvent.clientY);
      setDragState(null);
      updateItem(item.id, { x: nextX, y: nextY });
    };

    const onCancel = () => {
      cleanup();
      setDragState(null);
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const toggleHabitDay = (habitId: string, dayIdx: number) => {
    onChangeSpread(prev => ({
      ...prev,
      habits: prev.habits.map(row =>
        row.id === habitId
          ? {
              ...row,
              days: row.days.map((v, idx) => (idx === dayIdx ? !v : v)) as [
                boolean,
                boolean,
                boolean,
                boolean,
                boolean,
                boolean,
                boolean,
              ],
            }
          : row,
      ),
    }));
  };

  return (
    <div className="nb-two-page-spread" data-ordinary-page-scroll="canvas">
      {/* Left Page: Weekly Focus, Habits & Canvas Toolbox */}
      <section className="notebook-page notebook-page-left nb-scroll-page" aria-label="Weekly focus and canvas tools">
        <header className="nb-page-header">
          <div>
            <span className="nb-kicker">{week.dateLabel}</span>
            <h1 className="nb-title">
              <span className="highlighter-strip">Canvas &amp; Weekly Focus</span>
            </h1>
          </div>
          <span className="nb-week-pill">{week.shortLabel}</span>
        </header>

        <div className="nb-card">
          <label className="nb-field-label" htmlFor="nb-focus-line">
            Today&apos;s anchor focus
          </label>
          <input
            id="nb-focus-line"
            type="text"
            className="nb-hand-input"
            value={spread.focusLine}
            placeholder="Pick one calm anchor for today..."
            onChange={e => onChangeSpread(prev => ({ ...prev, focusLine: e.target.value }))}
          />
          <label className="nb-field-label" htmlFor="nb-intention" style={{ marginTop: 10 }}>
            Weekly intention
          </label>
          <textarea
            id="nb-intention"
            className="nb-hand-textarea"
            rows={2}
            value={spread.intention}
            placeholder="What matters most this week?"
            onChange={e => onChangeSpread(prev => ({ ...prev, intention: e.target.value }))}
          />
        </div>

        <div className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Weekly Rhythm Check-In</span>
            <span className="nb-muted-meta">M – S</span>
          </div>
          <div className="nb-habit-table">
            <div className="nb-habit-row nb-habit-row--head">
              <span>Rhythm</span>
              {HABIT_DAYS.map((day, idx) => (
                <span key={idx} className="nb-habit-day-label">
                  {day}
                </span>
              ))}
            </div>
            {spread.habits.map(habit => (
              <div key={habit.id} className="nb-habit-row">
                <input
                  type="text"
                  className="nb-habit-name-input"
                  aria-label="Habit label"
                  value={habit.label}
                  onChange={e =>
                    onChangeSpread(prev => ({
                      ...prev,
                      habits: prev.habits.map(h =>
                        h.id === habit.id ? { ...h, label: e.target.value } : h,
                      ),
                    }))
                  }
                />
                {habit.days.map((checked, dayIdx) => (
                  <button
                    key={dayIdx}
                    type="button"
                    className={`nb-habit-dot-btn ${checked ? 'is-checked' : ''}`}
                    aria-label={`${habit.label} ${HABIT_DAYS[dayIdx]} ${checked ? 'done' : 'not done'}`}
                    aria-pressed={checked}
                    onClick={() => toggleHabitDay(habit.id, dayIdx)}
                  >
                    <span className="nb-habit-dot" />
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Daily Schedule · Time Blocks</span>
            <span className="nb-field-sub">{week.shortLabel}</span>
          </div>
          <div className="nb-schedule-list">
            {DAILY_SCHEDULE_SLOTS.map(slot => (
              <div key={slot.time} className={`nb-schedule-slot nb-schedule-slot--${slot.tone}`}>
                <time>{slot.time}</time>
                <span>{slot.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Mood &amp; Energy Pulse</span>
            <input
              type="text"
              className="nb-vibe-input"
              aria-label="Word for this week"
              placeholder="One word…"
              value={spread.vibeWord}
              onChange={e => onChangeSpread(prev => ({ ...prev, vibeWord: e.target.value }))}
            />
          </div>
          <div className="nb-mood-strip" role="group" aria-label="Select mood">
            {MOOD_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                className={`nb-mood-pill ${spread.mood === idx ? 'is-active' : ''}`}
                aria-pressed={spread.mood === idx}
                onClick={() =>
                  onChangeSpread(prev => ({ ...prev, mood: prev.mood === idx ? null : idx }))
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="nb-card">
          <div className="nb-card-head">
            <span className="nb-field-label">Add to Right-Page Canvas</span>
            <span className="nb-muted-meta">{spread.canvasItems.length} items</span>
          </div>
          <div className="nb-toolbox-grid">
            <button type="button" className="nb-tool-btn" onClick={() => addCanvasItem('sticky-note')}>
              <StickyNote size={14} aria-hidden="true" />
              <span>Sticky note</span>
            </button>
            <button type="button" className="nb-tool-btn" onClick={() => addCanvasItem('goal-card')}>
              <Target size={14} aria-hidden="true" />
              <span>Focus goal</span>
            </button>
            <button type="button" className="nb-tool-btn" onClick={() => addCanvasItem('reward-card')}>
              <Sparkles size={14} aria-hidden="true" />
              <span>Treat card</span>
            </button>
            <button type="button" className="nb-tool-btn" onClick={() => addCanvasItem('checklist-card')}>
              <CheckSquare size={14} aria-hidden="true" />
              <span>Checklist</span>
            </button>
            <button
              type="button"
              className={`nb-tool-btn nb-tool-btn--accent ${drawerOpen ? 'is-active' : ''}`}
              onClick={() => setDrawerOpen(v => !v)}
              aria-expanded={drawerOpen}
            >
              <Sticker size={14} aria-hidden="true" />
              <span>Stickers ({STICKER_CATALOG.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right Page: Freeform Tactile Canvas */}
      <section
        className={`notebook-page notebook-page-right nb-canvas-page ${paperClass}`}
        aria-label="Freeform notebook canvas"
        onClick={e => {
          if (e.target === e.currentTarget || e.target === canvasRef.current) {
            setSelectedId(null);
          }
        }}
      >
        <div ref={canvasRef} className="nb-canvas-stage">
          <div className="nb-canvas-toolbar">
            <span className="nb-kicker">FREEFORM PAGE · {week.shortLabel}</span>
            <button
              type="button"
              className="nb-sticker-toggle-pill"
              onClick={() => setDrawerOpen(v => !v)}
            >
              <Plus size={13} aria-hidden="true" />
              <span>Add sticker</span>
            </button>
          </div>

          {sortedItems.map(item => {
            const isSelected = selectedId === item.id;
            const x = dragState?.id === item.id ? dragState.x : item.x;
            const y = dragState?.id === item.id ? dragState.y : item.y;

            return (
              <div
                key={item.id}
                className={`nb-canvas-item ${isSelected ? 'is-selected' : ''}`}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${item.width}%`,
                  zIndex: item.zIndex ?? 2,
                  transform: `rotate(${item.rotation ?? 0}deg)`,
                }}
                onPointerDown={e => handleStartDrag(e, item)}
              >
                {isSelected && (
                  <div className="nb-item-controls" data-no-drag="true">
                    <button
                      type="button"
                      aria-label="Rotate item"
                      title="Tilt"
                      onClick={() => updateItem(item.id, { rotation: ((item.rotation ?? 0) + 4) % 16 - 8 })}
                    >
                      <RotateCw size={11} />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete item"
                      title="Remove"
                      onClick={() => deleteItem(item.id)}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                )}

                {item.kind === 'sticker' && item.sticker && (
                  <StickerArtwork variant={item.sticker} />
                )}

                {item.kind === 'goal-card' && (
                  <div className="nb-widget-card nb-widget-card--blue">
                    <span className="nb-widget-kicker">{item.title || 'TODAY, I WILL SPEND'}</span>
                    <div className="nb-goal-row">
                      <input
                        type="text"
                        className="nb-goal-mins"
                        aria-label="Minutes"
                        value={item.minutes ?? '25'}
                        onChange={e => updateItem(item.id, { minutes: e.target.value })}
                      />
                      <span className="nb-widget-kicker">{item.subtitle || 'MINS ON'}</span>
                    </div>
                    <input
                      type="text"
                      className="nb-hand-input"
                      aria-label="Goal focus"
                      value={item.body ?? ''}
                      onChange={e => updateItem(item.id, { body: e.target.value })}
                    />
                  </div>
                )}

                {item.kind === 'reward-card' && (
                  <div className="nb-widget-card nb-widget-card--yellow">
                    <span className="nb-widget-kicker">{item.title || 'REWARD'}</span>
                    <input
                      type="text"
                      className="nb-hand-input"
                      aria-label="Reward note"
                      value={item.body ?? ''}
                      onChange={e => updateItem(item.id, { body: e.target.value })}
                    />
                  </div>
                )}

                {item.kind === 'sticky-note' && (
                  <div className={`nb-widget-card nb-widget-card--${item.tone ?? 'sage'}`}>
                    <input
                      type="text"
                      className="nb-widget-title-input"
                      aria-label="Note heading"
                      value={item.title ?? ''}
                      onChange={e => updateItem(item.id, { title: e.target.value })}
                    />
                    <textarea
                      className="nb-hand-textarea"
                      aria-label="Sticky note text"
                      rows={3}
                      value={item.body ?? ''}
                      onChange={e => updateItem(item.id, { body: e.target.value })}
                    />
                  </div>
                )}

                {item.kind === 'checklist-card' && (
                  <div className="nb-widget-card nb-widget-card--paper">
                    <input
                      type="text"
                      className="nb-widget-title-input"
                      aria-label="Checklist heading"
                      value={item.title ?? 'checklist'}
                      onChange={e => updateItem(item.id, { title: e.target.value })}
                    />
                    <div className="nb-checklist-rows">
                      {(item.items ?? []).map(row => (
                        <div key={row.id} className="nb-checklist-row">
                          <button
                            type="button"
                            className={`nb-check-circle ${row.done ? 'is-done' : ''}`}
                            aria-label={`Toggle ${row.text}`}
                            aria-pressed={row.done}
                            onClick={() =>
                              updateItem(item.id, {
                                items: (item.items ?? []).map(it =>
                                  it.id === row.id ? { ...it, done: !it.done } : it,
                                ),
                              })
                            }
                          >
                            {row.done && <Check size={9} strokeWidth={3} />}
                          </button>
                          <input
                            type="text"
                            className={`nb-checklist-input ${row.done ? 'is-done' : ''}`}
                            value={row.text}
                            onChange={e =>
                              updateItem(item.id, {
                                items: (item.items ?? []).map(it =>
                                  it.id === row.id ? { ...it, text: e.target.value } : it,
                                ),
                              })
                            }
                          />
                        </div>
                      ))}
                      <button
                        type="button"
                        className="nb-add-row-btn"
                        onClick={() =>
                          updateItem(item.id, {
                            items: [...(item.items ?? []), { id: makeId('chk'), text: 'New step', done: false }],
                          })
                        }
                      >
                        + Add item
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {drawerOpen && (
            <aside className="nb-sticker-drawer" aria-label="Die-cut stickers drawer">
              <div className="nb-sticker-drawer-head">
                <strong>Choose a sticker</strong>
                <button type="button" aria-label="Close sticker drawer" onClick={() => setDrawerOpen(false)}>
                  <X size={15} />
                </button>
              </div>
              <div className="nb-sticker-grid">
                {STICKER_CATALOG.map(sticker => (
                  <button
                    key={sticker.variant}
                    type="button"
                    className="nb-sticker-pick"
                    onClick={() => addCanvasItem('sticker', sticker.variant)}
                  >
                    <div className="nb-sticker-thumb">
                      <StickerArtwork variant={sticker.variant} />
                    </div>
                    <span>{sticker.label}</span>
                  </button>
                ))}
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
};
