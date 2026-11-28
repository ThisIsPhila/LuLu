import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  LayoutGrid,
  Library,
  LockKeyhole,
  LogOut,
  Menu,
  Mic,
  Palette,
  PenLine,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { NOTEBOOK_THEMES, type NotebookTheme } from '../services/appPreferences';
import './LandingPage.css';

const signInUrl = '/?auth=signin';
const androidUrl = 'https://github.com/ThisIsPhila/LuLu/releases/tag/android-ios-preview-2026-10-27';

type LandingPageProps = {
  onSignIn?: () => void;
  onCreateAccount?: () => void;
  onDevelopmentEnter?: () => void;
};

function EntryAction({ action, href, className, children }: { action?: () => void; href: string; className: string; children: ReactNode }) {
  if (action) return <button type="button" className={className} onClick={action}>{children}</button>;
  return <a className={className} href={href}>{children}</a>;
}

/** Lu, the companion: the brand orb with blinking eyes. Sized by the parent's font-size. */
function LuFace({ className = '' }: { className?: string }) {
  return (
    <span className={`lp-lu ${className}`} aria-hidden="true">
      <span className="lp-lu-sphere" />
      <span className="lp-lu-eyes"><i /><i /></span>
    </span>
  );
}

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`lp-wordmark ${className}`}>
      <img src="/media/brand/lulu-wordmark-black.png" alt="LuLu" />
      <span className="lp-wordmark-note">Note</span>
    </span>
  );
}

const previewScreens = [
  {
    name: 'Everyday Cover',
    tabCls: 'lp-tab--t0',
    icon: BookOpen,
    heading: 'The long way home',
    context: 'Everyday Cover · Genuine daily notebook & canvas',
    note: 'On the surface, LuLu is a calm tactile notebook for daily reflections, stories, tasks, stickers, and weekly planning. Nothing signals a hidden vault or safety tool.',
    items: [['Surface layer', 'Journal, Stories & Canvas'], ['Quick capture', 'Notes, tasks, photos & voice']],
  },
  {
    name: 'Secret Documentation',
    tabCls: 'lp-tab--t1',
    icon: Fingerprint,
    heading: 'A separate encrypted vault',
    context: 'Secret Documentation · Passkey-locked & encrypted',
    note: 'Verify with a passkey to open a discreet private journal. Record dated incidents, voice notes, and photos encrypted on-device with AES-GCM, then leave instantly with Quick Exit.',
    items: [['Access gate', 'Passkey / biometric unlock'], ['Quick exit', 'Instant return to everyday pages']],
  },
  {
    name: 'Conceal & Reveal',
    tabCls: 'lp-tab--t2',
    icon: EyeOff,
    heading: 'Protected in plain sight',
    context: 'Conceal & Reveal · Contextual identity replacement',
    note: 'Identifying names, places, times, and organisations are replaced consistently and shifted from 1st to 3rd person. When unlocked, reveal original details inline to verify or edit.',
    items: [['Concealed copy', 'Consistent pseudonyms & 3rd person'], ['Original reveal', 'Highlighted inline when unlocked']],
  },
  {
    name: 'Selective Disclosure',
    tabCls: 'lp-tab--t3',
    icon: ShieldCheck,
    heading: 'Share only what you choose',
    context: 'Selective Disclosure · Review before copying',
    note: 'Before sharing with a social worker, clinic, or trusted person, inspect a separate disclosure copy side-by-side against the saved revision—keeping the original in your vault.',
    items: [['Revision lock', 'Bound to exact saved entry'], ['Recipient control', 'Manual copy, never auto-sent']],
  },
  {
    name: 'SA Support & Lu',
    tabCls: 'lp-tab--t4',
    icon: PhoneCall,
    heading: 'Support when you are ready',
    context: 'SA Support & Lu · Local guidance & directory',
    note: 'Browse source-linked South African helplines (GBV Command Centre, SAPS, LifeLine, Childline, SADAG) and ask Lu—with scrubbed text—to help organise thoughts or find resources.',
    items: [['SA Directory', '0800 428 428 · 10111 · SADAG'], ['Lu assistant', 'Works from concealed text only']],
  },
] as const;

const PRIVACY_DEMO_PAIRS = [
  { original: 'Rosebank', replacement: 'Maboneng', type: 'Place', tone: 'blue' },
  { original: 'David', replacement: 'Sipho', type: 'Person', tone: 'yellow' },
  { original: '9:00 pm', replacement: 'Blue Moon', type: 'Time', tone: 'coral' },
  { original: 'Apex Freight', replacement: 'Vukani Logistics', type: 'Organisation', tone: 'cream' },
] as const;

