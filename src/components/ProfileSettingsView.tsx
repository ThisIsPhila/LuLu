import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, ChevronRight, LogOut, Moon, Palette, ShieldCheck, Sparkles, Type } from 'lucide-react';
import { NOTEBOOK_THEMES, type AppPreferences, type AppTheme, type NotebookTheme } from '../services/appPreferences';
import { ProfileAvatar } from './ProfileAvatar';
import { prepareProfilePhoto } from '../services/profilePhoto';
import { AccountLinkingPanel } from './AccountLinkingPanel';
import { AppUpdateSettings } from './AppUpdateNotice';
import { AppearanceChoices } from './AppearanceChoices';
import './ProfileSettingsView.css';

type Props = {
  preferences: AppPreferences;
  effectiveTheme: AppTheme;
  notebookTheme: NotebookTheme;
  onNotebookThemeChange: (theme: NotebookTheme) => void;
  appearanceStatus: string;
  onUseSystemAppearance: () => void;
  displayName: string;
  onDisplayNameChange: (name: string) => Promise<void>;
  photoUrl: string;
  onPhotoSave: (photo: string) => Promise<void>;
  uid: string;
  authMethod?: 'passkey' | 'email' | 'google';
  emailVerificationStatus?: 'sent' | 'failed';
  isPrivateSessionActive: () => boolean;
  judgeAccess: boolean;
  judgeVoiceSeconds: number|null;
  judgeVoiceDailyLimit: number|null;
  judgeDecisionsPerDay: number|null;
  judgeLuMessagesPerDay: number|null;
  judgeDecisionsUsedToday: number|null;
  judgeLuMessagesUsedToday: number|null;
  judgeVoiceRefillAt: number|null;
  isOwnerAccount: boolean;
  onOpenAiAccess: () => void;
  judgeInvitePending: boolean;
  onRetryJudgeInvite: () => void;
  onPreferencesChange: (preferences: AppPreferences) => void;
  onOpenModelSettings: () => void;
  onSignOut: () => void;
};

