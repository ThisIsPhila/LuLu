import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { LocalVault, LocalVaultDraft, LocalVaultRevision } from '../services/vault/localVault';
import type { LocalMediaVault, MediaMetadata } from '../services/vault/localMediaVault';
import type { Entry } from '../domain/journal';
import { buildDemoRevealData, demoEntityLabel } from '../domain/privacy/demoReveal';
import { readPrivateText, readPrivateTextContent } from '../services/privateCapture';
import { BookOpen, FilePenLine, Image as ImageIcon, Mic, ChevronRight, Eye, EyeOff, Shield, ArrowRight } from 'lucide-react';
import { PrivateDraftFields } from './PrivateDraftFields';
import { LuLuLogo } from './Logo';
import './PrivateWriting.css';
import { PrivateRecordExport } from './PrivateRecordExport';
import { PrivateRecordDeletion } from './PrivateRecordDeletion';
import { PrivateRecordBackup, PrivateBackupRestore } from './PrivateBackupControls';
import { PrivateDisclosureReview } from './PrivateDisclosureReview';

type Props = {
  vault: LocalVault;
  mediaVault?: LocalMediaVault;
  demoEntries?: Entry[];
  onSelectDemoEntry?: (entry: Entry) => void;
  onExit: () => void;
  onCompose: () => void;
  onInspectText?: (text: string, revision: string) => void;
};

