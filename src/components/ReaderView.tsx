import './ReaderView.css';
import { isDemoEntry } from '../domain/journal';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Unlock,
  Eye,
  KeyRound,
  Palette,
  Type,
  Pencil,
  Shield,
} from 'lucide-react';
import { LuLuLogo } from './Logo';
import type { Entry } from '../domain/journal';
import { OrdinaryMediaAttachments } from './OrdinaryMediaAttachments';
import { randomEntityValue, entityValuePool, type EntityPoolType } from '../domain/privacy/entityValuePool';
import { buildDemoRevealData, demoEntityLabel, extractDemoAliases } from '../domain/privacy/demoReveal';
import { detectFormattedPii } from '../services/privacy/formattedIdentifiers';
import { scrubLuMessage } from '../services/luChat';
import { isLocalDevelopment } from '../services/localDevelopment';

type Props = {
  entry: Entry;
  mediaOwnerId: string;
  protectedMode: boolean;
  onBack: () => void;
  onEdit: () => void;
  onEnterProtected: () => void;
  onReviewReplacements?: () => void;
  onUpdateEntry?: (entry: Entry) => void;
  showNavigationHeader?: boolean;
  storySequence?: readonly Entry[];
  onSelectStorySequenceEntry?: (entry: Entry) => void;
};

type DetectedEntity = { value: string; label: string; replacement: string };
type EntityPair = { original: string; replacement: string; label: string };

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function initialAliasesForEntry(entry: Entry): string[] {
  if (entry.entitiesRecognized?.length) return [...entry.entitiesRecognized];
  if (entry.originalEntities?.length) {
    const aliases = entry.originalEntities
      .filter(item => item.type !== 'Pronoun' && item.alias.trim())
      .map(item => item.alias.trim());
    if (aliases.length) return aliases;
  }
  if (entry.tags.includes('Demo')) return extractDemoAliases(entry.body);
  return [];
}

function initialPairsForEntry(entry: Entry, demoPairs: readonly EntityPair[]): EntityPair[] {
  if (entry.originalEntities?.length) {
    return entry.originalEntities
      .filter(item => item.type !== 'Pronoun' && item.original.trim() && item.alias.trim())
      .map(item => ({ original: item.original.trim(), replacement: item.alias.trim(), label: item.type }));
  }
  return [...demoPairs];
}

function splitLongParagraph(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > maxChars) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length ? chunks : [text];
}

function paginateParagraphs(
  paragraphs: string[],
  firstPageBudget: number,
  otherPageBudget: number,
): string[][] {
  const expanded = paragraphs.flatMap(p => splitLongParagraph(p, Math.max(320, otherPageBudget - 80)));
  const pages: string[][] = [[]];
  let currentChars = 0;

  for (const para of expanded) {
    const budget = pages.length === 1 ? firstPageBudget : otherPageBudget;
    const cost = para.length + 75;
    if (pages[pages.length - 1]!.length > 0 && currentChars + cost > budget) {
      pages.push([para]);
      currentChars = cost;
    } else {
      pages[pages.length - 1]!.push(para);
      currentChars += cost;
    }
  }
  return pages;
}

