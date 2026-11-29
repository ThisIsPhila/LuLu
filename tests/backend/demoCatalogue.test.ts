import test from 'node:test';
import assert from 'node:assert/strict';
import { mapDemoRecord, relativeDemoDate } from '../../src/services/backend/demoCatalogueRecords.ts';

test('demo dates follow the local Sunday week while preserving timeline spacing and time', () => {
  const today = new Date(2026, 10, 30, 8);
  const prior = relativeDemoDate(new Date('2026-10-24T12:30:00.000Z'), today);
  const anchor = relativeDemoDate(new Date('2026-10-25T09:25:00.000Z'), today);
  assert.equal(prior.getTime(), new Date(2026, 11, 5, 12, 30).getTime());
  assert.equal(anchor.getTime(), new Date(2026, 11, 6, 9, 25).getTime());
});

test('catalogue mapping returns display-only synthetic fields and ignores source fields', () => {
  const entry = mapDemoRecord('demo-one', {
    title: 'A fictional sample',
    body: 'A short invented scene.',
    kind: 'Story',
    protected: false,
    perspective: 'third',
    tags: ['Demo'],
    createdAt: { toDate: () => new Date('2026-10-24T12:30:00.000Z') },
    originalBody: 'This field must never be returned.',
    ownerId: 'someone',
  }, new Date('2026-11-29T08:00:00.000Z'));
  assert.equal(entry.id, 'demo-one');
  assert.equal(entry.body, 'A short invented scene.');
  assert.equal(entry.protected, false);
  assert.equal(entry.favorite, false);
  assert.deepEqual(entry.tags, ['Demo']);
  assert.equal('originalBody' in entry, false);
  assert.equal('ownerId' in entry, false);
});

test('catalogue mapping retains an ordinary Story collection label', () => {
  const entry = mapDemoRecord('demo-story', {
    title: 'The next chapter',
    body: 'Nia and Rowan return to the garden.',
    kind: 'Story',
    protected: false,
    perspective: 'third',
    curatedDeck: 'Juniper Street Garden',
    tags: ['Fiction', 'Part 2'],
    createdAt: { toDate: () => new Date('2026-10-24T12:30:00.000Z') },
  });
  assert.equal(entry.curatedDeck, 'Juniper Street Garden');
  assert.deepEqual(entry.tags, ['Fiction', 'Part 2']);
});

test('catalogue mapping carries demo aliases and explainer, and drops malformed ones', () => {
  const entry = mapDemoRecord('demo-two', {
    title: 'Demo Journal — scrubbed',
    body: 'Person A came to the Nest.',
    kind: 'Journal',
    protected: false,
    perspective: 'third',
    tags: ['Demo'],
    entitiesRecognized: ['Person A', ' the Nest '],
    demoGuide: '  This demo shows replaced details. ',
    createdAt: { toDate: () => new Date('2026-10-24T12:30:00.000Z') },
  });
  assert.deepEqual(entry.entitiesRecognized, ['Person A', 'the Nest']);
  assert.equal(entry.demoGuide, 'This demo shows replaced details.');

  const malformed = mapDemoRecord('demo-three', {
    title: 'Demo Journal — scrubbed',
    body: 'Person A came to the Nest.',
    kind: 'Journal',
    protected: false,
    tags: ['Demo'],
    entitiesRecognized: ['Person A', 42],
    demoGuide: 42,
    createdAt: { toDate: () => new Date('2026-10-24T12:30:00.000Z') },
  });
  assert.equal('entitiesRecognized' in malformed, false);
  assert.equal('demoGuide' in malformed, false);
});

test('catalogue mapping refuses protected or malformed records', () => {
  const base = {
    title: 'A fictional sample',
    body: 'A short invented scene.',
    kind: 'Story',
    protected: false,
    createdAt: { toDate: () => new Date('2026-10-24T12:30:00.000Z') },
  };
  assert.throws(() => mapDemoRecord('demo-one', { ...base, protected: true }));
  assert.throws(() => mapDemoRecord('demo-one', { ...base, body: 10 }));
  assert.throws(() => mapDemoRecord('demo-one', { ...base, kind: 'Journal', curatedDeck: 'Not a Story collection' }));
});
