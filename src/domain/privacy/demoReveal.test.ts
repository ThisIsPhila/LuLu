import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildDemoRevealData, extractDemoAliases } from './demoReveal.ts';

const catalogue = JSON.parse(
  readFileSync(new URL('../../../scripts/demo-catalogue-seed.json', import.meta.url), 'utf8'),
) as { entries: Array<{ id: string; body: string; entitiesRecognized?: string[] }> };

test('every demo catalogue entry has entitiesRecognized and reconstructs a synthetic original with pairs', () => {
  assert.ok(catalogue.entries.length > 0);
  for (const entry of catalogue.entries) {
    assert.ok(Array.isArray(entry.entitiesRecognized) && entry.entitiesRecognized.length > 0, `${entry.id} missing entitiesRecognized`);
    const extracted = extractDemoAliases(entry.body);
    assert.deepEqual(entry.entitiesRecognized, extracted, `${entry.id} entitiesRecognized should match extracted demo aliases`);

    const reveal = buildDemoRevealData(entry.body, entry.entitiesRecognized);
    assert.ok(reveal.pairs.length > 0, `${entry.id} should produce entity pairs`);
    assert.notEqual(reveal.originalBody, entry.body, `${entry.id} originalBody should differ from scrubbed body`);
    for (const pair of reveal.pairs) {
      assert.ok(
        reveal.originalBody.toLocaleLowerCase().includes(pair.original.toLocaleLowerCase()),
        `${entry.id} originalBody should contain ${pair.original} for ${pair.replacement}`,
      );
    }
  }
});