function NotebookSpreadPreview({ activeTheme }: { activeTheme: NotebookTheme }) {
  const [selected, setSelected] = useState(0);
  const [privacyView, setPrivacyView] = useState<'concealed' | 'original'>('concealed');
  const [quickExitFlash, setQuickExitFlash] = useState(false);
  const quickExitTimerRef = useRef<number | null>(null);
  const screen = previewScreens[selected];

  useEffect(() => {
    return () => {
      if (quickExitTimerRef.current !== null) {
        window.clearTimeout(quickExitTimerRef.current);
      }
    };
  }, []);

  const handleSelectScreen = (index: number) => {
    setSelected(index);
    setQuickExitFlash(false);
    if (quickExitTimerRef.current !== null) {
      window.clearTimeout(quickExitTimerRef.current);
      quickExitTimerRef.current = null;
    }
    if (previewScreens[index]?.name === 'Conceal & Reveal') {
      setPrivacyView('original');
    }
  };

  const handleQuickExitDemo = () => {
    setSelected(0);
    setPrivacyView('concealed');
    setQuickExitFlash(true);
    if (quickExitTimerRef.current !== null) {
      window.clearTimeout(quickExitTimerRef.current);
    }
    quickExitTimerRef.current = window.setTimeout(() => {
      setQuickExitFlash(false);
      quickExitTimerRef.current = null;
    }, 2600);
  };

  return (
    <div className="lp-notebook-assembly" data-preview-theme={activeTheme} aria-label="Interactive notebook preview of LuLu Note">
      <div className="lp-notebook-cover">
        <div className="lp-notebook-spread">
          {/* Left Page: Active LuLu Capability */}
          <div className="lp-spread-page lp-spread-left">
            <div className="lp-spread-bar">
              <Wordmark />
              <span className="lp-spread-badge">
                <Sparkles size={12} aria-hidden="true" />
                {NOTEBOOK_THEMES.find(t => t.id === activeTheme)?.label ?? 'Slate Studio'}
              </span>
            </div>

            <div className="lp-spread-nav-mobile" role="tablist" aria-label="Preview capabilities">
              {previewScreens.map(({ name, icon: Icon }, index) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={index === selected}
                  className={index === selected ? 'is-active' : undefined}
                  onClick={() => handleSelectScreen(index)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{name}</span>
                </button>
              ))}
            </div>

            <div className="lp-preview-panel" id="lp-preview-content" aria-live="polite">
              <p className="lp-preview-context">{screen.context}</p>
              <h2 className="lp-preview-heading">
                <span className="lp-highlighter-strip">{screen.heading}</span>
              </h2>
              <p className="lp-preview-note">{screen.note}</p>
              <div className="lp-preview-cards">
                {screen.items.map(([label, value]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lp-notebook-spine" aria-hidden="true" />

          {/* Right Page: Interactive Original vs Concealed Privacy Demo + Quick Exit */}
          <div className="lp-spread-page lp-spread-right">
            <div className="lp-demo-head">
              <div>
                <span className="lp-demo-kicker">INTERACTIVE PRIVACY PREVIEW</span>
                <h3 className="lp-demo-title">Original vs. Concealed</h3>
              </div>
              <div className="lp-demo-actions-row">
                <div className="lp-demo-toggle" role="group" aria-label="Toggle privacy preview mode">
                  <button
                    type="button"
                    className={privacyView === 'original' ? 'is-active' : undefined}
                    aria-pressed={privacyView === 'original'}
                    onClick={() => setPrivacyView('original')}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Original</span>
                  </button>
                  <button
                    type="button"
                    className={privacyView === 'concealed' ? 'is-active' : undefined}
                    aria-pressed={privacyView === 'concealed'}
                    onClick={() => setPrivacyView('concealed')}
                  >
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Concealed</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="lp-quick-exit-chip"
                  onClick={handleQuickExitDemo}
                  title="Simulate Quick Exit back to the ordinary notebook cover"
                >
                  <LogOut size={12} aria-hidden="true" />
                  <span>Quick Exit</span>
                </button>
              </div>
            </div>

            {quickExitFlash && (
              <div className="lp-quick-exit-notice" role="status">
                Returned instantly to Everyday Cover with concealed text active.
              </div>
            )}

            <div className={`lp-demo-paper ${privacyView === 'original' ? 'is-original' : 'is-reviewed'}`}>
              <div className="lp-demo-paper-meta">
                <span>{privacyView === 'original' ? 'Original entry (encrypted vault)' : 'Concealed copy (safe in plain sight)'}</span>
                <span className="lp-demo-pill-count">4 entities · 1st → 3rd person</span>
              </div>

              {privacyView === 'original' ? (
                <p className="lp-demo-prose">
                  After leaving <mark className="lp-mark lp-mark--blue">Rosebank <small>Place</small></mark>,{' '}
                  <mark className="lp-mark lp-mark--slate">I <small>1st</small></mark> called{' '}
                  <mark className="lp-mark lp-mark--yellow">David <small>Person</small></mark> at{' '}
                  <mark className="lp-mark lp-mark--coral">9:00 pm <small>Time</small></mark> near{' '}
                  <mark className="lp-mark lp-mark--cream">Apex Freight <small>Org</small></mark>. I wanted someone to know where I was.
                </p>
              ) : (
                <p className="lp-demo-prose">
                  After leaving <mark className="lp-mark lp-mark--blue">Maboneng <small>Place</small></mark>,{' '}
                  <mark className="lp-mark lp-mark--slate">she <small>3rd</small></mark> called{' '}
                  <mark className="lp-mark lp-mark--yellow">Sipho <small>Person</small></mark> at{' '}
                  <mark className="lp-mark lp-mark--coral">Blue Moon <small>Time</small></mark> near{' '}
                  <mark className="lp-mark lp-mark--cream">Vukani Logistics <small>Org</small></mark>. She wanted someone to know where she was.
                </p>
              )}

              <div className="lp-demo-ledger" aria-label="Detected entity replacements">
                {PRIVACY_DEMO_PAIRS.map((pair) => (
                  <div key={pair.original} className={`lp-demo-chip lp-demo-chip--${pair.tone}`}>
                    <span className="lp-demo-chip-type">{pair.type}</span>
                    <span className="lp-demo-chip-map">
                      {privacyView === 'original' ? (
                        <>
                          <strong>{pair.original}</strong>
                          <span aria-hidden="true">→</span>
                          <span>{pair.replacement}</span>
                        </>
                      ) : (
                        <>
                          <del>{pair.original}</del>
                          <span aria-hidden="true">→</span>
                          <strong>{pair.replacement}</strong>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Physical Tucked Perimeter Bottom Tabs (Desktop) */}
      <div className="lp-perimeter-bottom" role="tablist" aria-label="Explore notebook capabilities">
        <div className="lp-perimeter-group">
          {previewScreens.map(({ name, tabCls }, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={index === selected}
              aria-controls="lp-preview-content"
              className={`lp-bottom-tab ${tabCls} ${index === selected ? 'is-active' : ''}`}
              onClick={() => handleSelectScreen(index)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Header({ onSignIn }: { onSignIn?: () => void }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['Why secrecy matters', '#why'],
    ['Capabilities', '#capabilities'],
    ['Themes', '#themes'],
    ['Meet Lu', '#lu'],
    ['Private vault', '#private'],
  ] as const;
  return (
    <header className="lp-header">
      <a className="lp-brand" href="#top" aria-label="LuLu Note, back to the top of the page"><Wordmark /></a>
      <nav id="lp-nav" className={open ? 'is-open' : ''} aria-label="Page sections">
        {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
      </nav>
      <div className="lp-header-actions">
        <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark lp-btn-sm lp-header-cta">
          <span className="lp-cta-full">Open LuLu Note</span>
          <span className="lp-cta-compact">Open LuLu</span>
        </EntryAction>
        <button
          type="button"
          className="lp-menu"
          onClick={() => setOpen(value => !value)}
          aria-expanded={open}
          aria-controls="lp-nav"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}

export default function LandingPage({ onSignIn, onCreateAccount, onDevelopmentEnter }: LandingPageProps = {}) {
  const [previewTheme, setPreviewTheme] = useState<NotebookTheme>('slate');

  return (
    <div className="lp-page" id="top" data-notebook-theme={previewTheme}>
      <Header onSignIn={onSignIn} />
      <main>
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-hero-pill">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>FNB App of the Year Hackathon · GBV Survivor Protection</span>
          </div>
          <h1 id="lp-hero-title">An everyday notebook that protects your story in plain sight.</h1>
          <p className="lp-hero-intro">
            Obvious &ldquo;safety&rdquo; or &ldquo;panic&rdquo; apps can put a survivor in danger if someone checks their phone.
            LuLu looks, feels, and works like a genuine daily notebook and storybook—while keeping passkey-locked
            documentation, contextual identity concealment, and South African GBV support quietly hidden inside.
          </p>

          <NotebookSpreadPreview activeTheme={previewTheme} />

          <div className="lp-hero-dock">
            <div className="lp-actions lp-actions-center">
              <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark">
                Start your notebook <ArrowRight size={18} />
              </EntryAction>
              {onCreateAccount && (
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onCreateAccount}>
                  Create account
                </button>
              )}
              <a className="lp-btn lp-btn-ghost" href="#why">Why secrecy matters</a>
              {onDevelopmentEnter && (
                <button type="button" className="lp-btn lp-btn-ghost" onClick={onDevelopmentEnter}>
                  Local preview
                </button>
              )}
            </div>
            <p>Web app &amp; Android preview · Built by Team KHÔRA for the GBV response challenge.</p>
          </div>
        </section>

        {/* 1. The Problem & Why Secrecy Matters */}
        <section className="lp-purpose" id="why" aria-labelledby="lp-why-title">
          <div className="lp-heading">
            <p className="lp-kicker">1 · The Problem &amp; Why Secrecy Matters</p>
            <h2 id="lp-why-title">Safety tools fail when they look like safety tools.</h2>
            <p>
              Built for the FNB App of the Year Hackathon&apos;s Gender-Based Violence (GBV) response prompt:
              survivors often share devices or face phone inspections by an abusive partner. A dedicated
              SOS or evidence app can escalate risk the moment an icon or notification is spotted.
            </p>
          </div>
          <div className="lp-steps lp-experience-steps">
            <article className="lp-step">
              <BookOpen size={24} aria-hidden="true" />
              <h3>Genuine everyday cover</h3>
              <p>Use LuLu every day for journals, stories, weekly planning, canvas stickers, notes, and tasks—so the app is authentically ordinary at a glance.</p>
            </article>
            <article className="lp-step">
              <ShieldAlert size={24} aria-hidden="true" />
              <h3>No suspicious alerts</h3>
              <p>Protected entries stay excluded from ordinary search, dashboards, and summaries. No red badges or obvious safety branding appear on ordinary screens.</p>
            </article>
            <article className="lp-step">
              <LockKeyhole size={24} aria-hidden="true" />
              <h3>Passkey-gated vault</h3>
              <p>When it is safe, unlock a separate encrypted space with your passkey to record dates, exact wording, photos, and audio in browser-isolated AES-GCM storage.</p>
            </article>
            <article className="lp-step">
              <LogOut size={24} aria-hidden="true" />
              <h3>Instant Quick Exit</h3>
              <p>Tap Quick Exit or press Escape at any moment to clear decrypted originals from memory and return immediately to the everyday notebook.</p>
            </article>
          </div>
        </section>

        {/* 2. Core Capabilities */}
        <section className="lp-section" id="capabilities" aria-labelledby="lp-capabilities-title">
          <div className="lp-heading">
            <p className="lp-kicker">2 · Core Capabilities</p>
            <h2 id="lp-capabilities-title">Five layers designed around survivor agency.</h2>
            <p>
              Every capability serves everyday life first and confidential protection second—giving you full
              control over what is written, concealed, revealed, or shared.
            </p>
          </div>

          <div className="lp-capabilities-grid">
            <article className="lp-cap-card">
              <span className="lp-tile-icon"><LayoutGrid size={20} aria-hidden="true" /></span>
              <h3>Everyday Notebook &amp; Canvas</h3>
              <p>Two-page tactile spreads with Journal, Stories, Library, weekly Canvas with draggable sticky notes &amp; stickers, and a writing Dashboard.</p>
            </article>
            <article className="lp-cap-card">
              <span className="lp-tile-icon"><LockKeyhole size={20} aria-hidden="true" /></span>
              <h3>Secret Encrypted Vault &amp; Quick Exit</h3>
              <p>Passkey-gated private records, encrypted photos &amp; voice capture, paragraph-by-paragraph reveal, and one-tap Quick Exit back to ordinary pages.</p>
            </article>
            <article className="lp-cap-card">
              <span className="lp-tile-icon"><EyeOff size={20} aria-hidden="true" /></span>
              <h3>Contextual Concealment &amp; Original Reveal</h3>
              <p>Automatically substitute names, locations, organisations, and times with consistent aliases and 3rd-person distance—and reveal originals inline when unlocked.</p>
            </article>
            <article className="lp-cap-card">
              <span className="lp-tile-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
              <h3>Selective Disclosure Review</h3>
              <p>Prepare a revision-bound disclosure copy, inspect every remaining identifier side-by-side, and copy manually only when you decide to share.</p>
            </article>
            <article className="lp-cap-card lp-cap-card--wide">
              <span className="lp-tile-icon"><PhoneCall size={20} aria-hidden="true" /></span>
              <h3>Lu Companion &amp; South African Support Directory</h3>
              <p>Browse verified South African support lines (GBV Command Centre 0800 428 428, SAPS 10111, Childline 116, LifeLine, SADAG), save private trusted contacts, and chat with Lu using concealed text.</p>
            </article>
          </div>
        </section>

        {/* 3. Interactive Theme Preview */}
        <section className="lp-section" id="themes" aria-labelledby="lp-themes-title">
          <div className="lp-theme-showcase">
            <div className="lp-heading" style={{ marginBottom: 0 }}>
              <p className="lp-kicker">3 · Interactive Theme Preview</p>
              <h2 id="lp-themes-title">Make your notebook look unmistakably yours.</h2>
              <p>
                Switch between Slate Studio, Warm Beige, and Deep Forest right here to preview how LuLu&apos;s
                desk, hardcover bezel, paper, and highlighter adapt across the landing spread and inside the app.
              </p>
            </div>

            <div className="lp-theme-cards" role="radiogroup" aria-label="Preview notebook color theme">
              {NOTEBOOK_THEMES.map(theme => {
                const isActive = previewTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`lp-theme-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => setPreviewTheme(theme.id)}
                  >
                    <div className="lp-theme-swatches" aria-hidden="true">
                      {theme.swatches.map(hex => (
                        <span key={hex} style={{ backgroundColor: hex }} />
                      ))}
                    </div>
                    <div className="lp-theme-meta">
                      <strong>{theme.label}</strong>
                      <small>{theme.description}</small>
                    </div>
                    <span className="lp-theme-status">
                      {isActive ? <><Check size={13} aria-hidden="true" /> Active</> : 'Preview'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="lp-lu-section" id="lu" aria-labelledby="lp-lu-title">
          <div className="lp-lu-copy">
            <p className="lp-kicker">Meet Lu</p>
            <h2 id="lp-lu-title">An AI companion inside your notebook.</h2>
            <p>
              Open Lu to search ordinary entries, navigate the notebook, or start a draft you review before saving.
              Protected entries remain outside ordinary search, and privacy-processed text keeps identifying details concealed.
            </p>
            <figure className="lp-lu-example">
              <figcaption>Try asking Lu</figcaption>
              <blockquote>“Find the page where I wrote about the bookshop.”</blockquote>
            </figure>
          </div>
          <div className="lp-lu-stage" aria-hidden="true">
            <span className="lp-lu-ring" />
            <LuFace className="lp-lu-big" />
            <span className="lp-wheel lp-wheel-1"><Mic size={20} /><small>Dictate</small></span>
            <span className="lp-wheel lp-wheel-2"><Camera size={20} /><small>Photo</small></span>
            <span className="lp-wheel lp-wheel-3"><BookOpen size={20} /><small>Journal</small></span>
            <span className="lp-wheel lp-wheel-4"><Library size={20} /><small>Library</small></span>
          </div>
        </section>

        <section className="lp-private" id="private" aria-labelledby="lp-private-title">
          <div className="lp-private-inner">
            <div className="lp-private-copy">
              <p className="lp-kicker lp-kicker-light">The private section</p>
              <h2 id="lp-private-title">Some pages are only for you.</h2>
              <p>Inside the notebook there is a section that stays closed until you open it with your passkey. You choose when to enter, and you can leave at once.</p>
              <ul className="lp-points">
                <li><Fingerprint size={20} /><div><b>Passkey to open</b><span>Verify before any private entry appears.</span></div></li>
                <li><EyeOff size={20} /><div><b>Reveal one paragraph at a time</b><span>Open the paragraph you’re editing while the rest stay concealed.</span></div></li>
                <li><LogOut size={20} /><div><b>Quick exit</b><span>Close the private view immediately and return to your ordinary journal.</span></div></li>
                <li><LockKeyhole size={20} /><div><b>Encrypted on this device</b><span>Private entries and media are encrypted with a key kept on this device.</span></div></li>
              </ul>
            </div>
            <div className="lp-lockcard" aria-hidden="true">
              <div className="lp-lockcard-lines"><i /><i /><i /><i /><i /></div>
              <div className="lp-lockcard-veil">
                <span className="lp-lockcard-icon"><LockKeyhole size={26} /></span>
                <b>Private section</b>
                <span className="lp-lockcard-btn"><Fingerprint size={16} /> Open with passkey</span>
              </div>
            </div>
          </div>
          <p className="lp-limit">
            <b>A limit to know.</b> The key that opens private entries is held in this browser, so clearing site data can make them unreadable. Export what you need to keep. LuLu Note helps you document and organise—it does not replace emergency services, legal advice, or professional care.
          </p>
        </section>

        <section className="lp-section" id="technology" aria-labelledby="lp-technology-title">
          <div className="lp-heading">
            <h2 id="lp-technology-title">What happens to your words.</h2>
            <p>Saving privately, preparing a disclosure copy, and using the optional cloud review are separate, explicit actions.</p>
          </div>
          <div className="lp-steps lp-technology">
            <article className="lp-step">
              <LockKeyhole size={24} aria-hidden="true" />
              <h3>Keep the original</h3>
              <p>New protected records and media use AES-GCM encryption in browser storage behind passkey verification, never mixed into ordinary documents.</p>
            </article>
            <article className="lp-step">
              <EyeOff size={24} aria-hidden="true" />
              <h3>Review a separate copy</h3>
              <p>Prepare a copy bound to a specific saved revision. Inspect the wording and identifying details before copying it manually.</p>
            </article>
            <article className="lp-step">
              <Search size={24} aria-hidden="true" />
              <h3>Explore optional cloud review</h3>
              <p>With invitation access, the cloud privacy service suggests entity replacements, and the Decisions demo flags possible patterns from scrubbed text.</p>
            </article>
          </div>
        </section>

        <section className="lp-section lp-faq" id="questions" aria-labelledby="lp-questions-title">
          <div className="lp-heading">
            <h2 id="lp-questions-title">Questions before you start.</h2>
          </div>
          <details>
            <summary>Can I use it as an ordinary notebook?</summary>
            <p>Yes. Journal, Stories, Library, Canvas, Dashboard, notes, and tasks work as a full everyday notebook. Protected writing opens only when you choose.</p>
          </details>
          <details>
            <summary>Does Lu read my private entries?</summary>
            <p>No. Lu searches ordinary entries only. In the optional cloud privacy demo, the privacy service receives only text you explicitly submit for review.</p>
          </details>
          <details>
            <summary>What does Quick exit hide?</summary>
            <p>Quick exit closes LuLu’s protected view, drops unlocked state from memory, and returns you to ordinary writing. Browser history or device-level monitoring can still be visible.</p>
          </details>
          <details>
            <summary>Will LuLu contact someone for me?</summary>
            <p>No. LuLu provides verified South African helplines and lets you store trusted contacts privately. Reaching out or sharing a copy is always your decision.</p>
          </details>
        </section>

        <section className="lp-cta" id="get-app" aria-labelledby="lp-cta-title">
          <LuFace className="lp-cta-lu" />
          <h2 id="lp-cta-title">Start your notebook today.</h2>
          <p>Open it on the web in seconds, or take the Android preview with you.</p>
          <div className="lp-actions lp-actions-center">
            <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark">
              Open LuLu Note <ArrowRight size={18} />
            </EntryAction>
            {onCreateAccount ? (
              <button type="button" className="lp-btn lp-btn-ghost" onClick={onCreateAccount}>Create an account</button>
            ) : (
              <a className="lp-btn lp-btn-ghost" href={signInUrl}>Create an account</a>
            )}
            <a className="lp-btn lp-btn-ghost" href={androidUrl}>Android preview <Smartphone size={18} aria-hidden="true" /></a>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <Wordmark />
        <p>Your story. Your safety. Your choice.</p>
        <nav aria-label="Footer">
          <a href="#why">Why secrecy matters</a>
          <a href="#capabilities">Capabilities</a>
          <a href="#themes">Themes</a>
          <a href="#lu">Meet Lu</a>
          <a href="#private">Private section</a>
          <a href="#questions">Questions</a>
          {onSignIn ? <button type="button" onClick={onSignIn}>Open app</button> : <a href={signInUrl}>Open app</a>}
        </nav>
        <small>Team KHÔRA · FNB App of the Year Hackathon 2026</small>
      </footer>
    </div>
  );
}
