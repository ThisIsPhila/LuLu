import { register } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

const stubLoader = `
const stubs = new Set([
  '@simplewebauthn/browser',
  'firebase/auth',
  './firebase',
  './request',
  './sessionRestorePolicy',
  '../../platform/nativeAuth',
  '../../platform/runtime',
]);

export async function resolve(specifier, context, nextResolve) {
  if (stubs.has(specifier)) {
    return { shortCircuit: true, url: 'data:text/javascript,export default {}; export const startRegistration = () => {}; export const startAuthentication = () => {}; export const browserSupportsWebAuthn = () => true; export const createUserWithEmailAndPassword = () => {}; export const EmailAuthProvider = {}; export const GoogleAuthProvider = class {}; export const linkWithCredential = () => {}; export const linkWithPopup = () => {}; export const sendEmailVerification = () => {}; export const sendPasswordResetEmail = () => {}; export const signInWithCustomToken = () => {}; export const signInWithPopup = () => {}; export const signInWithEmailAndPassword = () => {}; export const signOut = () => {}; export const auth = {}; export const authReady = Promise.resolve(); export const request = async () => ({}); export class BackendRequestError extends Error {}; export const hasActivePasskeyLinkAuthority = () => false; export const isRestorableWebSession = () => false; export const beginNativeAuthentication = async () => null; export const resumeNativeAuthentication = async () => null; export const restoreNativeSession = async () => null; export const isNativePlatform = () => false;' };
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(stubLoader)}`);

const { enrollPasskeyWithDeps } = await import('./passkeys.ts');
type EnrollPasskeyDeps = Parameters<typeof enrollPasskeyWithDeps>[1];

function createDeps(overrides: Partial<EnrollPasskeyDeps> = {}): EnrollPasskeyDeps {
  return {
    isNativePlatform: () => false,
    browserSupportsWebAuthn: () => true,
    waitForAuthReady: async () => undefined,
    getCurrentUser: () => ({ uid: 'user-1', getIdToken: async () => 'id-token-1' }),
    beginNativeAuthentication: async () => ({
      operation: 'register',
      session: { uid: 'user-1', expiresAt: Date.now() + 60_000, privateUntil: 0, authMethod: 'passkey' },
    }),
    request: async <T>(path: string) => {
      if (path === '/auth/register/options') {
        return { options: { challenge: 'ch-1' }, challengeId: 'cid-1' } as unknown as T;
      }
      return { uid: 'user-1' } as unknown as T;
    },
    startRegistration: async () => ({ id: 'cred-1' }) as unknown as Awaited<ReturnType<EnrollPasskeyDeps['startRegistration']>>,
    ...overrides,
  };
}

test('web passkey enrollment sends enroll=true with ID token and verifies matching uid', async () => {
  const calls: Array<{ path: string; data: unknown; token?: string }> = [];
  const deps = createDeps({
    request: async <T>(path: string, data: unknown = {}, tokenOverride?: string) => {
      calls.push({ path, data, token: tokenOverride });
      if (path === '/auth/register/options') {
        return { options: { challenge: 'web-challenge' }, challengeId: 'web-cid' } as unknown as T;
      }
      return { uid: 'user-1' } as unknown as T;
    },
  });

  await enrollPasskeyWithDeps('user-1', deps);

  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], { path: '/auth/register/options', data: { enroll: true }, token: 'id-token-1' });
  assert.equal(calls[1].path, '/auth/register/verify');
  assert.equal((calls[1].data as { challengeId: string }).challengeId, 'web-cid');
  assert.equal(calls[1].token, 'id-token-1');
});

test('web passkey enrollment rejects if browser lacks WebAuthn or account changes mid-ceremony', async () => {
  await assert.rejects(
    () => enrollPasskeyWithDeps('user-1', createDeps({ browserSupportsWebAuthn: () => false })),
    /Passkeys are not available in this browser/,
  );

  let currentUid = 'user-1';
  await assert.rejects(
    () => enrollPasskeyWithDeps('user-1', createDeps({
      getCurrentUser: () => ({ uid: currentUid, getIdToken: async () => 'id-token-1' }),
      startRegistration: async () => {
        currentUid = 'user-2';
        return { id: 'cred-1' } as unknown as Awaited<ReturnType<EnrollPasskeyDeps['startRegistration']>>;
      },
    })),
    /active account changed/,
  );
});

test('native passkey enrollment uses beginNativeAuthentication with enroll=true and user ID token', async () => {
  const nativeCalls: Array<{ operation: string; options?: { enroll?: boolean; tokenOverride?: string } }> = [];
  let webRequestCalled = false;

  const deps = createDeps({
    isNativePlatform: () => true,
    request: async () => {
      webRequestCalled = true;
      return {} as never;
    },
    beginNativeAuthentication: async (operation, options) => {
      nativeCalls.push({ operation, options });
      return {
        operation: 'register',
        session: { uid: 'user-1', expiresAt: Date.now() + 60_000, privateUntil: 0, authMethod: 'passkey' },
      };
    },
  });

  await enrollPasskeyWithDeps('user-1', deps);

  assert.equal(webRequestCalled, false);
  assert.deepEqual(nativeCalls, [{
    operation: 'register',
    options: { enroll: true, tokenOverride: 'id-token-1' },
  }]);
});

test('native passkey enrollment surfaces cancellation and uid mismatch errors', async () => {
  await assert.rejects(
    () => enrollPasskeyWithDeps('user-1', createDeps({
      isNativePlatform: () => true,
      beginNativeAuthentication: async () => null,
    })),
    (error: unknown) => error instanceof Error && error.name === 'NotAllowedError',
  );

  await assert.rejects(
    () => enrollPasskeyWithDeps('user-1', createDeps({
      isNativePlatform: () => true,
      beginNativeAuthentication: async () => ({
        operation: 'register',
        session: { uid: 'other-user', expiresAt: Date.now() + 60_000, privateUntil: 0, authMethod: 'passkey' },
      }),
    })),
    /could not be confirmed for this account/,
  );
});

test('passkey enrollment requires matching signed-in account', async () => {
  await assert.rejects(
    () => enrollPasskeyWithDeps('user-1', createDeps({ getCurrentUser: () => null })),
    /Sign in to this account/,
  );
});
