import React, { useMemo, useState } from 'react';
import {
  Search,
  Layers,
  ArrowRight,
  X,
} from 'lucide-react';
import type { Entry } from '../domain/journal';
import { filterOrdinaryEntries, findCuratedDeckEntries, findCuratedDecks, type OrdinaryEntryFilter } from '../domain/ordinaryBrowse';
import { OrdinaryEntryCard } from './OrdinaryEntryCard';

type Props = {
  entries: Entry[];
  onSelectEntry: (entry: Entry, narrativeSequence?: Entry[]) => void;
  initialFilter?: OrdinaryEntryFilter;
  pageTitle: 'Journal' | 'Stories';
};

export const StoryLeavesView: React.FC<Props> = ({ entries, onSelectEntry, initialFilter = 'All', pageTitle }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<OrdinaryEntryFilter>(initialFilter);
  const [selectedDeck, setSelectedDeck] = useState<string | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const filteredEntries = useMemo(
    () => filterOrdinaryEntries(entries, searchQuery, activeFilter),
    [entries, searchQuery, activeFilter],
  );
  const visibleEntries = useMemo(
    () => (selectedDeck ? filteredEntries.filter(entry => entry.curatedDeck?.trim() === selectedDeck) : filteredEntries),
    [filteredEntries, selectedDeck],
  );
  const curatedDecks = useMemo(
    () =>
      findCuratedDecks(filterOrdinaryEntries(entries)).filter(
        deck =>
          (!selectedDeck || deck.name === selectedDeck) &&
          filteredEntries.some(entry => entry.curatedDeck?.trim() === deck.name),
      ),
    [entries, selectedDeck, filteredEntries],
  );
  const filters: OrdinaryEntryFilter[] = ['All', 'Journal', 'Stories'];

  function openDeck(name: string) {
    setSelectedDeck(name);
    setSearchQuery('');
    setActiveFilter('All');
  }

  const activePreviewEntry = useMemo(
    () => visibleEntries.find(e => e.id === selectedEntryId) ?? visibleEntries[0] ?? null,
    [visibleEntries, selectedEntryId],
  );

  const renderEntryCard = (entry: Entry) => (
    <OrdinaryEntryCard
      key={entry.id}
      entry={entry}
      onSelect={selectedEntry => {
        const deckName = pageTitle === 'Stories' && selectedEntry.kind === 'Story' ? selectedEntry.curatedDeck?.trim() : '';
        const narrativeSequence = deckName ? findCuratedDeckEntries(entries, deckName) : undefined;
        onSelectEntry(selectedEntry, narrativeSequence);
      }}
    />
  );

  const renderDeckCard = (curatedDeck: ReturnType<typeof findCuratedDecks>[number]) => (
    <div className="curated-deck-card" key={curatedDeck.name}>
      <div className="deck-card-head">
        <span className="deck-tag">CURATED DECK • {curatedDeck.count} {curatedDeck.count === 1 ? 'entry' : 'entries'}</span>
        <button
          type="button"
          className="deck-flip-trigger"
          aria-label={`Open ${curatedDeck.name} collection`}
          aria-pressed={selectedDeck === curatedDeck.name}
          onClick={() => openDeck(curatedDeck.name)}
        >
          <Layers size={14} />
        </button>
      </div>

      <div className="deck-card-content">
        <div className="deck-text-col">
          <h2 className="deck-title">{curatedDeck.name}</h2>
          <p className="deck-snippet">{curatedDeck.entry.body}</p>
        </div>
      </div>

      <div className="deck-footer-row">
        <span className="deck-touch-meta">{curatedDeck.count} {curatedDeck.count === 1 ? 'entry' : 'entries'}</span>
        <button type="button" className="deck-flip-btn" aria-pressed={selectedDeck === curatedDeck.name} onClick={() => openDeck(curatedDeck.name)}>
          <span>{selectedDeck === curatedDeck.name ? 'Showing collection' : 'Open collection'}</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );

  const emptyMessage = searchQuery.trim() && selectedDeck
    ? `No entries in ${selectedDeck} match your search.`
    : searchQuery.trim()
      ? 'No ordinary entries match your search.'
      : selectedDeck
        ? `No entries in ${selectedDeck} match these filters.`
        : activeFilter === 'All'
          ? 'Your ordinary entries will appear here.'
          : `No ${activeFilter === 'Journal' ? 'journal entries' : 'stories'} yet.`;

  return (
    <main
      className="home-decoupled-spread"
      data-ordinary-page-scroll={pageTitle.toLowerCase()}
      data-testid={`ordinary-page-scroll-${pageTitle.toLowerCase()}`}
    >
      {/* Left Page: Overview, Search, Filters, Curated Collections & Entry List */}
      <section className="notebook-page notebook-page-left home-page-scroll" aria-label={`${pageTitle} overview`}>
        <div className="paginated-header-row">
          <h1 className="leaves-page-title"><span className="highlighter-strip">{pageTitle}</span></h1>
          <span className="paginated-count-badge">{visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}</span>
        </div>

        <div className="leaves-search-well">
          <Search size={15} className="search-icon-well" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search ordinary entries"
            data-ordinary-page-search="true"
            placeholder="Search titles, writing, and tags..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="leaves-filters-row" role="group" aria-label="Filter entries by type">
          {filters.map(filter => (
            <button
              key={filter}
              type="button"
              className={`filter-pill ${activeFilter === filter ? 'active' : ''}`}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
            >
              <span>{filter}</span>
            </button>
          ))}
          {selectedDeck && (
            <button type="button" className="filter-pill active" aria-label={`Clear ${selectedDeck} collection filter`} onClick={() => setSelectedDeck(null)}>
              <span>{selectedDeck}</span><X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        {pageTitle === 'Stories' && curatedDecks.length > 0 && (
          <section className="curated-deck-section" aria-label="Curated collection">
            {curatedDecks.map(renderDeckCard)}
          </section>
        )}

        <div className="leaves-list" aria-live="polite">
          {visibleEntries.length > 0 ? visibleEntries.map(entry => (
            <div
              key={entry.id}
              className={`leaves-selectable-wrap ${activePreviewEntry?.id === entry.id ? 'is-selected' : ''}`}
              onClick={() => setSelectedEntryId(entry.id)}
            >
              {renderEntryCard(entry)}
            </div>
          )) : (
            <p className="leaves-empty-state" role="status">{emptyMessage}</p>
          )}
        </div>
      </section>

      {/* Right Page: Selected Entry Content (Naturally Scrollable) */}
      <section className="notebook-page notebook-page-right home-page-scroll" aria-label={`${pageTitle} reading preview`}>
        {activePreviewEntry ? (
          <article className="leaves-reading-preview">
            <header className="leaves-preview-header">
              <div className="leaves-preview-meta">
                <span>{activePreviewEntry.kind}{activePreviewEntry.curatedDeck ? ` · ${activePreviewEntry.curatedDeck}` : ''}</span>
                <time dateTime={activePreviewEntry.date}>
                  {new Date(activePreviewEntry.date).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </time>
              </div>
              <h2 className="leaves-preview-title">
                <span className="highlighter-strip">{activePreviewEntry.title || 'Untitled entry'}</span>
              </h2>
              {activePreviewEntry.tags.length > 0 && (
                <div className="leaves-preview-tags">
                  {activePreviewEntry.tags.map(tag => (
                    <span key={tag} className="leaf-tag-pill">#{tag}</span>
                  ))}
                </div>
              )}
              <div className="leaves-preview-actions">
                <button
                  type="button"
                  className="btn-pill-action primary"
                  onClick={() => onSelectEntry(activePreviewEntry)}
                >
                  <span>Open in Reader &amp; Reveal</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="reading-prose font-size-md leaves-preview-body">
              {activePreviewEntry.body.split(/\n{2,}/).filter(Boolean).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </article>
        ) : (
          <div className="leaves-empty-state">
            Select an entry on the left to read it here, or use Write in the bottom bar to start a new {pageTitle === 'Stories' ? 'story' : 'journal entry'}.
          </div>
        )}
      </section>
    </main>
  );
};
