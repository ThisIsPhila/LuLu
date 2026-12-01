import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Key,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Upload,
  X,
} from 'lucide-react';
import { StickerArtwork, STICKER_CATALOG } from './stickers/StickerArtwork';
import type {
  CanvasItem,
  CanvasItemKind,
  ChecklistGroup,
  PaperStyle,
  SpreadData,
  StickerVariant,
  WatchlistEntry,
} from './notebook';
import type { DailyDockAction } from '../../LuDock';

export interface RightPageProps {
  spread: SpreadData;
  isStickerDrawerOpen: boolean;
  onCloseStickerDrawer: () => void;
  onChangeSpread: (updater: (prev: SpreadData) => SpreadData) => void;
  enableZoomPan?: boolean;
  dailyActionRequest?: { id: number; action: DailyDockAction } | null;
}

interface CuratedTrack {
  title: string;
  artist: string;
  durationSec: number;
  artFrom: string;
  artTo: string;
  artAccent: string;
}

const CURATED_TRACKS: CuratedTrack[] = [
  {
    title: 'Quiet Pages',
    artist: 'Nils Frahm · Focus',
    durationSec: 230,
    artFrom: '#587886',
    artTo: '#243C48',
    artAccent: '#F5E5A4',
  },
  {
    title: 'Morning Coffee',
    artist: 'Olafur Arnalds · Desk',
    durationSec: 204,
    artFrom: '#8CA095',
    artTo: '#455A50',
    artAccent: '#EFE5B8',
  },
  {
    title: 'Soft Rain Journal',
    artist: 'Ryuichi Sakamoto · Solo',
    durationSec: 256,
    artFrom: '#9E9389',
    artTo: '#554E48',
    artAccent: '#CFDCE4',
  },
];

interface NormalizedStickerEntry {
  variant: StickerVariant;
  label: string;
  defaultWidth: number;
}

function normalizeStickerCatalog(catalog: readonly unknown[]): NormalizedStickerEntry[] {
  return catalog
    .map((entry) => {
      if (typeof entry === 'string') {
        return {
          variant: entry as StickerVariant,
          label: entry.replace(/-/g, ' '),
          defaultWidth: 26,
        };
      }
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        const variant = (rec.variant ?? rec.id ?? rec.key) as StickerVariant | undefined;
        const rawLabel = rec.label ?? rec.title ?? rec.name ?? variant ?? '';
        const defaultWidth = typeof rec.defaultWidth === 'number' ? rec.defaultWidth : 26;
        if (variant) {
          return {
            variant,
            label: String(rawLabel).replace(/-/g, ' '),
            defaultWidth,
          };
        }
      }
      return null;
    })
    .filter((entry): entry is NormalizedStickerEntry => entry !== null);
}

function parseClockToSeconds(clock?: string): number | null {
  if (!clock) return null;
  const cleaned = clock.trim().replace(/^-/, '');
  const parts = cleaned.split(':').map((n) => Number(n));
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return null;
  return Math.max(0, parts[0] * 60 + parts[1]);
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function getPaperTextureStyle(paperStyle: PaperStyle): React.CSSProperties {
  if (paperStyle === 'DOT') {
    return {
      backgroundColor: 'var(--theme-paper, #FDFDFB)',
      backgroundImage: 'radial-gradient(var(--theme-border, #C2CCD4) 1.15px, transparent 1.15px)',
      backgroundSize: '18px 18px',
      // Align seamlessly inside .notebook-page-right padding (left 24px, top 16px)
      backgroundPosition: '2px 10px',
    };
  }
  if (paperStyle === 'GRID') {
    return {
      backgroundColor: 'var(--theme-paper, #FDFDFB)',
      backgroundImage:
        'linear-gradient(to right, var(--rule, #E4EAEF) 1px, transparent 1px), linear-gradient(to bottom, var(--rule, #E4EAEF) 1px, transparent 1px)',
      backgroundSize: '18px 18px',
      backgroundPosition: '12px 2px',
    };
  }
  return {
    backgroundColor: 'var(--theme-paper, #FDFDFB)',
  };
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function estimateItemHeightPct(item: Pick<CanvasItem, 'kind' | 'watchlist' | 'groups' | 'lines'>): number {
  switch (item.kind) {
    case 'sticker':
      return 16;
    case 'image-sticker':
      return 18;
    case 'music':
      return 18;
    case 'goal-card':
    case 'reward-card':
      return 13;
    case 'note-to-self':
      return 19;
    case 'watchlist':
      return Math.min(38, 10 + (item.watchlist?.length ?? 3) * 3.4);
    case 'checklist-block':
    case 'braindump': {
      const count = (item.groups ?? []).reduce((acc, g) => acc + 1 + g.items.length, 0);
      return Math.min(44, 8 + count * 3.5);
    }
    case 'journal-block':
      return Math.min(34, 8 + (item.lines?.length ?? 2) * 4.2);
    case 'table':
      return 24;
    default:
      return 18;
  }
}

function findNonOverlappingPosition(
  existing: CanvasItem[],
  widthPct: number,
  heightPct: number,
): { x: number; y: number } {
  const maxX = Math.max(4, 96 - widthPct);
  const maxY = Math.max(6, 94 - heightPct);

  const candidates: { x: number; y: number }[] = [];
  for (let y = 6; y <= maxY; y += 11) {
    for (let x = 4; x <= maxX; x += 14) {
      candidates.push({ x, y });
    }
  }

  let best = { x: 10, y: 12 };
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    const cRight = cand.x + widthPct;
    const cBottom = cand.y + heightPct;
    let overlapArea = 0;

    for (const item of existing) {
      const iHeight = estimateItemHeightPct(item);
      const iRight = item.x + item.width;
      const iBottom = item.y + iHeight;
      const ix = Math.max(0, Math.min(cRight, iRight) - Math.max(cand.x, item.x));
      const iy = Math.max(0, Math.min(cBottom, iBottom) - Math.max(cand.y, item.y));
      overlapArea += ix * iy;
    }

    if (overlapArea === 0) {
      return cand;
    }
    if (overlapArea < bestScore) {
      bestScore = overlapArea;
      best = cand;
    }
  }

  return best;
}

interface AutoTextareaProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  style?: React.CSSProperties;
  textareaRef?: (el: HTMLTextAreaElement | null) => void;
  layoutTrigger?: unknown;
}

