import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  EyeOff,
  Fingerprint,
  Leaf,
  Library,
  ListChecks,
  LockKeyhole,
  Menu,
  Mic,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import './LuOrb.css';
import './LandingPage.css';
import { LuEyes } from './LuEyes';

const signInUrl = '/?auth=signin';
const androidUrl = 'https://github.com/ThisIsPhila/LuLu/releases/tag/android-ios-preview-2026-10-27';

type LandingPageProps = {
  onSignIn?: () => void;
  onCreateAccount?: () => void;
};

function EntryAction({ action, href, className, children }: { action?: () => void; href: string; className: string; children: ReactNode }) {
  if (action) return <button type="button" className={className} onClick={action}>{children}</button>;
  return <a className={className} href={href}>{children}</a>;
}

const keepItems = [
  { icon: BookOpen, title: 'Journal and stories', copy: 'Write daily entries, then gather related pieces into a story you can read in order.' },
  { icon: ListChecks, title: 'Notes and tasks', copy: 'Keep notes and a task list next to the pages they belong to, not in a separate app.' },
  { icon: Camera, title: 'Photos and voice', copy: 'Attach a photo or a voice note to an entry, so the words and the moment stay together.' },
  { icon: Search, title: 'Search and library', copy: 'Search your own words and browse entries, notes and tasks from one library.' },
];

const privateItems = [
  { icon: Fingerprint, title: 'Passkey to open', copy: 'Verify with your passkey before private entries appear.' },
  { icon: EyeOff, title: 'Quick exit', copy: 'Leave at once and return to your ordinary journal.' },
  { icon: LockKeyhole, title: 'Encrypted on this device', copy: 'Private entries are encrypted in this browser with a key kept on this device.' },
];

function LuOrbVisual({ large = false }: { large?: boolean }) {
  return (
    <span className={`lu-orb-widget lp-real-orb ${large ? 'is-large' : ''}`} aria-hidden="true">
      <span className="lu-orb-sphere lp-real-sphere" />
      <LuEyes />
    </span>
  );
}

function NotebookPage() {
  return (
    <div
      className="lp-notebook"
      role="img"
      aria-label="Illustration of a LuLu notebook page with coloured tabs on its edge, a dated entry, a checked task list, a handwritten note, a taped photo and a sticker."
    >
      <div className="lp-page-sheet" aria-hidden="true">
        <div className="lp-tabs">
          <span className="lp-tab lp-tab-journal">Journal</span>
          <span className="lp-tab lp-tab-stories">Stories</span>
          <span className="lp-tab lp-tab-tasks">Tasks</span>
          <span className="lp-tab lp-tab-private"><LockKeyhole size={12} />Private</span>
        </div>
        <p className="lp-sheet-date">Tuesday, 3 November</p>
        <p className="lp-sheet-title">A slow morning</p>
        <p className="lp-sheet-line">The kettle, the window open, and a short list I actually want to finish.</p>
        <ul className="lp-sheet-tasks">
          <li className="is-done"><span><Check size={13} /></span>Call the bookshop</li>
          <li className="is-done"><span><Check size={13} /></span>Return the library books</li>
          <li><span /> Record a voice note for Sunday</li>
        </ul>
        <p className="lp-handwritten">keep the photo from Saturday!</p>
        <figure className="lp-photo">
          <img src="/media/brand/journal-still-life.jpg" alt="" />
          <span className="lp-tape" />
        </figure>
        <span className="lp-sticker"><Leaf size={22} /></span>
      </div>
    </div>
  );
}

