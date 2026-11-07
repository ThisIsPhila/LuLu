import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  EyeOff,
  Fingerprint,
  LayoutTemplate,
  Library,
  LockKeyhole,
  Menu,
  Mic,
  PenLine,
  Play,
  Search,
  Smartphone,
  Sticker,
  X,
} from 'lucide-react';
import './LandingPage.css';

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

/** A flat desk of paper: journal page, task card, photo and voice note, with Lu looking on. */
function Desk() {
  const bars = [28, 55, 38, 72, 46, 84, 52, 66, 34, 58, 42, 76, 30, 50, 24];
  return (
    <div className="lp-desk" role="img" aria-label="A desk of paper: a journal page, a task list, a taped photograph and a voice note, with Lu, the companion, offering to help.">
      <div className="lp-desk-bg" aria-hidden="true" />
      <div className="lp-desk-items" aria-hidden="true">
        <article className="lp-sheet">
          <p className="lp-sheet-kicker">Tuesday · 3 November</p>
          <h3>A slow morning</h3>
          <p>The kettle on, the window open, and a short list I actually want to finish today.</p>
          <p>Mum called about Sunday. I said yes before I thought about it, and I am glad I did.</p>
          <div className="lp-chips"><span>Journal</span><span>Calm</span><span>Sunday</span></div>
        </article>

        <article className="lp-tasks">
          <header><b>Today</b><span>2 of 4</span></header>
          <ul>
            <li className="done"><i><Check size={11} strokeWidth={3} /></i>Call the bookshop</li>
            <li className="done"><i><Check size={11} strokeWidth={3} /></i>Return library books</li>
            <li><i />Write Sunday&rsquo;s note</li>
            <li><i />Order the frame</li>
          </ul>
        </article>

        <figure className="lp-polaroid">
          <span className="lp-tape" />
          <img src="/media/appearance/03-olive-path.jpg" alt="" />
          <figcaption>Saturday, the long way home</figcaption>
        </figure>

        <div className="lp-voice">
          <span className="lp-voice-play"><Play size={13} fill="currentColor" /></span>
          <span className="lp-voice-bars">{bars.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
          <span className="lp-voice-time">0:42</span>
        </div>

        <div className="lp-lu-hello">
          <LuFace />
          <p>Want me to find last Sunday&rsquo;s entry?</p>
        </div>
      </div>
    </div>
  );
}

function Header({ onSignIn }: { onSignIn?: () => void }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['What it holds', '#holds'],
    ['Meet Lu', '#lu'],
    ['Private section', '#private'],
    ['Get the app', '#get-app'],
  ] as const;
  return (
    <header className="lp-header">
      <a className="lp-brand" href="#top" aria-label="LuLu Note, back to the top of the page"><Wordmark /></a>
      <nav id="lp-nav" className={open ? 'is-open' : ''} aria-label="Page sections">
        {links.map(([label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
      </nav>
      <div className="lp-header-actions">
        <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark lp-btn-sm">Open LuLu Note</EntryAction>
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
            <p className="lp-pill"><span /> Journal · Stories · Tasks · Photos · Voice</p>
            <h1 id="lp-hero-title">Everything you write, <em>held gently</em> in one notebook.</h1>
            <p className="lp-lead">
              LuLu Note brings your journal, stories, tasks, photos and voice notes into one calm place, with a private section that opens only for you.
            </p>
            <div className="lp-actions">
              <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark">
                Start your notebook <ArrowRight size={18} />
              </EntryAction>
              <a className="lp-btn lp-btn-ghost" href="#holds">See what it holds</a>
            </div>
            <p className="lp-assure">Sign in with a passkey · Web and Android</p>
          </div>
          <div className="lp-hero-visual"><Desk /></div>
        </section>

        <section className="lp-section" id="holds" aria-labelledby="lp-holds-title">
          <div className="lp-heading">
            <p className="lp-kicker">What it holds</p>
            <h2 id="lp-holds-title">One notebook for the whole of your day.</h2>
            <p>Stop scattering your life across five apps. Write it, list it, attach it and find it again, all in the same place.</p>
          </div>

          <div className="lp-bento">
            <article className="lp-tile lp-tile-journal">
              <div className="lp-tile-copy">
                <span className="lp-tile-icon"><BookOpen size={20} /></span>
                <h3>Journal and stories</h3>
                <p>Write daily entries, then gather related pieces into a story you can read in order, part by part.</p>
              </div>
              <div className="lp-mock lp-mock-entries" aria-hidden="true">
                <div className="lp-entry"><time>Nov 3</time><div><b>A slow morning</b><small>Journal</small></div></div>
                <div className="lp-entry"><time>Nov 1</time><div><b>The long way home</b><small>Story · Cape trip, part 4 of 5</small></div></div>
                <div className="lp-entry"><time>Oct 29</time><div><b>What Gran taught me</b><small>Story · Family, part 2 of 3</small></div></div>
              </div>
            </article>

            <article className="lp-tile lp-tile-tasks">
              <div className="lp-tile-copy">
                <span className="lp-tile-icon"><Check size={20} /></span>
                <h3>Notes and tasks</h3>
                <p>Quick notes and a task list live next to the pages they belong to.</p>
              </div>
              <div className="lp-mock lp-mock-tasks" aria-hidden="true">
                <div className="lp-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray="50 100" /></svg><b>2/4</b></div>
                <ul>
                  <li className="done"><i><Check size={10} strokeWidth={3} /></i>Call the bookshop</li>
                  <li className="done"><i><Check size={10} strokeWidth={3} /></i>Return library books</li>
                  <li><i />Order the frame</li>
                </ul>
              </div>
            </article>

            <article className="lp-tile lp-tile-media">
              <div className="lp-tile-copy">
                <span className="lp-tile-icon"><Camera size={20} /></span>
                <h3>Photos and voice</h3>
                <p>Attach a photo or a voice note to an entry so the words and the moment stay together.</p>
              </div>
              <div className="lp-mock lp-mock-media" aria-hidden="true">
                <img src="/media/appearance/03-olive-path.jpg" alt="" />
                <img src="/media/appearance/01-journal.jpg" alt="" />
                <div className="lp-voice lp-voice-compact"><span className="lp-voice-play"><Mic size={13} /></span><span className="lp-voice-bars">{[30, 60, 40, 78, 50, 66, 34, 56, 28].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span><span className="lp-voice-time">1:08</span></div>
              </div>
            </article>

            <article className="lp-tile lp-tile-search">
              <div className="lp-tile-copy">
                <span className="lp-tile-icon"><Search size={20} /></span>
                <h3>Search and library</h3>
                <p>Search your own words and browse entries, notes and tasks from one library.</p>
              </div>
              <div className="lp-mock lp-mock-search" aria-hidden="true">
                <div className="lp-searchbar"><Search size={16} /><span>bookshop</span></div>
                <div className="lp-result"><b>A slow morning</b><small>…call the <mark>bookshop</mark> before it closes…</small></div>
                <div className="lp-result"><b>Task</b><small>Call the <mark>bookshop</mark></small></div>
              </div>
            </article>
          </div>

          <div className="lp-next" aria-labelledby="lp-next-title">
            <h3 id="lp-next-title">On the way</h3>
            <ul>
              <li><Sticker size={18} /><div><b>Stickers</b><span>Decorate your pages</span></div></li>
              <li><PenLine size={18} /><div><b>Handwriting</b><span>Write and sketch by hand</span></div></li>
              <li><LayoutTemplate size={18} /><div><b>Page templates</b><span>Planners, lists and more</span></div></li>
            </ul>
            <p>Not available yet. We are building these next.</p>
          </div>
        </section>

        <section className="lp-lu-section" id="lu" aria-labelledby="lp-lu-title">
          <div className="lp-lu-copy">
            <p className="lp-kicker">Meet Lu</p>
            <h2 id="lp-lu-title">A companion in your corner, always one tap away.</h2>
            <p>
              Lu sits in the corner of your notebook. Press and hold to dictate a note, add a photo, jump to your journal or search your library. Lu works with what you have written. It does not share anything, and it does not decide for you.
            </p>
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
                <li><EyeOff size={20} /><div><b>Quick exit</b><span>Leave at once and return to your ordinary journal.</span></div></li>
                <li><LockKeyhole size={20} /><div><b>Encrypted on this device</b><span>Private entries are encrypted with a key kept on this device.</span></div></li>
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
            <b>A limit to know.</b> The key that opens private entries is held in this browser, so clearing site data can make them unreadable. Export what you need to keep. LuLu Note helps you write and organise. It does not replace emergency services, legal advice or professional care.
          </p>
        </section>

        <section className="lp-cta" id="get-app" aria-labelledby="lp-cta-title">
          <LuFace className="lp-cta-lu" />
          <h2 id="lp-cta-title">Start your notebook today.</h2>
          <p>Open it on the web in seconds, or take the Android preview with you. iPhone users can install published updates from Settings after signing in.</p>
          <div className="lp-actions lp-actions-center">
            <EntryAction action={onSignIn} href={signInUrl} className="lp-btn lp-btn-dark">
              Open LuLu Note <ArrowRight size={18} />
            </EntryAction>
            <EntryAction action={onCreateAccount} href={signInUrl} className="lp-btn lp-btn-ghost">Create an account</EntryAction>
            <a className="lp-btn lp-btn-ghost" href={androidUrl}>Android preview <Smartphone size={18} aria-hidden="true" /></a>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <Wordmark />
        <p>Your story. Your safety. Your choice.</p>
        <nav aria-label="Footer">
          <a href="#holds">What it holds</a>
          <a href="#lu">Meet Lu</a>
          <a href="#private">Private section</a>
          {onSignIn ? <button type="button" onClick={onSignIn}>Open app</button> : <a href={signInUrl}>Open app</a>}
        </nav>
        <small>Team KHÔRA · FNB App of the Year Hackathon 2026</small>
      </footer>
    </div>
  );
}
