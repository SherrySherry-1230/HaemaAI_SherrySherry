// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-14
import assert from 'node:assert/strict';
import { readFile, writeFile, rename, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { conversationHints, createJJum, ensureEvidenceLink } from '../src/index.ts';
import { preserveStoredV4Extensions } from '../src/adapters/preserveV4Extensions.ts';
import {
  conversationRows, topicRowCount, conversationStage, notifyTopic, planMemoryActions, scheduleTopics,
} from '../web-console/haema-conversation-session.js';

const scope = { ownerId: 'fixture', hostId: 'friend' };
const row = (jjumId, jjumName = '핑크') => ({
  ownerId: scope.ownerId, jjumId, jjumName, schemaVersion: 4, memoryAccess: { scope: 'public' }, status: 'active',
});
const rows = Array.from({ length: 101 }, (_, i) => row(String(i)));
for (const [count, canSuggest, preferUpdates] of [
  [0,false,false], [36,false,false], [37,true,false], [100,true,false], [101,true,true], [102,true,true],
]) {
  test('saved count boundary ' + count, () => {
    assert.deepEqual(conversationStage(count), { canSuggest, preferUpdates });
  });
}

test('only eligible, unambiguous rows affect the threshold', () => {
  const all = [...rows.slice(0, 36), { ...row('other'), ownerId: 'b' },
    { ...row('schedule'), sourceService: 'haema-console-host:schedule' },
    { ...row('old'), status: 'merged' }, { ...row('hidden'), memoryAccess: { scope: 'private' } },
    { ...row('bad'), context: { hostAccess: { version: 1, visibility: { scope: 'private' } } } },
    row('duplicate'), { ...row('duplicate'), schemaVersion: 5, memoryAccess: { scope: 'private' } }];
  assert.equal(conversationRows(all, scope.ownerId, scope.hostId).length, 36);
  assert.equal(conversationRows(all, scope.ownerId, 'schedule').length, 37);
});

test('active projected rows count toward initiative without blocking early updates', () => {
  const created = { ...row('added'), sourceService: 'haema-console-host:friend',
    context: { hostAccess: { version: 1, conversationCreated: true } } };
  const existing = [...rows.slice(0, 35), created, { ...row('resting'), status: 'resting' },
    { ...row('self'), type: '사용자 자아쩜' }, { ...row('no-access'), memoryAccess: undefined },
    { ...row('local'), sourceService: 'haema-console-host:haema-only', memoryAccess: { scope: 'private' } }];
  assert.equal(topicRowCount(existing, scope.ownerId, 'friend'), 36);
  assert.equal(topicRowCount(existing, scope.ownerId, ''), 37);
  assert.deepEqual(planMemoryActions(existing, scope, [{ evidenceConfirmed: true, schemaVersion: 4, targetId: '1' }]), ['update']);
  assert.equal(conversationStage(topicRowCount([...existing, row('extra')], scope.ownerId, 'friend')).canSuggest, true);
});

test('optional creation slows at 101 without discarding requests, updates or independent v4 items', () => {
  const item = { schemaVersion: 4, evidenceConfirmed: true };
  const batch = [
    { ...item, optional: true }, { ...item, optional: true, requested: true },
    { ...item, schemaVersion: 5 }, { ...item, targetId: '9' }, item, { ...item, targetId: 'unknown' },
    { ...item, evidenceConfirmed: false },
  ];
  assert.deepEqual(planMemoryActions(rows, scope, batch), ['defer','create','defer','update','create','skip','skip']);
  assert.equal(planMemoryActions(rows.slice(1), scope, batch)[0], 'create');
  assert.equal(planMemoryActions(rows, scope, batch, { v5Available: true })[2], 'create');
});

for (const hostId of ['', 'friend']) for (const phase of ['typing', 'submitted']) {
  test('permission precedes local matching ' + (hostId || 'solo') + ' / ' + phase, () => {
    const options = { enabled: true, phase };
    const current = { ...scope, hostId };
    const hidden = { ...row('hidden'), memoryAccess: { scope: 'restricted', hostIds: ['pet'] },
      get jjumName() { throw new Error('denied name read'); } };
    const original = [row('one'), row('two'), row('ours','우리 아빠'), row('theirs','친구 아빠')];
    const before = structuredClone(original);
    const data = [...original, hidden];
    const ids = text => conversationHints(text, data, current, options).map(hit => hit.jjumId);
    assert.deepEqual(conversationHints('핑크한테', data, current), []);
    assert.deepEqual(ids('핑크한테'), ['one','two']);
    assert.deepEqual(ids('핑크색'), []);
    assert.deepEqual(ids('우리 아빠'), ['ours']);
    assert.deepEqual(ids('친구 아빠'), ['theirs']);
    assert.deepEqual(original, before);
  });
}

test('the open session waits 61 minutes and cannot fire a pending task after cancellation', async () => {
  let next, checks = 0, delivered = 0;
  const clock = {
    setTimeout(fn, ms) { assert.equal(ms, 3660000); next = fn; return 1; },
    clearTimeout() { next = null; },
  };
  const stop = scheduleTopics(async () => ++checks > 1, () => { delivered++; }, clock);
  assert.equal(delivered, 0);
  await next();
  assert.equal(delivered, 0);
  await next();
  assert.equal(delivered, 1);
  const running = next();
  stop();
  await running;
  assert.equal(delivered, 1);
  assert.equal(next, null);
});

test('notifications require permission and live consent and coalesce two tabs', async () => {
  const calls = [];
  const values = new Map();
  class Notice {
    static permission = 'default';
    constructor(title, options) { calls.push([title, options]); }
  }
  const browser = { Notification: Notice, navigator: { locks: { request: (_, fn) => fn() } },
    location: { pathname: '/console/' }, localStorage: {
      getItem: key => values.get(key), setItem: (key, val) => values.set(key, val),
    } };
  await notifyTopic(() => true, browser);
  Notice.permission = 'granted';
  await notifyTopic(() => false, browser);
  assert.equal(calls.length, 0);
  await Promise.all([notifyTopic(() => true, browser), notifyTopic(() => true, browser)]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].body, '새 대화 주제가 있어요.');
});

