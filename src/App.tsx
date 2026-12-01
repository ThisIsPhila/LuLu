import { Capacitor } from '@capacitor/core';
import { prepareRefreshFeedback, playRefreshFeedback } from './services/refreshFeedback';
import { useNativePullToRefresh } from './hooks/useNativePullToRefresh';
import React, { useState, useEffect, useRef, useMemo, useLayoutEffect, useCallback, Suspense } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, CircleAlert, Pencil, X } from 'lucide-react';
import type { Entry } from './domain/journal';
import type { LibraryItem, LibraryItemDraft, LibraryItemKind } from './domain/libraryItems';
import { filterOrdinaryEntries } from './domain/ordinaryBrowse';
import { isPrivateSurface } from './domain/privacy/privateSurface';
import { AuthBoundary } from './components/auth/AuthBoundary';
import { watchEntries, saveEntry, readOriginal, updateEntry, deleteEntry } from './services/backend/journal';
import { watchLibraryItems, createLibraryItem, updateLibraryItem, deleteLibraryItem } from './services/backend/libraryItems';
import { retainFirstOnboardingEntry } from './services/backend/onboardingEntry';
import { isDemoEntry } from './domain/journal';
import { ensureStarterEntries } from './services/backend/demoCatalogue';
import { logAdminError } from './services/backend/adminErrorLog';
import { unlockPrivate, lockPrivate, logout, type AppSession } from './services/backend/passkeys';
import type { Entity } from './domain/transform';
import { LocalRepresentationVault } from './services/vault/localRepresentationVault';
import { JournalHome } from './components/JournalHome';
import { TransformProtectView } from './components/TransformProtectView';
import { ProtectedWritingView } from './components/ProtectedWritingView';
import { EntityInspectorView } from './components/EntityInspectorView';
import { ReaderView } from './components/ReaderView';
import { StoryLeavesView } from './components/StoryLeavesView';
import { LibraryView } from './components/LibraryView';
import { PrivateSanctuaryView } from './components/PrivateSanctuaryView';
import { OrdinaryNavigationHeader, type HeaderNavigationRequest, type HeaderNavigationView, type NotebookPaperStyle } from './components/OrdinaryNavigationHeader';
import { ProtectedGateModal } from './components/ProtectedGateModal';
import { LocalPrivateJournal } from './components/LocalPrivateJournal';
import { LocalVault } from './services/vault/localVault';
import type { LocalVaultSession } from './services/vault/localVault';
import { LocalMediaVault } from './services/vault/localMediaVault';
import { onAndroidBack, onAppActiveChange, exitNativeApp } from './platform/appLifecycle';
import { isLocalDevelopment, projectStarterDate } from './services/localDevelopment';
import { deleteOrdinaryMedia } from './services/ordinaryMedia';
import {
  getSystemTheme,
  NOTEBOOK_THEMES,
  readAppPreferences,
  readNotebookTheme,
  resolveAppTheme,
  syncThemeChrome,
  writeAppPreferences,
  writeNotebookTheme,
  type AppPreferences,
  type AppTheme,
  type NotebookTheme,
  type ThemePreference,
} from './services/appPreferences';
import { NOTEBOOK_WEEKS, resolveCurrentWeekId } from './data/notebookWeeks';
import { createDefaultWeeklySpread, loadWeeklySpreads, saveWeeklySpreads } from './services/notebookSpreads';
import type { WeeklyNotebookSpread } from './types/notebookCanvas';
import { DailyPlannerSpread, readTodayPlannerFocus } from './components/notebook/DailyPlannerSpread';
import type { DailyDockAction } from './components/LuDock';
import { NotebookDashboardView } from './components/notebook/NotebookDashboardView';
import { readAccountTheme, readCachedAccountTheme, writeAccountTheme } from './services/backend/appThemePreference';
import { readDisplayName, writeDisplayName } from './services/displayName';
import { readProfilePhoto, writeProfilePhoto } from './services/profilePhoto';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './services/backend/firebase';
import { request } from './services/backend/request';
import { pendingJudgeInvitation, reusableJudgeInvitation, clearJudgeInvitation } from './services/judgeInvite';
import { useEdgeSwipeNavigation } from './hooks/useEdgeSwipeNavigation';
import { usePullToRefresh } from './hooks/usePullToRefresh';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { OwnerAiAccessSettings } from './components/OwnerAiAccessSettings';
import { PrivacyModelSettings } from './components/PrivacyModelSettings';
import { CloudPrivacyDemo } from './components/CloudPrivacyDemo';
import { SupportDirectory } from './components/SupportDirectory';
import { SupportHubView } from './components/SupportHubView';
import { LuLuGuide, type LuLuDestination } from './components/LuLuGuide';
import { PrivateQuickCapture } from './components/PrivateQuickCapture';
import type { LuQuickAction } from './components/LuOrb';
import './privacy-demo.css';

const PrivacyModelDemo = React.lazy(() => import('./components/PrivacyModelDemo').then(module => ({ default: module.PrivacyModelDemo })));

type AppView = 'home' | 'leaves' | 'stories' | 'library' | 'canvas' | 'dashboard' | 'compose' | 'enclave-writing' | 'vault' | 'inspector' | 'reader' | 'local-private' | 'settings' | 'ai-access' | 'model-settings' | 'privacy-demo' | 'cloud-privacy-demo' | 'support';