export function ProfileSettingsView({
  preferences,
  effectiveTheme,
  notebookTheme,
  onNotebookThemeChange,
  appearanceStatus,
  onUseSystemAppearance,
  displayName,
  onDisplayNameChange,
  photoUrl,
  onPhotoSave,
  uid,
  authMethod,
  emailVerificationStatus,
  isPrivateSessionActive,
  judgeAccess,
  judgeVoiceSeconds,
  judgeVoiceDailyLimit,
  judgeDecisionsPerDay,
  judgeLuMessagesPerDay,
  judgeDecisionsUsedToday,
  judgeLuMessagesUsedToday,
  judgeVoiceRefillAt,
  isOwnerAccount,
  onOpenAiAccess,
  judgeInvitePending,
  onRetryJudgeInvite,
  onPreferencesChange,
  onOpenModelSettings,
  onSignOut,
}: Props) {
  const [nameDraft, setNameDraft] = useState(displayName);
  const [nameStatus, setNameStatus] = useState('');
  useEffect(() => setNameDraft(displayName), [displayName]);
  const [photoDraft, setPhotoDraft] = useState('');
  const [photoStatus, setPhotoStatus] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  async function saveName() {
    setSavingName(true); setNameStatus('Saving…');
    try { await onDisplayNameChange(nameDraft.trim()); setNameStatus('Name saved on this device.'); }
    catch { setNameStatus('Could not save your name. Please try again.'); }
    finally { setSavingName(false); }
  }
  async function choosePhoto(file?: File) {
    if (!file) return;
    setPhotoStatus('Preparing photo…');
    try { setPhotoDraft(await prepareProfilePhoto(file)); setPhotoStatus('Photo ready to save.'); }
    catch (error) { setPhotoStatus(error instanceof Error ? error.message : 'Could not read this photo.'); }
  }
  async function savePhoto() {
    if (!photoDraft) return;
    setSavingPhoto(true); setPhotoStatus('Saving…');
    try { await onPhotoSave(photoDraft); setPhotoDraft(''); setPhotoStatus('Photo saved on this device.'); }
    catch { setPhotoStatus('Could not save your photo. Please try again.'); }
    finally { setSavingPhoto(false); }
  }
  return (
    <main className="profile-settings-page profile-settings-spread">
      {/* Left Page: Account & Sign-in Methods */}
      <section className="notebook-page notebook-page-left profile-settings-col" aria-label="Account settings">
        <header className="profile-settings-header">
          <span className="profile-settings-kicker">YOUR ACCOUNT</span>
          <h1>Profile &amp; settings</h1>
          <p>Choose how LuLu feels to use and review where your writing is kept.</p>
        </header>

        <div className="profile-settings-sections">
          <section className="profile-settings-section" aria-labelledby="account-heading">
            <h2 id="account-heading">Account</h2>
            <div className="profile-settings-card">
              <div className="profile-settings-name">
                <span className="profile-settings-copy"><strong>Profile photo</strong><small>Your Google photo is used when available. A photo you choose is saved encrypted on this device.</small></span>
                <span className="profile-photo-preview"><ProfileAvatar photoUrl={photoDraft || photoUrl} /></span>
                <label className="profile-photo-picker">Choose photo<input type="file" accept="image/*" onChange={event => {void choosePhoto(event.target.files?.[0]);event.currentTarget.value='';}} /></label>
                <button type="button" className="profile-save-button" disabled={savingPhoto || !photoDraft} onClick={() => void savePhoto()}>Save photo</button>
                <small className="profile-save-status" role="status">{photoStatus}</small>
              </div>
              <div className="profile-settings-name">
                <label htmlFor="profile-name" className="profile-settings-copy"><strong>Your name</strong><small>Used in your greeting and saved encrypted on this device.</small></label>
                <input id="profile-name" value={nameDraft} maxLength={80} autoComplete="given-name" onChange={event => {setNameDraft(event.target.value);setNameStatus('');}} placeholder="Add your name" />
                <button type="button" className="profile-save-button" disabled={savingName || nameDraft.trim() === displayName.trim()} onClick={() => void saveName()}>Save name</button>
                <small className="profile-save-status" role="status">{nameStatus || (displayName && nameDraft.trim() === displayName.trim() ? `Saved name: ${displayName}` : nameDraft.trim() !== displayName.trim() ? 'Unsaved changes' : 'No name saved yet')}</small>
              </div>
              <div className="profile-settings-row static-row">
                <span className="profile-settings-copy"><strong>Signed in to LuLu</strong><small>Your account is needed to open your journal.</small></span>
              </div>
              {judgeAccess && <div className="profile-settings-row static-row"><span className="profile-settings-copy"><strong>AI access</strong><small>Decisions: {judgeDecisionsPerDay===null?`unlimited · ${judgeDecisionsUsedToday ?? 0} used today`:`${judgeDecisionsUsedToday ?? 0} / ${judgeDecisionsPerDay} today`}. Lu text: {judgeLuMessagesPerDay===null?`unlimited · ${judgeLuMessagesUsedToday ?? 0} used today`:`${judgeLuMessagesUsedToday ?? 0} / ${judgeLuMessagesPerDay} today`}. Live voice: {judgeVoiceSeconds===null?'checking allowance…':`${Math.floor(judgeVoiceSeconds/60)}m ${String(judgeVoiceSeconds%60).padStart(2,'0')}s remaining`}{judgeVoiceDailyLimit!==null?` of ${Math.floor(judgeVoiceDailyLimit/60)}m ${String(judgeVoiceDailyLimit%60).padStart(2,'0')}s per 24 hours`:''}{judgeVoiceRefillAt?`. Refill by reopening the invite after ${new Date(judgeVoiceRefillAt).toLocaleString()}.`:'. One refill is available every 24 hours.'} Voice pauses after one minute without speech.</small></span><span className="profile-settings-status">Active</span></div>}
              {judgeInvitePending && <button className="profile-settings-link" type="button" onClick={onRetryJudgeInvite}><span className="profile-settings-copy"><strong>{judgeAccess?'Request voice refill':'Apply judge invitation'}</strong><small>{judgeAccess?'Use the saved shared invitation to refill voice time when the 24-hour wait is over.':'Link the shared invitation to this signed-in account.'}</small></span></button>}
              <button className="profile-settings-signout" type="button" onClick={onSignOut}>
                <LogOut size={17} aria-hidden="true" />
                Sign out
              </button>
              {isOwnerAccount && <button className="profile-settings-link" type="button" onClick={onOpenAiAccess}>
                <span className="profile-settings-icon"><Sparkles size={18} aria-hidden="true" /></span>
                <span className="profile-settings-copy"><strong>Owner controls for AI &amp; tester accounts</strong><small>Enable or disable AI by account and set Decisions, Lu text, and live voice limits.</small></span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>}
            </div>
          </section>
          <AccountLinkingPanel uid={uid} authMethod={authMethod} emailVerificationStatus={emailVerificationStatus} isPrivateSessionActive={isPrivateSessionActive} />
        </div>
      </section>

      {/* Right Page: Themes, Appearance, Privacy & Accessibility */}
      <section className="notebook-page notebook-page-right profile-settings-col" aria-label="Appearance, themes, and privacy settings">
        <div className="profile-settings-sections">
          <section className="profile-settings-section" aria-labelledby="start-view-heading">
            <h2 id="start-view-heading">Start view</h2>
            <label className="profile-settings-row">
              <span className="profile-settings-copy"><strong>Open on this device</strong></span>
              <select
                value={preferences.startView ?? 'home'}
                onChange={event => onPreferencesChange({...preferences, startView: event.target.value === 'canvas' ? 'canvas' : 'home'})}
              >
                <option value="home">Home</option>
                <option value="canvas">Daily</option>
              </select>
            </label>
            <label className="profile-settings-row">
              <span className="profile-settings-copy"><strong>Show demo journal and story entries</strong><small>Turning this off hides the samples and keeps any edits.</small></span>
              <input
                type="checkbox"
                checked={preferences.demoEntriesEnabled !== false}
                onChange={event => onPreferencesChange({...preferences, demoEntriesEnabled: event.target.checked})}
              />
            </label>
          </section>
          <section className="profile-settings-section" aria-labelledby="notebook-theme-heading">
            <h2 id="notebook-theme-heading">Notebook color theme</h2>
            <div className="profile-settings-card profile-theme-picker-card">
              <div className="profile-settings-row static-row">
                <span className="profile-settings-icon"><Palette size={18} aria-hidden="true" /></span>
                <span className="profile-settings-copy">
                  <strong>Cover &amp; desk palette</strong>
                  <small>Switch between Slate Studio, Warm Beige, and Deep Forest across your notebook.</small>
                </span>
              </div>
              <div className="profile-theme-grid" role="radiogroup" aria-label="Notebook color theme">
                {NOTEBOOK_THEMES.map(theme => {
                  const active = notebookTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`profile-theme-option ${active ? 'is-active' : ''}`}
                      onClick={() => onNotebookThemeChange(theme.id)}
                    >
                      <span className="profile-theme-swatches" aria-hidden="true">
                        {theme.swatches.map(hex => <i key={hex} style={{ backgroundColor: hex }} />)}
                      </span>
                      <span className="profile-theme-label">
                        <strong>{theme.label}</strong>
                        <small>{theme.shortLabel}</small>
                      </span>
                      {active && <Check size={14} className="profile-theme-check" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="profile-settings-section" aria-labelledby="appearance-heading">
            <h2 id="appearance-heading">Appearance</h2>
            <div className="profile-settings-card">
              <div className="profile-settings-row">
                <span className="profile-settings-icon"><Moon size={18} aria-hidden="true" /></span>
                <span className="profile-settings-copy"><strong>Dark mode</strong><small>Harmonize your selected notebook theme into dark mode across the app.</small></span>
                <input
                  className="profile-settings-toggle"
                  type="checkbox"
                  role="switch"
                  aria-label="Dark mode"
                  checked={effectiveTheme === 'dark'}
                  onChange={event => onPreferencesChange({ ...preferences, theme: event.target.checked ? 'dark' : 'light', themeSet: true })}
                />
              </div>
              <div className="profile-settings-row appearance-system-row">
                <span className="profile-settings-copy"><strong>System and account preference</strong><small>This device takes priority, followed by your account setting, then your system setting.</small></span>
                <button type="button" className="profile-use-system" onClick={onUseSystemAppearance} disabled={preferences.themeSet && preferences.theme === 'system'} aria-pressed={preferences.themeSet && preferences.theme === 'system'}>Use system appearance</button>
              </div>
              {appearanceStatus && <p className="profile-settings-appearance-status" role="status">{appearanceStatus}</p>}
              <div className="profile-settings-row static-row">
                <span className="profile-settings-copy"><strong>Language</strong><small>English is currently available.</small></span>
                <span className="profile-settings-value">English</span>
              </div>
            </div>
          </section>

          <section className="profile-settings-section" aria-labelledby="privacy-heading">
            <h2 id="privacy-heading">Privacy &amp; storage</h2>
            <div className="profile-settings-card">
              <div className="profile-settings-row static-row">
                <span className="profile-settings-copy"><strong>Everyday journal</strong><small>Your ordinary entries are stored with your LuLu account.</small></span>
                <span className="profile-settings-status">Account</span>
              </div>
              <button className="profile-settings-link" type="button" onClick={onOpenModelSettings}>
                <span className="profile-settings-copy"><strong>Privacy processing</strong><small>See how the demo detects details on this device and uses the cloud.</small></span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <p className="profile-settings-note">Readable exports and encrypted backups are prepared from a saved record. They are not automatic account backups.</p>
            </div>
          </section>

          <AppearanceChoices />

          <section className="profile-settings-section" aria-labelledby="accessibility-heading">
            <h2 id="accessibility-heading">Accessibility</h2>
            <div className="profile-settings-card">
              <div className="profile-settings-row static-row">
                <span className="profile-settings-icon"><Type size={18} aria-hidden="true" /></span>
                <span className="profile-settings-copy"><strong>Text size</strong><small>Use your device or browser text-size controls to enlarge LuLu.</small></span>
              </div>
              <div className="profile-settings-row">
                <span className="profile-settings-icon"><ShieldCheck size={18} aria-hidden="true" /></span>
                <span className="profile-settings-copy"><strong>Reduce motion</strong><small>Limit animation and movement in LuLu on this device.</small></span>
                <input
                  className="profile-settings-toggle"
                  type="checkbox"
                  role="switch"
                  aria-label="Reduce motion"
                  checked={preferences.reduceMotion}
                  onChange={event => onPreferencesChange({ ...preferences, reduceMotion: event.target.checked })}
                />
              </div>
            </div>
          </section>

          {Capacitor.isNativePlatform() && <AppUpdateSettings />}
        </div>
      </section>
    </main>
  );
}