test('reordered labels keep their own extension values when weights change', () => {
  const a = { targetId: 'b', label: '가족', weight: 9, lastActivated: 5 };
  const b = { ...a, label: '친구', weight: 2 };
  const old = { ...row('a'), seons: [{ ...a, extra: 'a' }, { ...b, extra: 'b' }] };
  const next = { ...row('a'), seons: [{ ...b, weight: 3 }, { ...a, weight: 10 }] };
  assert.deepEqual(preserveStoredV4Extensions(old, next).seons.map(edge => [edge.weight, edge.extra]), [[3, 'b'],[10, 'a']]);
  assert.throws(() => preserveStoredV4Extensions({ ...old, seons: [{ ...a, extra: 'a' }, a] }, next));
});

const link = { ...scope, sourceId: 'a', targetId: 'b', label: '친구', weight: 7, at: 10, conversationId: 'c', utteranceId: 'u' };
// Read the original v4 layout directly so this adapter test remains independent of the current constructor.
const fixture = () => ['a', 'b'].map(id => ({
  ...row(id, id), type: 'unknown', sourceService: 'unknown', aliases: [], jjtags: [], summary: '',
  facts: [], events: [], responseFeedback: [], pinned: false, mergedFrom: [], meta: {},
  mentionCount: 1, firstSeen: 1, lastMentioned: 1, recallCount: 0,
  editHistory: [{ action: 'create', by: 'batch', date: 1 }],
  layaTag: { state: 'pending', reason: 'Waiting for the first review of this memory.', timestamp: '1970-01-01T09:00:00.001+09:00' },
  seons: [{ targetId: id === 'a' ? 'b' : 'a', label: '가족', weight: id === 'a' ? 6 : 3, lastActivated: 4 }],
}));
const evidence = { date: 9, action: 'update', by: 'ai', field: 'facts', evidence: { conversationId: 'c', utteranceIds: ['u'] } };

