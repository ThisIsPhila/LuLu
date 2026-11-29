import type { Entry } from '../../domain/journal.ts';
import { normalizeStoryCollection } from '../../domain/storyCollections.ts';

export type DemoRecord = {
  title?: unknown;
  body?: unknown;
  kind?: unknown;
  protected?: unknown;
  perspective?: unknown;
  tags?: unknown;
  curatedDeck?: unknown;
  entitiesRecognized?: unknown;
  demoGuide?: unknown;
  createdAt?: { toDate?: () => Date };
};

// The middle week of the checked-in fictional timeline begins on this Sunday.
const DEMO_TIMELINE_ANCHOR = Date.UTC(2026, 9, 18);
const DAY_MS = 86_400_000;

export function relativeDemoDate(date: Date, today = new Date()): Date {
  const target = new Date(today);
  const sourceDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  target.setDate(today.getDate() - today.getDay() + (sourceDay - DEMO_TIMELINE_ANCHOR) / DAY_MS);
  target.setHours(date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds());
  return target;
}

function validAliases(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 50 || value.some(item => typeof item !== 'string' || !item.trim() || item.length > 200)) return [];
  return value.map(item => (item as string).trim());
}

export function mapDemoRecord(id: string, record: DemoRecord, presentationDate = new Date()): Entry {
  if (typeof record.title !== 'string' || typeof record.body !== 'string' ||
      !['Journal', 'Story'].includes(String(record.kind)) || record.protected !== false) {
    throw new Error('A sample entry is unavailable because its catalogue record is invalid.');
  }
  const sourceDate = record.createdAt?.toDate?.();
  if (!(sourceDate instanceof Date) || Number.isNaN(sourceDate.getTime())) {
    throw new Error('A sample entry is unavailable because its date is invalid.');
  }
  const date = relativeDemoDate(sourceDate, presentationDate);
  const today = presentationDate.toDateString();
  const yesterdayDate = new Date(presentationDate);
  yesterdayDate.setDate(presentationDate.getDate() - 1);
  const yesterday = yesterdayDate.toDateString();
  const groupDate = date.toDateString() === today ? 'Today' : date.toDateString() === yesterday ? 'Yesterday' : 'Earlier';
  const tags = Array.isArray(record.tags) && record.tags.every(tag => typeof tag === 'string') ? record.tags : [];
  const curatedDeck = normalizeStoryCollection(record.curatedDeck);
  if (curatedDeck && (record.kind !== 'Story' || record.protected !== false)) {
    throw new Error('A sample Story collection is unavailable because its catalogue record is invalid.');
  }
  return {
    id,
    title: record.title,
    body: record.body,
    kind: record.kind as Entry['kind'],
    date: date.toISOString(),
    timeStr: date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    wordsCount: record.body.trim().split(/\s+/).filter(Boolean).length,
    groupDate,
    tags,
    favorite: false,
    protected: false,
    perspective: record.perspective === 'third' ? 'third' : 'first',
    ...(curatedDeck ? { curatedDeck } : {}),
    ...(validAliases(record.entitiesRecognized).length ? { entitiesRecognized: validAliases(record.entitiesRecognized) } : {}),
    ...(typeof record.demoGuide === 'string' && record.demoGuide.trim() && record.demoGuide.length <= 1000 ? { demoGuide: record.demoGuide.trim() } : {}),
  };
}
