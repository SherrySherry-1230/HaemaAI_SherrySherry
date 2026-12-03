// @editedBy SherrySherry 2026-12-03
import { performance } from 'node:perf_hooks';
import { platform, arch, release } from 'node:os';
import { records, cases } from '../test/fixtures/korean-search.mjs';

const loadStart = performance.now();
const { findKoreanCandidates } = await import('../src/experimental/koreanCandidates.ts');
const moduleLoadMs = performance.now() - loadStart;
// Reference string matcher only. Application route measurements are separate.
const reference = (text, allowed) => allowed.filter(record =>
  [record.jjumName, ...(record.aliases ?? []), ...(record.jjtags ?? [])]
    .some(label => label.trim() && text.toLowerCase().includes(label.trim().toLowerCase())))
  .map(record => ({ jjumId: record.jjumId }));
const strategies = { 'substring-reference': reference, lightweight: findKoreanCandidates };
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * p))];
const result = { kind: 'synthetic-candidate-search', environment: { platform: platform(), arch: arch(), release: release(), node: process.version },
  moduleLoadMs, corpusCases: cases.length, records: records.length, strategies: {},
  thunder: { status: 'not-run-license-unconfirmed', tokenCount: null },
  actualModel: { status: 'not-run', usageTokens: null, identityAccuracy: null, operationAccuracy: null },
  note: 'Candidate retrieval and CPU processing time only; no model accuracy, browser input latency or cost claim.' };

for (const [strategy, search] of Object.entries(strategies)) {
  const coldStart = performance.now();
  search(cases[0].text, records, { phase: cases[0].phase });
  const firstCallMs = performance.now() - coldStart;
  const rows = cases.map(example => {
    const ids = search(example.text, records, { phase: example.phase }).map(hit => hit.jjumId).slice(0, 5);
    return { id: example.id, phase: example.phase, goldIds: example.goldIds, candidateIds: ids,
      hit: example.goldIds.length ? example.goldIds.some(id => ids.includes(id)) : null,
      missedGold: example.goldIds.filter(id => !ids.includes(id)),
      falseCandidates: ids.filter(id => !example.goldIds.includes(id)),
      forbiddenHits: ids.filter(id => example.forbiddenIds.includes(id)) };
  });
  const timings = [];
  for (let run = 0; run < 200; run++) for (const example of cases) {
    const start = performance.now();
    search(example.text, records, { phase: example.phase });
    timings.push(performance.now() - start);
  }
  const group = phase => {
    const subset = rows.filter(row => row.phase === phase);
    const relevant = subset.filter(row => row.goldIds.length);
    return { cases: subset.length, positiveCases: relevant.length,
      hitAt5: relevant.filter(row => row.hit).length, hitAt5Rate: relevant.filter(row => row.hit).length / relevant.length,
      retrievedGold: relevant.reduce((sum, row) => sum + row.goldIds.length - row.missedGold.length, 0),
      totalGold: relevant.reduce((sum, row) => sum + row.goldIds.length, 0),
      falseCandidates: subset.reduce((sum, row) => sum + row.falseCandidates.length, 0),
      forbiddenHits: subset.reduce((sum, row) => sum + row.forbiddenHits.length, 0) };
  };
  const large = [...records, ...Array.from({ length: 988 }, (_, i) => ({ jjumId: `distractor-${i}`, jjumName: `합성후보${i}`, aliases: [], jjtags: [] }))];
  const scaledTimings = [];
  for (let run = 0; run < 50; run++) {
    const start = performance.now();
    search('핑 크한테 전화했어.', large, { phase: 'submitted' });
    scaledTimings.push(performance.now() - start);
  }
  const longContext = '핑크 '.repeat(6000);
  const longTimes = [];
  for (let run = 0; run < 10; run++) {
    const start = performance.now();
    search(longContext, records, { phase: 'submitted' });
    longTimes.push(performance.now() - start);
  }
  result.strategies[strategy] = { submitted: group('submitted'), typing: group('typing'), rows,
    processing: { firstCallMs, repeatedP50Ms: percentile(timings, .5), repeatedP95Ms: percentile(timings, .95), repeatedMaxMs: Math.max(...timings),
      iterations: timings.length, records1000P95Ms: percentile(scaledTimings, .95),
      repeatedContextUtf8Bytes: Buffer.byteLength(longContext), repeatedContextP95Ms: percentile(longTimes, .95) } };
}
result.memory = { peakRssKiB: process.resourceUsage().maxRSS, finalRssBytes: process.memoryUsage().rss,
  measurement: 'whole comparison process; not isolated per strategy' };
console.log(JSON.stringify(result, null, 2));