test('both endpoints use fresh history and one atomic file replacement, even after a failed attempt', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'seon-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'rows.json');
  const load = async () => JSON.parse(await readFile(file, 'utf8'));
  const original = fixture();
  original[0].editHistory.push(evidence);
  await writeFile(file, JSON.stringify(original));
  let failures = 1, batches = 0;
  const adapter = {
    withOwnerLock: (_, run) => run(),
    getJJum: async (_, id) => (await load()).find(item => item.jjumId === id),
    async putJJums(_, items) {
      assert.equal(items.length, 2);
      const previous = await load();
      const updated = items.map((item, index) => {
        assert.deepEqual(item.editHistory.slice(0, -1), previous[index].editHistory);
        return preserveStoredV4Extensions(previous[index], item);
      });
      if (failures-- > 0) throw new Error('second endpoint validation failed');
      await writeFile(file + '.tmp', JSON.stringify(updated));
      await rename(file + '.tmp', file);
      batches++;
    },
  };
  await assert.rejects(ensureEvidenceLink(adapter, link), /second endpoint/);
  assert.deepEqual(await load(), JSON.parse(JSON.stringify(original)));
  assert.equal(await ensureEvidenceLink(adapter, link), 2);
  assert.equal(await ensureEvidenceLink(adapter, { ...link, weight: 99 }), 0);
  assert.equal(await ensureEvidenceLink(adapter, { ...link, label: '가족' }), 0);
  const saved = await load();
  assert.deepEqual(saved.map(item => item.seons.map(edge => [edge.targetId, edge.label, edge.weight])),
    [[['b','가족',6],['b','친구',7]], [['a','가족',3],['a','친구',7]]]);
  assert.deepEqual(saved.map(item => item.editHistory.length), [3,2]);
  assert.equal(batches, 1);
});

test('repair only a missing direction after validating evidence and both grants', async () => {
  const data = fixture();
  const writes = [];
  const adapter = { withOwnerLock: (_, run) => run(),
    getJJum: async (_, id) => data.find(item => item.jjumId === id),
    putJJums: async (_, items) => { writes.push(items); } };
  await assert.rejects(ensureEvidenceLink(adapter, link));
  data[0].editHistory.push(evidence);
  data[0].seons.push({ targetId: 'b', weight: 12, label: '친구', lastActivated: 2 });
  data[1].memoryAccess = { scope: 'private' };
  await assert.rejects(ensureEvidenceLink(adapter, link));
  data[1].memoryAccess = { scope: 'public' };
  assert.equal(await ensureEvidenceLink(adapter, link), 1);
  assert.deepEqual(writes.map(items => items.map(item => item.jjumId)), [['b']]);
  assert.equal(data[0].seons[1].weight, 12);
});

test('new records retain a matching pair of relations and do not add a duplicate', async () => {
  const records = ['a', 'b'].map(id => ({ ...createJJum({
    ownerId: scope.ownerId, hostChatbotId: scope.hostId, jjumName: id, sourceService: 'haema-console',
    type: ['sample'], summary: 'Item ' + id, facts: [{ text: 'Detail ' + id, source: 'batch', addedAt: 1 }],
    jjumPower: 1.5, mentionSuitability: -1, now: 1, memoryAccess: { scope: 'public' },
  }), jjumId: id }));
  const data = new Map(records.map(row => [row.jjumId, row]));
  const adapter = {
    withOwnerLock: (_, run) => run(),
    getJJum: async (_, id) => data.get(id),
    putJJums: async (_, updates) => updates.forEach(item => data.set(item.jjumId, item)),
  };
  await assert.rejects(ensureEvidenceLink(adapter, link));
  data.get('a').editHistory.push(evidence);
  assert.equal(await ensureEvidenceLink(adapter, link), 2);
  const first = data.get('a').seons.general[0];
  assert.deepEqual(data.get('b').seons.general, [{ ...first, targetId: 'a' }]);
  assert.equal(await ensureEvidenceLink(adapter, { ...link, weight: 8 }), 0);
  delete data.get('b').seons;
  assert.equal(await ensureEvidenceLink(adapter, link), 1);
  assert.deepEqual(data.get('b').seons.general, [{ ...first, targetId: 'a' }]);
  data.get('b').memoryAccess = { scope: 'private' };
  await assert.rejects(ensureEvidenceLink(adapter, link));
});