export default function App() {
  return <AuthBoundary>{(session,onSignedOut)=><JournalApp key={session.uid} session={session} onSignedOut={onSignedOut}/>}</AuthBoundary>;
}
function JournalApp({session,onSignedOut}:{session:AppSession;onSignedOut:()=>void}) {
  const development = isLocalDevelopment(session.uid);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [libraryLaunch, setLibraryLaunch] = useState<{ section: 'notes' | 'tasks'; kind: LibraryItemKind } | null>(null);
  const [libraryItemsState, setLibraryItemsState] = useState<{ status: 'loading' | 'ready' | 'error'; message?: string }>({ status: 'loading' });
  const [libraryItemsAttempt, setLibraryItemsAttempt] = useState(0);
  const [preferences, setPreferences] = useState<AppPreferences>(readAppPreferences);
  const [systemTheme, setSystemTheme] = useState<AppTheme>(getSystemTheme);
  const [accountTheme, setAccountTheme] = useState<ThemePreference | null>(() => readCachedAccountTheme(session.uid));
  const [appearanceStatus, setAppearanceStatus] = useState('');
  const effectiveTheme = resolveAppTheme(preferences, accountTheme, systemTheme);
  const [displayName, setDisplayName] = useState(() => auth.currentUser?.uid === session.uid ? auth.currentUser.displayName || '' : '');
  const [googlePhoto, setGooglePhoto] = useState('');
  const [customPhoto, setCustomPhoto] = useState('');
  const photoUrl = customPhoto || googlePhoto;
  const displayNameEdited = useRef(false);
  const [personalState, setPersonalState] = useState<{ status: 'loading' | 'ready' | 'error'; message?: string }>({ status: 'loading' });
  const [starterState, setStarterState] = useState<{ status: 'loading' | 'ready' | 'error'; message?: string }>({ status: 'loading' });
  const [starterAttempt, setStarterAttempt] = useState(0);
  const [onboardingImportState, setOnboardingImportState] = useState<{ status: 'loading' | 'ready' | 'error'; message?: string }>({ status: 'loading' });
  const [onboardingImportAttempt, setOnboardingImportAttempt] = useState(0);
  const [watchAttempt, setWatchAttempt] = useState(0);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [composingKind, setComposingKind] = useState<Entry['kind']>('Journal');
  const [luluDraft, setLuLuDraft] = useState<{ text: string; title: string; nonce: string } | null>(null);
  const [luChatRequest, setLuChatRequest] = useState<{ id: number; message: string } | { id: number; live: true } | null>(null);
  const [quickCapture, setQuickCapture] = useState<Exclude<LuQuickAction, 'private-content'> | null>(null);
  const signingOut = useRef(false);
  const [entities, setEntities] = useState<Entity[]>([]);
  const demoEntriesEnabled = preferences.demoEntriesEnabled !== false;
  const ordinaryEntries = filterOrdinaryEntries(demoEntriesEnabled ? entries.map(entry => projectStarterDate(entry, new Date())) : entries.filter(entry => !isDemoEntry(entry)));

  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const [currentView, setCurrentViewState] = useState<AppView>(preferences.startView ?? 'home');
  const isOrdinaryNavigationView = currentView === 'home' || currentView === 'leaves' || currentView === 'stories' || currentView === 'library' || currentView === 'canvas' || currentView === 'dashboard';
  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;
  const navigationHistory = useRef<AppView[]>([]);
  const setCurrentView = useCallback<React.Dispatch<React.SetStateAction<AppView>>>((next) => {
    const current = currentViewRef.current;
    const target = typeof next === 'function' ? next(current) : next;
    if (target === current) return;
    const privateRoute = (view: AppView) => view === 'vault' || view === 'inspector' || view === 'local-private' || view === 'enclave-writing';
    if (privateRoute(current) || privateRoute(target)) navigationHistory.current = [];
    else if (navigationHistory.current[navigationHistory.current.length - 1] === target) navigationHistory.current.pop();
    else navigationHistory.current = [...navigationHistory.current, current].slice(-40);
    currentViewRef.current = target;
    setCurrentViewState(target);
  }, []);
  const composerHeaderRequest = useRef<((request: HeaderNavigationRequest) => void) | null>(null);
  const registerComposerHeaderRequest = useCallback((handler: ((request: HeaderNavigationRequest) => void) | null) => {
    composerHeaderRequest.current = handler;
  }, []);
  const settingsReturnView = useRef<AppView>('home');
  const openSettings = () => { if (currentViewRef.current !== 'settings') settingsReturnView.current = currentViewRef.current; setCurrentView('settings'); };
  useEdgeSwipeNavigation(currentView, setCurrentView);

  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('All');
  const [paperStyle, setPaperStyle] = useState<NotebookPaperStyle>(() => {
    try {
      const saved = localStorage.getItem('lulu.notebook.paperStyle');
      if (saved === 'BLANK' || saved === 'DOT' || saved === 'GRID') return saved;
    } catch { /* ignore */ }
    return 'DOT';
  });
  const [notebookTheme, setNotebookTheme] = useState<NotebookTheme>(readNotebookTheme);
  useEffect(() => {
    try { localStorage.setItem('lulu.notebook.paperStyle', paperStyle); } catch { /* ignore */ }
  }, [paperStyle]);
  useLayoutEffect(() => {
    writeNotebookTheme(notebookTheme);
    document.documentElement.dataset.notebookTheme = notebookTheme;
  }, [notebookTheme]);

  const VISIBLE_WEEK_TABS = 14;
  const maxWeekOffset = Math.max(0, NOTEBOOK_WEEKS.length - VISIBLE_WEEK_TABS);
  const [activeWeekId, setActiveWeekId] = useState<string>(resolveCurrentWeekId);
  const [weekFilterActive, setWeekFilterActive] = useState<boolean>(false);
  const [railOffset, setRailOffset] = useState<number>(() => {
    const idx = NOTEBOOK_WEEKS.findIndex(w => w.id === resolveCurrentWeekId());
    if (idx < 0) return maxWeekOffset;
    return Math.min(maxWeekOffset, Math.max(0, idx - Math.floor(VISIBLE_WEEK_TABS / 2)));
  });
  const [weeklySpreads, setWeeklySpreads] = useState<Record<string, WeeklyNotebookSpread>>(loadWeeklySpreads);
  useEffect(() => {
    saveWeeklySpreads(weeklySpreads);
  }, [weeklySpreads]);

  const activeWeekMeta = useMemo(
    () => NOTEBOOK_WEEKS.find(w => w.id === activeWeekId) ?? NOTEBOOK_WEEKS[NOTEBOOK_WEEKS.length - 1],
    [activeWeekId],
  );
  const activeWeeklySpread = useMemo(
    () => weeklySpreads[activeWeekMeta.id] ?? createDefaultWeeklySpread(activeWeekMeta),
    [weeklySpreads, activeWeekMeta],
  );
  const visibleWeekTabs = useMemo(
    () => NOTEBOOK_WEEKS.slice(railOffset, railOffset + VISIBLE_WEEK_TABS),
    [railOffset],
  );
  const updateActiveWeeklySpread = useCallback(
    (updater: (prev: WeeklyNotebookSpread) => WeeklyNotebookSpread) => {
      setWeeklySpreads(prev => {
        const existing = prev[activeWeekMeta.id] ?? createDefaultWeeklySpread(activeWeekMeta);
        return { ...prev, [activeWeekMeta.id]: updater(existing) };
      });
    },
    [activeWeekMeta],
  );
  const handleSelectWeekTab = (weekId: string) => {
    setActiveWeekId(weekId);
    const idx = NOTEBOOK_WEEKS.findIndex(w => w.id === weekId);
    if (idx >= 0) {
      setRailOffset(prev => {
        if (idx < prev) return idx;
        if (idx >= prev + VISIBLE_WEEK_TABS) return Math.min(maxWeekOffset, idx - VISIBLE_WEEK_TABS + 1);
        return prev;
      });
    }
  };
  const handleWeekRailWheel = (event: React.WheelEvent<HTMLElement>) => {
    event.preventDefault();
    const step = event.deltaY > 0 ? 1 : -1;
    setRailOffset(prev => Math.min(maxWeekOffset, Math.max(0, prev + step)));
  };
  const [readerStorySequence, setReaderStorySequence] = useState<Entry[]>([]);
  const readerReturnView = useRef<'home' | 'leaves' | 'stories' | 'library'>('home');
  const editorReturnView = useRef<'home' | 'leaves' | 'stories' | 'library' | 'reader' | 'local-private'>('home');

  // Protected Mode & Modals
  const [protectedMode, setProtectedMode] = useState<boolean>(false);
  const refreshOrdinary = async () => { setWatchAttempt(value => value + 1); setLibraryItemsAttempt(value => value + 1); };
  const nativePull = useNativePullToRefresh(isOrdinaryNavigationView && !protectedMode, refreshOrdinary);
  const pullRefresh = usePullToRefresh({ enabled: isOrdinaryNavigationView && !protectedMode && !(Capacitor.getPlatform() === 'ios' && Capacitor.isPluginAvailable('NativeRefresh')), onRefreshStart: prepareRefreshFeedback, onThresholdReached: () => { navigator.vibrate?.(20); }, onRefresh: async () => { await refreshOrdinary(); await playRefreshFeedback(); } });
  const [representationsLoading, setRepresentationsLoading] = useState(false);
  const [representationsError, setRepresentationsError] = useState('');
  const [inspectorText, setInspectorText] = useState('');
  const inspectorReturnView = useRef<'home'|'leaves'|'stories'|'library'|'compose'|'enclave-writing'|'vault'|'local-private'|'reader'>('home');
  const localRepresentations = useRef<LocalRepresentationVault | null>(null);
  const representationVersion = useRef(0);
  const representationLoadRequest = useRef(0);
  const composeRouteSignature = useMemo(
    () => JSON.stringify([currentView, editingEntry?.id ?? null, composingKind, protectedMode]),
    [currentView, editingEntry?.id, composingKind, protectedMode],
  );
  const composeRouteRef = useRef({ signature: composeRouteSignature, generation: 0 });
  useLayoutEffect(() => {
    if (composeRouteRef.current.signature !== composeRouteSignature) {
      composeRouteRef.current = { signature: composeRouteSignature, generation: composeRouteRef.current.generation + 1 };
    }
  }, [composeRouteSignature]);
  const currentComposeRouteToken = () => `${composeRouteRef.current.generation}:${composeRouteRef.current.signature}`;
  const accountSessionActive = () => !signingOut.current && Date.now() < session.expiresAt;
  const isVerifiedOwner = auth.currentUser?.email?.trim().toLowerCase() === 'pmteshani@gmail.com' && auth.currentUser?.emailVerified === true;
  const [isProtectedGateOpen, setIsProtectedGateOpen] = useState<boolean>(false);
  const [notice, setNotice] = useState<string>('');
  const [judgeAccess, setJudgeAccess] = useState(false);
  const [judgeVoiceSeconds, setJudgeVoiceSeconds] = useState<number|null>(null);
  const [judgeVoiceDailyLimit, setJudgeVoiceDailyLimit] = useState<number|null>(null);
  const [judgeDecisionsPerDay, setJudgeDecisionsPerDay] = useState<number|null>(null);
  const [judgeLuMessagesPerDay, setJudgeLuMessagesPerDay] = useState<number|null>(null);
  const [judgeDecisionsUsedToday, setJudgeDecisionsUsedToday] = useState<number|null>(null);
  const [judgeLuMessagesUsedToday, setJudgeLuMessagesUsedToday] = useState<number|null>(null);
  const [judgeVoiceRefillAt, setJudgeVoiceRefillAt] = useState<number|null>(null);
  const [judgeInviteAttempt, setJudgeInviteAttempt] = useState(0);
  const [showJudgeInvite, setShowJudgeInvite] = useState(() => Boolean(pendingJudgeInvitation()));
  const [judgeInviteAccepted, setJudgeInviteAccepted] = useState(false);
  useEffect(() => {
    if (development) return;
    let active = true;
    const invitation = judgeInviteAccepted ? reusableJudgeInvitation() || pendingJudgeInvitation() : '';
    const action = invitation ? request<{judgeAccess:boolean;voiceRefilled?:boolean;voiceSecondsRemaining?:number;voiceDailyLimit?:number;decisionsPerDay?:number|null;luMessagesPerDay?:number|null;decisionsUsedToday?:number;luMessagesUsedToday?:number;refillAvailableAt?:number|null}>('/judge/redeem', {invitation}) : request<{judgeAccess:boolean;voiceRefilled?:boolean;voiceSecondsRemaining?:number;voiceDailyLimit?:number;decisionsPerDay?:number|null;luMessagesPerDay?:number|null;decisionsUsedToday?:number;luMessagesUsedToday?:number;refillAvailableAt?:number|null}>('/judge/access');
    void action.then(result => {
      if (!active || signingOut.current) return;
      setJudgeAccess(result.judgeAccess === true);
      setJudgeVoiceSeconds(Number.isSafeInteger(result.voiceSecondsRemaining)?Math.max(0,result.voiceSecondsRemaining!):null);
      setJudgeVoiceDailyLimit(Number.isSafeInteger(result.voiceDailyLimit)?Math.max(0,result.voiceDailyLimit!):null);
      setJudgeDecisionsPerDay(Number.isSafeInteger(result.decisionsPerDay)?Math.max(0,result.decisionsPerDay!):null);
      setJudgeLuMessagesPerDay(Number.isSafeInteger(result.luMessagesPerDay)?Math.max(0,result.luMessagesPerDay!):null);
      setJudgeDecisionsUsedToday(Number.isSafeInteger(result.decisionsUsedToday)?Math.max(0,result.decisionsUsedToday!):0);
      setJudgeLuMessagesUsedToday(Number.isSafeInteger(result.luMessagesUsedToday)?Math.max(0,result.luMessagesUsedToday!):0);
      setJudgeVoiceRefillAt(typeof result.refillAvailableAt==='number'?result.refillAvailableAt:null);
      if (invitation && result.judgeAccess) {clearJudgeInvitation();setJudgeInviteAccepted(false);setShowJudgeInvite(false);setNotice(result.voiceRefilled?'Judge access linked or refilled. Five minutes of live voice are available; reopen your saved invitation after 24 hours for another refill.':`Judge access is already active. Voice refills after ${result.refillAvailableAt?new Date(result.refillAvailableAt).toLocaleString():'24 hours'}.`);}
    }).catch(() => {
      if (active && invitation) setBackendError('Judge access could not be linked yet. Reopen your invitation or try again in Settings.');
    });
    return () => { active = false; };
  }, [session.uid, judgeInviteAttempt, judgeInviteAccepted]);
  useEffect(() => {
    if (session.emailVerificationStatus === 'sent') setNotice('Check your inbox to verify your email address.');
    else if (session.emailVerificationStatus === 'failed') setNotice('Verification email could not be sent. Retry in Settings.');
  }, [session.emailVerificationStatus]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemTheme(media.matches ? 'dark' : 'light');
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (preferences.themeSet) return;
    let active = true;
    void readAccountTheme(session.uid).then(result => {
      if (!active) return;
      setAccountTheme(result.theme);
      if (result.source === 'unavailable') setAppearanceStatus('Account appearance could not be refreshed. This device is using its local appearance preference.');
    });
    return () => { active = false; };
  }, [session.uid, preferences.themeSet]);

  useEffect(() => {
    writeAppPreferences(preferences);
    document.documentElement.dataset.luluReduceMotion = String(preferences.reduceMotion);
  }, [preferences]);
  useLayoutEffect(() => {
    syncThemeChrome(effectiveTheme, notebookTheme);
  }, [effectiveTheme, notebookTheme]);

  useEffect(() => {
    if (!preferences.themeSet) return;
    let active = true;
    if (development) {
      setAppearanceStatus('Saved on this device. Account sync is unavailable in local preview.');
      return () => { active = false; };
    }
    setAppearanceStatus('Saved on this device. Syncing to your account…');
    void writeAccountTheme(session.uid, preferences.theme).then(result => {
      if (!active) return;
      setAccountTheme(preferences.theme);
      setAppearanceStatus(result === 'saved' ? 'Saved on this device and your account.' : 'Saved on this device. Account sync is unavailable in local preview.');
    }).catch(() => {
      if (active) setAppearanceStatus('Saved on this device. Account sync is unavailable right now; LuLu will try again next time.');
    });
    return () => { active = false; };
  }, [session.uid, preferences.theme, preferences.themeSet, development]);

  useEffect(() => {
    let active = true;
    void readDisplayName(session.uid).then(name => { if (active && name && !displayNameEdited.current) setDisplayName(name); });
    return () => { active = false; };
  }, [session.uid]);

  useEffect(() => {
    let active = true;
    void readProfilePhoto(session.uid).then(photo => { if (active) setCustomPhoto(photo); });
    const unsubscribe = onAuthStateChanged(auth, user => {
      if (!active || user?.uid !== session.uid) { if (active) setGooglePhoto(''); return; }
      const google = user.providerData.find(provider => provider.providerId === 'google.com');
      const candidate = google?.photoURL || (google ? user.photoURL : '') || '';
      setGooglePhoto(candidate.startsWith('https://') ? candidate : '');
      if (!displayNameEdited.current && user.displayName) setDisplayName(current => current || user.displayName || '');
    });
    return () => { active = false; unsubscribe(); };
  }, [session.uid]);

  const [backendError,setBackendError]=useState('');
  const [privateUntil,setPrivateUntil]=useState(0);
  const [privacySource,setPrivacySource]=useState<{text:string;revision:string}|null>(null);
  const privateAuthority=useRef({until:0,generation:0});
  const privacySession=useMemo<LocalVaultSession|undefined>(()=>protectedMode && privateUntil>Date.now()?{
    ownerId:session.uid,
    generation:()=>privateAuthority.current.generation,
    isUnlocked:()=>!signingOut.current && Date.now()<session.expiresAt && Date.now()<privateAuthority.current.until,
  }:undefined,[protectedMode,privateUntil,session.uid,session.expiresAt]);
  const localVault=useRef<LocalVault | null>(null);
  const localMediaVault=useRef<LocalMediaVault | null>(null);
  const privateUnlockAttempt=useRef(0);
  const originalReadRequest=useRef(0);
  const [pendingView,setPendingView]=useState<'vault'|'inspector'|'private-capture'|'local-private'|null>(null);
  const [sanctuaryInitialSection,setSanctuaryInitialSection]=useState<'Private'|'Safety'|'Resources'>('Private');

  async function loadRepresentations(vault: LocalRepresentationVault) {
    const request = ++representationLoadRequest.current;
    const generation = privateAuthority.current.generation;
    setRepresentationsLoading(true);setRepresentationsError('');
    try {
      const snapshot = await vault.load();
      if (request !== representationLoadRequest.current || vault !== localRepresentations.current ||
          generation !== privateAuthority.current.generation || Date.now() >= privateAuthority.current.until) return;
      representationVersion.current = snapshot.version;
      setEntities(snapshot.entities);
    } catch {
      if (request === representationLoadRequest.current && vault === localRepresentations.current &&
          generation === privateAuthority.current.generation && Date.now() < privateAuthority.current.until) {
        setRepresentationsError('Could not read encrypted representations from this device. They were not changed.');
      }
    } finally {
      if (request === representationLoadRequest.current && vault === localRepresentations.current &&
          generation === privateAuthority.current.generation && Date.now() < privateAuthority.current.until) setRepresentationsLoading(false);
    }
  }

  useEffect(()=>{
    if(!session.resumePrivate || session.privateUntil<=Date.now())return;
    privateAuthority.current={until:session.privateUntil,generation:privateAuthority.current.generation+1};
    const privateSession={ownerId:session.uid,generation:()=>privateAuthority.current.generation,isUnlocked:()=>!signingOut.current && Date.now()<session.expiresAt && Date.now()<privateAuthority.current.until};
    localVault.current=new LocalVault(privateSession);localMediaVault.current=new LocalMediaVault(privateSession);
    const representationsVault=new LocalRepresentationVault(privateSession);
    localRepresentations.current=representationsVault;
    setPrivateUntil(session.privateUntil);setProtectedMode(true);
    void loadRepresentations(representationsVault);
  },[]);
  useEffect(()=>watchEntries(session.uid,loaded=>{if(signingOut.current)return;setEntries(loaded);setPersonalState({status:'ready'});},e=>{if(signingOut.current)return;setPersonalState({status:'error',message:e.message});}),[session.uid,watchAttempt]);
  useEffect(()=>{
    setLibraryItemsState({status:'loading'});
    return watchLibraryItems(session.uid,loaded=>{if(signingOut.current)return;setLibraryItems(loaded);setLibraryItemsState({status:'ready'});},error=>{
      if(signingOut.current)return;setLibraryItemsState({status:'error',message:error.message});
    });
  },[session.uid,libraryItemsAttempt]);
  useEffect(()=>{
    let current=true;
    if(development || !demoEntriesEnabled){setStarterState({status:'ready'});return;}
    setStarterState({status:'loading'});
    ensureStarterEntries(session.uid).then(()=>{if(current)setStarterState({status:'ready'});}).catch(e=>{
      void logAdminError(session.uid, 'starter-entries', e);
      if(current){console.error('Starter entries failed to load:', e);setStarterState({status:'ready'});setNotice('Some demo entries could not be loaded. You can still use your journal.');}
    });
    return()=>{current=false;};
  },[session.uid,starterAttempt,development,demoEntriesEnabled]);
  useEffect(()=>{
    let current=true;
    if(development){setOnboardingImportState({status:'ready'});return;}
    setOnboardingImportState({status:'loading'});
    void retainFirstOnboardingEntry(session.uid).then(async()=>{const name=await readDisplayName(session.uid);if(current){if(name && !displayNameEdited.current)setDisplayName(name);setOnboardingImportState({status:'ready'});}})
      .catch(error=>{if(current)setOnboardingImportState({status:'error',message:error instanceof Error?error.message:'Your first entry could not be added to this journal.'});});
    return()=>{current=false;};
  },[session.uid,onboardingImportAttempt]);
  useEffect(()=>{
    const expire=setTimeout(()=>{signingOut.current=true;handleExitProtected();setEntries([]);if(development)onSignedOut();else void logout().catch(()=>{}).finally(onSignedOut);},Math.max(0,session.expiresAt-Date.now()));
    return ()=>clearTimeout(expire);
  },[session.expiresAt]);
  useEffect(()=>{
    if(!privateUntil)return;
    const timer=setTimeout(()=>handleExitProtected(),Math.max(0,privateUntil-Date.now()));
    return ()=>clearTimeout(timer);
  },[privateUntil]);
  useEffect(()=>{
    const stopLifecycle=onAppActiveChange(isActive=>{if(!isActive && privateAuthority.current.until>0)handleExitProtected();});
    const stopBack=onAndroidBack(()=>{
      if(privateAuthority.current.until>0)handleExitProtected();
      else if(currentViewRef.current==='compose') document.querySelector<HTMLButtonElement>('.transform-header button[aria-label="Go back"]')?.click();
      else if(currentViewRef.current!=='home')setCurrentView('home');
      else exitNativeApp();
    });
    const shortcut=(event:KeyboardEvent)=>{
      if(event.key==='Escape' && privateAuthority.current.until>0){event.preventDefault();handleExitProtected();}
    };
    document.addEventListener('keydown',shortcut,true);
    return()=>{stopLifecycle();stopBack();document.removeEventListener('keydown',shortcut,true);};
  },[]);
  function navigatePrivate(view:'vault'|'inspector', currentText = '', section:'Private'|'Safety'|'Resources'='Private') {
    if(view==='vault')setSanctuaryInitialSection(section);
    if(view==='inspector') {
      inspectorReturnView.current = currentView === 'home' || currentView === 'leaves' || currentView === 'stories' || currentView === 'library' || currentView === 'compose'
        || currentView === 'enclave-writing' || currentView === 'vault' || currentView === 'local-private' || currentView === 'reader'
        ? currentView : 'home';
      setInspectorText(currentText);
    }
    if(protectedMode && Date.now()<privateUntil)setCurrentView(view);
    else {setPendingView(view);setIsProtectedGateOpen(true);}
  }


  // Notice auto-clear
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(''), 3500);
      return () => clearTimeout(timer);
    }
  }, [notice]);

  const handleSelectEntry = async (entry:Entry, narrativeSequence?:Entry[]) => {
    const sourceView = currentViewRef.current;
    if (sourceView === 'home' || sourceView === 'leaves' || sourceView === 'stories' || sourceView === 'library') {
      readerReturnView.current = sourceView;
    }
    const request=++originalReadRequest.current;
    const generation=privateAuthority.current.generation;
    setReaderStorySequence(entry.kind === 'Story' && narrativeSequence ? [...narrativeSequence] : []);
    setSelectedEntry(entry);setCurrentView('reader');
    if(entry.protected && privateAuthority.current.until>Date.now()) {
      try {const original=await readOriginal(session.uid,entry.id);
        if(request===originalReadRequest.current && generation===privateAuthority.current.generation && Date.now()<privateAuthority.current.until) {
          const decryptedAliases = original.entities?.filter(item => item.type !== 'Pronoun' && item.alias.trim()).map(item => item.alias.trim()) ?? [];
          setSelectedEntry({
            ...entry,
            originalBody: original.originalBody,
            ...(original.entities?.length ? { originalEntities: original.entities } : {}),
            ...(entry.entitiesRecognized?.length ? {} : decryptedAliases.length ? { entitiesRecognized: decryptedAliases } : {}),
          });
        }
      }catch(e){if(request===originalReadRequest.current && generation===privateAuthority.current.generation)
        setBackendError(e instanceof Error?e.message:'Could not open the original.');}
    }
  };
  function handleReaderBack() {
    originalReadRequest.current++;
    if (selectedEntry?.protected && privateAuthority.current.until > 0) handleExitProtected();
    setSelectedEntry(null);
    setReaderStorySequence([]);
    setCurrentView(readerReturnView.current);
  }
  function handleHeaderBack() {
    if (currentViewRef.current === 'compose' && composerHeaderRequest.current) {
      composerHeaderRequest.current({ type: 'back' });
      return;
    }
    if (currentViewRef.current === 'reader') { handleReaderBack(); return; }
    if (currentViewRef.current === 'cloud-privacy-demo') { handleCloudPrivacyBack(); return; }
    const current = currentViewRef.current;
    if (current === 'home') return;
    let target = navigationHistory.current.pop();
    while (target === current) target = navigationHistory.current.pop();
    target ??= current === 'settings' && settingsReturnView.current !== 'settings'
      ? settingsReturnView.current
      : current === 'ai-access' || current === 'model-settings' ? 'settings' : 'home';
    currentViewRef.current = target;
    setCurrentViewState(target);
  }
  function handleHeaderNavigate(view: HeaderNavigationView) {
    const current = currentViewRef.current;
    if (view === 'compose') {
      if (current !== 'compose') handleOrdinaryNavigate('compose');
      return;
    }
    if (current === 'home' && view === 'home') {
      const homeScroll = document.querySelector<HTMLElement>('[data-ordinary-page-scroll="home"]');
      homeScroll?.scrollTo({ top: 0, behavior: preferences.reduceMotion ? 'auto' : 'smooth' });
      window.scrollTo({ top: 0, behavior: preferences.reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    if (current === 'reader') {
      setSelectedEntry(null);
      setReaderStorySequence([]);
    }
    if (current === 'privacy-demo') setPrivacySource(null);
    if (current === 'compose' || current === 'reader') {
      navigationHistory.current = navigationHistory.current.filter(route => route !== 'compose' && route !== 'reader');
      if (navigationHistory.current[navigationHistory.current.length - 1] === view) navigationHistory.current.pop();
      setLuLuDraft(null);
      setEditingEntry(null);
      setSelectedEntry(null);
      setReaderStorySequence([]);
      currentViewRef.current = view;
      setCurrentViewState(view);
      return;
    }
    handleOrdinaryNavigate(view);
  }
  function handleComposerOpenSettings() {
    const returnView = editorReturnView.current;
    navigationHistory.current = [...navigationHistory.current.filter(route => route !== 'compose' && route !== 'reader'), returnView].slice(-40);
    settingsReturnView.current = returnView;
    setLuLuDraft(null);
    setEditingEntry(null);
    currentViewRef.current = 'settings';
    setCurrentViewState('settings');
  }
  function handleHeaderRequest(request: HeaderNavigationRequest) {
    if (currentViewRef.current === 'compose' && composerHeaderRequest.current) {
      composerHeaderRequest.current(request);
      return;
    }
    if (request.type === 'back') handleHeaderBack();
    else if (request.type === 'settings') openSettings();
    else handleHeaderNavigate(request.view);
  }
  function handleEditSelectedEntry() {
    if (!selectedEntry || selectedEntry.protected) return;
    editorReturnView.current = 'reader';
    setEditingEntry(selectedEntry);
    setCurrentView('compose');
  }
  const handleSaveProtectedEntry = async (data:{entryId:string;title:string;body:string;originalBody:string;kind:'Journal'|'Story';curatedDeck:string;favorite:boolean;tags:string[]}) => {
    const routeToken = currentComposeRouteToken();
    if (!accountSessionActive()) throw new Error('Account session expired. Sign in again before saving.');
    if(protectedMode && Date.now()>=privateUntil)throw new Error('Private session expired. Unlock again before saving.');
    if(editingEntry) {
      if(editingEntry.protected)throw new Error('Protected entries cannot be edited in this view. Open protected access to work with protected content.');
      await updateEntry(session.uid,editingEntry.id,{title:data.title,body:data.body,kind:data.kind,curatedDeck:data.curatedDeck,favorite:data.favorite,tags:data.tags});
    } else if(protectedMode) {
      throw new Error('Save through the encrypted private draft editor.');
    } else {
      await saveEntry(session.uid,{...data,protected:protectedMode,entities});
    }
    if (currentComposeRouteToken() !== routeToken || !accountSessionActive()) return;
    if(editingEntry) {
      setSelectedEntry(current => current?.id === editingEntry.id
        ? { ...current, title: data.title, body: data.body, kind: data.kind, curatedDeck:data.kind==='Story'&&data.curatedDeck?data.curatedDeck:undefined, favorite:data.favorite, tags:data.tags }
        : current);
      setEditingEntry(null);
    }
    setLuLuDraft(null);
    setNotice('Entry saved.');setCurrentView(editorReturnView.current);
  };

  async function handleCreateLibraryItem(kind: LibraryItemKind, draft: LibraryItemDraft) {
    if (!accountSessionActive()) throw new Error('Account session expired. Sign in again before saving.');
    await createLibraryItem(session.uid, kind, draft);
  }
  async function handleUpdateLibraryItem(id: string, draft: LibraryItemDraft, completed?: boolean) {
    if (!accountSessionActive()) throw new Error('Account session expired. Sign in again before saving.');
    await updateLibraryItem(session.uid, id, draft, completed);
  }
  async function handleDeleteLibraryItem(id: string) {
    if (!accountSessionActive()) throw new Error('Account session expired. Sign in again before deleting.');
    await deleteLibraryItem(session.uid, id);
  }

  const guideMayLeave = (view: string) => ['home', 'leaves', 'stories', 'library', 'canvas', 'dashboard', 'reader', 'settings', 'ai-access', 'model-settings', 'privacy-demo', 'cloud-privacy-demo', 'support'].includes(view);

  function handleLuLuNavigate(destination: LuLuDestination) {
    if (!guideMayLeave(currentViewRef.current)) return;
    if (currentViewRef.current === 'privacy-demo') setPrivacySource(null);
    if (destination === 'home') setCurrentView('home');
    else if (destination === 'journal') setCurrentView('leaves');
    else if (destination === 'stories') setCurrentView('stories');
    else if (destination === 'library') setCurrentView('library');
    else if (destination === 'reader') {
      const entry = ordinaryEntries[0];
      if (entry) void handleSelectEntry(entry);
    } else if (destination === 'write') {
      const source = currentViewRef.current;
      editorReturnView.current = source === 'home' || source === 'leaves' || source === 'stories' || source === 'library' ? source : 'home';
      setLuLuDraft(null); setComposingKind('Journal'); setEditingEntry(null); setSelectedEntry(null); setCurrentView('compose');
    } else if (destination === 'settings') openSettings();
    else if (destination === 'privacy-settings') setCurrentView('model-settings');
    else if (destination === 'cloud-demo') setCurrentView('cloud-privacy-demo');
    else if (destination === 'private-writing' && protectedMode && Date.now() < privateUntil) setCurrentView('local-private');
    else if (destination === 'support') setCurrentView('support');
  }

  function handleLuLuStartDraft(text: string, kind: 'Journal' | 'Story' = 'Journal', title = '') {
    if (protectedMode || !guideMayLeave(currentViewRef.current) || !text.trim()) return;
    const source = currentViewRef.current;
    editorReturnView.current = source === 'home' || source === 'leaves' || source === 'stories' || source === 'library' ? source : 'home';
    const nonce = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setComposingKind(kind); setEditingEntry(null); setSelectedEntry(null);
    setLuLuDraft({ text, title, nonce }); setCurrentView('compose');
  }

  function handleOrdinaryNavigate(view: 'home' | 'leaves' | 'stories' | 'library' | 'canvas' | 'dashboard' | 'compose') {
    if (privateAuthority.current.until > 0) handleExitProtected();
    if (currentViewRef.current === 'inspector') setInspectorText('');
    if (view === 'compose') {
      const source = currentViewRef.current;
      editorReturnView.current = source === 'home' || source === 'leaves' || source === 'stories' || source === 'library' ? source : 'home';
      setComposingKind(source === 'stories' || (source === 'home' && activeCategoryTab === 'Stories') ? 'Story' : 'Journal');
      setEditingEntry(null); setSelectedEntry(null); setCurrentView('compose');
    } else setCurrentView(view);
  }

  async function handleConfirmRepresentations(next: Entity[]) {
    const vault = localRepresentations.current;
    const generation = privateAuthority.current.generation;
    if (!vault || !protectedMode || Date.now() >= privateAuthority.current.until) throw new Error('Unlock the private session before saving representations.');
    const saved = await vault.save(next, representationVersion.current);
    if (vault !== localRepresentations.current || generation !== privateAuthority.current.generation ||
        !protectedMode || Date.now() >= privateAuthority.current.until) throw new Error('The private session ended before the save was confirmed.');
    representationVersion.current = saved.version;
    setEntities(saved.entities);
    setRepresentationsError('');
    if (currentViewRef.current === 'inspector') {
      setInspectorText('');
      setNotice('Private representations saved encrypted on this device.');
      setCurrentView(inspectorReturnView.current);
    }
  }

  const handleDeleteOrdinaryEntry = async (id: string) => {
    const routeToken = currentComposeRouteToken();
    if (!accountSessionActive()) throw new Error('Account session expired. Sign in again before deleting an entry.');
    await deleteEntry(session.uid, id);
    await deleteOrdinaryMedia(session.uid,id).catch(()=>{});
    if (currentComposeRouteToken() !== routeToken || !accountSessionActive()) return;
    const returnView = editorReturnView.current === 'reader' ? readerReturnView.current : editorReturnView.current;
    setSelectedEntry(null);setEditingEntry(null);setCurrentView(returnView);setNotice('Entry permanently deleted.');
  };

  const handleProtectedSuccess = async () => {
    const attempt=++privateUnlockAttempt.current;
    const generation=privateAuthority.current.generation;
    const until=development ? Date.now()+15*60_000 : await unlockPrivate();
    if(attempt!==privateUnlockAttempt.current || generation!==privateAuthority.current.generation){if(!development)await lockPrivate();return;}
    privateAuthority.current.until=until;
    const privateSession={
      ownerId:session.uid,
      generation:()=>privateAuthority.current.generation,
      isUnlocked:()=>!signingOut.current && Date.now()<session.expiresAt && Date.now()<privateAuthority.current.until,
    };
    localVault.current=new LocalVault(privateSession);
    localMediaVault.current=new LocalMediaVault(privateSession);
    const representationsVault=new LocalRepresentationVault(privateSession);
    localRepresentations.current=representationsVault;
    void loadRepresentations(representationsVault);
    setPrivateUntil(until);setProtectedMode(true);setIsProtectedGateOpen(false);
    if(pendingView){
      if(pendingView==='private-capture') {
        editorReturnView.current='local-private';setEditingEntry(null);setSelectedEntry(null);setCurrentView('compose');
      } else setCurrentView(pendingView);
      setPendingView(null);
    }
    if(selectedEntry?.protected){
      const request=originalReadRequest.current;
      const generation=privateAuthority.current.generation;
      try {const original=await readOriginal(session.uid,selectedEntry.id);
        if(request===originalReadRequest.current && generation===privateAuthority.current.generation && Date.now()<privateAuthority.current.until) {
          const decryptedAliases = original.entities?.filter(item => item.type !== 'Pronoun' && item.alias.trim()).map(item => item.alias.trim()) ?? [];
          setSelectedEntry(current=>current?.id===selectedEntry.id?{
            ...current,
            originalBody:original.originalBody,
            ...(original.entities?.length ? { originalEntities: original.entities } : {}),
            ...(current.entitiesRecognized?.length ? {} : decryptedAliases.length ? { entitiesRecognized: decryptedAliases } : {}),
          }:current);
        }
      }catch(e){if(request===originalReadRequest.current && generation===privateAuthority.current.generation)
        setBackendError(e instanceof Error?e.message:'Could not open the original.');}
    }
  };
  function handleExitProtected() {
    privateUnlockAttempt.current++;
    originalReadRequest.current++;
    representationLoadRequest.current++;
    privateAuthority.current={until:0,generation:privateAuthority.current.generation+1};
    localVault.current=null;
    localMediaVault.current=null;
    localRepresentations.current=null;representationVersion.current=0;
    setRepresentationsLoading(false);setRepresentationsError('');setInspectorText('');
    setPrivateUntil(0);setProtectedMode(false);setEntities([]);
    setPrivacySource(null);
    setSelectedEntry(null);setEditingEntry(null);setNotice('');setBackendError('');
    setCurrentView('home');setIsProtectedGateOpen(false);setPendingView(null);
    if(!development)void lockPrivate().catch(()=>{});
  }
  function handleCloudPrivacyBack() {
    if (protectedMode) handleExitProtected();
    setCurrentView('model-settings');
  }
  async function signOutAccount(){
    signingOut.current=true;
    setQuickCapture(null);
    handleExitProtected();
    setEntries([]);
    setPersonalState({status:'ready'});setStarterState({status:'ready'});
    try{if(!development)await logout();}finally{onSignedOut();}
  }

  // Ordinary journal and reader screens must not reveal that a private session
  // exists. Private surfaces retain the immediate exit control.
  const privateSurface = isPrivateSurface(currentView, {
    editingOrdinaryEntry: Boolean(editingEntry), hasPrivatePreview: Boolean(privacySource),
    readingProtectedEntry: Boolean(selectedEntry?.protected),
  });
  const isVaultView = currentView === 'vault';
  const showSharedNavigationHeader = !isVaultView;
  const showDesktopPerimeterTabs = !isVaultView;
  const activePaperClass = `paper-${paperStyle.toLowerCase()}`;
  const showSpreadSpine = !isVaultView && ['home', 'leaves', 'stories', 'library', 'canvas', 'dashboard', 'reader', 'settings', 'compose', 'local-private', 'support'].includes(currentView);
  const [stickerDrawerOpen, setStickerDrawerOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const isTabletOrSmaller = viewportWidth <= 1024;
  const isNarrowSingleColumn = viewportWidth <= 768;
  const isDailyPhoneColumn = viewportWidth <= 680;
  const [narrowColumn, setNarrowColumn] = useState<'left' | 'right'>('left');
  const [dailyTabletSide, setDailyTabletSide] = useState<'planner' | 'canvas'>('planner');
  const [dailyNarrowTab, setDailyNarrowTab] = useState<'focus' | 'calendar' | 'canvas'>('focus');
  const [columnSlideDir, setColumnSlideDir] = useState<'forward' | 'backward' | null>(null);
  const [columnSlideSeq, setColumnSlideSeq] = useState(0);
  const [dailyActionRequest, setDailyActionRequest] = useState<{ id: number; action: DailyDockAction } | null>(null);
  const spreadSwipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setNarrowColumn('left');
    setDailyTabletSide('planner');
    setDailyNarrowTab('focus');
    setColumnSlideDir(null);
  }, [currentView]);

  const selectDailyNarrowTab = (next: 'focus' | 'calendar' | 'canvas') => {
    const order = ['focus', 'calendar', 'canvas'] as const;
    const prevIdx = order.indexOf(dailyNarrowTab);
    const nextIdx = order.indexOf(next);
    if (prevIdx !== nextIdx) {
      setColumnSlideDir(nextIdx > prevIdx ? 'forward' : 'backward');
      setColumnSlideSeq(s => (s + 1) % 2);
    }
    setDailyNarrowTab(next);
  };

  const selectDailyTabletSide = (next: 'planner' | 'canvas') => {
    if (next !== dailyTabletSide) {
      setColumnSlideDir(next === 'canvas' ? 'forward' : 'backward');
      setColumnSlideSeq(s => (s + 1) % 2);
    }
    setDailyTabletSide(next);
  };

  const selectNarrowColumn = (next: 'left' | 'right') => {
    if (next !== narrowColumn) {
      setColumnSlideDir(next === 'right' ? 'forward' : 'backward');
      setColumnSlideSeq(s => (s + 1) % 2);
    }
    setNarrowColumn(next);
  };

  const handleDailyDockAction = (action: DailyDockAction) => {
    setDailyActionRequest(prev => ({ id: (prev?.id ?? 0) + 1, action }));
  };

  const isSingleColumnSwipeActive =
    showSpreadSpine && ((currentView === 'canvas' && isTabletOrSmaller) || (currentView !== 'canvas' && isNarrowSingleColumn));

  const handleSpreadTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isSingleColumnSwipeActive || event.touches.length !== 1) {
      spreadSwipeStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (touch.clientX < 24 || touch.clientX > window.innerWidth - 24) {
      spreadSwipeStartRef.current = null;
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"], [data-no-drag], [data-drag-handle], [data-sticker-control], .lp-sticker-item, .lp-sticker-rotate-wrap, .lp-time-block, .rp-drawer-enter, [role="slider"]')) {
      spreadSwipeStartRef.current = null;
      return;
    }
    let el = target;
    while (el && el !== event.currentTarget) {
      if (el.scrollWidth > el.clientWidth + 2) {
        const overflowX = window.getComputedStyle(el).overflowX;
        if (overflowX === 'auto' || overflowX === 'scroll') {
          spreadSwipeStartRef.current = null;
          return;
        }
      }
      el = el.parentElement;
    }
    spreadSwipeStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  };

  const handleSpreadTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = spreadSwipeStartRef.current;
    spreadSwipeStartRef.current = null;
    if (!start || !isSingleColumnSwipeActive || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const dt = Date.now() - start.time;
    if (dt > 650 || Math.abs(dx) < 54 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;
    const forward = dx < 0;
    if (currentView === 'canvas' && isDailyPhoneColumn) {
      const order = ['focus', 'calendar', 'canvas'] as const;
      const idx = order.indexOf(dailyNarrowTab);
      const nextIdx = forward ? idx + 1 : idx - 1;
      if (nextIdx >= 0 && nextIdx < order.length) selectDailyNarrowTab(order[nextIdx]);
      return;
    }
    if (currentView === 'canvas') {
      if (forward && dailyTabletSide === 'planner') selectDailyTabletSide('canvas');
      else if (!forward && dailyTabletSide === 'canvas') selectDailyTabletSide('planner');
      return;
    }
    if (forward && narrowColumn === 'left') selectNarrowColumn('right');
    else if (!forward && narrowColumn === 'right') selectNarrowColumn('left');
  };

  const spreadColumnLabels: Record<string, [string, string]> = {
    home: ['Overview', 'Writing'],
    leaves: ['Journal List', 'Reading'],
    stories: ['Stories', 'Reading'],
    reader: ['Details & Reveal', 'Entry'],
    compose: ['Write', 'Privacy Review'],
    library: ['Entries', 'Notes & Tasks'],
    dashboard: ['Insights', 'Rhythm & Weeks'],
    'local-private': ['Private Vault', 'Content'],
    support: ['Pattern Guide', 'SA Directory'],
    settings: ['Account', 'Appearance & Privacy'],
  };

  const renderLeftPerimeterRail = () => (
    <nav className="left-tabs-rail" aria-label="Main notebook sections">
      {(
        [
          { view: 'home', label: 'HOME', cls: 'left-tab--t0' },
          { view: 'canvas', label: 'DAILY', cls: 'left-tab--t4' },
          { view: 'leaves', label: 'JOURNAL', cls: 'left-tab--t1' },
          { view: 'stories', label: 'STORIES', cls: 'left-tab--t2' },
          { view: 'library', label: 'LIBRARY', cls: 'left-tab--t3' },
          { view: 'dashboard', label: 'INSIGHTS', cls: 'left-tab--t5' },
        ] as const
      ).map(tab => (
        <button
          key={tab.view}
          type="button"
          className={`left-tab ${tab.cls} ${currentView === tab.view ? 'left-tab--active' : ''}`}
          aria-current={currentView === tab.view ? 'page' : undefined}
          onClick={() => handleHeaderRequest({ type: 'navigate', view: tab.view })}
        >
          <span className="left-tab-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );

  const renderBottomPerimeterTabs = () => (
    <div className="bottom-tabs-bar">
      <div className="bottom-tabs-group" role="group" aria-label="Writing, privacy, and support tools">
        <button
          type="button"
          className={`bottom-tab bottom-tab--t0 ${currentView === 'compose' && !protectedMode ? 'bottom-tab--active' : ''}`}
          onClick={() => handleHeaderRequest({ type: 'navigate', view: 'compose' })}
        >
          WRITE
        </button>
        <button
          type="button"
          className={`bottom-tab bottom-tab--t1 ${currentView === 'local-private' || protectedMode ? 'bottom-tab--active' : ''}`}
          onClick={() => {
            if (protectedMode && Date.now() < privateUntil) setCurrentView('local-private');
            else { setPendingView('local-private'); setIsProtectedGateOpen(true); }
          }}
        >
          PRIVATE
        </button>
        <button
          type="button"
          className={`bottom-tab bottom-tab--t2 ${currentView === 'support' ? 'bottom-tab--active' : ''}`}
          onClick={() => setCurrentView('support')}
        >
          SUPPORT
        </button>
      </div>

      <div className="bottom-tabs-group" role="group" aria-label="Paper texture, stickers, and settings">
        {(
          [
            { style: 'BLANK', cls: 'bottom-tab--t1' },
            { style: 'DOT', cls: 'bottom-tab--t2' },
            { style: 'GRID', cls: 'bottom-tab--t3' },
          ] as const
        ).map(({ style, cls }) => (
          <button
            key={style}
            type="button"
            aria-pressed={paperStyle === style}
            className={`bottom-tab ${cls} ${paperStyle === style ? 'bottom-tab--active' : ''}`}
            onClick={() => setPaperStyle(style)}
          >
            {style}
          </button>
        ))}

        <button
          type="button"
          aria-expanded={currentView === 'canvas' && stickerDrawerOpen}
          className={`bottom-tab bottom-tab--t4 ${currentView === 'canvas' && stickerDrawerOpen ? 'bottom-tab--active' : ''}`}
          onClick={() => {
            if (currentView !== 'canvas') {
              setCurrentView('canvas');
              setStickerDrawerOpen(true);
            } else {
              setStickerDrawerOpen(prev => !prev);
            }
          }}
        >
          STICKERS
        </button>

        <button
          type="button"
          className={`bottom-tab bottom-tab--t0 ${currentView === 'settings' || currentView === 'model-settings' ? 'bottom-tab--active' : ''}`}
          onClick={() => handleHeaderRequest({ type: 'settings' })}
        >
          SETTINGS
        </button>
      </div>
    </div>
  );

  const renderRightPerimeterRail = () => (
    <nav
      className="right-tabs-rail"
      aria-label="Weekly date tabs (scroll to browse all 52 weeks)"
      onWheel={handleWeekRailWheel}
    >
      {railOffset > 0 && (
        <button
          type="button"
          className="right-tabs-scroll-hint right-tabs-scroll-hint--top"
          onClick={() => setRailOffset(prev => Math.max(0, prev - 3))}
          title="Earlier weeks"
          aria-label="Scroll to earlier weeks"
        >
          <ChevronUp size={13} strokeWidth={2.5} />
        </button>
      )}

      {visibleWeekTabs.map(tab => {
        const isActive = tab.id === activeWeekId;
        const monthClass = `right-tab--${tab.month.toLowerCase()}`;
        return (
          <button
            key={tab.id}
            type="button"
            className={`right-tab ${monthClass} ${isActive ? 'right-tab--active' : ''}`}
            onClick={() => handleSelectWeekTab(tab.id)}
            title={`${tab.shortLabel} (${tab.month}), ${tab.dateLabel}`}
            aria-current={isActive ? 'page' : undefined}
          >
            {tab.shortLabel}
          </button>
        );
      })}

      {railOffset < maxWeekOffset && (
        <button
          type="button"
          className="right-tabs-scroll-hint right-tabs-scroll-hint--bottom"
          onClick={() => setRailOffset(prev => Math.min(maxWeekOffset, prev + 3))}
          title="Later weeks"
          aria-label="Scroll to later weeks"
        >
          <ChevronDown size={13} strokeWidth={2.5} />
        </button>
      )}
    </nav>
  );

  const renderPageRoutes = () => (
    <>
        {showSharedNavigationHeader && ['reader', 'compose', 'model-settings', 'privacy-demo', 'cloud-privacy-demo', 'ai-access', 'inspector'].includes(currentView) && (
          <button type="button" className="topbar-circle-btn ordinary-floating-back-button" aria-label="Go back" title="Go back" onClick={() => handleHeaderRequest({ type: 'back' })}>
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        )}
        {showSharedNavigationHeader && currentView === 'reader' && selectedEntry && !selectedEntry.protected && (
          <button type="button" className="topbar-circle-btn ordinary-floating-edit-button" aria-label="Edit entry" title="Edit entry" onClick={handleEditSelectedEntry}>
            <Pencil size={15} aria-hidden="true" />
          </button>
        )}
        {(nativePull.refreshing || nativePull.distance > 8) && <div className="pull-refresh-indicator native-pull-indicator" role="status"><span className={nativePull.refreshing ? 'update-refresh-spinning' : undefined}>↻</span>{nativePull.refreshing ? 'Refreshing…' : nativePull.distance >= 96 ? 'Release to refresh' : 'Pull to refresh'}</div>}
        {(pullRefresh.state === 'refreshing' || (pullRefresh.state !== 'idle' && pullRefresh.pullDistance > 8)) && <div className="pull-refresh-indicator" role="status" style={{ marginTop: Math.max(0, Math.min(pullRefresh.pullDistance,128)-30) }}><span className={`pull-refresh-icon${pullRefresh.isRefreshing ? ' is-refreshing' : ''}`} style={{'--pull-progress': `${Math.min(pullRefresh.pullDistance/80,1)*360}deg`} as React.CSSProperties}><span>{pullRefresh.isRefreshing ? '↻' : <span style={{display:'inline-block',transform:`rotate(${Math.min(pullRefresh.pullDistance/80,1)*180}deg)`}}>↓</span>}</span></span>{pullRefresh.state === 'refreshing' ? 'Refreshing…' : pullRefresh.state === 'ready' ? 'Release to refresh' : 'Pull to refresh'}</div>}
        {(currentView === 'home' || currentView === 'leaves' || currentView === 'stories' || currentView === 'library' || currentView === 'reader') && (personalState.status !== 'ready' || starterState.status !== 'ready' || onboardingImportState.status !== 'ready') && (
          <section className="journal-source-panel" aria-label="Journal status">
            {(personalState.status === 'loading' || starterState.status === 'loading' || onboardingImportState.status === 'loading') && <p className="journal-source-status" role="status">Preparing your journal…</p>}
            {personalState.status === 'error' && <p className="journal-source-status is-error" role="alert">Could not load your journal. {personalState.message || 'Check your connection and try again.'} <button type="button" onClick={()=>{setPersonalState({status:'loading'});setWatchAttempt(value=>value+1);}}>Try again</button></p>}
            {onboardingImportState.status === 'error' && <p className="journal-source-status is-error" role="alert">Your onboarding details are still on this device. {onboardingImportState.message || 'Setup could not be finished yet.'} <button type="button" onClick={()=>setOnboardingImportAttempt(value=>value+1)}>Try again</button></p>}
          </section>
        )}
        {currentView === 'home' && (
          <JournalHome
            entries={ordinaryEntries}
            libraryItems={libraryItems}
            displayName={displayName}
            activeTab={activeCategoryTab}
            activeWeek={activeWeekMeta}
            weekFilterActive={weekFilterActive}
            todayFocus={readTodayPlannerFocus(demoEntriesEnabled, session.uid)}
            onToggleWeekFilter={setWeekFilterActive}
            onOpenDaily={() => { handleSelectWeekTab(resolveCurrentWeekId()); setCurrentView('canvas'); }}
            onToggleTask={async item => {
              await handleUpdateLibraryItem(item.id, { title: item.title, body: item.body }, !item.completed);
            }}
            onTabChange={setActiveCategoryTab}
            onNewEntry={() => { editorReturnView.current='home';setComposingKind(activeCategoryTab === 'Stories' ? 'Story' : 'Journal');setEditingEntry(null);setSelectedEntry(null);setCurrentView('compose'); }}
            onQuickCreateLibraryItem={kind => {
              setLibraryLaunch({ section: kind === 'note' ? 'notes' : 'tasks', kind });
              setCurrentView('library');
            }}
            onSelectEntry={handleSelectEntry}
            onOpenProtectedGate={() => setIsProtectedGateOpen(true)}
          />
        )}

        {currentView === 'canvas' && (
          <DailyPlannerSpread
            key={`${session.uid}:${demoEntriesEnabled}`}
            activeWeekId={activeWeekId}
            demoEnabled={demoEntriesEnabled}
            accountId={session.uid}
            paperStyle={paperStyle}
            stickerDrawerOpen={stickerDrawerOpen}
            onCloseStickerDrawer={() => setStickerDrawerOpen(false)}
            viewportTier={isDailyPhoneColumn ? 'mobile' : isTabletOrSmaller ? 'tablet' : 'desktop'}
            tabletSide={dailyTabletSide}
            mobileTab={dailyNarrowTab}
            dailyActionRequest={dailyActionRequest}
          />
        )}

        {currentView === 'dashboard' && (
          <NotebookDashboardView
            entries={ordinaryEntries}
            libraryItems={libraryItems}
            activeWeek={activeWeekMeta}
            weeklySpread={activeWeeklySpread}
            protectedMode={protectedMode}
            onSelectWeek={handleSelectWeekTab}
            onOpenCanvas={() => setCurrentView('canvas')}
            onOpenLibrary={() => setCurrentView('library')}
            onOpenPrivate={() => {
              if (protectedMode && Date.now() < privateUntil) setCurrentView('local-private');
              else { setPendingView('local-private'); setIsProtectedGateOpen(true); }
            }}
            onUpdateMood={mood => updateActiveWeeklySpread(prev => ({ ...prev, mood }))}
          />
        )}

        {currentView === 'settings' && (
          <ProfileSettingsView preferences={preferences} effectiveTheme={effectiveTheme} notebookTheme={notebookTheme} onNotebookThemeChange={setNotebookTheme} appearanceStatus={appearanceStatus} onUseSystemAppearance={() => setPreferences(current => ({...current,theme:'system',themeSet:true}))} onPreferencesChange={next => {writeAppPreferences(next);setPreferences(next);}} displayName={displayName} onDisplayNameChange={async name => {await writeDisplayName(session.uid, name);displayNameEdited.current=true;setDisplayName(name);}} photoUrl={photoUrl} onPhotoSave={async photo => {await writeProfilePhoto(session.uid, photo);setCustomPhoto(photo);}} uid={session.uid} authMethod={session.authMethod} emailVerificationStatus={session.emailVerificationStatus} isPrivateSessionActive={() => !signingOut.current && Date.now() < privateAuthority.current.until} judgeAccess={judgeAccess} judgeVoiceSeconds={judgeVoiceSeconds} judgeVoiceDailyLimit={judgeVoiceDailyLimit} judgeDecisionsPerDay={judgeDecisionsPerDay} judgeLuMessagesPerDay={judgeLuMessagesPerDay} judgeDecisionsUsedToday={judgeDecisionsUsedToday} judgeLuMessagesUsedToday={judgeLuMessagesUsedToday} judgeVoiceRefillAt={judgeVoiceRefillAt} isOwnerAccount={isVerifiedOwner} onOpenAiAccess={() => setCurrentView('ai-access')} judgeInvitePending={Boolean(pendingJudgeInvitation()||reusableJudgeInvitation())} onRetryJudgeInvite={() => {setShowJudgeInvite(true);setJudgeInviteAttempt(value => value + 1);}}
            onOpenModelSettings={() => setCurrentView('model-settings')}
            onSignOut={() => void signOutAccount()} />
        )}

        {currentView === 'ai-access' && isVerifiedOwner && (
          <OwnerAiAccessSettings />
        )}

        {currentView === 'model-settings' && (
          <PrivacyModelSettings onOpenLocalDemo={() => {setPrivacySource(null);setCurrentView('privacy-demo');}} onOpenCloudDemo={() => setCurrentView('cloud-privacy-demo')} />
        )}

        {currentView === 'cloud-privacy-demo' && <CloudPrivacyDemo
          onBack={handleCloudPrivacyBack}
          showBackButton={!showSharedNavigationHeader}
          entries={ordinaryEntries}
          accountActive={accountSessionActive}
          privateSession={privacySession}
          onUnlockPrivate={handleProtectedSuccess}
          onOpenSupport={() => setCurrentView('support')}
          onAskLu={message => setLuChatRequest(previous => ({id:(previous?.id ?? 0)+1,message}))}
        />}

        {currentView === 'support' && (
          <SupportHubView
            entries={ordinaryEntries}
            protectedMode={protectedMode}
            onAskLu={message => setLuChatRequest(previous => ({ id: (previous?.id ?? 0) + 1, message }))}
            onSelectEntry={handleSelectEntry}
          />
        )}

        {currentView === 'privacy-demo' && (
          <Suspense fallback={<main className="privacy-demo-page"><p role="status">Loading the local model runtime…</p></main>}>
            <PrivacyModelDemo key={privacySource?.revision ?? 'ordinary-model-review'}
              onBack={() => {setCurrentView(privacySource?'local-private':'model-settings');setPrivacySource(null);}}
              showBackButton={!showSharedNavigationHeader}
              entries={privacySource?[]:ordinaryEntries} initialText={privacySource?.text} initialRevision={privacySource?.revision}
              privateSession={privacySession} onUnlockPrivate={handleProtectedSuccess} />
          </Suspense>
        )}

        {(currentView === 'leaves' || currentView === 'stories') && (
            <StoryLeavesView key={currentView}
              pageTitle={currentView === 'leaves' ? 'Journal' : 'Stories'}
              initialFilter={currentView === 'leaves' ? 'Journal' : 'Stories'}
              entries={ordinaryEntries}
              onSelectEntry={handleSelectEntry}
            />
        )}

        {currentView === 'library' && <LibraryView entries={ordinaryEntries} items={libraryItems} itemsLoading={libraryItemsState.status === 'loading'} itemsError={libraryItemsState.status === 'error' ? libraryItemsState.message : undefined}
          onRetryItems={()=>setLibraryItemsAttempt(value=>value+1)} onCreateItem={handleCreateLibraryItem} onUpdateItem={handleUpdateLibraryItem} onDeleteItem={handleDeleteLibraryItem}
          onSelectEntry={handleSelectEntry} initialSection={libraryLaunch?.section ?? 'entries'} initialCreateKind={libraryLaunch?.kind}
          onInitialIntentConsumed={() => setLibraryLaunch(null)} />}

        {(currentView === 'compose' || (currentView === 'inspector' && protectedMode && inspectorReturnView.current === 'compose')) && (
          <div style={currentView === 'inspector' ? {display:'none'} : {display:'flex',flex:'1 1 auto',minHeight:0,flexDirection:'column'}}>
          <TransformProtectView
            key={`compose-${privateAuthority.current.generation}-${editingEntry?.id ?? `new-${composingKind}-${luluDraft?.nonce ?? ''}`}`}
            entities={entities}
            ownerId={session.uid}
            protectedMode={protectedMode && !editingEntry}
            editingEntry={editingEntry ?? undefined}
            initialKind={composingKind}
            initialDraft={!protectedMode ? luluDraft?.text : undefined}
            initialDraftTitle={!protectedMode ? luluDraft?.title : undefined}
            onBack={() => {setLuLuDraft(null);setCurrentView(editorReturnView.current);}}
            onHeaderNavigate={handleHeaderNavigate}
            onHeaderOpenSettings={handleComposerOpenSettings}
            onRegisterHeaderNavigation={registerComposerHeaderRequest}
            showNavigationHeader={!showSharedNavigationHeader}
            onSaveProtected={handleSaveProtectedEntry}
            onDeleteOrdinary={handleDeleteOrdinaryEntry}
            isOrdinarySessionActive={()=>!signingOut.current && Date.now()<session.expiresAt}
            onOpenEntityInspector={(text) => navigatePrivate('inspector', text ?? '')}
            onAskLu={message => setLuChatRequest(previous => ({id:(previous?.id ?? 0)+1,message}))}
            onOpenLiveLu={() => setLuChatRequest(previous => ({ id: (previous?.id ?? 0) + 1, live: true }))}
            onOpenSupport={() => setCurrentView('support')}
            privateVault={localVault.current ?? undefined}
            privateMediaVault={localMediaVault.current ?? undefined}
            onPrivateSaved={() => {
              if(Date.now()>=privateAuthority.current.until)return;
              setNotice('Private record saved in this browser.');setCurrentView('local-private');
            }}
          />
          </div>
        )}

        {currentView === 'local-private' && protectedMode && localVault.current && (
          <LocalPrivateJournal key={privateAuthority.current.generation} vault={localVault.current} mediaVault={localMediaVault.current ?? undefined}
            demoEntries={ordinaryEntries}
            onSelectDemoEntry={handleSelectEntry}
            onInspectText={(text,revision)=>{
              localVault.current?.assertUnlocked();
              if(!privacySession?.isUnlocked())return;
              setPrivacySource({text,revision});setCurrentView('privacy-demo');
            }}
            onExit={handleExitProtected} onCompose={()=>{editorReturnView.current='local-private';setEditingEntry(null);setSelectedEntry(null);setCurrentView('compose');}} />
        )}

        {currentView === 'enclave-writing' && (
          <ProtectedWritingView
            onBack={() => { if (protectedMode) handleExitProtected(); else setCurrentView('home'); }}
            onOpenEntityInspector={() => navigatePrivate('inspector')}
            onDone={() => { if (protectedMode) handleExitProtected(); else setCurrentView('home'); }}
          />
        )}

        {currentView === 'vault' && (
          <PrivateSanctuaryView
            uid={session.uid}
            initialSection={sanctuaryInitialSection}
            onQuickExit={handleExitProtected}
          />
        )}

        {currentView === 'inspector' && (
          <EntityInspectorView
            entities={entities}
            referenceText={inspectorText}
            loading={representationsLoading}
            loadError={representationsError}
            onBack={() => {
              if(Date.now()<privateAuthority.current.until) {setInspectorText('');setCurrentView(inspectorReturnView.current);}
              else handleExitProtected();
            }}
            onConfirm={handleConfirmRepresentations}
          />
        )}

        {currentView === 'reader' && selectedEntry && (
            <ReaderView
              entry={selectedEntry}
              mediaOwnerId={session.uid}
              protectedMode={protectedMode}
              onBack={handleReaderBack}
              onEdit={handleEditSelectedEntry}
              showNavigationHeader={!showSharedNavigationHeader}
              onEnterProtected={() => setIsProtectedGateOpen(true)}
              onReviewReplacements={() => { if (selectedEntry) navigatePrivate('inspector', selectedEntry.body); }}
              onUpdateEntry={async (updated) => {
                if (!session?.uid) return;
                await updateEntry(session.uid, updated.id, { title: updated.title, body: updated.body, kind: updated.kind, curatedDeck: updated.curatedDeck, favorite: updated.favorite, tags: updated.tags, entitiesRecognized: updated.entitiesRecognized });
                setSelectedEntry(updated);
              }}
              storySequence={readerStorySequence}
              onSelectStorySequenceEntry={entry => {
                originalReadRequest.current++;
                setSelectedEntry(entry);
              }}
            />
        )}
    </>
  );

  return (
    <div className={`lulu-app-root ${currentView === 'vault' ? 'vault-dark-mode' : ''} ${currentView === 'settings' || currentView === 'ai-access' || currentView === 'model-settings' || currentView === 'privacy-demo' || currentView === 'cloud-privacy-demo' || currentView === 'support' ? 'privacy-wide' : ''}`} data-lulu-theme={effectiveTheme}>
      {showJudgeInvite && <section className="judge-invite-overlay" role="dialog" aria-modal="true" aria-labelledby="judge-invite-title">
        <div className="judge-invite-card"><h2 id="judge-invite-title">Judge invitation</h2>
        <p>This shared judge link can be used with your own account. It also lets you request another voice refill after the 24-hour waiting period.</p>
        <p>Decisions have no per-account daily cap. Live voice uses a five-minute allowance that pauses after one minute without speech. Voice time is charged by the second; reuse this invitation to refill after 24 hours.</p>
        <button type="button" onClick={() => setShowJudgeInvite(false)}>Not now</button>{' '}
        <button type="button" onClick={() => setJudgeInviteAccepted(true)}>{judgeAccess?'Use invitation':'Link invitation'}</button></div>
      </section>}
      {protectedMode && privateSurface && currentView !== 'local-private' && <div className="account-actions"><button type="button" onClick={handleExitProtected}>Quick exit</button></div>}
      {backendError&&<div className="backend-error" role="alert"><CircleAlert size={18} aria-hidden="true" /><span><strong>Something needs attention</strong>{backendError}</span><button type="button" onClick={()=>setBackendError('')} aria-label="Dismiss message"><X size={17} aria-hidden="true" /></button></div>}
      {/* Global Status Toast */}
      {notice && (
        <aside className="global-toast-stitch" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            ✕
          </button>
        </aside>
      )}

      {/* Main Responsive Application Shell */}
      <div
        ref={pullRefresh.containerRef}
        className={`lulu-viewport-shell ${!isVaultView ? 'notebook-desk-shell' : ''} ${!isVaultView && !showSharedNavigationHeader ? 'is-private-shell' : ''} ${isOrdinaryNavigationView ? 'ordinary-navigation-shell' : ''} ${showSharedNavigationHeader && currentView !== 'home' ? 'has-floating-back-control' : ''} ${currentView === 'reader' && showSharedNavigationHeader ? 'reader-navigation-shell' : ''}`}
        data-ordinary-route={isOrdinaryNavigationView ? currentView : undefined}
      >
        {showSharedNavigationHeader && <OrdinaryNavigationHeader
          notificationUid={development ? undefined : session.uid}
          photoUrl={photoUrl}
          currentView={currentView}
          activeWeekLabel={activeWeekMeta.shortLabel}
          showMobileMenu={!isOrdinaryNavigationView}
          onNavigate={view => handleHeaderRequest({ type: 'navigate', view })}
          onHome={() => handleHeaderRequest({ type: 'navigate', view: 'home' })}
          onOpenSettings={() => handleHeaderRequest({ type: 'settings' })}
          isDark={effectiveTheme === 'dark'}
          onToggleAppearance={() => setPreferences(current => ({...current, theme: effectiveTheme === 'dark' ? 'light' : 'dark', themeSet: true}))}
        />}

        {isVaultView ? (
          renderPageRoutes()
        ) : (
          <div className="notebook-assembly">
            {showDesktopPerimeterTabs && renderLeftPerimeterRail()}
            <div className="notebook-cover">
              <div
                className={`notebook-spread ${activePaperClass}`}
                data-narrow-side={isNarrowSingleColumn && showSpreadSpine && currentView !== 'canvas' ? narrowColumn : undefined}
                data-slide-dir={isSingleColumnSwipeActive && columnSlideDir ? columnSlideDir : undefined}
                data-slide-seq={isSingleColumnSwipeActive && columnSlideDir ? String(columnSlideSeq) : undefined}
                onTouchStart={handleSpreadTouchStart}
                onTouchEnd={handleSpreadTouchEnd}
              >
                {showSpreadSpine && ((currentView === 'canvas' && isTabletOrSmaller) || (currentView !== 'canvas' && isNarrowSingleColumn)) && (
                  <div className="spread-column-toggle" role="tablist" aria-label="Switch page column">
                    {currentView === 'canvas' && isDailyPhoneColumn ? (
                      <>
                        {([
                          ['focus', 'Focus & Habits'],
                          ['calendar', 'Schedule'],
                          ['canvas', 'Canvas'],
                        ] as const).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={dailyNarrowTab === key}
                            className={`spread-column-toggle-btn ${dailyNarrowTab === key ? 'is-active' : ''}`}
                            onClick={() => selectDailyNarrowTab(key)}
                          >
                            {label}
                          </button>
                        ))}
                      </>
                    ) : currentView === 'canvas' ? (
                      <>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={dailyTabletSide === 'planner'}
                          className={`spread-column-toggle-btn ${dailyTabletSide === 'planner' ? 'is-active' : ''}`}
                          onClick={() => selectDailyTabletSide('planner')}
                        >
                          Focus &amp; Schedule
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={dailyTabletSide === 'canvas'}
                          className={`spread-column-toggle-btn ${dailyTabletSide === 'canvas' ? 'is-active' : ''}`}
                          onClick={() => selectDailyTabletSide('canvas')}
                        >
                          Canvas
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={narrowColumn === 'left'}
                          className={`spread-column-toggle-btn ${narrowColumn === 'left' ? 'is-active' : ''}`}
                          onClick={() => selectNarrowColumn('left')}
                        >
                          {spreadColumnLabels[currentView]?.[0] ?? 'Left page'}
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={narrowColumn === 'right'}
                          className={`spread-column-toggle-btn ${narrowColumn === 'right' ? 'is-active' : ''}`}
                          onClick={() => selectNarrowColumn('right')}
                        >
                          {spreadColumnLabels[currentView]?.[1] ?? 'Right page'}
                        </button>
                      </>
                    )}
                  </div>
                )}
                {showSpreadSpine && !isNarrowSingleColumn && !(currentView === 'canvas' && isTabletOrSmaller) && (
                  <div className="notebook-spine" aria-hidden="true" />
                )}
                {renderPageRoutes()}
                <LuLuGuide
                  accountId={session.uid}
                  dockEnabled={isOrdinaryNavigationView || isTabletOrSmaller}
                  entries={ordinaryEntries}
                  onSelectEntry={handleSelectEntry}
                  onDockNavigate={handleOrdinaryNavigate}
                  currentView={currentView === 'leaves' ? 'journal' : currentView === 'compose' ? 'write' : currentView === 'model-settings' ? 'privacy-settings' : currentView === 'local-private' ? 'private-writing' : currentView}
                  privateAvailable={protectedMode && privateSurface && Date.now() < privateUntil}
                  canLeaveCurrentView={guideMayLeave(currentView)}
                  canStartDraft={!protectedMode && guideMayLeave(currentView)}
                  captureBlockReason={protectedMode ? 'Finish or leave this screen before starting another draft.' : !guideMayLeave(currentView) ? 'Finish or leave this screen before starting another draft.' : ''}
                  hasEntries={ordinaryEntries.length > 0}
                  ownerAiAccess={isVerifiedOwner}
                  judgeAccess={judgeAccess} judgeVoiceSeconds={judgeVoiceSeconds} judgeVoiceDailyLimit={judgeVoiceDailyLimit} judgeDecisionsPerDay={judgeDecisionsPerDay} judgeLuMessagesPerDay={judgeLuMessagesPerDay} judgeDecisionsUsedToday={judgeDecisionsUsedToday} judgeLuMessagesUsedToday={judgeLuMessagesUsedToday} judgeVoiceRefillAt={judgeVoiceRefillAt}
                  chatRequest={luChatRequest}
                  dailySubTab={currentView === 'canvas' ? (isDailyPhoneColumn ? dailyNarrowTab : isTabletOrSmaller ? dailyTabletSide : 'focus') : undefined}
                  stickerDrawerOpen={stickerDrawerOpen}
                  onToggleStickerDrawer={() => setStickerDrawerOpen(v => !v)}
                  onDailyAction={handleDailyDockAction}
                  onJudgeUsageRefresh={() => {if(development)return;void request<{judgeAccess:boolean;voiceSecondsRemaining?:number;voiceDailyLimit?:number;decisionsPerDay?:number|null;luMessagesPerDay?:number|null;decisionsUsedToday?:number;luMessagesUsedToday?:number;refillAvailableAt?:number|null}>('/judge/access').then(result=>{setJudgeAccess(result.judgeAccess===true);setJudgeVoiceSeconds(Number.isSafeInteger(result.voiceSecondsRemaining)?Math.max(0,result.voiceSecondsRemaining!):null);setJudgeVoiceDailyLimit(Number.isSafeInteger(result.voiceDailyLimit)?Math.max(0,result.voiceDailyLimit!):null);setJudgeDecisionsPerDay(Number.isSafeInteger(result.decisionsPerDay)?Math.max(0,result.decisionsPerDay!):null);setJudgeLuMessagesPerDay(Number.isSafeInteger(result.luMessagesPerDay)?Math.max(0,result.luMessagesPerDay!):null);setJudgeDecisionsUsedToday(Number.isSafeInteger(result.decisionsUsedToday)?Math.max(0,result.decisionsUsedToday!):0);setJudgeLuMessagesUsedToday(Number.isSafeInteger(result.luMessagesUsedToday)?Math.max(0,result.luMessagesUsedToday!):0);setJudgeVoiceRefillAt(typeof result.refillAvailableAt==='number'?result.refillAvailableAt:null);}).catch(()=>{});}}
                  onNavigate={handleLuLuNavigate}
                  onStartDraft={handleLuLuStartDraft}
                  onQuickAction={action => {
                    if (action !== 'private-content') {setQuickCapture(action);return;}
                    if (!guideMayLeave(currentViewRef.current) && !window.confirm('Opening private content leaves this screen. Unsaved changes may be lost. Continue?')) return;
                    if (protectedMode && Date.now() < privateUntil) setCurrentView('local-private');
                    else {setPendingView('local-private');setIsProtectedGateOpen(true);}
                  }}
                />
              </div>
            </div>
            {showDesktopPerimeterTabs && renderRightPerimeterRail()}
            {showDesktopPerimeterTabs && renderBottomPerimeterTabs()}
          </div>
        )}
      </div>

      {isVaultView && <LuLuGuide
        accountId={session.uid}
        dockEnabled={isOrdinaryNavigationView}
        entries={ordinaryEntries}
        onSelectEntry={handleSelectEntry}
        onDockNavigate={handleOrdinaryNavigate}
        currentView="vault"
        privateAvailable={protectedMode && privateSurface && Date.now() < privateUntil}
        canLeaveCurrentView={guideMayLeave(currentView)}
        canStartDraft={!protectedMode && guideMayLeave(currentView)}
        captureBlockReason={protectedMode ? 'Finish or leave this screen before starting another draft.' : !guideMayLeave(currentView) ? 'Finish or leave this screen before starting another draft.' : ''}
        hasEntries={ordinaryEntries.length > 0}
        ownerAiAccess={isVerifiedOwner}
        judgeAccess={judgeAccess} judgeVoiceSeconds={judgeVoiceSeconds} judgeVoiceDailyLimit={judgeVoiceDailyLimit} judgeDecisionsPerDay={judgeDecisionsPerDay} judgeLuMessagesPerDay={judgeLuMessagesPerDay} judgeDecisionsUsedToday={judgeDecisionsUsedToday} judgeLuMessagesUsedToday={judgeLuMessagesUsedToday} judgeVoiceRefillAt={judgeVoiceRefillAt}
        chatRequest={luChatRequest}
        onJudgeUsageRefresh={() => {if(development)return;void request<{judgeAccess:boolean;voiceSecondsRemaining?:number;voiceDailyLimit?:number;decisionsPerDay?:number|null;luMessagesPerDay?:number|null;decisionsUsedToday?:number;luMessagesUsedToday?:number;refillAvailableAt?:number|null}>('/judge/access').then(result=>{setJudgeAccess(result.judgeAccess===true);setJudgeVoiceSeconds(Number.isSafeInteger(result.voiceSecondsRemaining)?Math.max(0,result.voiceSecondsRemaining!):null);setJudgeVoiceDailyLimit(Number.isSafeInteger(result.voiceDailyLimit)?Math.max(0,result.voiceDailyLimit!):null);setJudgeDecisionsPerDay(Number.isSafeInteger(result.decisionsPerDay)?Math.max(0,result.decisionsPerDay!):null);setJudgeLuMessagesPerDay(Number.isSafeInteger(result.luMessagesPerDay)?Math.max(0,result.luMessagesPerDay!):null);setJudgeDecisionsUsedToday(Number.isSafeInteger(result.decisionsUsedToday)?Math.max(0,result.decisionsUsedToday!):0);setJudgeLuMessagesUsedToday(Number.isSafeInteger(result.luMessagesUsedToday)?Math.max(0,result.luMessagesUsedToday!):0);setJudgeVoiceRefillAt(typeof result.refillAvailableAt==='number'?result.refillAvailableAt:null);}).catch(()=>{});}}
        onNavigate={handleLuLuNavigate}
        onStartDraft={handleLuLuStartDraft}
        onQuickAction={action => {
          if (action !== 'private-content') {setQuickCapture(action);return;}
          if (!guideMayLeave(currentViewRef.current) && !window.confirm('Opening private content leaves this screen. Unsaved changes may be lost. Continue?')) return;
          if (protectedMode && Date.now() < privateUntil) setCurrentView('local-private');
          else {setPendingView('local-private');setIsProtectedGateOpen(true);}
        }}
      />}
      {quickCapture && accountSessionActive() && <PrivateQuickCapture key={quickCapture} mode={quickCapture} uid={session.uid} isAccountActive={accountSessionActive} onClose={()=>setQuickCapture(null)} />}

      {/* Biometric Passkey Modal (Screen C) */}
      <ProtectedGateModal
        isOpen={isProtectedGateOpen}
        onClose={() => {
          if(privateAuthority.current.until>0){handleExitProtected();return;}
          privateUnlockAttempt.current++;setIsProtectedGateOpen(false);setPendingView(null);setInspectorText('');
        }}
        onVerify={handleProtectedSuccess}
      />
    </div>
  );
}
