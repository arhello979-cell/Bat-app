import test from 'node:test';
import assert from 'node:assert/strict';
import { cosineSimilarity, rankBySimilarity } from './similarity';

test('cosineSimilarity returns 1 for identical vectors and 0 for orthogonal vectors', () => {
  assert.ok(Math.abs(cosineSimilarity([1, 2, 3], [1, 2, 3]) - 1) < 1e-6);
  assert.equal(cosineSimilarity([1, 0, 0], [0, 1, 0]), 0);
  assert.equal(cosineSimilarity([], []), 0);
});

test('rankBySimilarity orders candidates descending by cosine score', () => {
  const results = rankBySimilarity(
    [1, 0, 0],
    [
      { item: 'low', embedding: [0.1, 0.9, 0] },
      { item: 'high', embedding: [0.95, 0.05, 0] },
      { item: 'mid', embedding: [0.6, 0.6, 0] },
    ],
    2,
  );
  assert.equal(results.length, 2);
  assert.equal(results[0].item, 'high');
  assert.equal(results[1].item, 'mid');
});
