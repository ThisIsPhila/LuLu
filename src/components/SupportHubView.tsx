import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { detectFormattedPii, mergeDetectedEntities } from '../services/privacy/formattedIdentifiers';
import { scrubForLu } from '../services/privacy/luTextActions';
import { LU_CHAT_MAX_INPUT_CHARACTERS } from '../services/luChatContracts';
import type { Entry } from '../domain/journal';
import { buildDemoRevealData, demoEntityLabel } from '../domain/privacy/demoReveal';
import type { PatternBand } from '../services/privacy/patternIntelligenceContracts';
import { SupportDirectory } from './SupportDirectory';

type Props = {
  entries: Entry[];
  protectedMode: boolean;
  onAskLu?: (message: string) => void;
  onSelectEntry?: (entry: Entry) => void;
};

type ChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
};

type ClassifiedSignal = {
  id: string;
  title: string;
  band: PatternBand;
  probability: number;
  reason: string;
};

const PATTERN_RULES: Array<{
  id: string;
  title: string;
  keywords: RegExp;
  reason: string;
  baseProb: number;
}> = [
  {
    id: 'coercive_control',
    title: 'Coercive control',
    keywords: /\b(coercive|permission|check(ed|ing)? (my|her) phone|where (i|she) was|took (my|her) keys|small rules|allowed to|curfew)\b/i,
    reason: 'Mentions monitoring, restricted movement, or needing permission for everyday choices.',
    baseProb: 0.78,
  },
  {
    id: 'threats_intimidation',
    title: 'Threats & intimidation',
    keywords: /\b(threat(s|en|ened)?|intimidat|consequences|slap|hit|grabbed|shoved|afraid to|unsafe|danger|yelled at)\b/i,
    reason: 'Includes cues of intimidation, threats of consequences, or feeling physically unsafe.',
    baseProb: 0.82,
  },
  {
    id: 'social_isolation',
    title: 'Social isolation',
    keywords: /\b(isolat|stopped calling|cut off|not allowed to see|kept (me|her) away from|alone in the house)\b/i,
    reason: 'References pressure or tension around staying connected with family or trusted people.',
    baseProb: 0.71,
  },
  {
    id: 'emotional_abuse',
    title: 'Emotional pressure',
    keywords: /\b(blam(e|ed|ing)|guilt|crazy|walking on eggshells|apologised? for nothing|made (me|her) feel small)\b/i,
    reason: 'Contains wording around fear, blame-shifting, or emotional pressure.',
    baseProb: 0.68,
  },
  {
    id: 'financial_abuse',
    title: 'Financial restriction',
    keywords: /\b(withheld money|took (my|her) card|bank account|salary|allowance|control(s|ling)? the money|afford to leave)\b/i,
    reason: 'Mentions restricted access to money, bank accounts, or household resources.',
    baseProb: 0.72,
  },
  {
    id: 'stalking_harassment',
    title: 'Tracking & follow-ups',
    keywords: /\b(followed (me|her)|waiting outside|missed calls|showed up at|tracking (my|her)|location sharing)\b/i,
    reason: 'Notes repeated unwanted contact, tracking, or someone showing up unexpectedly.',
    baseProb: 0.74,
  },
];

function bandForProbability(p: number): PatternBand {
  if (p >= 0.85) return 'strong_indication';
  if (p >= 0.65) return 'possible_indication';
  if (p >= 0.4) return 'uncertain';
  return 'not_indicated';
}

function bandLabel(band: PatternBand): string {
  switch (band) {
    case 'strong_indication':
      return 'Strong indication';
    case 'possible_indication':
      return 'Possible indication';
    case 'uncertain':
      return 'Uncertain signal';
    default:
      return 'Low signal';
  }
}

function classifyEntrySignals(entry: Entry): ClassifiedSignal[] {
  const combined = `${entry.title} ${entry.body} ${entry.tags.join(' ')}`;
  const matched: ClassifiedSignal[] = [];
  for (const rule of PATTERN_RULES) {
    if (rule.keywords.test(combined)) {
      const entityBoost = Math.min(0.12, (entry.entitiesRecognized?.length ?? 0) * 0.02);
      const prob = Math.min(0.92, rule.baseProb + entityBoost);
      matched.push({
        id: rule.id,
        title: rule.title,
        band: bandForProbability(prob),
        probability: prob,
        reason: rule.reason,
      });
    }
  }
  if (!matched.length && (entry.entitiesRecognized?.length ?? 0) >= 3) {
    matched.push({
      id: 'emotional_abuse',
      title: 'Contextual sensitivity',
      band: 'uncertain',
      probability: 0.48,
      reason: `Contains ${entry.entitiesRecognized?.length} recurring masked references (people, places, or times) worth keeping together in a timeline.`,
    });
  }
  return matched.sort((a, b) => b.probability - a.probability).slice(0, 2);
}