const AutoTextarea: React.FC<AutoTextareaProps> = ({
  value,
  onChange,
  onKeyDown,
  placeholder,
  ariaLabel,
  className,
  style,
  textareaRef,
  layoutTrigger,
}) => {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);

  const syncHeight = () => {
    const el = internalRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useLayoutEffect(() => {
    syncHeight();
  }, [value, layoutTrigger]);

  useEffect(() => {
    const el = internalRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      syncHeight();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <textarea
      ref={(el) => {
        internalRef.current = el;
        textareaRef?.(el);
      }}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      style={{
        width: '100%',
        background: 'transparent',
        border: 'none',
        padding: 0,
        margin: 0,
        resize: 'none',
        overflow: 'hidden',
        outline: 'none',
        display: 'block',
        ...style,
      }}
    />
  );
};

const CoralFlowerIcon: React.FC<{ filled: boolean; size?: number }> = ({ filled, size = 10 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    style={{ display: 'block', transition: 'transform 120ms ease' }}
  >
    <g opacity={filled ? 1 : 0.28}>
      <circle cx="10" cy="4.6" r="3" fill={filled ? '#E28B7E' : 'none'} stroke="#E28B7E" strokeWidth="1.45" />
      <circle cx="15.1" cy="8.3" r="3" fill={filled ? '#E28B7E' : 'none'} stroke="#E28B7E" strokeWidth="1.45" />
      <circle cx="13.2" cy="14.2" r="3" fill={filled ? '#E28B7E' : 'none'} stroke="#E28B7E" strokeWidth="1.45" />
      <circle cx="6.8" cy="14.2" r="3" fill={filled ? '#E28B7E' : 'none'} stroke="#E28B7E" strokeWidth="1.45" />
      <circle cx="4.9" cy="8.3" r="3" fill={filled ? '#E28B7E' : 'none'} stroke="#E28B7E" strokeWidth="1.45" />
      <circle cx="10" cy="10" r="2.2" fill={filled ? '#F7E79E' : 'var(--theme-paper, #FDFDFB)'} />
    </g>
  </svg>
);

const CircleSlashCheck: React.FC<{
  done: boolean;
  onClick: () => void;
  tone?: 'blue' | 'cream';
  size?: number;
  ariaLabel: string;
}> = ({ done, onClick, tone = 'blue', size = 13, ariaLabel }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    aria-pressed={done}
    style={{
      width: size,
      height: size,
      minWidth: size,
      borderRadius: '50%',
      border: 'none',
      padding: 0,
      background: tone === 'cream' ? '#EFE5B8' : '#CFDCE4',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      position: 'relative',
      boxShadow: 'inset 0 0 0 1px rgba(36, 50, 58, 0.08)',
    }}
  >
    {done && (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <line
          x1="3.2"
          y1="10.8"
          x2="10.8"
          y2="3.2"
          stroke="var(--theme-text, #24323A)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    )}
  </button>
);

interface MusicWidgetProps {
  item: CanvasItem;
  onUpdate: (patch: Partial<CanvasItem>) => void;
}

const MusicWidget: React.FC<MusicWidgetProps> = ({ item, onUpdate }) => {
  const isStone = item.musicTheme === 'stone';
  const [isPlaying, setIsPlaying] = useState(false);

  const initialTrackIndex = useMemo(() => {
    const idx = CURATED_TRACKS.findIndex(
      (t) => t.title.toLowerCase() === (item.trackTitle ?? '').toLowerCase(),
    );
    return idx >= 0 ? idx : 0;
  }, [item.trackTitle]);

  const [trackIndex, setTrackIndex] = useState(initialTrackIndex);

  const activeTrack = useMemo(() => {
    const matched = CURATED_TRACKS[trackIndex] ?? CURATED_TRACKS[0];
    if (item.trackTitle && item.trackTitle === matched.title) {
      return matched;
    }
    if (item.trackTitle && trackIndex === initialTrackIndex) {
      const dur = parseClockToSeconds(item.trackDuration) ?? matched.durationSec;
      return {
        ...matched,
        title: item.trackTitle,
        artist: item.trackArtist ?? matched.artist,
        durationSec: dur,
      };
    }
    return matched;
  }, [trackIndex, initialTrackIndex, item.trackTitle, item.trackArtist, item.trackDuration]);

  const initialElapsed = useMemo(() => {
    const parsed = parseClockToSeconds(item.trackElapsed);
    if (parsed !== null) return Math.min(parsed, activeTrack.durationSec);
    if (typeof item.trackProgress === 'number') {
      return Math.round((item.trackProgress / 100) * activeTrack.durationSec);
    }
    return 8;
  }, [item.trackElapsed, item.trackProgress, activeTrack.durationSec]);

  const [elapsedSec, setElapsedSec] = useState<number>(initialElapsed);

  useEffect(() => {
    setElapsedSec(initialElapsed);
  }, [item.id, initialElapsed]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= activeTrack.durationSec) {
          const nextIdx = (trackIndex + 1) % CURATED_TRACKS.length;
          const nextTrack = CURATED_TRACKS[nextIdx];
          setTrackIndex(nextIdx);
          onUpdate({
            trackTitle: nextTrack.title,
            trackArtist: nextTrack.artist,
            trackDuration: formatSeconds(nextTrack.durationSec),
            trackElapsed: '0:00',
            trackProgress: 0,
          });
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeTrack.durationSec, trackIndex, onUpdate]);

  const progressPct = Math.min(
    100,
    Math.max(0, (elapsedSec / Math.max(1, activeTrack.durationSec)) * 100),
  );
  const remainingSec = Math.max(0, activeTrack.durationSec - elapsedSec);

  const cycleTrack = (dir: -1 | 1) => {
    const nextIdx = (trackIndex + dir + CURATED_TRACKS.length) % CURATED_TRACKS.length;
    const nextTrack = CURATED_TRACKS[nextIdx];
    setTrackIndex(nextIdx);
    setElapsedSec(0);
    onUpdate({
      trackTitle: nextTrack.title,
      trackArtist: nextTrack.artist,
      trackDuration: formatSeconds(nextTrack.durationSec),
      trackElapsed: '0:00',
      trackProgress: 0,
    });
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const nextElapsed = Math.round(ratio * activeTrack.durationSec);
    setElapsedSec(nextElapsed);
    onUpdate({
      trackElapsed: formatSeconds(nextElapsed),
      trackProgress: Math.round(ratio * 100),
    });
  };

  const primaryInk = isStone ? '#FFFFFF' : '#25332D';
  const mutedInk = isStone ? 'rgba(255, 255, 255, 0.78)' : 'rgba(37, 51, 45, 0.65)';
  const trackBg = isStone ? 'rgba(255, 255, 255, 0.28)' : 'rgba(37, 51, 45, 0.16)';
  const trackFill = isStone ? 'rgba(255, 255, 255, 0.92)' : '#32483F';

  return (
    <div
      style={{
        background: isStone ? 'rgba(176, 169, 162, 0.72)' : 'rgba(210, 219, 212, 0.78)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderRadius: 16,
        padding: '9px 11px 8px',
        boxShadow: '0 8px 22px rgba(24, 44, 54, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
        border: '1px solid rgba(255, 255, 255, 0.36)',
        color: primaryInk,
      }}
    >
      {/* Top row: Album art + track info + equalizer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div
          style={{
            width: 32,
            height: 32,
            minWidth: 32,
            borderRadius: 7,
            background: `linear-gradient(135deg, ${activeTrack.artFrom} 0%, ${activeTrack.artTo} 100%)`,
            boxShadow: '0 2px 6px rgba(18, 30, 36, 0.22)',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1" fill="none" />
            <circle cx="12" cy="12" r="4.5" fill={activeTrack.artAccent} opacity="0.88" />
            <circle cx="12" cy="12" r="1.4" fill={activeTrack.artTo} />
          </svg>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              letterSpacing: '-0.01em',
            }}
          >
            {activeTrack.title}
          </div>
          <div
            style={{
              fontSize: 9,
              fontWeight: 500,
              color: mutedInk,
              marginTop: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeTrack.artist}
          </div>
        </div>

        {/* Animated equalizer bars */}
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 2,
            height: 11,
            paddingBottom: 1,
            opacity: 0.85,
          }}
        >
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className={isPlaying ? `rp-eq-bar rp-eq-bar-${bar}` : undefined}
              style={{
                width: 2,
                height: isPlaying ? 10 : [5, 9, 6, 4][bar],
                borderRadius: 999,
                background: primaryInk,
                display: 'block',
                transition: 'height 160ms ease',
              }}
            />
          ))}
        </div>
      </div>

      {/* Scrubber */}
      <div style={{ marginTop: 8 }}>
        <div
          data-no-drag="true"
          role="slider"
          aria-label="Track progress"
          aria-valuemin={0}
          aria-valuemax={activeTrack.durationSec}
          aria-valuenow={elapsedSec}
          onClick={handleSeek}
          style={{
            height: 9,
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: '100%',
              height: 3.5,
              borderRadius: 999,
              background: trackBg,
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                borderRadius: 999,
                background: trackFill,
                transition: isPlaying ? 'width 300ms linear' : 'width 120ms ease',
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 8,
            fontWeight: 600,
            color: mutedInk,
            fontVariantNumeric: 'tabular-nums',
            marginTop: -1,
          }}
        >
          <span>{formatSeconds(elapsedSec)}</span>
          <span>-{formatSeconds(remainingSec)}</span>
        </div>
      </div>

      {/* Controls + AirPlay icon */}
      <div
        style={{
          marginTop: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ width: 13 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            type="button"
            onClick={() => cycleTrack(-1)}
            aria-label="Previous track"
            style={{
              background: 'none',
              border: 'none',
              padding: 2,
              color: primaryInk,
              cursor: 'pointer',
              display: 'inline-flex',
              opacity: 0.9,
            }}
          >
            <SkipBack size={12} fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            style={{
              background: 'none',
              border: 'none',
              padding: 2,
              color: primaryInk,
              cursor: 'pointer',
              display: 'inline-flex',
            }}
          >
            {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
          </button>
          <button
            type="button"
            onClick={() => cycleTrack(1)}
            aria-label="Next track"
            style={{
              background: 'none',
              border: 'none',
              padding: 2,
              color: primaryInk,
              cursor: 'pointer',
              display: 'inline-flex',
              opacity: 0.9,
            }}
          >
            <SkipForward size={12} fill="currentColor" />
          </button>
        </div>

        {/* Tiny AirPlay icon */}
        <svg
          width="12"
          height="12"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{ color: mutedInk }}
        >
          <path
            d="M3 11.2H2.4C1.63 11.2 1 10.57 1 9.8V3.4C1 2.63 1.63 2 2.4 2H13.6C14.37 2 15 2.63 15 3.4V9.8C15 10.57 14.37 11.2 13.6 11.2H13"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path d="M8 9.6L11.2 13.6H4.8L8 9.6Z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
};

type DrawerTab = 'stickers' | 'giphy' | 'widgets';
type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'se';

const GIPHY_API_KEY_STORAGE = 'notebook-giphy-api-key';

interface CuratedPackSticker {
  id: string;
  emoji: string;
  label: string;
  keywords: string;
  dataUrl: string;
}

interface GiphyApiSticker {
  id: string;
  url: string;
  title: string;
}

function escapeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildExpressiveStickerDataUrl(opts: {
  emoji: string;
  label: string;
  bg: string;
  ink: string;
  accent: string;
}): string {
  const safeLabel = escapeXmlText(opts.label);
  const safeEmoji = escapeXmlText(opts.emoji);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 92" width="220" height="92">
  <rect x="8" y="10" width="204" height="72" rx="36" fill="${opts.bg}" stroke="#FFFFFF" stroke-width="10" stroke-linejoin="round"/>
  <rect x="10" y="12" width="200" height="68" rx="34" fill="${opts.bg}" stroke="#24323A" stroke-width="2.4"/>
  <circle cx="46" cy="46" r="22" fill="${opts.accent}" stroke="#24323A" stroke-width="2"/>
  <text x="46" y="54" text-anchor="middle" font-size="24" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${safeEmoji}</text>
  <text x="136" y="51" text-anchor="middle" fill="${opts.ink}" font-size="14.5" font-weight="800" letter-spacing="0.4" font-family="Plus Jakarta Sans, -apple-system, sans-serif">${safeLabel}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const CURATED_EXPRESSIVE_STICKERS: CuratedPackSticker[] = [
  {
    id: 'coffee-break',
    emoji: '☕',
    label: 'Coffee Break',
    keywords: 'coffee break cafe latte morning espresso chill',
    bg: '#FAF0D7',
    ink: '#3C2A1E',
    accent: '#FFFFFF',
  },
  {
    id: 'touch-grass',
    emoji: '🌿',
    label: 'Touch Grass',
    keywords: 'touch grass nature walk outside green fresh air',
    bg: '#D3E4D5',
    ink: '#1E3526',
    accent: '#FAFDF9',
  },
  {
    id: 'main-character',
    emoji: '✨',
    label: 'Main Character',
    keywords: 'main character sparkle glow energy aesthetic mood',
    bg: '#FBE8A6',
    ink: '#382C13',
    accent: '#FFFDF5',
  },
  {
    id: 'locked-in',
    emoji: '🔥',
    label: 'Locked In',
    keywords: 'locked in focus fire grind productivity work',
    bg: '#F4CFC5',
    ink: '#3D1E19',
    accent: '#FFF8F6',
  },
  {
    id: 'deep-work',
    emoji: '🎯',
    label: 'Deep Work',
    keywords: 'deep work target goal focus study flow',
    bg: '#CFE0EC',
    ink: '#1C2F3D',
    accent: '#FFFFFF',
  },
  {
    id: 'vibe-check',
    emoji: '🎵',
    label: 'Vibe Check',
    keywords: 'vibe check music song playlist rhythm mood',
    bg: '#DDD9EC',
    ink: '#29243D',
    accent: '#FAF9FE',
  },
  {
    id: 'self-love',
    emoji: '💌',
    label: 'Self Love',
    keywords: 'self love note letter heart kindness affirmation',
    bg: '#F7D7DC',
    ink: '#3F1D26',
    accent: '#FFF9FA',
  },
  {
    id: 'brainstorm',
    emoji: '🧠',
    label: 'Brainstorm',
    keywords: 'brainstorm ideas thinking mindmap notes creative',
    bg: '#E6EBD2',
    ink: '#2A331C',
    accent: '#FCFDF8',
  },
  {
    id: 'gold-star',
    emoji: '⭐',
    label: 'Gold Star',
    keywords: 'gold star win reward achievement proud done',
    bg: '#FCE99F',
    ink: '#3B2F0E',
    accent: '#FFFFFF',
  },
  {
    id: 'lofi-mode',
    emoji: '🎧',
    label: 'Lo-Fi Mode',
    keywords: 'lofi lo-fi mode headphones chill study beats',
    bg: '#CBDADF',
    ink: '#1F3138',
    accent: '#F8FBFC',
  },
  {
    id: 'wind-down',
    emoji: '🌙',
    label: 'Wind Down',
    keywords: 'wind down night moon rest sleep evening cozy',
    bg: '#2D4859',
    ink: '#F8F6EE',
    accent: '#426478',
  },
  {
    id: 'ship-it',
    emoji: '💻',
    label: 'Ship It',
    keywords: 'ship it code build launch laptop work done',
    bg: '#D5E3E6',
    ink: '#1C3036',
    accent: '#FFFFFF',
  },
].map((entry) => ({
  id: entry.id,
  emoji: entry.emoji,
  label: entry.label,
  keywords: entry.keywords,
  dataUrl: buildExpressiveStickerDataUrl(entry),
}));

interface WidgetPreset {
  kind: CanvasItemKind;
  label: string;
  description: string;
  accent: string;
  create: () => Omit<CanvasItem, 'id' | 'x' | 'y' | 'zIndex'>;
}

const WIDGET_PRESETS: WidgetPreset[] = [
  {
    kind: 'checklist-block',
    label: 'Checklist',
    description: 'Editable daily task list',
    accent: '#F7E79E',
    create: () => ({
      kind: 'checklist-block', width: 44, rotation: 0, title: 'today', highlightColor: 'yellow',
      groups: [{ id: makeUid('grp'), items: [{ id: makeUid('chk'), text: '', done: false }] }],
    }),
  },
  {
    kind: 'table',
    label: 'Table',
    description: 'Editable 3 × 3 table',
    accent: '#D2DBD4',
    create: () => ({ kind: 'table', width: 48, rotation: 0, title: 'Table', table: [['', '', ''], ['', '', ''], ['', '', '']] }),
  },
  {
    kind: 'music',
    label: 'Music Player',
    description: 'Frosted study audio card',
    accent: '#D2DBD4',
    create: () => ({
      kind: 'music',
      width: 44,
      rotation: -1,
      musicTheme: 'sage',
      trackTitle: CURATED_TRACKS[0].title,
      trackArtist: CURATED_TRACKS[0].artist,
      trackDuration: formatSeconds(CURATED_TRACKS[0].durationSec),
      trackElapsed: '0:08',
      trackProgress: 4,
    }),
  },
  {
    kind: 'goal-card',
    label: 'Goal Card',
    description: 'Daily focus minutes pill',
    accent: '#CFDCE4',
    create: () => ({
      kind: 'goal-card',
      width: 42,
      rotation: 0.5,
      minutes: '30',
      body: 'my finances',
    }),
  },
  {
    kind: 'reward-card',
    label: 'Reward Card',
    description: 'Butter-yellow treat card',
    accent: '#F5E5A4',
    create: () => ({
      kind: 'reward-card',
      width: 42,
      rotation: -0.5,
      body: 'Walk at the beach',
    }),
  },
  {
    kind: 'note-to-self',
    label: 'Note-to-Self',
    description: 'Slate mini affirmation card',
    accent: '#556B86',
    create: () => ({
      kind: 'note-to-self',
      width: 44,
      rotation: 1,
      title: 'Myself',
      handle: '@anotetoself',
      body: 'I am on the right path.',
    }),
  },
  {
    kind: 'watchlist',
    label: 'Watchlist',
    description: 'Checklist with 5-flower ratings',
    accent: '#F7E79E',
    create: () => ({
      kind: 'watchlist',
      width: 46,
      rotation: 0,
      title: 'watchlist',
      highlightColor: 'yellow',
      watchlist: [
        { id: makeUid('wl'), title: 'past lives', done: true, rating: 5 },
        { id: makeUid('wl'), title: 'perfect days', done: false, rating: 4 },
        { id: makeUid('wl'), title: 'the holdovers', done: false, rating: 0 },
      ],
    }),
  },
  {
    kind: 'braindump',
    label: 'Braindump',
    description: 'Highlighted tasks & → sub-notes',
    accent: '#F7E79E',
    create: () => ({
      kind: 'braindump',
      width: 44,
      rotation: 0,
      title: 'braindump',
      highlightColor: 'yellow',
      groups: [
        {
          id: makeUid('grp'),
          items: [
            { id: makeUid('chk'), text: 'clear desk & reset', done: true },
            { id: makeUid('chk'), text: 'sketch next month layout', done: false },
            { id: makeUid('chk'), text: 'keep it light & playful', done: false, indent: true, arrow: true },
          ],
        },
      ],
    }),
  },
  {
    kind: 'journal-block',
    label: 'Journal Note',
    description: 'Handwritten bullets or paragraph',
    accent: '#EFE5B8',
    create: () => ({
      kind: 'journal-block',
      width: 44,
      rotation: 0,
      title: "where i'm at",
      highlightColor: 'yellow',
      lines: ['feeling grounded today', 'one small step at a time'],
    }),
  },
];

const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.2;

export const RightPage: React.FC<RightPageProps> = ({
  spread,
  isStickerDrawerOpen,
  onCloseStickerDrawer,
  onChangeSpread,
  enableZoomPan = false,
  dailyActionRequest = null,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const textareaRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
  const pendingFocusKeyRef = useRef<string | null>(null);
  const handledActionIdRef = useRef<number>(0);
  const onChangeSpreadRef = useRef(onChangeSpread);
  onChangeSpreadRef.current = onChangeSpread;

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [isWheelZooming, setIsWheelZooming] = useState<boolean>(false);
  const zoomRef = useRef<number>(zoom);
  zoomRef.current = zoom;
  const panRef = useRef<{ x: number; y: number }>(pan);
  panRef.current = pan;
  const didPanRef = useRef<boolean>(false);
  const wheelZoomTimerRef = useRef<number | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('stickers');
  const [dragState, setDragState] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [resizeState, setResizeState] = useState<{
    id: string;
    x: number;
    y: number;
    width: number;
    height?: number;
  } | null>(null);
  const [rotateState, setRotateState] = useState<{
    id: string;
    rotation: number;
  } | null>(null);

  const [giphyQuery, setGiphyQuery] = useState<string>('');
  const [giphyApiKey, setGiphyApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GIPHY_API_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [showGiphyKeyInput, setShowGiphyKeyInput] = useState<boolean>(false);
  const [giphyResults, setGiphyResults] = useState<GiphyApiSticker[]>([]);
  const [giphyLoading, setGiphyLoading] = useState<boolean>(false);
  const [giphyError, setGiphyError] = useState<string | null>(null);

  const stickerEntries = useMemo(() => normalizeStickerCatalog(STICKER_CATALOG), []);

  const filteredCuratedStickers = useMemo(() => {
    const q = giphyQuery.trim().toLowerCase();
    if (!q) return CURATED_EXPRESSIVE_STICKERS;
    return CURATED_EXPRESSIVE_STICKERS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.keywords.toLowerCase().includes(q) ||
        s.emoji.includes(q),
    );
  }, [giphyQuery]);

  const registerTextareaRef = (key: string) => (el: HTMLTextAreaElement | null) => {
    if (el) {
      textareaRefs.current.set(key, el);
    } else {
      textareaRefs.current.delete(key);
    }
  };

  useEffect(() => {
    const key = pendingFocusKeyRef.current;
    if (!key) return;
    const target = textareaRefs.current.get(key);
    if (target) {
      pendingFocusKeyRef.current = null;
      target.focus();
      const len = target.value.length;
      target.setSelectionRange(len, len);
    }
  }, [spread.rightItems]);

  const handleGiphyApiKeyChange = (nextKey: string) => {
    setGiphyApiKey(nextKey);
    try {
      if (nextKey.trim()) {
        localStorage.setItem(GIPHY_API_KEY_STORAGE, nextKey);
      } else {
        localStorage.removeItem(GIPHY_API_KEY_STORAGE);
      }
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!isStickerDrawerOpen || drawerTab !== 'giphy') return;
    const key = giphyApiKey.trim();
    const q = giphyQuery.trim();
    if (!key || !q) {
      setGiphyResults([]);
      setGiphyLoading(false);
      setGiphyError(null);
      return;
    }

    const controller = new AbortController();
    setGiphyLoading(true);
    setGiphyError(null);

    const timer = window.setTimeout(async () => {
      try {
        const endpoint = `https://api.giphy.com/v1/stickers/search?api_key=${encodeURIComponent(
          key,
        )}&q=${encodeURIComponent(q)}&limit=12&rating=g`;
        const res = await fetch(endpoint, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`GIPHY responded ${res.status}`);
        }
        const json = (await res.json()) as {
          data?: {
            id: string;
            title?: string;
            images?: {
              fixed_width?: { url?: string };
              downsized?: { url?: string };
              original?: { url?: string };
            };
          }[];
        };
        const mapped: GiphyApiSticker[] = (json.data ?? [])
          .map((entry) => {
            const url =
              entry.images?.fixed_width?.url ??
              entry.images?.downsized?.url ??
              entry.images?.original?.url ??
              '';
            return {
              id: entry.id,
              url,
              title: entry.title?.trim() || q,
            };
          })
          .filter((entry) => Boolean(entry.url));
        setGiphyResults(mapped);
        setGiphyLoading(false);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setGiphyResults([]);
        setGiphyLoading(false);
        setGiphyError('Could not load GIPHY stickers. Check your API key or try again.');
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isStickerDrawerOpen, drawerTab, giphyApiKey, giphyQuery]);

  const addImageStickerFromSource = (imageUrl: string, caption?: string) => {
    const newId = makeUid('imgstk');
    onChangeSpreadRef.current((prev) => {
      const w = 24;
      const pos = findNonOverlappingPosition(prev.rightItems, w, 18);
      const maxZ = prev.rightItems.reduce((m, it) => Math.max(m, it.zIndex ?? 1), 1);
      const tilt = ((prev.rightItems.length % 5) - 2) * 2;
      const created: CanvasItem = {
        id: newId,
        kind: 'image-sticker',
        imageUrl,
        caption: caption || 'sticker',
        x: pos.x,
        y: pos.y,
        width: w,
        rotation: tilt,
        zIndex: maxZ + 1,
      };
      return {
        ...prev,
        rightItems: [...prev.rightItems, created],
      };
    });
    setSelectedId(newId);
  };

  const readImageFileAsSticker = (file: File, fallbackCaption?: string) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        const cleanName = file.name ? file.name.replace(/\.[^.]+$/, '') : undefined;
        addImageStickerFromSource(reader.result, cleanName || fallbackCaption || 'Custom sticker');
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!isStickerDrawerOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const clipItem = items[i];
        if (clipItem.type.startsWith('image/')) {
          const file = clipItem.getAsFile();
          if (file) {
            e.preventDefault();
            readImageFileAsSticker(file, 'Pasted sticker');
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isStickerDrawerOpen]);

  const updateItem = (itemId: string, updater: (item: CanvasItem) => CanvasItem) => {
    onChangeSpread((prev) => ({
      ...prev,
      rightItems: prev.rightItems.map((it) => (it.id === itemId ? updater(it) : it)),
    }));
  };

  const patchItem = (itemId: string, patch: Partial<CanvasItem>) => {
    updateItem(itemId, (it) => ({ ...it, ...patch }));
  };

  const deleteItem = (itemId: string) => {
    onChangeSpread((prev) => ({
      ...prev,
      rightItems: prev.rightItems.filter((it) => it.id !== itemId),
    }));
    if (selectedId === itemId) setSelectedId(null);
  };

  const normalizeAngleDeg = (deg: number): number => {
    const wrapped = ((((deg + 180) % 360) + 360) % 360) - 180;
    if (wrapped === -180) return 180;
    return Object.is(wrapped, -0) ? 0 : wrapped;
  };

  const rotateItem = (itemId: string, delta: number) => {
    updateItem(itemId, (it) => {
      const next = (it.rotation ?? 0) + delta;
      const isSticker = it.kind === 'sticker' || it.kind === 'image-sticker';
      return {
        ...it,
        rotation: isSticker
          ? normalizeAngleDeg(Math.round(next))
          : Math.max(-45, Math.min(45, next)),
      };
    });
  };

  useEffect(() => {
    if (!enableZoomPan) return;
    const el = canvasRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();

      setIsWheelZooming(true);
      if (wheelZoomTimerRef.current !== null) {
        window.clearTimeout(wheelZoomTimerRef.current);
      }
      wheelZoomTimerRef.current = window.setTimeout(() => {
        setIsWheelZooming(false);
        wheelZoomTimerRef.current = null;
      }, 120);

      const prevZoom = zoomRef.current;
      const prevPan = panRef.current;
      const deltaY = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const factor = Math.exp(-deltaY * 0.0025);
      const nextZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, prevZoom * factor));
      if (nextZoom === prevZoom) return;

      const rect = el.getBoundingClientRect();
      const mx = e.clientX - (rect.left + rect.width / 2);
      const my = e.clientY - (rect.top + rect.height / 2);
      const ratio = nextZoom / prevZoom;
      const nextPan = {
        x: Math.round((mx - (mx - prevPan.x) * ratio) * 10) / 10,
        y: Math.round((my - (my - prevPan.y) * ratio) * 10) / 10,
      };

      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setZoom(nextZoom);
      setPan(nextPan);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      if (wheelZoomTimerRef.current !== null) {
        window.clearTimeout(wheelZoomTimerRef.current);
        wheelZoomTimerRef.current = null;
      }
    };
  }, [enableZoomPan]);

  const handleStepZoom = (direction: -1 | 1) => {
    setZoom((prev) => {
      const next = Math.min(
        ZOOM_MAX,
        Math.max(ZOOM_MIN, Math.round((prev + direction * ZOOM_STEP) * 100) / 100),
      );
      zoomRef.current = next;
      return next;
    });
  };

  const handleResetZoomPan = () => {
    const resetPan = { x: 0, y: 0 };
    zoomRef.current = 1;
    panRef.current = resetPan;
    setZoom(1);
    setPan(resetPan);
  };

  const handleCanvasPanStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableZoomPan || e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        '[data-canvas-item="true"], input, textarea, button, select, option, [contenteditable="true"], [data-no-drag="true"]',
      )
    ) {
      return;
    }

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origPanX = panRef.current.x;
    const origPanY = panRef.current.y;
    let moved = false;
    didPanRef.current = false;

    const handlePointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startClientX;
      const dy = moveEv.clientY - startClientY;
      if (!moved && Math.hypot(dx, dy) < 2) return;
      if (!moved) {
        moved = true;
        didPanRef.current = true;
        setIsPanning(true);
      }
      const nextPan = {
        x: Math.round((origPanX + dx) * 10) / 10,
        y: Math.round((origPanY + dy) * 10) / 10,
      };
      panRef.current = nextPan;
      setPan(nextPan);
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setIsPanning(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleStartDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    item: CanvasItem,
  ) => {
    if (e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    const isExplicitHandle = Boolean(target?.closest('[data-drag-handle="true"]'));

    if (
      !isExplicitHandle &&
      target?.closest('input, textarea, button, select, option, [contenteditable="true"], [data-no-drag="true"]')
    ) {
      setSelectedId(item.id);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    e.preventDefault();
    e.stopPropagation();

    setSelectedId(item.id);

    const activeZoom = enableZoomPan ? zoomRef.current : 1;
    const canvasRect = canvas.getBoundingClientRect();
    const itemEl = e.currentTarget;
    const itemRect = itemEl.getBoundingClientRect();
    const itemHeightPct =
      canvasRect.height > 0 ? (itemRect.height / activeZoom / canvasRect.height) * 100 : 14;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = item.x;
    const origY = item.y;

    let latestX = origX;
    let latestY = origY;
    let moved = false;

    const maxX = Math.max(2, 100 - item.width);
    const maxY = Math.max(2, 94 - Math.min(itemHeightPct, 88));

    setDragState({ id: item.id, x: origX, y: origY });

    const handlePointerMove = (moveEv: PointerEvent) => {
      const rawDxPx = moveEv.clientX - startClientX;
      const rawDyPx = moveEv.clientY - startClientY;
      if (!moved && Math.hypot(rawDxPx, rawDyPx) < 2) return;
      moved = true;

      const currentZoom = enableZoomPan ? zoomRef.current : 1;
      const dxPx = rawDxPx / currentZoom;
      const dyPx = rawDyPx / currentZoom;
      const dxPct = canvasRect.width > 0 ? (dxPx / canvasRect.width) * 100 : 0;
      const dyPct = canvasRect.height > 0 ? (dyPx / canvasRect.height) * 100 : 0;

      latestX = Math.round(Math.min(maxX, Math.max(0, origX + dxPct)) * 10) / 10;
      latestY = Math.round(Math.min(maxY, Math.max(0, origY + dyPct)) * 10) / 10;

      setDragState({ id: item.id, x: latestX, y: latestY });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setDragState(null);

      onChangeSpread((prev) => {
        const maxZ = prev.rightItems.reduce((m, it) => Math.max(m, it.zIndex ?? 1), 1);
        const alreadyHighest = (item.zIndex ?? 1) >= maxZ;
        if (!moved && alreadyHighest) {
          return prev;
        }
        return {
          ...prev,
          rightItems: prev.rightItems.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  x: moved ? latestX : it.x,
                  y: moved ? latestY : it.y,
                  zIndex: alreadyHighest ? it.zIndex : maxZ + 1,
                }
              : it,
          ),
        };
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleStartResize = (
    e: React.PointerEvent<HTMLDivElement>,
    item: CanvasItem,
    edge: ResizeEdge,
  ) => {
    if (e.button !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    e.preventDefault();
    e.stopPropagation();
    setSelectedId(item.id);

    const isStickerKind = item.kind === 'sticker' || item.kind === 'image-sticker';
    const canvasRect = canvas.getBoundingClientRect();
    const itemEl = itemRefs.current.get(item.id);
    const origX = item.x;
    const origY = item.y;
    const origWidth = item.width;
    const origHeight =
      item.height ??
      (canvasRect.height > 0 && itemEl
        ? (itemEl.offsetHeight / canvasRect.height) * 100
        : estimateItemHeightPct(item));

    const hasVerticalResize = !isStickerKind && (edge === 'n' || edge === 's' || edge === 'se');
    const trackHeight = !isStickerKind && (hasVerticalResize || item.height !== undefined);
    const MIN_W = 12;
    const MAX_W = 96;
    const MIN_H = 6;
    const MAX_BOTTOM = 94;

    const origPxW =
      itemEl && itemEl.offsetWidth > 0
        ? itemEl.offsetWidth
        : Math.max(1, (origWidth / 100) * canvasRect.width);
    const origPxH =
      itemEl && itemEl.offsetHeight > 0
        ? itemEl.offsetHeight
        : origPxW;
    const origAspect = origPxH / Math.max(1, origPxW);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const rad = (-(item.rotation ?? 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    let latestX = origX;
    let latestY = origY;
    let latestWidth = origWidth;
    let latestHeight: number | undefined = trackHeight ? origHeight : undefined;
    let resized = false;

    const round1 = (val: number) => Math.round(val * 10) / 10;

    setResizeState({
      id: item.id,
      x: origX,
      y: origY,
      width: origWidth,
      height: latestHeight,
    });

    const handlePointerMove = (moveEv: PointerEvent) => {
      const rawDxPx = moveEv.clientX - startClientX;
      const rawDyPx = moveEv.clientY - startClientY;
      if (!resized && Math.hypot(rawDxPx, rawDyPx) < 1.5) return;
      resized = true;

      const currentZoom = enableZoomPan ? zoomRef.current : 1;
      const dxPx = rawDxPx / currentZoom;
      const dyPx = rawDyPx / currentZoom;

      const localDxPx = dxPx * cos - dyPx * sin;
      const localDyPx = dxPx * sin + dyPx * cos;
      const dxPct = canvasRect.width > 0 ? (localDxPx / canvasRect.width) * 100 : 0;
      const dyPct = canvasRect.height > 0 ? (localDyPx / canvasRect.height) * 100 : 0;

      let nextX = origX;
      let nextY = origY;
      let nextW = origWidth;
      let nextH = origHeight;

      if (isStickerKind) {
        const maxWByBottom =
          canvasRect.width > 0 && canvasRect.height > 0
            ? ((MAX_BOTTOM - origY) * canvasRect.height) / (canvasRect.width * origAspect)
            : MAX_W;
        const maxW = Math.max(MIN_W, Math.min(MAX_W, 100 - origX, maxWByBottom));
        const scaleDeltaX = localDxPx / Math.max(1, origPxW);
        const scaleDeltaY = localDyPx / Math.max(1, origPxH);
        const chosenScaleDelta =
          Math.abs(scaleDeltaX) >= Math.abs(scaleDeltaY) ? scaleDeltaX : scaleDeltaY;
        nextW = Math.min(maxW, Math.max(MIN_W, origWidth * (1 + chosenScaleDelta)));
      } else {
        if (edge === 'e' || edge === 'se') {
          const maxW = Math.min(MAX_W, 100 - origX);
          nextW = Math.min(maxW, Math.max(MIN_W, origWidth + dxPct));
        } else if (edge === 'w') {
          const origRight = origX + origWidth;
          const minX = Math.max(0, origRight - MAX_W);
          const maxX = Math.max(minX, origRight - MIN_W);
          nextX = Math.min(maxX, Math.max(minX, origX + dxPct));
          nextW = Math.max(MIN_W, origRight - nextX);
        }

        if (edge === 's' || edge === 'se') {
          const maxH = Math.max(MIN_H, MAX_BOTTOM - origY);
          nextH = Math.min(maxH, Math.max(MIN_H, origHeight + dyPct));
        } else if (edge === 'n') {
          const origBottom = Math.min(MAX_BOTTOM, origY + origHeight);
          const maxY = Math.max(0, origBottom - MIN_H);
          nextY = Math.min(maxY, Math.max(0, origY + dyPct));
          nextH = Math.max(MIN_H, origBottom - nextY);
        }
      }

      latestX = round1(nextX);
      latestY = round1(nextY);
      latestWidth = round1(nextW);
      latestHeight = trackHeight ? round1(nextH) : undefined;

      setResizeState({
        id: item.id,
        x: latestX,
        y: latestY,
        width: latestWidth,
        height: latestHeight,
      });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setResizeState(null);

      if (!resized) return;

      onChangeSpread((prev) => ({
        ...prev,
        rightItems: prev.rightItems.map((it) => {
          if (it.id !== item.id) return it;
          if (isStickerKind) {
            const { height: _clearedHeight, ...rest } = it;
            return {
              ...rest,
              x: latestX,
              y: latestY,
              width: latestWidth,
            };
          }
          return {
            ...it,
            x: latestX,
            y: latestY,
            width: latestWidth,
            ...(latestHeight !== undefined ? { height: latestHeight } : {}),
          };
        }),
      }));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleStartRotate = (
    e: React.PointerEvent<HTMLDivElement>,
    item: CanvasItem,
  ) => {
    if (e.button !== 0) return;
    const itemEl = itemRefs.current.get(item.id);
    if (!itemEl) return;

    e.preventDefault();
    e.stopPropagation();
    setSelectedId(item.id);

    const rect = itemEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const origRotation = item.rotation ?? 0;

    const toDeg = (clientX: number, clientY: number) =>
      (Math.atan2(clientY - centerY, clientX - centerX) * 180) / Math.PI + 90;

    const startPointerDeg = toDeg(e.clientX, e.clientY);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    let latestRotation = origRotation;
    let rotated = false;

    setRotateState({ id: item.id, rotation: origRotation });

    const handlePointerMove = (moveEv: PointerEvent) => {
      const currentDeg = toDeg(moveEv.clientX, moveEv.clientY);
      const delta = normalizeAngleDeg(currentDeg - startPointerDeg);
      if (
        !rotated &&
        Math.abs(delta) < 0.5 &&
        Math.hypot(moveEv.clientX - startClientX, moveEv.clientY - startClientY) < 1.5
      ) {
        return;
      }
      rotated = true;

      let nextAngle = normalizeAngleDeg(origRotation + delta);
      if (moveEv.shiftKey) {
        nextAngle = normalizeAngleDeg(Math.round(nextAngle / 15) * 15);
      } else {
        nextAngle = normalizeAngleDeg(Math.round(nextAngle));
      }
      latestRotation = nextAngle;
      setRotateState({ id: item.id, rotation: latestRotation });
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      setRotateState(null);

      if (!rotated) return;

      onChangeSpread((prev) => ({
        ...prev,
        rightItems: prev.rightItems.map((it) =>
          it.id === item.id ? { ...it, rotation: latestRotation } : it,
        ),
      }));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleAddSticker = (entry: NormalizedStickerEntry) => {
    const newId = makeUid('stk');
    onChangeSpread((prev) => {
      const w = entry.defaultWidth;
      const pos = findNonOverlappingPosition(prev.rightItems, w, 16);
      const maxZ = prev.rightItems.reduce((m, it) => Math.max(m, it.zIndex ?? 1), 1);
      const tilt = ((prev.rightItems.length % 5) - 2) * 2.5;
      const created: CanvasItem = {
        id: newId,
        kind: 'sticker',
        sticker: entry.variant,
        x: pos.x,
        y: pos.y,
        width: w,
        rotation: tilt,
        zIndex: maxZ + 1,
      };
      return {
        ...prev,
        rightItems: [...prev.rightItems, created],
      };
    });
    setSelectedId(newId);
  };

  const handleAddWidget = (preset: WidgetPreset) => {
    const newId = makeUid(preset.kind);
    onChangeSpread((prev) => {
      const base = preset.create();
      const estH = estimateItemHeightPct(base);
      const pos = findNonOverlappingPosition(prev.rightItems, base.width, estH);
      const maxZ = prev.rightItems.reduce((m, it) => Math.max(m, it.zIndex ?? 1), 1);
      const created: CanvasItem = {
        ...base,
        id: newId,
        x: pos.x,
        y: pos.y,
        zIndex: maxZ + 1,
      };
      return {
        ...prev,
        rightItems: [...prev.rightItems, created],
      };
    });
    setSelectedId(newId);
  };

  useEffect(() => {
    if (!dailyActionRequest || dailyActionRequest.id === handledActionIdRef.current) return;
    handledActionIdRef.current = dailyActionRequest.id;
    if (dailyActionRequest.action === 'add-canvas-note') {
      const preset = WIDGET_PRESETS.find((p) => p.kind === 'journal-block');
      if (preset) {
        handleAddWidget(preset);
      } else {
        const newId = makeUid('journal-block');
        onChangeSpread((prev) => {
          const pos = findNonOverlappingPosition(prev.rightItems, 44, 18);
          const maxZ = prev.rightItems.reduce((m, it) => Math.max(m, it.zIndex ?? 1), 1);
          return {
            ...prev,
            rightItems: [
              ...prev.rightItems,
              {
                id: newId,
                kind: 'journal-block',
                x: pos.x,
                y: pos.y,
                width: 44,
                rotation: 0,
                zIndex: maxZ + 1,
                title: 'note',
                highlightColor: 'yellow',
                lines: [''],
              },
            ],
          };
        });
        pendingFocusKeyRef.current = `${newId}:line:0`;
        setSelectedId(newId);
      }
    } else if (dailyActionRequest.action === 'add-canvas-card') {
      const preset = WIDGET_PRESETS.find((p) => p.kind === 'checklist-block');
      if (preset) handleAddWidget(preset);
    }
  }, [dailyActionRequest]);

  const renderCanvasItemContent = (item: CanvasItem) => {
    switch (item.kind) {
      case 'sticker': {
        return (
          <div
            className={item.height !== undefined ? 'rp-sticker-sized' : undefined}
            style={{
              width: '100%',
              height: item.height !== undefined ? '100%' : 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <StickerArtwork variant={item.sticker ?? 'love-what-u-do'} />
          </div>
        );
      }

      case 'image-sticker': {
        return (
          <div
            className="sticker-diecut"
            style={{
              width: '100%',
              height: item.height !== undefined ? '100%' : 'auto',
              padding: 4,
              background: '#FFFFFF',
              borderRadius: 12,
              border: '1px solid rgba(36, 50, 58, 0.08)',
              boxShadow: '0 2px 6px rgba(24, 44, 54, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={item.imageUrl}
              alt={item.caption ?? 'sticker'}
              draggable={false}
              style={{
                width: '100%',
                height: item.height !== undefined ? '100%' : 'auto',
                maxHeight: '100%',
                objectFit: 'contain',
                display: 'block',
                borderRadius: 8,
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            />
          </div>
        );
      }

      case 'music': {
        return (
          <MusicWidget
            item={item}
            onUpdate={(patch) => patchItem(item.id, patch)}
          />
        );
      }

      case 'goal-card': {
        return (
          <div
            style={{
              background: '#CFDCE4',
              borderRadius: 14,
              padding: '9px 11px 10px',
              boxShadow: '0 4px 12px rgba(24, 44, 54, 0.08)',
              color: '#31424C',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                flexWrap: 'wrap',
                fontSize: 8.5,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
              }}
            >
              <span>TODAY, I WILL SPEND</span>
              <input
                type="text"
                value={item.minutes ?? '30'}
                onChange={(e) => patchItem(item.id, { minutes: e.target.value })}
                aria-label="Goal minutes"
                className="hand-font"
                style={{
                  width: 34,
                  background: '#FFFFFF',
                  border: 'none',
                  borderRadius: 999,
                  padding: '1.5px 5px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  textAlign: 'center',
                  color: '#24323A',
                  outline: 'none',
                  boxShadow: 'inset 0 1px 2px rgba(24, 44, 54, 0.07)',
                }}
              />
              <span>MINS</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 6,
                fontSize: 8.5,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
              }}
            >
              <span>ON</span>
              <input
                type="text"
                value={item.body ?? ''}
                onChange={(e) => patchItem(item.id, { body: e.target.value })}
                placeholder="focus topic..."
                aria-label="Goal focus"
                className="hand-font"
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(49, 66, 76, 0.35)',
                  padding: '1px 2px',
                  fontSize: 12,
                  color: '#24323A',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        );
      }

      case 'reward-card': {
        return (
          <div
            style={{
              background: '#F5E5A4',
              borderRadius: 14,
              padding: '9px 11px 10px',
              boxShadow: '0 4px 12px rgba(24, 44, 54, 0.08)',
              color: '#463D22',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div
              style={{
                fontSize: 8.5,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                textAlign: 'center',
              }}
            >
              I WILL REWARD MYSELF WITH:
            </div>
            <input
              type="text"
              value={item.body ?? ''}
              onChange={(e) => patchItem(item.id, { body: e.target.value })}
              placeholder="Write your reward..."
              aria-label="Reward"
              className="hand-font"
              style={{
                width: '100%',
                background: '#FFFFFF',
                border: 'none',
                borderRadius: 999,
                padding: '3.5px 9px',
                fontSize: 11.5,
                textAlign: 'center',
                color: '#24323A',
                outline: 'none',
                boxShadow: 'inset 0 1px 2px rgba(24, 44, 54, 0.07)',
              }}
            />
          </div>
        );
      }

      case 'note-to-self': {
        return (
          <div
            style={{
              background: '#556B86',
              borderRadius: 14,
              padding: '9px 11px 7px',
              boxShadow: '0 6px 16px rgba(24, 44, 54, 0.14)',
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              {/* Cute cream circular avatar doodle */}
              <div
                style={{
                  width: 24,
                  height: 24,
                  minWidth: 24,
                  borderRadius: '50%',
                  background: '#FAF2D6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.14)',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="7.3" cy="8.4" r="1.15" fill="#41556D" />
                  <circle cx="12.7" cy="8.4" r="1.15" fill="#41556D" />
                  <path
                    d="M7.2 11.8C8.1 13.1 11.9 13.1 12.8 11.8"
                    stroke="#41556D"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx="5.2" cy="10.5" r="1.1" fill="#E89A8E" opacity="0.7" />
                  <circle cx="14.8" cy="10.5" r="1.1" fill="#E89A8E" opacity="0.7" />
                </svg>
              </div>
              <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#FFFFFF' }}>
                  {item.title ?? 'Myself'}
                </div>
                <div style={{ fontSize: 8.5, color: 'rgba(255, 255, 255, 0.74)' }}>
                  {item.handle ?? '@anotetoself'}
                </div>
              </div>
            </div>

            <AutoTextarea
              value={item.body ?? ''}
              onChange={(val) => patchItem(item.id, { body: val })}
              placeholder="Write a kind note..."
              ariaLabel="Note to self"
              className="hand-font"
              style={{
                fontSize: 12,
                lineHeight: 1.36,
                color: '#FFFFFF',
              }}
            />

            {/* Subtle bottom flourish */}
            <div
              aria-hidden="true"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: 0.55,
                paddingTop: 2,
                borderTop: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <svg width="26" height="8" viewBox="0 0 26 8" fill="none">
                <path
                  d="M1 5.5C5 1.5 9 6.5 13 3.5C17 0.5 21 5.5 25 2.5"
                  stroke="#FFFFFF"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </svg>
              <span style={{ fontSize: 9 }}>♡</span>
            </div>
          </div>
        );
      }

      case 'journal-block': {
        const lines = item.lines && item.lines.length > 0 ? item.lines : [''];
        const hasTitle = Boolean(item.title && item.title.trim().length > 0);
        const useHighlight = item.highlightColor === 'yellow';
        return (
          <div style={{ padding: '1px 3px', color: 'var(--theme-text, #24323A)' }}>
            {item.title !== undefined && (
              <div style={{ marginBottom: 4 }}>
                <span
                  className={useHighlight ? 'highlighter-strip' : undefined}
                  style={{ display: 'inline-block', maxWidth: '100%' }}
                >
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => patchItem(item.id, { title: e.target.value })}
                    placeholder="heading"
                    aria-label="Journal heading"
                    className="hand-font"
                    style={{
                      width: `${Math.max(8, (item.title || 'heading').length + 1)}ch`,
                      maxWidth: '100%',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      fontSize: 12,
                      fontWeight: 700,
                      color: useHighlight ? 'inherit' : 'var(--ink, #24323A)',
                      outline: 'none',
                    }}
                  />
                </span>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {lines.map((line, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 5,
                  }}
                >
                  {hasTitle && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 3.5,
                        height: 3.5,
                        minWidth: 3.5,
                        borderRadius: '50%',
                        background: 'var(--theme-text, #24323A)',
                        marginTop: 6,
                      }}
                    />
                  )}
                  <AutoTextarea
                    textareaRef={registerTextareaRef(`${item.id}:line:${idx}`)}
                    layoutTrigger={item.width}
                    value={line}
                    onChange={(val) => {
                      const nextLines = [...lines];
                      nextLines[idx] = val;
                      patchItem(item.id, { lines: nextLines });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        const nextLines = [...lines];
                        nextLines.splice(idx + 1, 0, '');
                        pendingFocusKeyRef.current = `${item.id}:line:${idx + 1}`;
                        patchItem(item.id, { lines: nextLines });
                      } else if (e.key === 'Backspace' && line === '' && lines.length > 1) {
                        e.preventDefault();
                        const nextLines = lines.filter((_, i) => i !== idx);
                        pendingFocusKeyRef.current = `${item.id}:line:${Math.max(0, idx - 1)}`;
                        patchItem(item.id, { lines: nextLines });
                      }
                    }}
                    placeholder="write here..."
                    ariaLabel={`Journal line ${idx + 1}`}
                    className="hand-font"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      lineHeight: 1.34,
                      color: 'var(--theme-text, #24323A)',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'watchlist': {
        const entries: WatchlistEntry[] = item.watchlist ?? [];
        const updateWatchlist = (next: WatchlistEntry[]) => patchItem(item.id, { watchlist: next });

        return (
          <div style={{ padding: '1px 3px', color: 'var(--theme-text, #24323A)' }}>
            <div style={{ textAlign: 'center', marginBottom: 5 }}>
              <span
                className="highlighter-strip hand-font"
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'inherit',
                }}
              >
                {item.title ?? 'watchlist'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {entries.map((entry, entryIdx) => (
                <div
                  key={entry.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 5,
                  }}
                >
                  <div style={{ marginTop: 2 }}>
                    <CircleSlashCheck
                      done={entry.done}
                      size={12}
                      onClick={() =>
                        updateWatchlist(
                          entries.map((row) =>
                            row.id === entry.id ? { ...row, done: !row.done } : row,
                          ),
                        )
                      }
                      ariaLabel={`Mark ${entry.title || 'title'} as ${entry.done ? 'unwatched' : 'watched'}`}
                    />
                  </div>

                  <AutoTextarea
                    textareaRef={registerTextareaRef(`${item.id}:wl:${entry.id}`)}
                    layoutTrigger={item.width}
                    value={entry.title}
                    onChange={(val) =>
                      updateWatchlist(
                        entries.map((row) =>
                          row.id === entry.id ? { ...row, title: val } : row,
                        ),
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        const newEntry: WatchlistEntry = {
                          id: makeUid('wl'),
                          title: '',
                          done: false,
                          rating: 0,
                        };
                        const nextEntries = [...entries];
                        nextEntries.splice(entryIdx + 1, 0, newEntry);
                        pendingFocusKeyRef.current = `${item.id}:wl:${newEntry.id}`;
                        updateWatchlist(nextEntries);
                      } else if (e.key === 'Backspace' && entry.title === '' && entries.length > 1) {
                        e.preventDefault();
                        const prevEntry = entries[Math.max(0, entryIdx - 1)];
                        if (entryIdx > 0 && prevEntry) {
                          pendingFocusKeyRef.current = `${item.id}:wl:${prevEntry.id}`;
                        }
                        updateWatchlist(entries.filter((row) => row.id !== entry.id));
                      }
                    }}
                    placeholder="title..."
                    ariaLabel="Watchlist title"
                    className="hand-font"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      lineHeight: 1.25,
                      color: 'var(--theme-text, #24323A)',
                      opacity: entry.done ? 0.78 : 1,
                    }}
                  />

                  <span
                    className="hand-font"
                    style={{
                      fontSize: 9.5,
                      color: 'var(--theme-muted, #6C7A84)',
                      minWidth: 16,
                      textAlign: 'right',
                      marginTop: 1,
                    }}
                  >
                    {entry.rating}/5
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 1, marginTop: 2 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          updateWatchlist(
                            entries.map((row) =>
                              row.id === entry.id
                                ? { ...row, rating: row.rating === star ? 0 : star }
                                : row,
                            ),
                          )
                        }
                        aria-label={`Rate ${star} of 5`}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0.5,
                          cursor: 'pointer',
                          display: 'inline-flex',
                        }}
                      >
                        <CoralFlowerIcon filled={star <= entry.rating} size={10} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {(selectedId === item.id || hoveredId === item.id) && (
              <button
                type="button"
                onClick={() => {
                  const newId = makeUid('wl');
                  pendingFocusKeyRef.current = `${item.id}:wl:${newId}`;
                  updateWatchlist([
                    ...entries,
                    { id: newId, title: '', done: false, rating: 0 },
                  ]);
                }}
                className="hand-font"
                style={{
                  marginTop: 4,
                  background: 'rgba(207, 220, 228, 0.5)',
                  border: 'none',
                  borderRadius: 999,
                  padding: '1px 7px',
                  fontSize: 10,
                  color: '#465661',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <Plus size={9} /> add
              </button>
            )}
          </div>
        );
      }

      case 'checklist-block':
      case 'braindump': {
        const groups: ChecklistGroup[] = item.groups ?? [];
        const updateGroups = (next: ChecklistGroup[]) => patchItem(item.id, { groups: next });

        return (
          <div style={{ padding: '1px 3px', color: 'var(--theme-text, #24323A)' }}>
            {item.title && (
              <div style={{ textAlign: 'center', marginBottom: 5 }}>
                <span
                  className={item.highlightColor === 'none' ? 'hand-font' : 'highlighter-strip hand-font'}
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: item.highlightColor === 'none' ? 'var(--ink, #24323A)' : 'var(--ink, #24323A)',
                  }}
                >
                  {item.title}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {groups.map((grp) => (
                <div key={grp.id} style={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  {grp.heading && (
                    <div style={{ textAlign: 'center', marginBottom: 3 }}>
                      <span
                        className={item.highlightColor === 'none' ? 'hand-font' : 'highlighter-strip hand-font'}
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: item.highlightColor === 'none' ? 'var(--ink, #24323A)' : 'var(--ink, #24323A)',
                        }}
                      >
                        {grp.heading}
                      </span>
                    </div>
                  )}

                  {grp.items.map((sub, subIdx) => (
                    <div
                      key={sub.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 5,
                        paddingLeft: sub.indent ? 13 : 0,
                      }}
                    >
                      {sub.arrow ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateGroups(
                              groups.map((g) =>
                                g.id === grp.id
                                  ? {
                                      ...g,
                                      items: g.items.map((row) =>
                                        row.id === sub.id ? { ...row, done: !row.done } : row,
                                      ),
                                    }
                                  : g,
                              ),
                            )
                          }
                          aria-label={`Toggle note ${sub.text}`}
                          aria-pressed={sub.done}
                          className="hand-font"
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            marginTop: 1,
                            fontSize: 11.5,
                            lineHeight: 1.1,
                            color: sub.done ? 'var(--theme-muted, #8E9CA6)' : 'var(--theme-text, #24323A)',
                            cursor: 'pointer',
                            minWidth: 12,
                            textAlign: 'center',
                          }}
                        >
                          →
                        </button>
                      ) : (
                        <div style={{ marginTop: 1 }}>
                          <CircleSlashCheck
                            done={sub.done}
                            size={12}
                            onClick={() =>
                              updateGroups(
                                groups.map((g) =>
                                  g.id === grp.id
                                    ? {
                                        ...g,
                                        items: g.items.map((row) =>
                                          row.id === sub.id ? { ...row, done: !row.done } : row,
                                        ),
                                      }
                                    : g,
                                ),
                              )
                            }
                            ariaLabel={`Toggle ${sub.text || 'checklist item'}`}
                          />
                        </div>
                      )}

                      <AutoTextarea
                        textareaRef={registerTextareaRef(`${item.id}:chk:${sub.id}`)}
                        layoutTrigger={item.width}
                        value={sub.text}
                        onChange={(val) =>
                          updateGroups(
                            groups.map((g) =>
                              g.id === grp.id
                                ? {
                                    ...g,
                                    items: g.items.map((row) =>
                                      row.id === sub.id ? { ...row, text: val } : row,
                                    ),
                                  }
                                : g,
                            ),
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            const newSub = {
                              id: makeUid('chk'),
                              text: '',
                              done: false,
                              ...(sub.indent ? { indent: true } : {}),
                              ...(sub.arrow ? { arrow: true } : {}),
                            };
                            pendingFocusKeyRef.current = `${item.id}:chk:${newSub.id}`;
                            updateGroups(
                              groups.map((g) => {
                                if (g.id !== grp.id) return g;
                                const nextItems = [...g.items];
                                nextItems.splice(subIdx + 1, 0, newSub);
                                return { ...g, items: nextItems };
                              }),
                            );
                          } else if (
                            e.key === 'Backspace' &&
                            sub.text === '' &&
                            grp.items.length > 1
                          ) {
                            e.preventDefault();
                            const prevSub = grp.items[Math.max(0, subIdx - 1)];
                            if (subIdx > 0 && prevSub) {
                              pendingFocusKeyRef.current = `${item.id}:chk:${prevSub.id}`;
                            }
                            updateGroups(
                              groups.map((g) =>
                                g.id !== grp.id
                                  ? g
                                  : { ...g, items: g.items.filter((row) => row.id !== sub.id) },
                              ),
                            );
                          }
                        }}
                        placeholder="note..."
                        ariaLabel="Checklist item"
                        className="hand-font"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          fontSize: 10.75,
                          lineHeight: 1.28,
                          color: sub.done && sub.arrow ? 'var(--theme-muted, #7A8892)' : 'var(--theme-text, #24323A)',
                          textDecoration: sub.done && sub.arrow ? 'line-through' : 'none',
                        }}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'table': {
        const rows = item.table ?? [['', '', ''], ['', '', ''], ['', '', '']];
        return <div style={{ color: 'var(--theme-text, #24323A)', padding: 4 }}>
          <input aria-label="Table title" value={item.title ?? ''} onChange={(e) => patchItem(item.id, { title: e.target.value })} placeholder="Table title" style={{ width: '100%', boxSizing: 'border-box', border: 0, background: 'transparent', textAlign: 'center', fontWeight: 700, marginBottom: 4, color: 'var(--theme-text, #24323A)' }} />
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}><tbody>{rows.map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci} style={{ border: '1px solid var(--theme-border, rgba(36,50,58,.25))', padding: 2 }}><input aria-label={`Row ${ri + 1}, column ${ci + 1}`} value={cell} onChange={(e) => patchItem(item.id, { table: rows.map((r, rj) => rj === ri ? r.map((c, cj) => cj === ci ? e.target.value : c) : r) })} style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', border: 0, background: 'transparent', fontSize: 10, color: 'var(--theme-text, #24323A)' }} /></td>)}</tr>)}</tbody></table>
          <button type="button" onClick={() => patchItem(item.id, { table: [...rows, ['', '', '']] })} style={{ marginTop: 4, border: 0, background: 'transparent', cursor: 'pointer', color: 'var(--theme-text, #24323A)' }}><Plus size={10}/> row</button>
        </div>;
      }

      default:
        return null;
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...getPaperTextureStyle(spread.paperStyle),
      }}
      onClick={() => setSelectedId(null)}
    >
      <style>{`
        @keyframes rpEqBounce {
          0%, 100% { height: 4px; }
          50% { height: 11px; }
        }
        .rp-eq-bar-0 { animation: rpEqBounce 0.72s ease-in-out infinite; }
        .rp-eq-bar-1 { animation: rpEqBounce 0.54s ease-in-out 0.14s infinite; }
        .rp-eq-bar-2 { animation: rpEqBounce 0.66s ease-in-out 0.28s infinite; }
        .rp-eq-bar-3 { animation: rpEqBounce 0.48s ease-in-out 0.08s infinite; }

        @keyframes rpDrawerSlideUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .rp-drawer-enter {
          animation: rpDrawerSlideUp 180ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .rp-sticker-sized svg {
          width: 100%;
          height: 100% !important;
          max-height: 100%;
        }
      `}</style>

      {/* Top centered bordered pill header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          paddingBottom: 6,
          flexShrink: 0,
          zIndex: 5,
        }}
      >
        <div
          style={{
            border: '1px solid #7C8A93',
            borderRadius: 6,
            padding: '3px 14px',
            fontSize: 9.5,
            fontWeight: 600,
            letterSpacing: '0.13em',
            textTransform: 'uppercase',
            color: '#485964',
            background: 'rgba(253, 253, 251, 0.85)',
            userSelect: 'none',
          }}
        >
          SPACE OF INFINITE POSSIBILITY®
        </div>
      </div>

      {/* Freeform Drag-and-Drop Canvas */}
      <div
        ref={canvasRef}
        onPointerDown={enableZoomPan ? handleCanvasPanStart : undefined}
        onClick={
          enableZoomPan
            ? (e) => {
                if (didPanRef.current) {
                  didPanRef.current = false;
                  e.stopPropagation();
                }
              }
            : undefined
        }
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          width: '100%',
          overflow: enableZoomPan ? 'hidden' : undefined,
          cursor: enableZoomPan ? (isPanning ? 'grabbing' : 'grab') : undefined,
          touchAction: enableZoomPan ? 'none' : undefined,
        }}
      >
        <div
          style={
            enableZoomPan
              ? {
                  position: 'absolute',
                  inset: 0,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition:
                    isPanning || isWheelZooming
                      ? 'none'
                      : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }
              : {
                  position: 'absolute',
                  inset: 0,
                }
          }
        >
        {spread.rightItems.map((item, idx) => {
          const isStickerKind = item.kind === 'sticker' || item.kind === 'image-sticker';
          const isDragging = dragState?.id === item.id;
          const isResizing = resizeState?.id === item.id;
          const isRotating = rotateState?.id === item.id;
          const isActive =
            selectedId === item.id ||
            hoveredId === item.id ||
            isDragging ||
            isResizing ||
            isRotating;
          const posX = isDragging ? dragState.x : isResizing ? resizeState.x : item.x;
          const posY = isDragging ? dragState.y : isResizing ? resizeState.y : item.y;
          const itemWidth = isResizing ? resizeState.width : item.width;
          const itemHeight = isStickerKind
            ? undefined
            : isResizing
              ? resizeState.height
              : item.height;
          const rotation = isRotating ? rotateState.rotation : (item.rotation ?? 0);
          const baseZ = item.zIndex ?? idx + 1;
          const showToolbarBelow = isStickerKind || posY < 10;
          const maxHeightPct = Math.max(4, 94 - posY);

          const effectiveItem: CanvasItem =
            itemHeight !== undefined
              ? { ...item, width: itemWidth, height: itemHeight }
              : isStickerKind
                ? { ...item, width: itemWidth, height: undefined }
                : { ...item, width: itemWidth };

          return (
            <div
              key={item.id}
              data-canvas-item="true"
              ref={(el) => {
                if (el) {
                  itemRefs.current.set(item.id, el);
                } else {
                  itemRefs.current.delete(item.id);
                }
              }}
              onPointerDown={(e) => handleStartDrag(e, item)}
              onPointerEnter={() => setHoveredId(item.id)}
              onPointerLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(item.id);
              }}
              style={{
                position: 'absolute',
                left: `${posX}%`,
                top: `${posY}%`,
                width: `${itemWidth}%`,
                height: itemHeight !== undefined ? `${itemHeight}%` : undefined,
                maxHeight: `calc(${maxHeightPct}%)`,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'visible',
                zIndex:
                  isDragging || isResizing || isRotating
                    ? 900
                    : selectedId === item.id
                      ? Math.max(baseZ, 50)
                      : baseZ,
                transform: `rotate(${rotation}deg) scale(${isDragging ? 1.025 : 1})`,
                transformOrigin: 'center center',
                transition: isRotating
                  ? 'none'
                  : isDragging || isResizing
                    ? 'transform 90ms ease, filter 90ms ease'
                    : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                cursor: isDragging ? 'grabbing' : 'grab',
                filter: isDragging
                  ? 'drop-shadow(0 12px 22px rgba(24, 44, 54, 0.22))'
                  : undefined,
                outline:
                  selectedId === item.id && !isDragging
                    ? '1.5px dashed rgba(45, 96, 114, 0.42)'
                    : undefined,
                outlineOffset: 4,
                borderRadius: 10,
                touchAction: 'none',
              }}
            >
              {/* Sticker Top-Center Direct Drag-to-Rotate Handle */}
              {isActive && isStickerKind && (
                <div
                  data-no-drag="true"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    bottom: '100%',
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '4px 6px 0',
                    zIndex: 999,
                    pointerEvents: 'auto',
                  }}
                >
                  {isRotating && (
                    <div
                      style={{
                        marginBottom: 4,
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: '#284450',
                        color: '#FDFDFB',
                        fontSize: 9.5,
                        fontWeight: 700,
                        lineHeight: 1.35,
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(24, 44, 54, 0.22)',
                        transform: `rotate(${-rotation}deg)`,
                      }}
                    >
                      {Math.round(rotation)}°
                    </div>
                  )}
                  <div
                    role="slider"
                    aria-label="Drag to rotate sticker"
                    aria-valuemin={-180}
                    aria-valuemax={180}
                    aria-valuenow={Math.round(rotation)}
                    title="Drag to rotate (hold Shift to snap 15°)"
                    onPointerDown={(e) => handleStartRotate(e, item)}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: 'var(--theme-paper-raised, #FDFDFB)',
                      border: '1.5px solid var(--theme-accent, #284450)',
                      color: 'var(--theme-text, #284450)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: isRotating ? 'grabbing' : 'grab',
                      boxShadow: '0 2px 6px rgba(24, 44, 54, 0.16)',
                      transform: `rotate(${-rotation}deg)`,
                    }}
                  >
                    <RotateCw size={11} strokeWidth={2.2} />
                  </div>
                  <div
                    aria-hidden="true"
                    style={{
                      width: 1.5,
                      height: 10,
                      background: '#284450',
                      opacity: 0.72,
                    }}
                  />
                </div>
              )}

              {/* Floating Micro-Toolbar strictly outside top/bottom border with hover bridge */}
              {isActive && !isRotating && (
                <div
                  data-no-drag="true"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    ...(showToolbarBelow
                      ? { bottom: isStickerKind ? -30 : -28, paddingTop: 6 }
                      : { top: -28, paddingBottom: 6 }),
                    transform: `translateX(-50%) rotate(${-rotation}deg)`,
                    zIndex: 999,
                    pointerEvents: 'auto',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      background: 'var(--theme-paper-raised, rgba(255, 255, 255, 0.96))',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.14))',
                      borderRadius: 999,
                      padding: '2px 5px',
                      boxShadow: '0 4px 12px rgba(24, 44, 54, 0.14)',
                      color: 'var(--theme-text, #24323A)',
                    }}
                  >
                    <span
                      data-drag-handle="true"
                      title="Drag to move"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '2px 3px',
                        cursor: isDragging ? 'grabbing' : 'grab',
                        color: '#6C7A84',
                      }}
                    >
                      <GripVertical size={11} />
                    </span>

                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        rotateItem(item.id, -5);
                      }}
                      title="Rotate -5°"
                      aria-label="Rotate counter-clockwise 5 degrees"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 3,
                        borderRadius: 999,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        color: '#344752',
                      }}
                    >
                      <RotateCcw size={11} />
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        rotateItem(item.id, 5);
                      }}
                      title="Rotate +5°"
                      aria-label="Rotate clockwise 5 degrees"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 3,
                        borderRadius: 999,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        color: '#344752',
                      }}
                    >
                      <RotateCw size={11} />
                    </button>

                    <span
                      style={{
                        width: 1,
                        height: 11,
                        background: 'rgba(36, 50, 58, 0.12)',
                        margin: '0 1px',
                      }}
                    />

                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteItem(item.id);
                      }}
                      title="Delete item"
                      aria-label="Delete item"
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 3,
                        borderRadius: 999,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        color: '#B5554A',
                      }}
                    >
                      <X size={11} />
                    </button>
                  </div>
                </div>
              )}

              {/* Subtle 6px Edge Hit-Strips (widgets only) & SE Corner Handle */}
              {isActive && (
                <>
                  {!isStickerKind && (
                    <>
                      <div
                        data-no-drag="true"
                        aria-label="Resize top edge"
                        onPointerDown={(e) => handleStartResize(e, item, 'n')}
                        style={{
                          position: 'absolute',
                          top: -3,
                          left: 6,
                          right: 6,
                          height: 6,
                          cursor: 'ns-resize',
                          zIndex: 30,
                        }}
                      />
                      <div
                        data-no-drag="true"
                        aria-label="Resize bottom edge"
                        onPointerDown={(e) => handleStartResize(e, item, 's')}
                        style={{
                          position: 'absolute',
                          bottom: -3,
                          left: 6,
                          right: 10,
                          height: 6,
                          cursor: 'ns-resize',
                          zIndex: 30,
                        }}
                      />
                      <div
                        data-no-drag="true"
                        aria-label="Resize left edge"
                        onPointerDown={(e) => handleStartResize(e, item, 'w')}
                        style={{
                          position: 'absolute',
                          left: -3,
                          top: 6,
                          bottom: 6,
                          width: 6,
                          cursor: 'ew-resize',
                          zIndex: 30,
                        }}
                      />
                      <div
                        data-no-drag="true"
                        aria-label="Resize right edge"
                        onPointerDown={(e) => handleStartResize(e, item, 'e')}
                        style={{
                          position: 'absolute',
                          right: -3,
                          top: 6,
                          bottom: 10,
                          width: 6,
                          cursor: 'ew-resize',
                          zIndex: 30,
                        }}
                      />
                    </>
                  )}
                  <div
                    data-no-drag="true"
                    title={isStickerKind ? 'Drag corner to scale proportionally' : 'Drag corner to resize'}
                    aria-label={isStickerKind ? 'Scale sticker proportionally' : 'Resize corner'}
                    onPointerDown={(e) => handleStartResize(e, item, 'se')}
                    style={{
                      position: 'absolute',
                      right: -5,
                      bottom: -5,
                      width: 11,
                      height: 11,
                      borderRadius: 4,
                      background: '#FFFFFF',
                      border: '1.5px solid #2D6072',
                      boxShadow: '0 1px 4px rgba(24, 44, 54, 0.24)',
                      cursor: 'nwse-resize',
                      zIndex: 35,
                    }}
                  />
                </>
              )}

              {/* Content container clamped above footer with auto-scroll when full */}
              <div
                style={{
                  flex: itemHeight !== undefined ? '1 1 0%' : '0 1 auto',
                  minHeight: 0,
                  width: '100%',
                  height: itemHeight !== undefined ? '100%' : undefined,
                  overflowY: isStickerKind ? 'visible' : 'auto',
                  overflowX: isStickerKind ? 'visible' : 'hidden',
                }}
              >
                {renderCanvasItemContent(effectiveItem)}
              </div>
            </div>
          );
        })}
        </div>

        {/* Floating Zoom Bar at top-right of the canvas */}
        {enableZoomPan && (() => {
          const canZoomOut = zoom > ZOOM_MIN + 0.001;
          const canZoomIn = zoom < ZOOM_MAX - 0.001;
          const isDefaultView =
            Math.abs(zoom - 1) < 0.001 &&
            Math.abs(pan.x) < 0.1 &&
            Math.abs(pan.y) < 0.1;

          return (
            <div
              data-no-drag="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              role="toolbar"
              aria-label="Canvas zoom controls"
              style={{
                position: 'absolute',
                top: 6,
                right: 6,
                zIndex: 960,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                background: 'var(--theme-paper-raised, #FDFDFB)',
                color: 'var(--theme-text, #284450)',
                border: '1px solid var(--theme-border, rgba(40, 68, 80, 0.16))',
                borderRadius: 999,
                padding: '3px 5px',
                boxShadow:
                  '0 4px 14px rgba(24, 44, 54, 0.12), 0 1px 3px rgba(24, 44, 54, 0.08)',
                userSelect: 'none',
                touchAction: 'manipulation',
              }}
            >
              <button
                type="button"
                onClick={() => handleStepZoom(-1)}
                disabled={!canZoomOut}
                title="Zoom out"
                aria-label="Zoom out"
                style={{
                  background: 'none',
                  border: 'none',
                  borderRadius: 999,
                  width: 22,
                  height: 22,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#284450',
                  opacity: canZoomOut ? 1 : 0.38,
                  cursor: canZoomOut ? 'pointer' : 'default',
                  padding: 0,
                }}
              >
                <Minus size={12} strokeWidth={2.2} />
              </button>

              <span
                style={{
                  minWidth: 36,
                  textAlign: 'center',
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: '0.01em',
                  fontVariantNumeric: 'tabular-nums',
                  color: '#284450',
                }}
              >
                {Math.round(zoom * 100)}%
              </span>

              <button
                type="button"
                onClick={() => handleStepZoom(1)}
                disabled={!canZoomIn}
                title="Zoom in"
                aria-label="Zoom in"
                style={{
                  background: 'none',
                  border: 'none',
                  borderRadius: 999,
                  width: 22,
                  height: 22,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#284450',
                  opacity: canZoomIn ? 1 : 0.38,
                  cursor: canZoomIn ? 'pointer' : 'default',
                  padding: 0,
                }}
              >
                <Plus size={12} strokeWidth={2.2} />
              </button>

              <span
                aria-hidden="true"
                style={{
                  width: 1,
                  height: 12,
                  background: 'rgba(40, 68, 80, 0.14)',
                  margin: '0 2px',
                }}
              />

              <button
                type="button"
                onClick={handleResetZoomPan}
                disabled={isDefaultView}
                title="Reset zoom and recenter"
                aria-label="Reset zoom and recenter"
                style={{
                  background: 'rgba(40, 68, 80, 0.06)',
                  border: 'none',
                  borderRadius: 999,
                  padding: '3px 8px',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  color: '#284450',
                  opacity: isDefaultView ? 0.45 : 1,
                  cursor: isDefaultView ? 'default' : 'pointer',
                }}
              >
                Reset
              </button>
            </div>
          );
        })()}
      </div>

      {/* Bottom centered footer caption */}
      <div
        style={{
          paddingTop: 6,
          textAlign: 'center',
          fontSize: 8.5,
          fontWeight: 600,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: '#6C7A84',
          flexShrink: 0,
          userSelect: 'none',
        }}
      >
        JOURNAL – DRAW – BRAINSTORM – TAKE NOTES – MINDMAP
      </div>

      {/* Stickers, GIPHY & Widgets Tray Drawer */}
      {isStickerDrawerOpen && (
        <div
          className="rp-drawer-enter"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label="Stickers, GIPHY, and Widgets tray"
          style={{
            position: 'absolute',
            left: 8,
            right: 8,
            bottom: 8,
            zIndex: 1000,
            background: 'var(--theme-paper-raised, rgba(253, 253, 251, 0.95))',
            color: 'var(--theme-text, #24323A)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.14))',
            borderRadius: 16,
            boxShadow: '0 -10px 28px rgba(24, 44, 54, 0.16), 0 4px 12px rgba(24, 44, 54, 0.08)',
            padding: '10px 12px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            maxHeight: '60%',
          }}
        >
          {/* Drawer Header with 3 Tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              borderBottom: '1px solid rgba(36, 50, 58, 0.09)',
              paddingBottom: 7,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
              {(
                [
                  { id: 'stickers', label: 'Stickers' },
                  { id: 'giphy', label: 'GIPHY' },
                  { id: 'widgets', label: 'Widgets' },
                ] as const
              ).map((tab) => {
                const active = drawerTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDrawerTab(tab.id)}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '4px 11px',
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      cursor: 'pointer',
                      background: active ? 'var(--theme-cover, #1B3644)' : 'var(--theme-accent-soft, rgba(141, 162, 175, 0.18))',
                      color: active ? '#FFFFFF' : 'var(--theme-text, #344752)',
                      transition: 'background 140ms ease, color 140ms ease',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 9.5,
                  fontWeight: 600,
                  color: '#6C7A84',
                  letterSpacing: '0.03em',
                  whiteSpace: 'nowrap',
                }}
              >
                Click to place on page
              </span>
              <button
                type="button"
                onClick={onCloseStickerDrawer}
                aria-label="Close sticker drawer"
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.12))',
                  background: 'var(--theme-paper, #FFFFFF)',
                  color: 'var(--theme-text, #24323A)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={12} />
              </button>
            </div>
          </div>

          {/* Drawer Content */}
          <div style={{ overflowY: 'auto', paddingRight: 2, minHeight: 0 }}>
            {drawerTab === 'stickers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {/* Upload / Paste Image Sticker Bar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 9px',
                    borderRadius: 11,
                    border: '1px dashed rgba(45, 96, 114, 0.34)',
                    background: 'rgba(207, 220, 228, 0.25)',
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        readImageFileAsSticker(file, 'Uploaded sticker');
                      }
                      e.target.value = '';
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      border: '1px solid rgba(27, 54, 68, 0.16)',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#1B3644',
                      background: '#FFFFFF',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      boxShadow: '0 1px 3px rgba(24, 44, 54, 0.08)',
                    }}
                  >
                    <Upload size={11} />
                    Upload / Paste Image Sticker
                  </button>

                  <span
                    style={{
                      fontSize: 9.5,
                      color: '#536470',
                      lineHeight: 1.25,
                      textAlign: 'right',
                    }}
                  >
                    Tip: Press <strong>Cmd+V</strong> while open to paste an image
                  </span>
                </div>

                {/* Built-in Die-Cut SVGs */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    gap: 8,
                  }}
                >
                  {stickerEntries.map((entry) => (
                    <button
                      key={entry.variant}
                      type="button"
                      onClick={() => handleAddSticker(entry)}
                      title={`Add "${entry.label}" sticker`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        padding: '8px 6px',
                        borderRadius: 12,
                        border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.08))',
                        background: 'var(--theme-paper, rgba(244, 247, 249, 0.72))',
                        cursor: 'pointer',
                        transition:
                          'transform 130ms ease, background 130ms ease, border-color 130ms ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.background = 'var(--theme-accent-soft, #FFFFFF)';
                        e.currentTarget.style.borderColor = 'var(--theme-accent, rgba(45, 96, 114, 0.3))';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.background = 'var(--theme-paper, rgba(244, 247, 249, 0.72))';
                        e.currentTarget.style.borderColor = 'var(--theme-border, rgba(36, 50, 58, 0.08))';
                      }}
                    >
                      <div style={{ width: 62, maxWidth: '100%' }}>
                        <StickerArtwork variant={entry.variant} />
                      </div>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 600,
                          color: 'var(--theme-muted, #485964)',
                          textTransform: 'capitalize',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '100%',
                        }}
                      >
                        {entry.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {drawerTab === 'giphy' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {/* Search bar + collapsible GIPHY API Key toggle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'var(--theme-paper, #FFFFFF)',
                      border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.14))',
                      borderRadius: 999,
                      padding: '4px 10px',
                    }}
                  >
                    <Search size={12} color="var(--theme-muted, #6C7A84)" />
                    <input
                      type="text"
                      value={giphyQuery}
                      onChange={(e) => setGiphyQuery(e.target.value)}
                      placeholder="Search stickers..."
                      aria-label="Search stickers"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        border: 'none',
                        outline: 'none',
                        background: 'transparent',
                        fontSize: 11,
                        color: 'var(--theme-text, #24323A)',
                      }}
                    />
                    {giphyQuery && (
                      <button
                        type="button"
                        onClick={() => setGiphyQuery('')}
                        aria-label="Clear sticker search"
                        style={{
                          border: 'none',
                          background: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: '#6C7A84',
                          display: 'inline-flex',
                        }}
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowGiphyKeyInput((v) => !v)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      border: '1px solid rgba(36, 50, 58, 0.14)',
                      borderRadius: 999,
                      padding: '4px 9px',
                      fontSize: 10,
                      fontWeight: 600,
                      color: giphyApiKey.trim() ? '#1B3644' : '#536470',
                      background: giphyApiKey.trim()
                        ? 'rgba(199, 217, 207, 0.45)'
                        : 'rgba(244, 247, 249, 0.85)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    <Key size={10} />
                    <span>GIPHY API Key</span>
                    {showGiphyKeyInput ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                  </button>
                </div>

                {/* Collapsible GIPHY API Key input */}
                {showGiphyKeyInput && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 9px',
                      borderRadius: 10,
                      background: 'rgba(244, 247, 249, 0.9)',
                      border: '1px solid rgba(36, 50, 58, 0.1)',
                    }}
                  >
                    <input
                      type="password"
                      value={giphyApiKey}
                      onChange={(e) => handleGiphyApiKeyChange(e.target.value)}
                      placeholder="Paste GIPHY Stickers API key (saved locally)..."
                      aria-label="GIPHY API Key"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        border: '1px solid rgba(36, 50, 58, 0.12)',
                        borderRadius: 8,
                        padding: '4px 8px',
                        fontSize: 10.5,
                        color: '#24323A',
                        background: '#FFFFFF',
                        outline: 'none',
                      }}
                    />
                    {giphyApiKey && (
                      <button
                        type="button"
                        onClick={() => handleGiphyApiKeyChange('')}
                        style={{
                          border: 'none',
                          borderRadius: 8,
                          padding: '4px 8px',
                          fontSize: 10,
                          fontWeight: 600,
                          color: '#B5554A',
                          background: 'rgba(181, 85, 74, 0.1)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                {/* Live GIPHY API Stickers when key is provided */}
                {giphyApiKey.trim() && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                        color: '#536470',
                      }}
                    >
                      Live GIPHY Stickers
                    </div>
                    {!giphyQuery.trim() ? (
                      <div style={{ fontSize: 10, color: '#6C7A84', padding: '2px 0' }}>
                        Type a keyword above to search transparent GIPHY stickers.
                      </div>
                    ) : giphyLoading ? (
                      <div style={{ fontSize: 10, color: '#6C7A84', padding: '4px 0' }}>
                        Searching GIPHY for &ldquo;{giphyQuery}&rdquo;...
                      </div>
                    ) : giphyError ? (
                      <div style={{ fontSize: 10, color: '#B5554A', padding: '2px 0' }}>
                        {giphyError}
                      </div>
                    ) : giphyResults.length === 0 ? (
                      <div style={{ fontSize: 10, color: '#6C7A84', padding: '2px 0' }}>
                        No GIPHY stickers found for &ldquo;{giphyQuery}&rdquo;.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                          gap: 7,
                        }}
                      >
                        {giphyResults.map((stk) => (
                          <button
                            key={stk.id}
                            type="button"
                            onClick={() => addImageStickerFromSource(stk.url, stk.title)}
                            title={`Add "${stk.title}"`}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 6,
                              height: 68,
                              borderRadius: 11,
                              border: '1px solid rgba(36, 50, 58, 0.08)',
                              background: 'rgba(244, 247, 249, 0.8)',
                              cursor: 'pointer',
                              overflow: 'hidden',
                            }}
                          >
                            <img
                              src={stk.url}
                              alt={stk.title}
                              style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                                display: 'block',
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Instant Zero-Key Curated Expressive Sticker Pack */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                        color: '#536470',
                      }}
                    >
                      Curated Expressive Sticker Pack
                    </span>
                    <span style={{ fontSize: 9, color: '#6C7A84' }}>
                      Instant · Zero-key
                    </span>
                  </div>

                  {filteredCuratedStickers.length === 0 ? (
                    <div style={{ fontSize: 10, color: '#6C7A84', padding: '6px 2px' }}>
                      No curated stickers match &ldquo;{giphyQuery}&rdquo;.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: 7,
                      }}
                    >
                      {filteredCuratedStickers.map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          onClick={() => addImageStickerFromSource(stk.dataUrl, stk.label)}
                          title={`Add "${stk.label}" sticker`}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                            padding: '6px 6px 5px',
                            borderRadius: 11,
                            border: '1px solid rgba(36, 50, 58, 0.08)',
                            background: 'rgba(244, 247, 249, 0.72)',
                            cursor: 'pointer',
                            transition:
                              'transform 130ms ease, background 130ms ease, border-color 130ms ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-1.5px)';
                            e.currentTarget.style.background = '#FFFFFF';
                            e.currentTarget.style.borderColor = 'rgba(45, 96, 114, 0.3)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.background = 'rgba(244, 247, 249, 0.72)';
                            e.currentTarget.style.borderColor = 'rgba(36, 50, 58, 0.08)';
                          }}
                        >
                          <img
                            src={stk.dataUrl}
                            alt={stk.label}
                            className="sticker-diecut"
                            style={{
                              width: '100%',
                              maxWidth: 118,
                              height: 'auto',
                              display: 'block',
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {drawerTab === 'widgets' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 8,
                }}
              >
                {WIDGET_PRESETS.map((preset) => (
                  <button
                    key={preset.kind}
                    type="button"
                    onClick={() => handleAddWidget(preset)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '8px 10px',
                      borderRadius: 12,
                      border: '1px solid var(--theme-border, rgba(36, 50, 58, 0.09))',
                      background: 'var(--theme-paper, rgba(248, 250, 251, 0.9))',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition:
                        'transform 130ms ease, background 130ms ease, border-color 130ms ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.background = 'var(--theme-accent-soft, #FFFFFF)';
                      e.currentTarget.style.borderColor = 'var(--theme-accent, rgba(45, 96, 114, 0.32))';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.background = 'var(--theme-paper, rgba(248, 250, 251, 0.9))';
                      e.currentTarget.style.borderColor = 'var(--theme-border, rgba(36, 50, 58, 0.09))';
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 24,
                        height: 24,
                        minWidth: 24,
                        borderRadius: 8,
                        background: preset.accent,
                        border: '1px solid rgba(36, 50, 58, 0.1)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: preset.kind === 'note-to-self' ? '#FFFFFF' : '#24323A',
                      }}
                    >
                      <Plus size={12} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: 'var(--theme-text, #24323A)',
                        }}
                      >
                        {preset.label}
                      </div>
                      <div
                        style={{
                          fontSize: 9.5,
                          color: 'var(--theme-muted, #6C7A84)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {preset.description}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
