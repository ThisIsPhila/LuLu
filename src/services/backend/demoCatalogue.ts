import { doc, getDoc, onSnapshot, runTransaction, serverTimestamp, type DocumentSnapshot, type Firestore, type Unsubscribe } from 'firebase/firestore';
import type { Entry } from '../../domain/journal';
import { database } from './firebase.ts';
import { mapDemoRecord, type DemoRecord } from './demoCatalogueRecords.ts';

export const DEMO_CATALOGUE_ID = 'johannesburg-v1';

type DemoManifest = { version: number; label: string; entryIds: string[] };

type StarterMarker = { version: 1 | 2; entryIds: string[] };

const STARTER_MARKER_COLLECTION = 'starterCatalogues';
const STARTER_V1_ID = /^starter-johannesburg-v1-[a-z0-9-]{1,80}$/;

function starterEntryId(sourceId: string) {
  return `starter-${DEMO_CATALOGUE_ID}-${sourceId.slice('demo-'.length)}`;
}

function parseManifest(value: unknown): DemoManifest {
  if (!value || typeof value !== 'object') throw new Error('The sample catalogue manifest is invalid.');
  const manifest = value as Partial<DemoManifest>;
  if (manifest.version !== 2 || typeof manifest.label !== 'string' || manifest.label.length < 1 || manifest.label.length > 80 || !Array.isArray(manifest.entryIds) ||
      manifest.entryIds.length > 20 || manifest.entryIds.some(id => typeof id !== 'string' || !/^demo-[a-z0-9-]{1,80}$/.test(id)) ||
      new Set(manifest.entryIds).size !== manifest.entryIds.length) {
    throw new Error('The sample catalogue manifest is invalid.');
  }
  return manifest as DemoManifest;
}

/** Reads the per-account marker. Returns null when the account has never been seeded. */
function parseMarker(snapshot: DocumentSnapshot): StarterMarker | null {
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Record<string, unknown>;
  const ids = data.entryIds;
  if (data.catalogueId !== DEMO_CATALOGUE_ID || (data.version !== 1 && data.version !== 2) || !Array.isArray(ids) || ids.length > 20 ||
      ids.some(id => typeof id !== 'string' || !STARTER_V1_ID.test(id)) || new Set(ids).size !== ids.length) {
    throw new Error('The starter-entry migration marker is invalid.');
  }
  return { version: data.version, entryIds: ids as string[] };
}

/** Subscribe to the shared fictional catalogue. It is separate from users/{uid}/entries. */
export function watchDemoEntries(receive: (entries: Entry[]) => void, fail: (error: Error) => void): Unsubscribe {
  let closed = false;
  let generation = 0;
  const manifest = doc(database, 'demoCatalogues', DEMO_CATALOGUE_ID);
  const stop = onSnapshot(manifest, snapshot => {
    const currentGeneration = ++generation;
    try {
      if (!snapshot.exists()) throw new Error('The sample catalogue is not available yet.');
      const parsed = parseManifest(snapshot.data());
      void Promise.all(parsed.entryIds.map(async id => {
        const record = await getDoc(doc(database, 'demoCatalogues', DEMO_CATALOGUE_ID, 'entries', id));
        if (!record.exists()) throw new Error('A sample entry listed in the catalogue is missing.');
        return mapDemoRecord(record.id, record.data() as DemoRecord);
      })).then(entries => {
        if (!closed && currentGeneration === generation) receive(entries);
      }).catch(error => {
        if (!closed && currentGeneration === generation) fail(error instanceof Error ? error : new Error('The sample catalogue could not be read.'));
      });
    } catch (error) {
      fail(error instanceof Error ? error : new Error('The sample catalogue could not be read.'));
    }
  }, fail);
  return () => { closed = true; generation += 1; stop(); };
}

// Entry IDs written by the earlier v1 catalogue. They are removed when present.
const OLD_V1_ENTRY_IDS = [
  'starter-johannesburg-v1-quiet-start',
  'starter-johannesburg-v1-small-win',
  'starter-johannesburg-v1-saturday-market',
  'starter-johannesburg-v1-room-to-think',
  'starter-johannesburg-v1-end-of-week',
  'starter-johannesburg-v1-juniper-01',
  'starter-johannesburg-v1-juniper-02',
  'starter-johannesburg-v1-juniper-03',
  'starter-johannesburg-v1-lantern-01',
  'starter-johannesburg-v1-lantern-02',
  'starter-johannesburg-v1-river-01',
  'starter-johannesburg-v1-river-02',
  'starter-johannesburg-v1-river-03',
];