const QUICK_CONCERNS = [
  {
    label: 'Is this pattern unsafe?',
    reply:
      'Repeated control over where you go, isolation from family/friends, threats, or sudden mood swings after conflict are recognized warning signs. You do not need to wait for physical harm to document patterns or speak with a counsellor.',
  },
  {
    label: 'Document safely & secretly',
    reply:
      'Keep dates, approximate times, who was present, and exact quotes in LuLu’s Private space. Use ordinary journal titles on the surface, enable entity scrubbing when sharing excerpts, and use Quick exit whenever someone is nearby.',
  },
  {
    label: 'Protection order in SA',
    reply:
      'In South Africa, under the Domestic Violence Act, you can apply for an interim protection order at any Magistrate’s Court (even after hours in emergencies) free of charge. Dated journal records and scrubbed timelines can help you prepare your statement.',
  },
  {
    label: 'Contact someone anonymously',
    reply:
      'You can call the GBV Command Centre (0800 428 428), dial *120*7867# (free USSD), or reach POWA / Lifeline without giving your real name. Above, you can copy a scrubbed entry summary with names and places replaced before sharing.',
  },
] as const;

export const SupportHubView: React.FC<Props> = ({
  entries,
  protectedMode,
  onAskLu,
  onSelectEntry,
}) => {
  const flaggedEntries = useMemo(() => {
    return entries
      .map(entry => ({ entry, signals: classifyEntrySignals(entry) }))
      .filter(item => item.signals.length > 0)
      .sort((a, b) => (b.signals[0]?.probability ?? 0) - (a.signals[0]?.probability ?? 0))
      .slice(0, 6);
  }, [entries]);

  const [selectedShareId, setSelectedShareId] = useState<string>(() => flaggedEntries[0]?.entry.id ?? '');
  const [showOriginalPreview, setShowOriginalPreview] = useState(false);
  const [scrubExpanded, setScrubExpanded] = useState(false);
  const [share, setShare] = useState<{ entryId: string; body: string; text: string } | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const shareRequestRef = useRef(0);
  const draftRevisionRef = useRef(0);
  const [shareStatus, setShareStatus] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'This is a private, anonymous guidance space. Nothing here contacts anyone automatically. Review the advisory pattern signals above, or ask a question below to explore your options.',
    },
  ]);

  const selectedItem = useMemo(
    () => flaggedEntries.find(item => item.entry.id === selectedShareId) ?? flaggedEntries[0] ?? null,
    [flaggedEntries, selectedShareId],
  );

  const selectedEntry = selectedItem?.entry ?? null;
  const selectedEntryRef = useRef(selectedEntry);
  selectedEntryRef.current = selectedEntry;
  const selectedReveal = useMemo(
    () => (selectedEntry ? buildDemoRevealData(selectedEntry.body, selectedEntry.entitiesRecognized ?? []) : null),
    [selectedEntry],
  );

  const handleSendQuestion = (promptText?: string, cannedReply?: string) => {
    const text = (promptText ?? chatInput).trim();
    if (!text) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    let reply = cannedReply;
    if (!reply) {
      const lower = text.toLowerCase();
      if (lower.includes('order') || lower.includes('court') || lower.includes('police') || lower.includes('legal')) {
        reply = QUICK_CONCERNS[2].reply;
      } else if (lower.includes('document') || lower.includes('evidence') || lower.includes('secret')) {
        reply = QUICK_CONCERNS[1].reply;
      } else if (lower.includes('call') || lower.includes('anonymous') || lower.includes('help') || lower.includes('shelter')) {
        reply = QUICK_CONCERNS[3].reply;
      } else {
        reply =
          'Thank you for checking in. Your feelings are valid, and you stay in control of every step. You can review the advisory pattern signals above, copy a scrubbed entry without real names, or call any 24/7 South African service on the right page anonymously.';
      }
    }
    const botMsg: ChatMessage = { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply };
    setMessages(prev => [...prev, userMsg, botMsg]);
    if (!promptText) setChatInput('');
  };

  const currentShare = share?.entryId === selectedEntry?.id && share?.body === selectedEntry?.body ? share : null;

  async function prepareShare(entry: Entry) {
    const requestId = ++shareRequestRef.current;
    const revisionAtStart = draftRevisionRef.current;
    setShare(null);
    setShareBusy(true);
    setShareStatus('');
    try {
      const { privacyModelManager } = await import('../services/privacy/modelPackage');
      if (!await privacyModelManager.isInstalled()) {
        if (requestId === shareRequestRef.current) setShareStatus('Install the local privacy model in Settings to prepare a shareable excerpt.');
        return;
      }
      const { prepareGlinerBrowserModel, getSharedGlinerBrowserDetector } = await import('../services/privacy/glinerBrowserDetector');
      await prepareGlinerBrowserModel();
      const prefix = 'I would like guidance on this reviewed excerpt:\n\n';
      const excerpt = entry.body.trim().slice(0, LU_CHAT_MAX_INPUT_CHARACTERS - prefix.length);
      const entities = await getSharedGlinerBrowserDetector().detect(excerpt);
      const text = prefix + scrubForLu(excerpt, mergeDetectedEntities(entities, detectFormattedPii(excerpt)));
      if (requestId !== shareRequestRef.current || selectedEntryRef.current?.id !== entry.id || selectedEntryRef.current.body !== entry.body || revisionAtStart !== draftRevisionRef.current) return;
      if (!excerpt || text.length > LU_CHAT_MAX_INPUT_CHARACTERS) {
        setShareStatus('This excerpt is too long to share after review.');
        return;
      }
      setShare({entryId: entry.id, body: entry.body, text});
    } catch {
      if (requestId === shareRequestRef.current) setShareStatus('The local privacy check could not prepare this excerpt. Try again.');
    } finally {
      if (requestId === shareRequestRef.current) setShareBusy(false);
    }
  }

  async function copyReviewedExcerpt(text: string) {
    if (!currentShare || text !== currentShare.text) return;
    try {
      await navigator.clipboard.writeText(text);
      setShareStatus('Reviewed excerpt copied.');
    } catch {
      setShareStatus('Clipboard access was unavailable.');
    }
  }

  return (
    <main className="home-decoupled-spread support-hub-spread" aria-label="Support and safe sharing workspace">
      {/* Left Page: Decision Pattern Signals, Compact Scrubbed Share & Anonymous Concern Guide */}
      <section className="notebook-page notebook-page-left home-page-scroll support-left-page" aria-label="Pattern insights and anonymous guidance">
        <header className="support-hub-header">
          <span className="privacy-settings-kicker">SAFE &amp; ANONYMOUS SUPPORT</span>
          <h1>
            <span className="highlighter-strip">Decision Pattern Insights</span>
          </h1>
          <p className="support-hub-lead">
            Advisory text signals highlight possible patterns across your entries (advisory cues only), so you can decide whether and how to reach out.
          </p>
        </header>

        {/* Flagged Entries with Explicit Decision Reasons */}
        <section className="support-panel-card" aria-label="Advisory pattern signals across entries">
          <div className="support-panel-head">
            <span className="support-panel-title">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>FLAGGED ENTRIES &amp; REASONS</span>
            </span>
            <span className="support-panel-badge">Advisory · {flaggedEntries.length}</span>
          </div>

          {flaggedEntries.length > 0 ? (
            <div className="support-entry-picker-list">
              {flaggedEntries.map(({ entry, signals }) => {
                const top = signals[0]!;
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`support-entry-pick ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedShareId(entry.id);
                      setShareBusy(false);
                      setShareStatus('');
                      shareRequestRef.current += 1;
                      setShare(null);
                      draftRevisionRef.current += 1;
                      setShowOriginalPreview(false);
                      setScrubExpanded(false);
                    }}
                  >
                    <div className="support-entry-pick-body">
                      <div className="support-entry-pick-top">
                        <strong>{entry.title}</strong>
                        <span className={`support-signal-badge is-${top.band}`}>
                          {top.title} · {Math.round(top.probability * 100)}%
                        </span>
                      </div>
                      <p className="support-flag-reason">
                        {bandLabel(top.band)}: {top.reason}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="support-muted-note">
              No entries currently match advisory pattern cues. That does not mean nothing happened. You can still use the anonymous guide or directory at any time.
            </p>
          )}
        </section>

        {/* Compact Scrubbed Private Share Builder with Expand/Collapse */}
        {selectedEntry && (
          <section className="support-panel-card support-scrub-card" aria-label="Scrubbed entry share preview">
            <div className="support-panel-head">
              <span className="support-panel-title">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>REVIEW AN EXCERPT</span>
              </span>
              <div className="support-scrub-controls">
                {protectedMode && selectedReveal?.originalBody && (
                  <button
                    type="button"
                    className="support-mini-btn"
                    onClick={() => setShowOriginalPreview(v => !v)}
                  >
                    {showOriginalPreview ? <EyeOff size={12} /> : <Eye size={12} />}
                    <span>{showOriginalPreview ? 'Scrubbed' : 'Original'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="support-mini-btn is-primary"
                  disabled={shareBusy}
                  onClick={() => void prepareShare(selectedEntry)}
                >
                  <ShieldCheck size={12} aria-hidden="true" />
                  <span>{shareBusy ? 'Checking on this device…' : 'Prepare a scrubbed excerpt'}</span>
                </button>
              </div>
            </div>

            <div className={`support-scrub-preview-box ${scrubExpanded ? 'is-expanded' : 'is-collapsed'}`}>
              <div className="support-scrub-preview-meta">
                <strong>{selectedEntry.title}</strong>
                <span>{showOriginalPreview ? 'Original (unlocked)' : 'Saved entry'}</span>
              </div>
              <p>
                {showOriginalPreview && selectedReveal?.originalBody
                  ? selectedReveal.originalBody
                  : selectedEntry.body}
              </p>
              {(selectedEntry.entitiesRecognized?.length ?? 0) > 0 && (
                <div className="support-masked-tags">
                  {selectedEntry.entitiesRecognized!.slice(0, 6).map(alias => (
                    <span key={alias} className="support-masked-pill">
                      {alias} · {demoEntityLabel(alias) ?? 'Detail'}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {shareStatus && <p role="status">{shareStatus}</p>}
            {currentShare && <div className="support-scrub-preview-box is-expanded">
              <strong>Review before sharing</strong>
              <p>The local check can miss identifying details. Edit or remove anything identifying, then review the exact text before sharing.</p>
              <label htmlFor="support-reviewed-excerpt">Outgoing excerpt</label>
              <textarea id="support-reviewed-excerpt" maxLength={LU_CHAT_MAX_INPUT_CHARACTERS} value={currentShare.text} onChange={event => {
                const text = event.target.value;
                draftRevisionRef.current += 1;
                setShare(previous => previous && previous.entryId === selectedEntry.id && previous.body === selectedEntry.body ? {...previous, text} : previous);
              }} />
              <div className="support-scrub-controls">
                <button type="button" className="support-mini-btn" onClick={() => {shareRequestRef.current += 1; setShare(null); setShareStatus('');}}>Cancel</button>
                <button type="button" className="support-mini-btn" disabled={!currentShare.text.trim()} onClick={() => void copyReviewedExcerpt(currentShare.text)}><Copy size={12} aria-hidden="true" />Copy reviewed excerpt</button>
                {onAskLu && <button type="button" className="support-mini-btn is-primary" disabled={!currentShare.text.trim()} onClick={() => {const exactText = currentShare.text; shareRequestRef.current += 1; setShare(null); onAskLu(exactText);}}>Send reviewed excerpt to Lu</button>}
              </div>
            </div>}
            <div className="support-scrub-footer">
              <button
                type="button"
                className="support-mini-btn"
                onClick={() => setScrubExpanded(v => !v)}
              >
                {scrubExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                <span>{scrubExpanded ? 'Collapse preview' : 'Expand saved entry'}</span>
              </button>
              {onSelectEntry && (
                <button type="button" className="support-text-link" onClick={() => onSelectEntry(selectedEntry)}>
                  Open in Reader →
                </button>
              )}
            </div>
          </section>
        )}

        {/* Anonymous Support Chat & Concern Guide */}
        <section className="support-panel-card support-chat-card" aria-label="Anonymous concern guidance">
          <div className="support-panel-head">
            <span className="support-panel-title">
              <MessageCircle size={14} aria-hidden="true" />
              <span>ANONYMOUS CONCERN GUIDE</span>
            </span>
            {onAskLu && (
              <button
                type="button"
                className="support-mini-btn"
                onClick={() => onAskLu('I would like guidance on documenting concerns and finding South African support options.')}
              >
                <Sparkles size={12} />
                <span>Ask Lu a general question</span>
              </button>
            )}
          </div>

          <div className="support-quick-prompts">
            {QUICK_CONCERNS.map(item => (
              <button
                key={item.label}
                type="button"
                className="support-quick-prompt-btn"
                onClick={() => handleSendQuestion(item.label, item.reply)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="support-chat-log" aria-live="polite">
            {messages.map(msg => (
              <div key={msg.id} className={`support-chat-bubble is-${msg.role}`}>
                <p>{msg.text}</p>
              </div>
            ))}
          </div>

          <form
            className="support-chat-form"
            onSubmit={e => {
              e.preventDefault();
              handleSendQuestion();
            }}
          >
            <input
              type="text"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder="Ask anonymously about safety, rights, or next steps..."
              aria-label="Ask an anonymous support question"
            />
            <button type="submit" aria-label="Send question">
              <Send size={14} />
            </button>
          </form>
        </section>
      </section>

      {/* Right Page: South African National Support Directory */}
      <section className="notebook-page notebook-page-right home-page-scroll support-right-page" aria-label="South African support services directory">
        <header className="support-hub-header">
          <span className="privacy-settings-kicker">SOUTH AFRICAN DIRECTORY</span>
          <h2>
            <span className="highlighter-strip">Talk to a Person</span>
          </h2>
          <p className="support-hub-lead">
            Choose a verified service and contact it yourself when you are ready. LuLu never places calls or shares your writing automatically.
          </p>
        </header>
        <SupportDirectory />
      </section>
    </main>
  );
};