/** Mounted only within a live private session; no ordinary preview receives these values. */
export function LocalPrivateJournal({ vault, mediaVault, demoEntries = [], onSelectDemoEntry, onExit, onCompose, onInspectText }: Props) {
  const [records, setRecords] = useState<LocalVaultRevision[]>([]);
  const [filter, setFilter] = useState<'all' | 'writing' | 'photos' | 'audio' | 'demo'>('all');
  const [media, setMedia] = useState<MediaMetadata[]>([]);
  const [drafts, setDrafts] = useState<LocalVaultDraft[]>([]);
  const [selected, setSelected] = useState<LocalVaultRevision | null>(null);
  const [selectedDemo, setSelectedDemo] = useState<Entry | null>(null);
  const [demoShowOriginal, setDemoShowOriginal] = useState(true);
  const [textEdited, setTextEdited] = useState(false);
  const [selectedDraft, setSelectedDraft] = useState<LocalVaultDraft | null>(null);
  const [history, setHistory] = useState<LocalVaultRevision[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDisclosureReview, setShowDisclosureReview] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [selectedMedia, setSelectedMedia] = useState<MediaMetadata | null>(null);
  const [revealedMedia, setRevealedMedia] = useState<{metadata: MediaMetadata; url: string} | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const mediaRequest = useRef(0);
  const mediaElement = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    setBusy(true);
    Promise.allSettled([vault.listRecords(),vault.listDrafts(),mediaVault?.list() ?? Promise.resolve([])]).then(([rowsResult,draftsResult,mediaResult]) => {
      if (!active) return;
      const failed = rowsResult.status==='rejected' || draftsResult.status==='rejected' || mediaResult.status==='rejected';
      if(rowsResult.status==='fulfilled') setRecords(rowsResult.value);
      if(draftsResult.status==='fulfilled') setDrafts(draftsResult.value);
      if(mediaResult.status==='fulfilled') setMedia(mediaResult.value);
      setError(failed ? 'Could not read some items in this browser’s private journal. Stored records and recovery drafts were left unchanged.' : '');
    })
      .finally(() => {if(active) setBusy(false);});
    return () => {active=false;};
  },[vault,mediaVault,refresh]);

  useEffect(() => {
    let active = true;
    setHistory([]);setShowHistory(false);
    if(selected) vault.listRevisions(selected.recordId).then(rows => {if(active) setHistory(rows);})
      .catch(() => {if(active) setError('Could not read the record history.');});
    return () => {active=false;};
  },[vault,selected]);

  function open(record: LocalVaultRevision) {
    concealMedia(true);
    try {readPrivateText(record);setSelected(record);setSelectedDraft(null);setTextEdited(false);setShowDisclosureReview(false);setError('');}
    catch {setError('This record format cannot be opened here.');}
  }

  function openMedia(record: MediaMetadata) {
    concealMedia(true);
    setSelected(null);setSelectedDraft(null);setSelectedMedia(record);setShowHistory(false);setMediaError('');setError('');
  }

  function concealMedia(closeDetail = false) {
    mediaRequest.current += 1;
    mediaElement.current?.pause();
    setRevealedMedia(null);setMediaLoading(false);setMediaError('');
    if (closeDetail) setSelectedMedia(null);
  }

  async function revealMedia() {
    if (!selectedMedia || !mediaVault || mediaLoading || revealedMedia) return;
    const request = ++mediaRequest.current;
    setMediaLoading(true);setMediaError('');
    try {
      const result = await mediaVault.get(selectedMedia.mediaId);
      if (request !== mediaRequest.current) return;
      const url = URL.createObjectURL(result.blob);
      if (request !== mediaRequest.current) { URL.revokeObjectURL(url); return; }
      setRevealedMedia({metadata:result.metadata,url});
    } catch {
      if (request === mediaRequest.current) setMediaError('Could not reveal this private media. It remains stored in this browser.');
    } finally {
      if (request === mediaRequest.current) setMediaLoading(false);
    }
  }

  useLayoutEffect(() => {
    const playback = mediaElement.current;
    return () => {
      mediaRequest.current += 1;
      playback?.pause();
      if (revealedMedia) URL.revokeObjectURL(revealedMedia.url);
    };
  },[revealedMedia]);

  function recover(draft: LocalVaultDraft) {
    concealMedia(true);
    try {readPrivateTextContent(draft.content);setSelected(null);setSelectedDraft(draft);setError('');}
    catch {setError('This draft format cannot be opened here. Its encrypted snapshot was left unchanged.');}
  }

  function backToRecords() {
    concealMedia(true);
    setSelected(null);setSelectedDraft(null);setTextEdited(false);setShowHistory(false);setShowDisclosureReview(false);setRefresh(value=>value+1);
  }

  function saved(revision: LocalVaultRevision) {
    concealMedia(true);
    setSelectedDraft(null);setSelected(revision);setTextEdited(false);setShowHistory(false);setShowDisclosureReview(false);setRefresh(value=>value+1);
  }

  const correlatedDemoEntries = useMemo(
    () => demoEntries.filter(entry => (entry.entitiesRecognized?.length ?? 0) > 0 || Boolean(entry.demoGuide)),
    [demoEntries],
  );
  const activeDemoEntry = selectedDemo ?? (!selected && !selectedDraft && !selectedMedia ? correlatedDemoEntries[0] ?? null : null);
  const activeDemoReveal = useMemo(
    () => (activeDemoEntry ? buildDemoRevealData(activeDemoEntry.body, activeDemoEntry.entitiesRecognized ?? []) : null),
    [activeDemoEntry],
  );
  const totalMaskedRefs = useMemo(
    () => correlatedDemoEntries.reduce((sum, entry) => sum + (entry.entitiesRecognized?.length ?? 0), 0),
    [correlatedDemoEntries],
  );

  const savedItems = [
    ...records.map(record => ({type:'text' as const, date:record.clientCreatedAt, record})),
    ...media.map(record => ({type:'media' as const, date:record.clientCreatedAt, record})),
  ].sort((left,right)=>right.date.localeCompare(left.date));
  const visibleItems = savedItems.filter(item => filter === 'all' || (filter === 'writing' && item.type === 'text') || (filter === 'photos' && item.type === 'media' && item.record.kind === 'image') || (filter === 'audio' && item.type === 'media' && item.record.kind === 'audio'));
  const text=selected ? readPrivateText(selected) : null;

  return (
    <main className="home-decoupled-spread private-two-page-spread" aria-label="Local private journal">
      {/* Left Page: Private Overview, Insights, Encrypted Vault Records & Correlated Demo Entries */}
      <section className="notebook-page notebook-page-left home-page-scroll private-left-page" aria-label="Private overview and insights">
        <header className="private-journal-toolbar">
          <div className="private-journal-heading-inline">
            <span className="private-writing-kicker">PRIVATE VAULT · UNLOCKED</span>
            <h1><span className="highlighter-strip">Private Space</span></h1>
          </div>
          <div className="private-journal-actions">
            <button className="private-journal-action private-journal-action-primary" onClick={onCompose}>Write privately</button>
            <button className="private-journal-action private-journal-action-quiet private-journal-exit" onClick={onExit}>Quick exit</button>
          </div>
        </header>

        {/* Private Insights Summary */}
        <section className="private-insights-strip" aria-label="Private vault insights">
          <div className="private-insight-pill">
            <strong>{savedItems.length}</strong>
            <span>Encrypted local</span>
          </div>
          <div className="private-insight-pill">
            <strong>{correlatedDemoEntries.length}</strong>
            <span>Protected demos</span>
          </div>
          <div className="private-insight-pill">
            <strong>{totalMaskedRefs}</strong>
            <span>Masked entities</span>
          </div>
        </section>

        <p className="private-journal-note">
          Encrypted locally in this browser. Select any local record or protected demo entry below to inspect originals, masked entities, revisions, or disclosure copies on the right page.
        </p>

        {mediaVault && <PrivateBackupRestore vault={vault} mediaVault={mediaVault} onRestored={backToRecords} />}
        {error && <p className="private-journal-alert" role="alert">{error} <button className="private-journal-action private-journal-action-quiet" onClick={()=>setRefresh(value=>value+1)}>Reload</button></p>}
        {busy && <p className="private-journal-status" role="status">Reading local storage…</p>}

        <div className="private-journal-filters" aria-label="Filter private records">
          {([['all','All'], ['writing','Writing'], ['photos','Photos'], ['audio','Audio'], ['demo','Protected demos']] as const).map(([id,label]) => (
            <button type="button" key={id} className={filter === id ? 'is-active' : ''} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>

        {drafts.length > 0 && filter !== 'demo' && (
          <section aria-label="Recovery drafts">
            <div className="private-journal-section-heading"><span className="private-writing-kicker">RECOVER</span><h2>Continue a draft</h2></div>
            <ul className="private-journal-list private-journal-drafts">{drafts.map(draft => {
              let label='Private draft';
              try {label=readPrivateTextContent(draft.content).title || label;} catch {}
              return <li className="private-journal-list-item" key={draft.draftId}><button className="private-journal-record" onClick={()=>{setSelectedDemo(null);recover(draft);}}><span className="private-journal-record-mark" aria-hidden="true"><FilePenLine size={17} strokeWidth={1.6} /></span><span className="private-journal-record-copy"><strong>{label}</strong><span>Continue recovery draft</span></span><span className="private-journal-record-arrow" aria-hidden="true"><ChevronRight size={18} /></span></button></li>;
            })}</ul>
          </section>
        )}

        {filter !== 'demo' && visibleItems.length > 0 && (
          <section className="private-journal-record-section" aria-label="Saved private records">
            <div className="private-journal-section-heading"><span className="private-writing-kicker">SAVED ON THIS DEVICE</span><h2>Encrypted records</h2></div>
            <ul className="private-journal-list">{visibleItems.map(item => {
              if (item.type === 'media') {
                const record = item.record;
                const label = record.title || record.originalName || (record.kind === 'image' ? 'Photo' : 'Voice note');
                return <li className="private-journal-list-item" key={`media-${record.mediaId}`}><button className={`private-journal-record ${selectedMedia?.mediaId === record.mediaId ? 'is-selected' : ''}`} onClick={()=>{setSelectedDemo(null);openMedia(record);}}><span className="private-journal-record-mark" aria-hidden="true">{record.kind === 'image' ? <ImageIcon size={19} /> : <Mic size={19} />}</span><span className="private-journal-record-copy"><strong>{label}</strong><span>{record.kind==='image'?'Photo':'Voice note'} · {formatPrivateDate(record.clientCreatedAt)}</span></span><span className="private-journal-record-arrow" aria-hidden="true"><ChevronRight size={18} /></span></button></li>;
              }
              const record = item.record;
              let label = 'Private record';
              try { label = readPrivateText(record).title || label; } catch {}
              return <li className="private-journal-list-item" key={`text-${record.recordId}`}><button className={`private-journal-record ${selected?.recordId === record.recordId ? 'is-selected' : ''}`} onClick={()=>{setSelectedDemo(null);open(record);}}><span className="private-journal-record-mark" aria-hidden="true"><BookOpen size={17} strokeWidth={1.6} /></span><span className="private-journal-record-copy"><strong>{label}</strong><span>Writing · {formatPrivateDate(record.clientCreatedAt)}</span></span><span className="private-journal-record-arrow" aria-hidden="true"><ChevronRight size={18} /></span></button></li>;
            })}</ul>
          </section>
        )}

        {(filter === 'all' || filter === 'demo') && correlatedDemoEntries.length > 0 && (
          <section className="private-journal-record-section" aria-label="Protected demo entries">
            <div className="private-journal-section-heading"><span className="private-writing-kicker">PRIVACY-PROTECTED EXAMPLES</span><h2>Correlated entries ({correlatedDemoEntries.length})</h2></div>
            <ul className="private-journal-list">
              {correlatedDemoEntries.map(entry => {
                const isSelected = activeDemoEntry?.id === entry.id && !selected && !selectedDraft && !selectedMedia;
                return (
                  <li className="private-journal-list-item" key={`demo-${entry.id}`}>
                    <button
                      type="button"
                      className={`private-journal-record ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => {
                        concealMedia(true);
                        setSelected(null);
                        setSelectedDraft(null);
                        setSelectedDemo(entry);
                        setDemoShowOriginal(true);
                      }}
                    >
                      <span className="private-journal-record-mark" aria-hidden="true"><Shield size={16} /></span>
                      <span className="private-journal-record-copy">
                        <strong>{entry.title}</strong>
                        <span>{(entry.entitiesRecognized?.length ?? 0)} masked details · {entry.kind}</span>
                      </span>
                      <span className="private-journal-record-arrow" aria-hidden="true"><ChevronRight size={18} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </section>

      {/* Right Page: Selected Private Record OR Protected Demo Entry Detail */}
      <section className="notebook-page notebook-page-right home-page-scroll private-right-page" aria-label="Private record content">
        {selectedDraft && <PrivateDraftFields key={`draft-${selectedDraft.draftId}`} vault={vault} draft={selectedDraft} onSaved={saved} />}

        {selectedMedia && <div className="private-journal-record-detail">
          <section className="private-journal-history-card" aria-label="Private media details">
            <strong>Original {selectedMedia.kind} capture</strong>
            <p>{selectedMedia.clientCreatedAt} · Device time; this timestamp does not prove when capture occurred.</p>
            <p>{selectedMedia.kind==='image'?'Image':'Audio'} · {selectedMedia.mimeType} · {selectedMedia.byteLength.toLocaleString()} bytes · Captured with {selectedMedia.source}.</p>
            {selectedMedia.originalName && <p>Original file name: {selectedMedia.originalName}</p>}
            {selectedMedia.durationMs !== undefined && <p>Approximate recording duration: {Math.round(selectedMedia.durationMs/1000)} seconds</p>}
            {mediaError && <p className="private-journal-alert" role="alert">{mediaError}</p>}
            {!revealedMedia ? <button className="private-journal-history-toggle" type="button" disabled={mediaLoading || !mediaVault} onClick={revealMedia}>{mediaLoading?'Reading private media…':'Reveal media'}</button> : <>
              <button className="private-journal-history-toggle" type="button" onClick={()=>concealMedia()}>Conceal media</button>
              {revealedMedia.metadata.kind==='image'
                ? <img src={revealedMedia.url} alt={revealedMedia.metadata.title || 'Revealed private image'} style={{maxWidth:'100%',height:'auto'}} onError={()=>setMediaError('This browser cannot preview the saved image format. The encrypted original is unchanged.')} />
                : <audio ref={mediaElement} src={revealedMedia.url} controls preload="none" style={{maxWidth:'100%'}} onError={()=>setMediaError('This browser cannot play the saved audio format. The encrypted original is unchanged.')} />}
            </>}
          </section>
          {mediaVault && <PrivateRecordExport key={`export-media-${selectedMedia.mediaId}`} kind="media" vault={mediaVault} recordId={selectedMedia.mediaId} />}
          {mediaVault && <PrivateRecordBackup key={`backup-media-${selectedMedia.mediaId}`} kind="media" vault={mediaVault} recordId={selectedMedia.mediaId} />}
          {mediaVault && <PrivateRecordDeletion key={`delete-media-${selectedMedia.mediaId}`} kind="media" vault={mediaVault} recordId={selectedMedia.mediaId} onDeleted={backToRecords} />}
        </div>}

        {selected && text && <div className="private-journal-record-detail">
          <PrivateDraftFields key={`revision-${selected.revisionId}`} vault={vault}
            target={{recordId:selected.recordId,parentRevisionId:selected.revisionId}}
            initialTitle={text.title} initialBody={text.body} onSaved={saved} onContentChange={()=>{setShowHistory(false);setShowDisclosureReview(false);setTextEdited(true);}} />
          <button className="private-journal-history-toggle" type="button" aria-expanded={showHistory} onClick={()=>setShowHistory(value=>!value)}>{showHistory?'Conceal history':'Reveal original and revision history'} ({history.length})</button>
          {showHistory && <section className="private-journal-history" aria-label="Original and revision history">
            <p className="private-journal-history-note">Times come from this device. History preserves saved versions; it does not prove when an event occurred.</p>
            {history.map(record=><article className="private-journal-history-card" key={record.revisionId}>
              <strong>{record.kind==='original'?'Original capture':'Appended revision'}</strong>
              <p>{record.clientCreatedAt}</p><pre>{safeHistoryText(record)}</pre>
            </article>)}
          </section>}
          {!textEdited ? <>
            {onInspectText && <button className="private-journal-history-toggle" type="button" onClick={()=>{
              try {vault.assertUnlocked();onInspectText(text.body,selected.revisionId);}
              catch {setError('Unlock the private session before inspecting this saved revision.');}
            }}>Find private details with the local model</button>}
            <button className="private-journal-history-toggle" type="button" aria-expanded={showDisclosureReview} onClick={()=>setShowDisclosureReview(value=>!value)}>{showDisclosureReview?'Close disclosure review':'Prepare a disclosure copy'}</button>
            {showDisclosureReview && <PrivateDisclosureReview key={`${selected.recordId}-${selected.revisionId}`} vault={vault} source={{recordId:selected.recordId,revisionId:selected.revisionId,title:text.title,text:text.body}} />}
          </> : <p className="private-journal-note">Save the current edits as a revision before preparing a disclosure copy. Disclosure review uses saved text only.</p>}
          <PrivateRecordExport key={`export-text-${selected.recordId}`} kind="text" vault={vault} recordId={selected.recordId} />
          {!textEdited && <PrivateRecordBackup key={`backup-text-${selected.recordId}`} kind="text" vault={vault} recordId={selected.recordId} />}
          {textEdited
            ? <p className="private-journal-note">Save your current edits as a revision before preparing deletion, so they are not silently discarded.</p>
            : <PrivateRecordDeletion key={`delete-text-${selected.recordId}`} kind="text" vault={vault} recordId={selected.recordId} onDeleted={backToRecords} />}
        </div>}

        {!selected && !selectedDraft && !selectedMedia && activeDemoEntry && (
          <article className="private-demo-detail">
            <header className="private-demo-detail-head">
              <div>
                <span className="private-writing-kicker">PROTECTED ENTRY PREVIEW · {activeDemoEntry.kind.toUpperCase()}</span>
                <h2><span className="highlighter-strip">{activeDemoEntry.title}</span></h2>
              </div>
              <div className="private-demo-detail-actions">
                <button
                  type="button"
                  className="private-journal-action private-journal-action-primary"
                  onClick={() => setDemoShowOriginal(v => !v)}
                >
                  {demoShowOriginal ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{demoShowOriginal ? 'Show scrubbed copy' : 'Reveal original'}</span>
                </button>
                {onSelectDemoEntry && (
                  <button
                    type="button"
                    className="private-journal-action private-journal-action-quiet"
                    onClick={() => onSelectDemoEntry(activeDemoEntry)}
                  >
                    <span>Open in Reader</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </header>

            {activeDemoEntry.demoGuide && (
              <p className="private-journal-note">{activeDemoEntry.demoGuide}</p>
            )}

            <div className="reading-prose font-size-md private-demo-body">
              {(demoShowOriginal && activeDemoReveal?.originalBody ? activeDemoReveal.originalBody : activeDemoEntry.body)
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((para, idx) => (
                  <p key={idx}>
                    {renderHighlightedPrivateText(
                      para,
                      activeDemoReveal?.pairs ?? [],
                      demoShowOriginal,
                    )}
                  </p>
                ))}
            </div>

            {activeDemoReveal && activeDemoReveal.pairs.length > 0 && (
              <section className="identified-entities-card" aria-label="Identified and masked entities">
                <div className="entities-card-header">
                  <div className="entities-title-row">
                    <Shield size={14} />
                    <span>PROTECTED ENTITY MAP</span>
                  </div>
                  <span className="encrypted-tag">{activeDemoReveal.pairs.length} fields</span>
                </div>
                <div className="entities-chips-list">
                  {activeDemoReveal.pairs.map((pair, idx) => (
                    <div key={`${pair.replacement}-${idx}`} className="entity-chip-pill">
                      <span className="entity-chip-type">{demoEntityLabel(pair.replacement)}</span>
                      <span className="entity-chip-original">{pair.original} →</span>
                      <span>{pair.replacement}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>
        )}

        {!selected && !selectedDraft && !selectedMedia && !activeDemoEntry && (
          <div className="private-journal-empty">
            Select a private record on the left or click <strong>Write privately</strong> to create an encrypted entry.
          </div>
        )}
      </section>
    </main>
  );
}

function renderHighlightedPrivateText(
  paragraph: string,
  pairs: ReadonlyArray<{ original: string; replacement: string }>,
  showOriginal: boolean,
) {
  if (!pairs.length) return paragraph;
  const targets = pairs
    .map(pair => ({
      needle: showOriginal ? pair.original : pair.replacement,
      label: demoEntityLabel(pair.replacement) ?? 'Detail',
      counterpart: showOriginal ? pair.replacement : pair.original,
    }))
    .filter(item => item.needle.trim().length > 0)
    .sort((a, b) => b.needle.length - a.needle.length);
  if (!targets.length) return paragraph;

  const escaped = targets.map(t => t.needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = paragraph.split(regex);
  return parts.map((part, idx) => {
    const match = targets.find(t => t.needle.toLowerCase() === part.toLowerCase());
    if (!match) return <span key={idx}>{part}</span>;
    return (
      <mark
        key={idx}
        className={`reader-scrub-mark ${showOriginal ? 'is-original-mark' : ''}`}
      >
        {part}
        <small className="reader-scrub-mark-label">
          {showOriginal ? `${match.label} → ${match.counterpart}` : match.label}
        </small>
      </mark>
    );
  });
}

function safeHistoryText(record:LocalVaultRevision) {
  try {return readPrivateText(record).body;} catch {return 'This revision format cannot be displayed here.';}
}

function formatPrivateDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