/**
 * Copy the shared fictional catalogue into an account's ordinary journal.
 *
 * One transaction, reads before writes:
 * - deletes v1 starter entries that exist (OLD_V1_ENTRY_IDS and any ids listed by a v1 marker);
 * - creates v2 starter entries that are in the manifest, do not exist, and were never recorded
 *   in a v2 marker, so a starter the user deleted is not restored;
 * - writes the v2 marker, or upgrades the v1 marker in place.
 * Entries that are not starters are never read for writes or modified.
 * Returns the number of starter entries created.
 */
export async function ensureStarterEntries(uid: string, firestore: Firestore = database): Promise<number> {
  if (typeof uid !== 'string' || !uid.trim() || uid.length > 128 || uid.includes('/')) {
    throw new Error('A valid account is required to load starter entries.');
  }

  const markerRef = doc(firestore, 'users', uid, STARTER_MARKER_COLLECTION, DEMO_CATALOGUE_ID);
  const manifestRef = doc(firestore, 'demoCatalogues', DEMO_CATALOGUE_ID);
  const entryRef = (id: string) => doc(firestore, 'users', uid, 'entries', id);

  return runTransaction(firestore, async transaction => {
    const markerSnapshot = await transaction.get(markerRef);
    const manifestSnapshot = await transaction.get(manifestRef);
    if (!manifestSnapshot.exists()) throw new Error('The starter catalogue is not available yet.');
    const manifest = parseManifest(manifestSnapshot.data());
    const marker = parseMarker(markerSnapshot);

    const oldCandidates = [...new Set([...OLD_V1_ENTRY_IDS, ...(marker?.version === 1 ? marker.entryIds : [])])];
    const oldSnapshots = await Promise.all(oldCandidates.map(id => transaction.get(entryRef(id))));
    const oldIdsToDelete = oldCandidates.filter((_, index) => oldSnapshots[index].exists());

    const sourceSnapshots = await Promise.all(manifest.entryIds.map(id =>
      transaction.get(doc(firestore, 'demoCatalogues', DEMO_CATALOGUE_ID, 'entries', id))));
    const targetIds = manifest.entryIds.map(starterEntryId);
    const targetSnapshots = await Promise.all(targetIds.map(id => transaction.get(entryRef(id))));

    const recorded = new Set(marker?.version === 2 ? marker.entryIds : []);
    const toCreate = manifest.entryIds.flatMap((sourceId, index) => {
      if (targetSnapshots[index].exists() || recorded.has(targetIds[index])) return [];
      const snapshot = sourceSnapshots[index];
      if (!snapshot.exists()) throw new Error('A starter entry listed in the catalogue is missing.');
      const mapped = mapDemoRecord(snapshot.id, snapshot.data() as DemoRecord);
      return [{ ref: entryRef(targetIds[index]), mapped }];
    });

    const markerIsCurrent = marker?.version === 2 && marker.entryIds.length === targetIds.length &&
      targetIds.every(id => marker.entryIds.includes(id));
    if (!oldIdsToDelete.length && !toCreate.length && markerIsCurrent) return 0;

    // All writes come after all reads.
    for (const id of oldIdsToDelete) transaction.delete(entryRef(id));
    for (const { ref, mapped } of toCreate) {
      transaction.set(ref, {
        ownerId: uid,
        title: mapped.title,
        body: mapped.body,
        kind: mapped.kind,
        protected: false,
        perspective: mapped.perspective ?? 'first',
        ...(mapped.curatedDeck ? { curatedDeck: mapped.curatedDeck } : {}),
        ...(mapped.entitiesRecognized?.length ? { entitiesRecognized: mapped.entitiesRecognized } : {}),
        ...(mapped.demoGuide ? { demoGuide: mapped.demoGuide } : {}),
        tags: mapped.tags,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    transaction.set(markerRef, {
      catalogueId: DEMO_CATALOGUE_ID,
      version: 2,
      entryIds: targetIds,
      completedAt: serverTimestamp(),
    });
    return toCreate.length;
  });
}