function Header({ onSignIn }: { onSignIn?: () => void }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['Notebook', '#notebook'],
    ['Private section', '#private'],
    ['Meet Lu', '#lu'],
    ['Get the app', '#get-app'],
  ] as const;
  return (
    <header className="lp-header">
      <a className="lp-brand" href="#top" aria-label="LuLu, back to the top of the page">
        <img src="/media/brand/lulu-wordmark-black.png" alt="LuLu" />
      </a>
      <nav id="lp-nav" className={open ? 'is-open' : ''} aria-label="Page sections">
        {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
      </nav>
      <div className="lp-header-actions">
        <EntryAction action={onSignIn} href={signInUrl} className="lp-button lp-button-small">Open LuLu</EntryAction>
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

export default function LandingPage({ onSignIn, onCreateAccount }: LandingPageProps = {}) {
  return (
    <div className="lp-page" id="top">
      <Header onSignIn={onSignIn} />
      <main>
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-hero-copy">
            <p className="lp-eyebrow">Your story, your safety, your choice.</p>
            <h1 id="lp-hero-title">A digital notebook for your journal, stories and tasks.</h1>
            <p className="lp-hero-lead">
              Write each day, gather entries into stories, keep photos and voice notes with them, and open a protected private section only when you choose.
            </p>
            <div className="lp-actions">
              <EntryAction action={onSignIn} href={signInUrl} className="lp-button lp-button-primary">
                Open LuLu <ArrowRight size={18} />
              </EntryAction>
              <a className="lp-button lp-button-secondary" href="#notebook">See what is inside</a>
            </div>
          </div>
          <div className="lp-hero-visual">
            <NotebookPage />
          </div>
        </section>

        <section className="lp-section lp-notebook-section" id="notebook" aria-labelledby="lp-notebook-title">
          <div className="lp-section-heading">
            <p className="lp-eyebrow">Inside the notebook</p>
            <h2 id="lp-notebook-title">What you can keep here</h2>
            <p>One place for the things you would otherwise scatter across apps.</p>
          </div>
          <div className="lp-keep-grid">
            {keepItems.map(({ icon: Icon, title, copy }) => (
              <article key={title} className="lp-card">
                <span className="lp-card-icon"><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
          <p className="lp-coming">
            <b>Coming:</b> stickers, handwriting and page templates. These show the direction for the notebook. They are not available yet.
          </p>
        </section>

        <section className="lp-section lp-private" id="private" aria-labelledby="lp-private-title">
          <div className="lp-private-copy">
            <p className="lp-eyebrow">A private section</p>
            <h2 id="lp-private-title">Some things stay in a section of their own.</h2>
            <p>
              The private section sits inside the notebook and opens with your passkey. You choose when to enter it, and you can leave at once.
            </p>
          </div>
          <ul className="lp-private-list">
            {privateItems.map(({ icon: Icon, title, copy }) => (
              <li key={title}>
                <Icon size={20} aria-hidden="true" />
                <div><h3>{title}</h3><p>{copy}</p></div>
              </li>
            ))}
          </ul>
          <aside className="lp-note">
            <p><b>A limit to know.</b> The key that opens private entries is held in this browser. Clearing site or browser data can make private entries unreadable, so export the records you need to keep.</p>
            <p>LuLu helps you write and organise. It does not replace emergency services, legal advice or professional care.</p>
          </aside>
        </section>

        <section className="lp-section lp-lu" id="lu" aria-labelledby="lp-lu-title">
          <div className="lp-lu-intro">
            <LuOrbVisual large />
            <div>
              <p className="lp-eyebrow">Meet Lu</p>
              <h2 id="lp-lu-title">Your guide in the dock.</h2>
            </div>
          </div>
          <p>
            Lu helps you find an entry, dictate a note or start a quick action. Press and hold for shortcuts. Lu works with what you have written, and it does not share or decide anything for you.
          </p>
          <p className="lp-lu-tools"><Mic size={16} aria-hidden="true" /> Dictate <Camera size={16} aria-hidden="true" /> Photo <BookOpen size={16} aria-hidden="true" /> Journal <Library size={16} aria-hidden="true" /> Library</p>
        </section>

        <section className="lp-section lp-get" id="get-app" aria-labelledby="lp-get-title">
          <div className="lp-get-copy">
            <p className="lp-eyebrow">Get the app</p>
            <h2 id="lp-get-title">Start on the web, or take it to Android.</h2>
            <p>The web app is the quickest way in. The Android preview is published on GitHub. iPhone users can install published updates from Settings after signing in.</p>
          </div>
          <div className="lp-actions lp-get-actions">
            <EntryAction action={onSignIn} href={signInUrl} className="lp-button lp-button-primary">
              Open the web app <ArrowRight size={18} />
            </EntryAction>
            <EntryAction action={onCreateAccount} href={signInUrl} className="lp-button lp-button-secondary">
              Create an account
            </EntryAction>
            <a className="lp-button lp-button-secondary" href={androidUrl}>
              Android preview <Smartphone size={18} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
      <footer className="lp-footer">
        <img src="/media/brand/lulu-wordmark-black.png" alt="LuLu" />
        <p>Your story. Your safety. Your choice.</p>
        <nav aria-label="Footer">
          <a href="#notebook">Notebook</a>
          <a href="#private">Private section</a>
          <a href="#lu">Meet Lu</a>
          {onSignIn ? <button type="button" onClick={onSignIn}>Open app</button> : <a href={signInUrl}>Open app</a>}
        </nav>
        <small>Team KHÔRA · FNB App of the Year Hackathon 2026</small>
      </footer>
    </div>
  );
}
