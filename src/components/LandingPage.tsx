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

/** A tablet showing a LuLu Note page: tabs, a to-do list, photo, journal text, voice note, stickers and Lu. */
function Planner() {
  const bars = [30, 58, 40, 74, 48, 82, 52, 64, 34, 58];
  return (
    <div className="lp-stage">
      <span className="lp-pencil" aria-hidden="true" />
      <div className="lp-device" role="img" aria-label="A LuLu Note page on a tablet, with section tabs, today's date, a to-do list, a taped photograph, a journal entry, a voice note, decorative stickers and Lu, the companion.">
        <div className="lp-screen" aria-hidden="true">
          <div className="lp-pagesheet">
            <div className="lp-date">
              <small>NOV</small>
              <b>7</b>
              <span className="lp-ribbon">Saturday</span>
            </div>
            <div className="lp-week">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className={i === 5 ? 'on' : ''}>{d}</span>)}
            </div>

            <div className="lp-todo">
              <h4><span className="lp-mark">to do today</span></h4>
              <ul>
                <li className="done"><i><Check size={9} strokeWidth={3} /></i>Call bookshop</li>
                <li className="done"><i><Check size={9} strokeWidth={3} /></i>Library books</li>
                <li><i />Write Sunday note</li>
                <li><i />Order the frame</li>
              </ul>
            </div>

            <figure className="lp-polaroid lp-float">
              <span className="lp-tape" />
              <img src="/media/appearance/03-olive-path.jpg" alt="" />
              <figcaption>the long way home</figcaption>
            </figure>

            <div className="lp-sticker lp-sticker-leaf">
              <svg viewBox="0 0 60 80" fill="none">
                <path d="M30 78 C30 52 30 30 30 6" stroke="#4b6b4f" strokeWidth="3" strokeLinecap="round" />
                <path d="M30 24 C16 22 10 12 12 4 C24 6 30 14 30 24Z" fill="#7fa37f" />
                <path d="M30 38 C44 36 52 26 50 16 C38 18 30 26 30 38Z" fill="#a3c3a0" />
                <path d="M30 54 C16 52 8 42 10 32 C22 34 30 42 30 54Z" fill="#7fa37f" />
                <path d="M30 66 C42 64 50 56 48 46 C38 48 30 54 30 66Z" fill="#a3c3a0" />
              </svg>
            </div>

            <div className="lp-sticker lp-sticker-moment"><span>living in the moment</span></div>

            <div className="lp-journal">
              <h4><span className="lp-mark">journal</span></h4>
              <p>Walked the long way home. The light on the hills made me stop and just stand there. <span className="lp-mark">I want to remember this.</span></p>
            </div>

            <div className="lp-widget">
              <b>Voice note</b>
              <small>Saturday, 17:42</small>
              <div className="lp-voice">
                <span className="lp-voice-play"><Play size={10} fill="currentColor" /></span>
                <span className="lp-voice-bars">{bars.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
                <span className="lp-voice-time">0:42</span>
              </div>
            </div>

            <div className="lp-story">
              <span><BookOpen size={13} /></span>
              <div><b>The long way home</b><small>Story · part 4 of 5</small><em /></div>
            </div>

            <div className="lp-lu-hello">
              <LuFace />
              <p>Want me to find last Sunday&rsquo;s entry?</p>
            </div>
          </div>
          <div className="lp-tabs">
            <span>Journal</span>
            <span>Stories</span>
            <span>Tasks</span>
            <span>Library</span>
            <span><LockKeyhole size={13} />Private</span>
          </div>
        </div>
      </div>
      <p className="lp-stage-caption">An illustration of LuLu Note. Stickers and handwriting are coming soon.</p>
    </div>
  );
}

function Header({ onSignIn }: { onSignIn?: () => void }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['What it holds', '#holds'],
    ['Why LuLu', '#why'],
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
          <div className="lp-hero-visual"><Planner /></div>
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

        <section className="lp-purpose" id="why" aria-labelledby="lp-why-title">
          <div className="lp-heading">
            <p className="lp-kicker">Why LuLu</p>
            <h2 id="lp-why-title">An everyday notebook, and a safe place for what matters.</h2>
            <p>LuLu Note looks and works like any good notebook. The difference is what is there when you need it: a private record, in your hands, on your terms.</p>
          </div>
          <div className="lp-steps">
            <article className="lp-step">
              <span className="lp-step-num">1</span>
              <h3>Write as you normally would</h3>
              <p>Journal entries, stories, tasks and photos. Nothing about it announces why you might need it.</p>
            </article>
            <article className="lp-step">
              <span className="lp-step-num">2</span>
              <h3>Keep what matters safe</h3>
              <p>Move something into the private section so it is dated, kept in order and closed behind your passkey.</p>
              <ul><li>Dated record you can reopen later</li><li>Export or back up your records</li></ul>
            </article>
            <article className="lp-step">
              <span className="lp-step-num">3</span>
              <h3>You decide what happens next</h3>
              <p>Keep it to yourself, or prepare a copy to share when you choose.</p>
              <ul><li>Review exactly what you would share</li><li>Find South African helplines</li><li>Save trusted contacts</li></ul>
            </article>
          </div>
          <p className="lp-purpose-note">Nothing is shared unless you share it. LuLu Note does not contact anyone for you.</p>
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