function useIsWideSpread(): boolean {
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1024 : true,
  );
  useEffect(() => {
    const onResize = () => setWide(window.innerWidth > 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return wide;
}

export const ReaderView: React.FC<Props> = ({
  entry,
  mediaOwnerId,
  protectedMode,
  onBack,
  onEdit,
  onEnterProtected,
  onUpdateEntry,
  showNavigationHeader = true,
  storySequence = [],
  onSelectStorySequenceEntry,
}) => {
  const isDemo = entry.tags.includes('Demo');
  const initialAliases = useMemo(() => initialAliasesForEntry(entry), [entry.id]);
  const demoReveal = useMemo(
    () => (isDemo ? buildDemoRevealData(entry.body, initialAliases) : null),
    [entry.id, isDemo],
  );

  const [showOriginal, setShowOriginal] = useState(false);
  const [revealScrubbed, setRevealScrubbed] = useState(false);
  const [draftAliases, setDraftAliases] = useState<string[]>(() => initialAliases);
  const [entityPairs, setEntityPairs] = useState<EntityPair[]>(() =>
    initialPairsForEntry(entry, demoReveal?.pairs ?? []),
  );
  const [localOriginalBody, setLocalOriginalBody] = useState<string | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [reprocessing, setReprocessing] = useState(false);
  const [cloudResult, setCloudResult] = useState<{ entities: DetectedEntity[]; scrubbed: string } | null>(null);
  const [cloudStatusMessage, setCloudStatusMessage] = useState('');
  const [reviewMode, setReviewMode] = useState(false);
  const [fontSize, setFontSize] = useState<'regular' | 'large'>('regular');
  const [colorTheme, setColorTheme] = useState<'paper' | 'stone' | 'dark'>(() =>
    document.documentElement.dataset.luluTheme === 'dark' ? 'dark' : 'paper',
  );
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<'next' | 'previous'>('next');
  const [turning, setTurning] = useState(false);
  const turnTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setTurning(false);
    return () => window.clearTimeout(turnTimer.current);
  }, [entry.id]);
  const isWideSpread = useIsWideSpread();
  const pendingRevealAfterUnlock = useRef<'highlights' | 'original' | null>(null);

  const storySequenceIndex = storySequence.findIndex(item => item.id === entry.id);
  const hasStorySequence =
    entry.kind === 'Story' &&
    storySequence.length > 1 &&
    storySequenceIndex >= 0 &&
    Boolean(onSelectStorySequenceEntry);
  const turnToStoryEntry = (direction: 'previous' | 'next') => {
    const target = storySequenceIndex + (direction === 'next' ? 1 : -1);
    if (!hasStorySequence || target < 0 || target >= storySequence.length || turning) return;
    if (!isWideSpread || document.documentElement.dataset.luluReduceMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onSelectStorySequenceEntry?.(storySequence[target]!);
      return;
    }
    setTurnDirection(direction);
    setTurning(true);
    turnTimer.current = window.setTimeout(() => {
      onSelectStorySequenceEntry?.(storySequence[target]!);
      setTurning(false);
    }, 260);
  };
  const scrubAliases = useMemo(
    () => [...new Set(draftAliases.filter(Boolean))].sort((a, b) => b.length - a.length),
    [draftAliases],
  );

  useEffect(() => {
    const nextAliases = initialAliasesForEntry(entry);
    const nextDemoReveal = entry.tags.includes('Demo') ? buildDemoRevealData(entry.body, nextAliases) : null;
    setShowOriginal(false);
    setRevealScrubbed(false);
    pendingRevealAfterUnlock.current = null;
    setDraftAliases(nextAliases);
    setEntityPairs(initialPairsForEntry(entry, nextDemoReveal?.pairs ?? []));
    setLocalOriginalBody(null);
    setEditingIndex(null);
    setEditingValue('');
    setCloudResult(null);
    setCloudStatusMessage('');
    setReviewMode(false);
    setSpreadIndex(0);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [entry.id]);

  // Sync decrypted protected entities when readOriginal completes asynchronously.
  useEffect(() => {
    if (!entry.originalEntities?.length) return;
    const nextPairs = initialPairsForEntry(entry, []);
    setEntityPairs(nextPairs);
    setDraftAliases(current => (current.length ? current : nextPairs.map(pair => pair.replacement)));
  }, [entry.id, entry.originalEntities]);

  // Reveal never starts automatically on entry open: it activates only on explicit toggle
  // (or immediately after unlocking if the user clicked Reveal while locked) and conceals on exit.
  useEffect(() => {
    if (!protectedMode) {
      setRevealScrubbed(false);
      setShowOriginal(false);
      return;
    }
    if (pendingRevealAfterUnlock.current === 'highlights') {
      setRevealScrubbed(true);
      pendingRevealAfterUnlock.current = null;
    } else if (pendingRevealAfterUnlock.current === 'original') {
      setShowOriginal(true);
      setRevealScrubbed(true);
      pendingRevealAfterUnlock.current = null;
    }
  }, [protectedMode]);

  const hasReadAccess = !entry.protected || protectedMode;
  const resolvedOriginalBody = entry.originalBody ?? localOriginalBody ?? demoReveal?.originalBody ?? null;
  const hasOriginal = Boolean(resolvedOriginalBody && protectedMode);

  const originalHighlightItems = useMemo(() => {
    if (!resolvedOriginalBody) return [];
    const items = new Map<string, { term: string; label: string; replacement?: string }>();
    for (const pair of entityPairs) {
      const term = pair.original.trim();
      if (!term) continue;
      items.set(term.toLocaleLowerCase(), {
        term,
        label: pair.label || 'Entity',
        replacement: pair.replacement,
      });
    }
    for (const detected of detectFormattedPii(resolvedOriginalBody)) {
      const term = resolvedOriginalBody.slice(detected.start, detected.end).trim();
      if (!term || items.has(term.toLocaleLowerCase())) continue;
      const formattedLabel = detected.label.replace(/\b\w/g, char => char.toUpperCase());
      items.set(term.toLocaleLowerCase(), { term, label: formattedLabel });
    }
    return [...items.values()].sort((a, b) => b.term.length - a.term.length);
  }, [resolvedOriginalBody, entityPairs]);

  const activeHighlightCount = showOriginal ? originalHighlightItems.length : scrubAliases.length;
  const showingScrubLocations = revealScrubbed && protectedMode && activeHighlightCount > 0;

  let displayText = entry.body;
  if (showOriginal && hasOriginal && resolvedOriginalBody) {
    displayText = resolvedOriginalBody;
  }

  const ENTITY_COLORS: Record<string, string> = {
    person: '#6f8f65',
    place: '#4f7fa3',
    organisation: '#a37a3f',
    organization: '#a37a3f',
    time: '#8a5fa3',
    email: '#4f7fa3',
    'phone number': '#4f7fa3',
    replaced: '#808080',
    entity: '#6f8f65',
  };

  function aliasLabel(alias: string): string {
    const pairMatch = entityPairs.find(
      pair => pair.replacement.toLocaleLowerCase() === alias.toLocaleLowerCase(),
    );
    if (pairMatch?.label) return pairMatch.label;
    const demoLabel = demoEntityLabel(alias);
    if (demoLabel) return demoLabel;
    const known: Record<string, string> = {
      Sipho: 'Person', Naledi: 'Person', Zanele: 'Person', Thabo: 'Person', Lerato: 'Person',
      Mandla: 'Person', Nomsa: 'Person', Palesa: 'Person', Bongani: 'Person',
      Ayanda: 'Person', Mpho: 'Person', Dineo: 'Person', Tshepo: 'Person', Refilwe: 'Person',
      Kgomotso: 'Person', Lesedi: 'Person', Neo: 'Person', Karabo: 'Person', Boitumelo: 'Person',
      'Vukani Logistics': 'Organisation', 'Khanya Admin': 'Organisation', 'Motho Services': 'Organisation',
      'Thuso Clinic': 'Organisation', 'Lerato Community Centre': 'Organisation', 'Naledi Outreach': 'Organisation',
      Maboneng: 'Place', Soweto: 'Place', Kagiso: 'Place', Mamelodi: 'Place', Rosebank: 'Place',
      Sandton: 'Place', Tembisa: 'Place', Atteridgeville: 'Place', Pretoria: 'Place', Johannesburg: 'Place',
      Midrand: 'Place', Centurion: 'Place', 'the Nest': 'Place', 'Blue Moon': 'Time', Moonrise: 'Time',
      Dusk: 'Time', Twilight: 'Time', Daybreak: 'Time',
    };
    return known[alias] ?? 'Entity';
  }

  function scrubLabel(alias: string): string {
    return aliasLabel(alias);
  }

  function colorFor(label: string): string {
    const key = label.toLowerCase();
    return ENTITY_COLORS[key] ?? ENTITY_COLORS.entity;
  }

  function renderParagraph(paragraph: string) {
    if (!showingScrubLocations) return paragraph;

    if (showOriginal && hasOriginal) {
      if (!originalHighlightItems.length) return paragraph;
      const pattern = new RegExp(
        `((?<![\\p{L}\\p{N}_])(?:${originalHighlightItems.map(item => escapeRegex(item.term)).join('|')})(?![\\p{L}\\p{N}_]))`,
        'giu',
      );
      return paragraph.split(pattern).map((part, index) => {
        const matched = originalHighlightItems.find(
          item => item.term.toLocaleLowerCase() === part.toLocaleLowerCase(),
        );
        if (!matched) return part;
        const color = colorFor(matched.label);
        return (
          <mark
            key={index}
            className={`reader-scrub-mark reader-scrub-mark--${matched.label.toLowerCase()} is-original-mark`}
            style={{ borderBottomColor: color }}
            title={matched.replacement ? `Hidden in scrubbed copy as: ${matched.replacement}` : matched.label}
          >
            {part}
            <small style={{ color }}>
              {matched.label}
              {matched.replacement ? ` → ${matched.replacement}` : ''}
            </small>
          </mark>
        );
      });
    }

    if (!scrubAliases.length) return paragraph;
    const pattern = new RegExp(
      `((?<![\\p{L}\\p{N}_])(?:${scrubAliases.map(escapeRegex).join('|')})(?![\\p{L}\\p{N}_]))`,
      'giu',
    );
    return paragraph.split(pattern).map((part, index) => {
      const matchedAlias = scrubAliases.find(
        alias => alias.toLocaleLowerCase() === part.toLocaleLowerCase(),
      );
      if (!matchedAlias) return part;
      const label = scrubLabel(matchedAlias);
      const pair = entityPairs.find(
        item => item.replacement.toLocaleLowerCase() === matchedAlias.toLocaleLowerCase(),
      );
      return (
        <mark
          key={index}
          className={`reader-scrub-mark reader-scrub-mark--${label.toLowerCase()}`}
          style={{ borderBottomColor: colorFor(label) }}
          title={pair ? `Original: ${pair.original}` : label}
        >
          {part}
          <small style={{ color: colorFor(label) }}>{label}</small>
        </mark>
      );
    });
  }

  function handleRevealToggle() {
    if (!protectedMode) {
      pendingRevealAfterUnlock.current = 'highlights';
      onEnterProtected();
      return;
    }
    setRevealScrubbed(value => !value);
  }

  function handleOriginalToggle() {
    if (!protectedMode) {
      pendingRevealAfterUnlock.current = 'original';
      onEnterProtected();
      return;
    }
    if (!hasOriginal) return;
    setShowOriginal(value => !value);
  }

  function updateAlias(oldAlias: string, newAlias: string) {
    const nextAlias = newAlias.trim();
    if (!nextAlias || nextAlias === oldAlias) return;
    const updatedBody = entry.body.split(oldAlias).join(nextAlias);
    const updatedAliases = draftAliases.map(alias => (alias === oldAlias ? nextAlias : alias));
    setDraftAliases(updatedAliases);
    setEntityPairs(current =>
      current.map(pair => (pair.replacement === oldAlias ? { ...pair, replacement: nextAlias } : pair)),
    );
    const updatedEntry: Entry = { ...entry, body: updatedBody, entitiesRecognized: updatedAliases };
    void onUpdateEntry?.(updatedEntry);
  }

  async function reprocessViaCloud() {
    if (reprocessing) return;
    setReprocessing(true);
    setCloudResult(null);
    setCloudStatusMessage('');
    setReviewMode(false);
    try {
      if (isLocalDevelopment(mediaOwnerId)) {
        const formatted = detectFormattedPii(entry.body).map(item => ({
          value: entry.body.slice(item.start, item.end),
          label: item.label.replace(/\b\w/g, char => char.toUpperCase()),
          replacement: randomEntityValue(
            item.label.toLowerCase() === 'time' ? 'Time' : 'Person',
          ),
        }));
        const known = extractDemoAliases(entry.body).map(alias => {
          const label = scrubLabel(alias);
          return { value: alias, label, replacement: alias };
        });
        const combined = [...known, ...formatted];
        if (!combined.length) {
          setCloudStatusMessage('Cloud reprocessing requires a signed-in account. No additional formatted PII was found locally.');
          return;
        }
        setCloudResult({ entities: combined, scrubbed: entry.body });
        setReviewMode(true);
        setCloudStatusMessage('Showing local preview entity scan. Sign in to run the live cloud privacy model.');
        return;
      }

      const data = await scrubLuMessage(entry.body);
      const entities: DetectedEntity[] = (data.entities ?? []).map(item => ({
        value: entry.body.slice(item.start, item.end) || item.replacement,
        label: item.label,
        replacement:
          item.replacement ??
          randomEntityValue(
            (['Person', 'Place', 'Organisation', 'Time'].includes(item.label)
              ? item.label
              : 'Person') as EntityPoolType,
          ),
      }));
      setCloudResult({ entities, scrubbed: data.scrubbed ?? entry.body });
      setReviewMode(true);
      if (!entities.length) {
        setCloudStatusMessage('Cloud model found no additional identifying entities in this entry.');
      }
    } catch (error) {
      setCloudResult(null);
      setCloudStatusMessage(
        error instanceof Error ? error.message : 'Cloud reprocessing could not be completed.',
      );
    } finally {
      setReprocessing(false);
    }
  }

  function applyCloudReplacements() {
    if (!cloudResult) return;
    const originalBeforeApply = resolvedOriginalBody ?? entry.body;
    if (!resolvedOriginalBody) setLocalOriginalBody(entry.body);

    let body = entry.body;
    const aliases: string[] = [];
    const nextPairs: EntityPair[] = [...entityPairs];
    const sorted = [...cloudResult.entities].sort((a, b) => b.value.length - a.value.length);
    for (const entity of sorted) {
      const replacement = entity.replacement;
      body = body.split(entity.value).join(replacement);
      aliases.push(replacement);
      if (!nextPairs.some(pair => pair.original.toLocaleLowerCase() === entity.value.toLocaleLowerCase())) {
        nextPairs.push({ original: entity.value, replacement, label: entity.label });
      }
    }
    setDraftAliases(aliases);
    setEntityPairs(nextPairs);
    const updatedEntry: Entry = {
      ...entry,
      body,
      entitiesRecognized: aliases,
      ...(entry.originalBody || isDemo ? {} : { originalBody: originalBeforeApply }),
    };
    void onUpdateEntry?.(updatedEntry);
    setCloudResult(null);
    setReviewMode(false);
    setCloudStatusMessage('');
    if (protectedMode) setRevealScrubbed(true);
  }

  const showEntitiesCard = (entry.protected ? protectedMode : showingScrubLocations) && Boolean(draftAliases.length);

  const paragraphs = useMemo(() => displayText.split('\n\n').filter(Boolean), [displayText]);
  const textPages = useMemo(() => {
    const firstBudget = (isDemo && entry.demoGuide ? 460 : 660) * (fontSize === 'large' ? 0.78 : 1);
    const otherBudget = (fontSize === 'large' ? 760 : 1020);
    return paginateParagraphs(paragraphs, Math.round(firstBudget), Math.round(otherBudget));
  }, [paragraphs, isDemo, entry.demoGuide, fontSize]);

  const totalPages = useMemo(() => {
    const hasExtras = showEntitiesCard || !entry.protected || hasStorySequence || reviewMode || Boolean(cloudResult);
    const baseCount = textPages.length;
    if (!hasExtras) return Math.max(2, baseCount);
    // Ensure there is always a comfortable right-hand page or dedicated extras page if the last page is dense.
    const lastPageChars = (textPages[baseCount - 1] ?? []).join(' ').length;
    const needsDedicatedExtrasPage = lastPageChars > 480 || showEntitiesCard;
    const minPages = needsDedicatedExtrasPage ? baseCount + 1 : baseCount;
    return Math.max(2, minPages % 2 === 0 ? minPages : minPages + 1);
  }, [textPages, showEntitiesCard, entry.protected, hasStorySequence, reviewMode, cloudResult]);

  const totalSpreads = Math.max(1, Math.ceil(totalPages / 2));
  const safeSpreadIndex = Math.min(spreadIndex, totalSpreads - 1);

  useEffect(() => {
    if (spreadIndex >= totalSpreads) {
      setSpreadIndex(Math.max(0, totalSpreads - 1));
    }
  }, [spreadIndex, totalSpreads]);

  useEffect(() => {
    if (!isWideSpread || totalSpreads <= 1) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowRight') {
        setSpreadIndex(idx => Math.min(totalSpreads - 1, idx + 1));
      } else if (event.key === 'ArrowLeft') {
        setSpreadIndex(idx => Math.max(0, idx - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWideSpread, totalSpreads]);

  const renderEntryHeader = () => (
    <>
      <div className="reading-meta-bar">
        {isDemoEntry(entry) && <span className="reading-collection-breadcrumb">Demo entry</span>}
        {entry.kind === 'Story' && entry.curatedDeck?.trim() && <span className="reading-collection-breadcrumb">Stories / {entry.curatedDeck.trim()}</span>}
        <time className="reading-date-timestamp" dateTime={entry.date}>
          {new Date(entry.date).toLocaleString('en-ZA', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>

        {protectedMode && (entry.protected || hasOriginal) && (
          <button
            className={`original-pill-toggle ${showOriginal ? 'active' : ''}`}
            type="button"
            disabled={!hasOriginal}
            aria-label={
              !hasOriginal
                ? 'Original text unavailable'
                : showOriginal
                  ? 'Conceal original text'
                  : 'Reveal original text'
            }
            aria-pressed={showOriginal}
            onClick={handleOriginalToggle}
          >
            <Eye size={12} />
            <span>
              {!hasOriginal
                ? 'ORIGINAL UNAVAILABLE'
                : showOriginal
                  ? 'CONCEAL ORIGINAL'
                  : 'REVEAL ORIGINAL'}
            </span>
          </button>
        )}
      </div>

      <div className="reading-tag-capsule">
        <span>
          {entry.kind}
          {entry.kind === 'Story' && entry.curatedDeck?.trim()
            ? ` · ${entry.curatedDeck.trim()}`
            : ''}
          {entry.tags.length ? ` · ${entry.tags.join(' · ')}` : ''}
        </span>
      </div>

      <h1 className="reading-main-title highlighter-strip">{entry.title}</h1>

      {isDemo && entry.demoGuide && (
        <section className="reader-demo-guide" aria-label="About this demo entry">
          <span className="reader-demo-badge">Demo entry</span>
          <p>{entry.demoGuide}</p>
          <div className="reader-demo-actions">
            <button type="button" className="btn-pill-action primary" onClick={handleRevealToggle}>
              {protectedMode
                ? revealScrubbed
                  ? 'Hide highlighted fields'
                  : 'Highlight hidden fields'
                : 'Unlock to reveal original & hidden fields'}
            </button>
            {protectedMode && hasOriginal && (
              <button
                type="button"
                className="btn-pill-action secondary"
                aria-pressed={showOriginal}
                onClick={handleOriginalToggle}
              >
                {showOriginal ? 'Conceal original' : 'Reveal original'}
              </button>
            )}
          </div>
          <p className="reader-demo-note">
            In a real entry, the original is stored encrypted on this device, separately from the
            scrubbed copy. The two are kept separately. Unlock to toggle between the scrubbed
            copy and the original, and highlight where details were identified and replaced.
          </p>
        </section>
      )}

      {showOriginal && (
        <div className="author-unmasked-banner">
          <Unlock size={14} />
          <span>
            {isDemo
              ? 'Synthetic original text is visible while private access is active.'
              : 'Original text is visible while private access is active.'}{' '}
            {showingScrubLocations
              ? 'Highlighted spans mark the entities identified and replaced.'
              : 'Use the eye button to highlight the identified entities.'}
          </span>
        </div>
      )}

      {cloudStatusMessage && (
        <p className="reader-scrub-legend" role="status">
          {cloudStatusMessage}
        </p>
      )}
    </>
  );

  const renderExtrasBlock = () => (
    <>
      {showingScrubLocations && (
        <p className="reader-scrub-legend" role="status">
          {showOriginal
            ? 'Highlighted spans in the original show the hidden fields and entities identified for scrubbing.'
            : 'Highlighted words are replacements. Toggle Reveal original above to compare with the original text.'}
        </p>
      )}

      {!entry.protected && <OrdinaryMediaAttachments ownerId={mediaOwnerId} entryId={entry.id} />}

      {hasStorySequence ? (
        <nav
          className="reading-story-sequence"
          aria-label={`${entry.curatedDeck || 'Story'} reading sequence`}
        >
          <button
            type="button"
            className="reading-sequence-step"
            disabled={turning || storySequenceIndex === 0}
            aria-label="Read previous entry in this story"
            onClick={() => turnToStoryEntry('previous')}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Previous</span>
          </button>
          <span className="reading-sequence-position" aria-live="polite">
            Part {storySequenceIndex + 1} of {storySequence.length}
          </span>
          <button
            type="button"
            className="reading-sequence-step"
            disabled={turning || storySequenceIndex === storySequence.length - 1}
            aria-label="Read next entry in this story"
            onClick={() => turnToStoryEntry('next')}
          >
            <span>Next</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </nav>
      ) : (
        <div className="reading-separator-dots" aria-hidden="true">
          <span>•</span>
          <span>•</span>
          <span>•</span>
        </div>
      )}

      {showEntitiesCard && (
        <div className="identified-entities-card">
          <div className="entities-card-header">
            <div className="entities-title-row">
              <Shield size={14} className="shield-icon-stone" />
              <span>IDENTIFIED ENTITIES</span>
            </div>
            <span className="encrypted-tag">{draftAliases.length} references</span>
          </div>

          <div className="entities-chips-list">
            {draftAliases.map((reference, index) => {
              const label = scrubLabel(reference);
              const isEditing = editingIndex === index;
              const pair = entityPairs.find(
                item => item.replacement.toLocaleLowerCase() === reference.toLocaleLowerCase(),
              );
              return (
                <div
                  key={`${reference}-${index}`}
                  className={`entity-chip-pill entity-chip-pill--${label.toLowerCase()}`}
                >
                  <span className="entity-chip-type">{label}</span>
                  {showOriginal && pair?.original && !isEditing && (
                    <span className="entity-chip-original">{pair.original} →</span>
                  )}
                  {isEditing ? (
                    <>
                      <input
                        className="entity-chip-input"
                        value={editingValue}
                        onChange={event => setEditingValue(event.target.value)}
                        autoFocus
                        aria-label={`Representation for ${reference}`}
                      />
                      <button
                        type="button"
                        className="entity-chip-save"
                        onClick={() => {
                          updateAlias(reference, editingValue);
                          setEditingIndex(null);
                          setEditingValue('');
                        }}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="entity-chip-cancel"
                        onClick={() => {
                          setEditingIndex(null);
                          setEditingValue('');
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="entity-chip-value">{reference}</span>
                      <button
                        type="button"
                        className="entity-chip-edit"
                        onClick={() => {
                          setEditingIndex(index);
                          setEditingValue(reference);
                        }}
                      >
                        Edit
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <p className="reader-scrub-legend" role="status">
            Edit a representation and press Save. The scrubbed text updates after saving.
          </p>
        </div>
      )}

      {reviewMode && cloudResult && (
        <section className="reader-cloud-review" aria-label="Cloud processing review">
          <h4>Review the entities found by the model before saving</h4>
          <p className="cloud-review-note">
            Choose a replacement for each detected entity, then Save to apply to this entry.
          </p>
          <ul className="cloud-entity-list">
            {cloudResult.entities.map((item, index) => {
              const poolType = (['Person', 'Place', 'Organisation', 'Time'] as EntityPoolType[]).includes(
                item.label as EntityPoolType,
              )
                ? (item.label as EntityPoolType)
                : 'Person';
              const poolOptions = entityValuePool[poolType] as readonly string[];
              const options = poolOptions.includes(item.replacement)
                ? poolOptions
                : [item.replacement, ...poolOptions];
              return (
                <li key={index} className="cloud-entity-item">
                  <span className="cloud-entity-value">{item.value}</span>
                  <span className="cloud-entity-label">{item.label}</span>
                  <select
                    className="cloud-replacement-select"
                    value={item.replacement}
                    onChange={event => {
                      const next = [...cloudResult.entities];
                      next[index] = { ...next[index], replacement: event.target.value };
                      setCloudResult({ entities: next, scrubbed: cloudResult.scrubbed });
                    }}
                  >
                    {options.map(poolValue => (
                      <option key={poolValue} value={poolValue}>
                        {poolValue}
                      </option>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>
          <div className="cloud-review-actions">
            <button type="button" className="btn-pill-action secondary" onClick={applyCloudReplacements}>
              Save replacements
            </button>
            <button
              type="button"
              className="btn-pill-action"
              onClick={() => {
                setCloudResult(null);
                setReviewMode(false);
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}
    </>
  );

  const leftPageIndex = safeSpreadIndex * 2;
  const rightPageIndex = safeSpreadIndex * 2 + 1;
  const extrasPageIndex = totalPages - 1;

  return (
    <div className={`story-reading-screen theme-${colorTheme}`}>
      {/* Top Header (only when shared header is suppressed) */}
      {showNavigationHeader && (
        <header className="reading-header">
          <button className="icon-btn-round" type="button" onClick={onBack} aria-label="Go back">
            <ArrowLeft size={18} />
          </button>
          <div className="header-brand-title">
            <LuLuLogo
              size="sm"
              dark={colorTheme === 'dark' || document.documentElement.dataset.luluTheme === 'dark'}
            />
            {hasReadAccess && (
              <span className="composer-label">{entry.kind === 'Story' ? 'Story' : 'Journal'}</span>
            )}
          </div>
          <div className="header-right-tools">
            {!entry.protected && (
              <button
                className="icon-btn-round"
                type="button"
                onClick={onEdit}
                title="Edit entry"
                aria-label="Edit entry"
              >
                <Pencil size={16} />
              </button>
            )}
          </div>
        </header>
      )}

      {!hasReadAccess ? (
        <main className="reading-content-container">
          <section aria-label="Open saved entry">
            <p className="reading-tag-capsule">Verify to open this saved entry.</p>
            <button className="btn-pill-action primary" type="button" onClick={onEnterProtected}>
              Verify with passkey
            </button>
          </section>
        </main>
      ) : !isWideSpread ? (
        /* Responsive single-column vertical scrolling <= 1024px */
        <main className="reading-content-container">
          {renderEntryHeader()}
          <article className={`reading-prose font-size-${fontSize}`}>
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{renderParagraph(paragraph)}</p>
            ))}
          </article>
          {renderExtrasBlock()}
        </main>
      ) : (
        /* Wide screen (> 1024px) Overview-Left / Naturally Scrollable Content-Right */
        <main className={`home-decoupled-spread reader-two-page-spread${turning ? ` reader-page-turn reader-page-turn-${turnDirection}` : ''}`} aria-label="Entry overview and reading spread">
          {/* Left Page: Overview, Privacy Reveal Controls & Identified Entities */}
          <section className="notebook-page notebook-page-left home-page-scroll reader-overview-page" aria-label="Entry details and privacy controls">
            {renderEntryHeader()}
            {renderExtrasBlock()}
          </section>

          {/* Right Page: Full Entry Content (Naturally Scrollable) */}
          <section className="notebook-page notebook-page-right home-page-scroll reader-content-page" aria-label="Entry content">
            <article className={`reading-prose font-size-${fontSize}`}>
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{renderParagraph(paragraph)}</p>
              ))}
            </article>
          </section>
        </main>
      )}

      {cloudResult && !reviewMode && (
        <section className="reader-cloud-result" aria-label="Cloud reprocessing result">
          <h4>Model detected entities</h4>
          <ul className="cloud-entity-list">
            {cloudResult.entities.map((item, index) => (
              <li key={index} className="cloud-entity-item">
                <span className="cloud-entity-value">{item.value}</span>
                <span className="cloud-entity-label">{item.label}</span>
                {item.replacement && (
                  <span className="cloud-entity-replacement">&#8594; {item.replacement}</span>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn-pill-action secondary"
            onClick={() => {
              setCloudResult(null);
            }}
          >
            Close
          </button>
        </section>
      )}
      {import.meta.env.DEV && (
        <button
          type="button"
          className="reprocess-cloud-btn"
          onClick={reprocessViaCloud}
          disabled={reprocessing}
          aria-label="Reprocess entry through privacy model"
        >
          {reprocessing ? 'Processing…' : 'Reprocess via cloud'}
        </button>
      )}
      {/* Floating Circular Reader Dock (anchored inside book frame) */}
      <footer className="circular-reader-dock" aria-label="Reader tools">
        <button
          className="circle-tool-btn"
          type="button"
          onClick={() =>
            setColorTheme(colorTheme === 'paper' ? 'stone' : colorTheme === 'stone' ? 'dark' : 'paper')
          }
          title="Theme"
          aria-label="Change reading theme"
        >
          <Palette size={17} />
        </button>

        <button
          className="circle-tool-btn"
          type="button"
          onClick={() => setFontSize(fontSize === 'regular' ? 'large' : 'regular')}
          title="Typography"
          aria-label="Change reading text size"
        >
          <Type size={17} />
        </button>

        <button
          className={`circle-tool-btn ${showingScrubLocations ? 'active' : ''}`}
          type="button"
          onClick={handleRevealToggle}
          title={
            protectedMode
              ? revealScrubbed
                ? 'Hide highlighted hidden fields'
                : 'Highlight hidden fields and identified entities'
              : 'Unlock with passkey to reveal original and hidden fields'
          }
          aria-label={
            protectedMode
              ? revealScrubbed
                ? 'Hide highlighted hidden fields'
                : 'Highlight hidden fields and identified entities'
              : 'Unlock with passkey to reveal original and hidden fields'
          }
          aria-pressed={showingScrubLocations}
        >
          {protectedMode ? <Eye size={17} /> : <KeyRound size={17} />}
        </button>
      </footer>
    </div>
  );
};
