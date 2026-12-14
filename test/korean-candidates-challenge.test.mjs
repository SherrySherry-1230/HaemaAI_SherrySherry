// @editedBy SherrySherry 2026-12-03
import assert from 'node:assert/strict';
import test from 'node:test';
import { findKoreanCandidates } from '../src/experimental/koreanCandidates.ts';

// Synthetic challenge cases. Candidate recall is not semantic identity accuracy.
const records = Object.freeze([
  { jjumId: 'person-pink', jjumName: '핑크', aliases: ['Pink'] },
  { jjumId: 'father-own', jjumName: '우리 아빠', aliases: ['아빠'] },
  { jjumId: 'father-friend', jjumName: '친구 아빠' },
  { jjumId: 'cafe', jjumName: '까페', aliases: ['작은 까페'] },
  { jjumId: 'minsu-a', jjumName: '김민수', aliases: ['민수'] },
  { jjumId: 'minsu-b', jjumName: '김민수' },
  { jjumId: 'minseo', jjumName: '김민서' },
  { jjumId: 'alex', jjumName: 'Alex', aliases: ['알렉스'] },
  { jjumId: 'language', jjumName: 'C++' },
  { jjumId: 'color', jjumName: '분홍색', jjtags: ['핑크'] },
  { jjumId: 'star', jjumName: '별' },
].map(record => Object.freeze(record)));

const ids = (text, phase = 'submitted', scoped = records) =>
  findKoreanCandidates(text, scoped, { phase }).map(hit => hit.jjumId).sort();
const has = (text, id, phase = 'submitted') => ids(text, phase).includes(id);

test('NFC and fully composed NFD find the same Korean candidate', () => {
  assert.deepEqual(ids('핑크한테 인사했어요'), ids('핑크한테 인사했어요'.normalize('NFD')));
  assert.ok(has('핑크한테 인사했어요', 'person-pink'));
});

test('suffix particles preserve a standalone name candidate', () => {
  for (const ending of ['한테', '한테는', '에게서', '에게서는', '랑도', '으로부터', '까지만', '처럼', '입니다']) {
    assert.ok(has(`핑크${ending} 이야기했어요`, 'person-pink'), ending);
  }
});

test('spacing variants find explicit relationship names without conflating IDs', () => {
  for (const phrase of ['친구 아빠', '친구아빠', '친 구 아 빠']) {
    assert.deepEqual(ids(`${phrase}한테 인사했어요`), ['father-friend']);
  }
  for (const phrase of ['우리 아빠', '우리아빠', '우 리 아 빠']) {
    assert.deepEqual(ids(`${phrase}와 대화했어요`), ['father-own']);
  }
});

test('two separately mentioned fathers remain separate candidates', () => {
  assert.deepEqual(ids('우리 아빠와 친구 아빠가 만났어요'), ['father-friend', 'father-own']);
});

test('generic relationship mention remains only a candidate', () => {
  assert.ok(has('아빠가 왔어요', 'father-own'));
  const hits = findKoreanCandidates('아빠가 왔어요', records);
  assert.equal(hits.some(hit => 'resolvedIdentity' in hit || 'merge' in hit || 'fact' in hit), false);
});

test('longer ordinary words containing names do not match the embedded name', () => {
  for (const input of ['핑크색이 좋아요', '핑크빛 하늘이에요', '김민수학원에 갔어요', '별자리예요', 'Alexandra가 왔어요']) {
    assert.deepEqual(ids(input), [], input);
  }
});

test('identical names retain every scoped ID instead of merging them', () => {
  assert.deepEqual(ids('김민수가 왔어요'), ['minsu-a', 'minsu-b']);
  assert.equal(records[4].jjumId, 'minsu-a');
  assert.equal(records[5].jjumId, 'minsu-b');
});

test('distinct full names do not match overlapping typing prefixes after submission', () => {
  assert.deepEqual(ids('김민서가 왔어요'), ['minseo']);
  assert.deepEqual(ids('김민'), []);
});

