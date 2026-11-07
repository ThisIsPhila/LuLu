import { addDoc, collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, writeBatch, type Firestore, type Unsubscribe } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { database } from './firebase.ts';

/**
 * Persisted failure reports for the project admin. A report is written by the account that failed and
 * read only by the admin (see firestore.rules, adminErrorLog). Logging never throws; a failed write is
 * reported to the console only.
 */
export const ADMIN_ERROR_LOG_COLLECTION = 'adminErrorLog';
export type AdminErrorStage = 'starter-entries';

export type AdminErrorReport = {
  id: string;
  uid: string;
  stage: string;
  message: string;
  code: string;
  stack: string;
  appVersion: string;
  platform: string;
  createdAt: Date | null;
  read: boolean;
  dismissed: boolean;
};

const MAX_MESSAGE = 500;
const MAX_CODE = 100;
const MAX_STACK = 2000;
const MAX_FIELD = 40;
const LIST_LIMIT = 50;

function appVersion() {
  return typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown';
}

function clip(value: string, max: number) {
  return value.length > max ? value.slice(0, max) : value;
}

function describeError(error: unknown) {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return { message: error.message, code: typeof code === 'string' ? code : error.name, stack: error.stack ?? '' };
  }
  return { message: String(error), code: 'unknown', stack: '' };
}

/** Records a failure for the admin. Resolves whether or not the write succeeds; it never throws. */
export async function logAdminError(uid: string, stage: AdminErrorStage, error: unknown, firestore: Firestore = database): Promise<void> {
  try {
    const { message, code, stack } = describeError(error);
    await addDoc(collection(firestore, ADMIN_ERROR_LOG_COLLECTION), {
      uid,
      stage,
      message: clip(message, MAX_MESSAGE),
      code: clip(code, MAX_CODE),
      stack: clip(stack, MAX_STACK),
      appVersion: clip(appVersion(), MAX_FIELD),
      platform: clip(Capacitor.getPlatform(), MAX_FIELD),
      createdAt: serverTimestamp(),
      read: false,
      dismissed: false,
    });
  } catch (loggingError) {
    console.error('The admin error report could not be saved.', loggingError);
  }
}

/** Live list of undismissed reports, newest first. Only the admin account can subscribe. */
export function watchAdminErrors(receive: (reports: AdminErrorReport[]) => void, fail: (error: Error) => void, firestore: Firestore = database): Unsubscribe {
  const reports = query(collection(firestore, ADMIN_ERROR_LOG_COLLECTION), orderBy('createdAt', 'desc'), limit(LIST_LIMIT));
  return onSnapshot(reports, snapshot => {
    receive(snapshot.docs.map(item => {
      const data = item.data();
      const createdAt = (data.createdAt as { toDate?: () => Date } | null | undefined)?.toDate?.() ?? null;
      return {
        id: item.id,
        uid: String(data.uid ?? ''),
        stage: String(data.stage ?? ''),
        message: String(data.message ?? ''),
        code: String(data.code ?? ''),
        stack: String(data.stack ?? ''),
        appVersion: String(data.appVersion ?? ''),
        platform: String(data.platform ?? ''),
        createdAt,
        read: data.read === true,
        dismissed: data.dismissed === true,
      };
    }).filter(report => !report.dismissed));
  }, fail);
}

/** Marks the given reports as read and dismissed. Admin only; the rules allow no other field changes. */
export async function dismissAdminErrors(ids: string[], firestore: Firestore = database): Promise<void> {
  if (ids.length === 1) {
    await updateDoc(doc(firestore, ADMIN_ERROR_LOG_COLLECTION, ids[0]), { read: true, dismissed: true });
    return;
  }
  const batch = writeBatch(firestore);
  for (const id of ids) batch.update(doc(firestore, ADMIN_ERROR_LOG_COLLECTION, id), { read: true, dismissed: true });
  await batch.commit();
}

/** Marks reports as read without dismissing them, so the unread count clears when the admin opens the list. */
export async function markAdminErrorsRead(ids: string[], firestore: Firestore = database): Promise<void> {
  if (!ids.length) return;
  const batch = writeBatch(firestore);
  for (const id of ids) batch.update(doc(firestore, ADMIN_ERROR_LOG_COLLECTION, id), { read: true });
  await batch.commit();
}
