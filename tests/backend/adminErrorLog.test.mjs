import {readFileSync} from 'node:fs';
import {before,after,beforeEach,test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,collection,query,limit,serverTimestamp,Timestamp} from 'firebase/firestore';
import {logAdminError,dismissAdminErrors,markAdminErrorsRead} from '../../src/services/backend/adminErrorLog.ts';

let env;
const [emulatorHost,emulatorPort]=(process.env.FIRESTORE_EMULATOR_HOST||'127.0.0.1:8085').split(':');
const session=(uid)=>({uid,expiresAt:Date.now()+3600000,privateUntil:0});
const db=(uid,sid)=>env.authenticatedContext(uid,{luluSession:true,sid}).firestore();
const report=(uid,overrides={})=>({
  uid,stage:'starter-entries',message:'Missing or insufficient permissions.',code:'permission-denied',stack:'Error: test',
  appVersion:'0.1.0',platform:'web',createdAt:serverTimestamp(),read:false,dismissed:false,...overrides,
});

before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-lulu-admin-log',firestore:{host:emulatorHost,port:Number(emulatorPort),rules:readFileSync('firestore.rules','utf8')}});
});
after(async()=>env?.cleanup());
beforeEach(async()=>{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx=>{
    const admin=ctx.firestore();
    await setDoc(doc(admin,'_sessions/alice-session'),session('alice'));
    await setDoc(doc(admin,'_sessions/bob-session'),session('bob'));
    await setDoc(doc(admin,'_adminAccounts/bob'),{createdAt:Timestamp.fromMillis(1)});
  });
});

test('a signed-in account can record a failure for its own uid',async()=>{
  const firestore=db('alice','alice-session');
  await logAdminError('alice','starter-entries',new Error('Missing or insufficient permissions.'),firestore);
  const saved=await getDocs(query(collection(db('bob','bob-session'),'adminErrorLog'),limit(50)));
  assert.equal(saved.size,1);
  const [item]=saved.docs;
  assert.equal(item.data().uid,'alice');
  assert.equal(item.data().stage,'starter-entries');
  assert.equal(item.data().read,false);
  assert.equal(item.data().dismissed,false);
});

test('a report cannot name another account, be oversized, or change fields',async()=>{
  const alice=db('alice','alice-session');
  await assertFails(setDoc(doc(alice,'adminErrorLog/foreign'),report('bob')));
  await assertFails(setDoc(doc(alice,'adminErrorLog/long-stack'),report('alice',{stack:'x'.repeat(2001)})));
  await assertFails(setDoc(doc(alice,'adminErrorLog/long-message'),report('alice',{message:'x'.repeat(501)})));
  await assertFails(setDoc(doc(alice,'adminErrorLog/extra'),report('alice',{body:'user text'})));
  await assertFails(setDoc(doc(alice,'adminErrorLog/pre-read'),report('alice',{read:true})));
  await assertFails(setDoc(doc(alice,'adminErrorLog/bad-stage'),report('alice',{stage:'journal-save'})));
  await assertSucceeds(setDoc(doc(alice,'adminErrorLog/ok-stack'),report('alice',{stack:'x'.repeat(2000)})));
});

test('only the admin account can read, list, dismiss or delete reports',async()=>{
  const admin=env.unauthenticatedContext().firestore();
  await env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),'adminErrorLog/one'),report('alice')));

  await assertFails(getDoc(doc(db('alice','alice-session'),'adminErrorLog/one')));
  await assertFails(getDocs(query(collection(db('alice','alice-session'),'adminErrorLog'),limit(50))));
  await assertFails(updateDoc(doc(db('alice','alice-session'),'adminErrorLog/one'),{read:true}));
  await assertFails(deleteDoc(doc(db('alice','alice-session'),'adminErrorLog/one')));
  await assertFails(getDoc(doc(admin,'adminErrorLog/one')));
  await assertFails(setDoc(doc(admin,'adminErrorLog/anonymous'),report('alice')));

  const bob=db('bob','bob-session');
  await assertSucceeds(getDoc(doc(bob,'adminErrorLog/one')));
  await assertSucceeds(getDocs(query(collection(bob,'adminErrorLog'),limit(50))));
  await assertFails(getDocs(query(collection(bob,'adminErrorLog'))));
});

test('the admin can dismiss and clear reports but may change only read and dismissed',async()=>{
  await env.withSecurityRulesDisabled(async ctx=>{
    const admin=ctx.firestore();
    await setDoc(doc(admin,'adminErrorLog/one'),report('alice'));
    await setDoc(doc(admin,'adminErrorLog/two'),report('alice'));
  });
  const bob=db('bob','bob-session');
  await assertFails(updateDoc(doc(bob,'adminErrorLog/one'),{message:'changed'}));
  await assertFails(updateDoc(doc(bob,'adminErrorLog/one'),{read:'yes'}));
  await assertSucceeds(updateDoc(doc(bob,'adminErrorLog/one'),{read:true}));

  await dismissAdminErrors(['one'],bob);
  assert.equal((await getDoc(doc(bob,'adminErrorLog/one'))).data().dismissed,true);
  await dismissAdminErrors(['one','two'],bob);
  assert.equal((await getDoc(doc(bob,'adminErrorLog/two'))).data().dismissed,true);
  await markAdminErrorsRead([],bob);
  await assertSucceeds(deleteDoc(doc(bob,'adminErrorLog/two')));
});

test('a failed report write is reported to the console and never thrown',async()=>{
  const errors=mock.method(console,'error',()=>{});
  try {
    const anonymous=env.unauthenticatedContext().firestore();
    await assert.doesNotReject(logAdminError('alice','starter-entries',new Error('Original failure'),anonymous));
    assert.equal(errors.mock.callCount(),1);
  } finally {
    errors.mock.restore();
  }
});
