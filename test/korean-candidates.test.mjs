// @editedBy SherrySherry 2026-12-03
import test from 'node:test';
import assert from 'node:assert/strict';
import { findKoreanCandidates } from '../src/experimental/koreanCandidates.ts';
import { records, cases } from './fixtures/korean-search.mjs';

for (const example of cases) {
  test(`candidate search: ${example.id}`, () => {
    const before = structuredClone(records);
    const actual = findKoreanCandidates(example.text, records, { phase: example.phase });
    assert.deepEqual(records, before, 'search must not modify stored expressions');
    const ids = actual.map(hit => hit.jjumId);
    for (const id of example.forbiddenIds) assert.ok(!ids.includes(id));
    if (!example.expectedLimitation) for (const id of example.goldIds) assert.ok(ids.includes(id));
    else assert.equal(ids.length, 0, 'unsupported spelling is not silently declared identical');
  });
}

test('a match preserves ambiguity and contains no final identity or storage decision', () => {
  const hits = findKoreanCandidates('지수랑 만났어', records);
  assert.deepEqual(hits.map(hit => hit.jjumId), ['jisu-one', 'jisu-two']);
  assert.ok(hits.every(hit => !('operation' in hit) && !('confidence' in hit)));
});

test('only caller-authorized records may be searched', () => {
  const allowed = records.filter(record => record.jjumId !== 'restricted');
  assert.deepEqual(findKoreanCandidates('보라한테 전화했어', allowed), []);
});

test('literal regex punctuation, emoji boundaries and empty labels are safe', () => {
  const custom = [{ jjumId: 'x', jjumName: 'A+B', aliases: [''], jjtags: [] }];
  assert.deepEqual(findKoreanCandidates('🙂A+B에게', custom).map(hit => hit.jjumId), ['x']);
  assert.deepEqual(findKoreanCandidates('AAAB', custom), []);
});

test('multiple matched tags survive so callers can preserve their scoring rules', () => {
  const [candidate] = findKoreanCandidates('여행과 커피 이야기', [
    { jjumId: 'place', jjumName: '합성장소', jjtags: ['여행', '커피', '커피'] },
  ]);
  assert.deepEqual(candidate.matches.map(match => match.label), ['여행', '커피']);
});

test('long repeated context preserves IDs and a later independent short name', () => {
  const text = '친구 아빠와 핑크 '.repeat(6000) + '아빠한테 전화했어.';
  const hits = findKoreanCandidates(text, records);
  assert.deepEqual(new Set(hits.map(hit => hit.jjumId)), new Set(['friend-dad', 'pink', 'dad']));
});