test('typing prefix permits ambiguity but does not persist it after submission', () => {
  assert.deepEqual(ids('오늘 김민', 'typing'), ['minseo', 'minsu-a', 'minsu-b']);
  assert.deepEqual(ids('오늘 김민', 'submitted'), []);
});

test('unfinished IME fragments do not become completed-name candidates', () => {
  for (const input of ['ㅍ', '핑ㅋ', '핑크ㅎ', '김민ㅅ', '김민ᄉ']) {
    assert.deepEqual(ids(input, 'typing'), [], input);
    assert.deepEqual(ids(input, 'submitted'), [], input);
  }
});

test('emoji and punctuation around a name are safe boundaries', () => {
  for (const input of ['💙핑크🧡', '👩‍💻핑크한테!', '(핑크)', '“핑크”']) {
    assert.ok(has(input, 'person-pink'), input);
  }
});

test('Latin casing and Korean suffixes work without splitting English names', () => {
  assert.deepEqual(ids('aLeX에게 DM 보냈어요'), ['alex']);
  assert.deepEqual(ids('Alexandra에게 DM 보냈어요'), []);
});

test('regex punctuation in labels is interpreted literally', () => {
  assert.deepEqual(ids('C++를 공부해요'), ['language']);
  assert.deepEqual(ids('C를 공부해요'), []);
});

test('empty text and unrelated utterances return no candidates', () => {
  for (const input of ['', ' \n\t', 'ㅋㅋㅋㅋ 😄', '오늘은 산책했어요']) {
    assert.deepEqual(ids(input), []);
  }
});

test('candidate-only matching retains lexical ambiguity between a name and color tag', () => {
  assert.deepEqual(ids('핑크가 좋아요'), ['color', 'person-pink']);
  assert.deepEqual(ids('핑크 색이 좋아요'), ['color', 'person-pink']);
});

test('ordinary noun homonyms remain ambiguous rather than implying an identity decision', () => {
  assert.deepEqual(ids('별을 봤어요'), ['star']);
  assert.equal(findKoreanCandidates('별을 봤어요', records)[0].matchedBy, 'name');
});

test('matching cannot add an ID omitted by access scoping', () => {
  const scoped = records.filter(record => !['person-pink', 'color', 'minsu-b'].includes(record.jjumId));
  assert.deepEqual(ids('핑크한테 이야기했어요', 'submitted', scoped), []);
  assert.deepEqual(ids('김민수가 왔어요', 'submitted', scoped), ['minsu-a']);
});

test('normalization never rewrites stored names, aliases, or original text', () => {
  const input = '까페에서 아빠와 PINK한테 인사했어요'.normalize('NFD');
  const before = JSON.stringify(records);
  const original = input;
  const hits = findKoreanCandidates(input, records);
  assert.ok(hits.some(hit => hit.label === '까페'));
  assert.ok(hits.some(hit => hit.label === '아빠'));
  assert.ok(hits.some(hit => hit.label === 'Pink'));
  assert.equal(JSON.stringify(records), before);
  assert.equal(input, original);
});

test('one ID is emitted once despite duplicate name, alias and tag evidence', () => {
  const duplicate = [{ jjumId: 'same', jjumName: '핑크', aliases: ['핑크'], jjtags: ['핑크'] }];
  assert.deepEqual(ids('핑크와 핑크가 만났어요', 'submitted', duplicate), ['same']);
});

// Challenge regressions: common Korean suffix forms beyond the initial grammar.
test('quotative particle keeps a nickname available as a candidate', () => {
  assert.ok(has('그 친구는 핑크라고 불러요', 'person-pink'));
});

test('contracted dative particle keeps a name available as a candidate', () => {
  assert.ok(has('핑크에겐 이야기했어요', 'person-pink'));
});

test('combined dative and fallback particle keeps a name available as a candidate', () => {
  assert.ok(has('핑크한테라도 물어볼까요', 'person-pink'));
});
