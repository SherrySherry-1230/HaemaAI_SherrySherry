// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-05
// @editedBy SherrySherry 2026-12-02
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createJJum, SCHEMA_VERSION, FileIntroductionStore, FileLayaJournal, setJournalEntry } from '../src/index.ts';

test('the public entry creates a memory with a stable identity and creation record', () => {
  const now = 1700000000000;
  const input = { ownerId: 'example-user', jjumName: '예시', now, sourceService: 'fixture', hostChatbotId: 'local',
    type: ['sample', 'other'], summary: '시험 자료다.', facts: [{text: '확인한 내용이다.', addedAt: now, source: 'batch'}],
    jjumPower: 2.25, mentionSuitability: 0, aliases: ['예시', '별칭'] };
  const record = createJJum(input);
  assert.match(record.jjumId, /^[0-9a-f-]{36}$/);
  assert.equal(record.jjumName, '예시');
  assert.equal(SCHEMA_VERSION, 5);
  assert.equal(record.schemaVersion, 5);
  assert.deepEqual(record.type, input.type);
  assert.deepEqual(record.aliases, ['별칭']);
  assert.deepEqual(record.memoryAccess, { scope: 'private' });
  assert.equal(record.mentionSuitability, 0);
  assert.equal(record.jjumPower, 2.25);
  for (const patch of [{ jjumPower: undefined }, { mentionSuitability: null }, { mentionSuitability: 14 },
    { summary: '' }, { facts: [] }, { type: [] }, { hostChatbotId: '' }, { memoryAccess: {scope: 'restricted'} }])
    assert.throws(() => createJJum({ ...input, ...patch }));
  assert.deepEqual(record.editHistory, [{ action: 'create', by: 'batch', date: now }]);
});

test('saved introductions survive reopening and are isolated by owner', async t => {
  const path = await mkdtemp(join(tmpdir(), 'haema-public-test-'));
  t.after(() => rm(path, { recursive: true, force: true }));
  const fixture = { text: '예시 대화예요.', displayName: '예시' };
  const firstStore = new FileIntroductionStore(path);
  const first = firstStore.save('example-user', fixture, 0);
  assert.equal(first.revision, 1);
  const reopened = new FileIntroductionStore(path);
  assert.deepEqual(reopened.read('example-user'), first);
  assert.equal(reopened.read('another-owner').revision, 0);
  assert.throws(() => reopened.save('example-user', fixture, 0));
  assert.deepEqual(reopened.read('example-user'), first);
});

const owner = 'example-owner';
const profile = { text: 'A synthetic introduction.', displayName: 'Example' };
const digest = 'a'.repeat(64);

async function createIntroductionStore(t) {
  const root = await mkdtemp(join(tmpdir(), 'haema-extraction-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return { store: new FileIntroductionStore(root), reopen: () => new FileIntroductionStore(root) };
}

test('invalid extraction receipts leave the saved introduction and previous receipt readable', async t => {
  const { store, reopen } = await createIntroductionStore(t);
  const first = store.save(owner, profile, 0, undefined, { linkUserSelfJJum: true });
  const binding = store.readUserSelfJJum(owner);
  const valid = { revision: first.revision, status: 'ready', digest, annotation: 'synthetic' };
  store.markExtraction(owner, valid);

  for (const invalid of [
    null, [], { ...valid, revision: 0 }, { ...valid, revision: '1' },
    { ...valid, status: 'unknown' }, { ...valid, digest: 'bad' }, { status: 'ready', revision: first.revision },
  ]) {
    assert.throws(() => store.markExtraction(owner, invalid, () => assert.fail('invalid receipt reached commit')), { code: 'invalid' });
    const reopened = reopen();
    assert.deepEqual(reopened.read(owner), first);
    assert.deepEqual(reopened.readExtraction(owner), valid);
    assert.deepEqual(reopened.readUserSelfJJum(owner), binding);
  }
});

test('valid extraction states survive reopening and an old revision cannot overwrite the current one', async t => {
  const { store, reopen } = await createIntroductionStore(t);
  const first = store.save(owner, profile, 0);
  for (const status of ['pending', 'partial', 'failed', 'too-long', 'ready']) {
    const receipt = { revision: first.revision, status, digest };
    store.markExtraction(owner, receipt);
    assert.deepEqual(reopen().readExtraction(owner), receipt);
  }
  const ready = store.readExtraction(owner);
  assert.throws(() => store.markExtraction(owner, { ...ready, status: 'pending' }), { code: 'conflict' });

  const second = store.save(owner, { ...profile, text: 'Updated synthetic introduction.' }, first.revision);
  assert.deepEqual(reopen().readExtraction(owner), ready);
  const pending = { revision: second.revision, status: 'pending', digest };
  store.markExtraction(owner, pending);
  assert.throws(() => store.markExtraction(owner, ready), { code: 'conflict' });
  assert.deepEqual(reopen().readExtraction(owner), pending);
});

test('an oversized metadata or introduction change leaves the prior snapshot readable', async t => {
  const { store, reopen } = await createIntroductionStore(t);
  const first = store.save(owner, profile, 0);
  const receipt = { revision: first.revision, status: 'ready', digest };
  const annotation = 'a'.repeat(6 * 1024 * 1024);
  store.markExtraction(owner, { ...receipt, annotation });
  assert.throws(() => store.markExtraction(owner, { ...receipt, annotation: annotation + annotation }), { code: 'invalid' });
  assert.throws(() => store.save(owner, { ...profile, text: 'b'.repeat(32 * 1024) }, first.revision), { code: 'invalid' });
  assert.deepEqual(reopen().read(owner), first);
  assert.equal(reopen().readExtraction(owner).annotation, annotation);
});

test('rejecting an unreadable journal update preserves the last review across a restart', async t => {
  const root = await mkdtemp(join(tmpdir(), 'haema-journal-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const scope = { storageId: 'store', ownerId: 'owner', hostChatbotId: 'host', conversationId: 'chat' };
  const journal = new FileLayaJournal({ root });
  const timestamp = '2026-01-01T12:00:00+09:00';
  const pending = { state: 'pending', reason: 'Waiting for review.', timestamp };
  const initial = await journal.transaction(scope, entries =>
    setJournalEntry(entries, 'review', 'first', pending));

  const invalidMutations = [
    entries => entries.push(structuredClone(entries[0])),
    entries => { entries[0].updatedAt = 'not a timestamp'; },
    entries => { entries[0].updatedAt = 2026; },
    entries => { entries[0].updatedAt = ['2026-01-01T12:00:00+09:00']; },
    entries => { entries[0].data = []; },
  ];
  for (const mutate of invalidMutations) {
    await assert.rejects(journal.transaction(scope, mutate), { code: 'invalid' });
    assert.deepEqual(await new FileLayaJournal({ root }).read(scope), [initial]);
  }

  const reviewed = await journal.transaction(scope, entries =>
    setJournalEntry(entries, 'review', 'first', {
      state: 'reviewed', verdict: '정상', reason: 'Checked the synthetic example.', timestamp,
    }));
  assert.deepEqual(await new FileLayaJournal({ root }).read(scope), [reviewed]);
});

async function createJournalFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'haema-journal-time-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const scope = { storageId: 'store', ownerId: 'owner', hostChatbotId: 'host', conversationId: 'chat' };
  const journal = new FileLayaJournal({ root });
  await journal.transaction(scope, entries => setJournalEntry(entries, 'review', 'first', {
    state: 'failed', reason: 'Synthetic review failure.', timestamp: '2026-12-04T22:00:00+09:00',
  }));
  const directory = join(root, '.laya-journal');
  const filename = (await readdir(directory)).find(name => name.endsWith('.json'));
  return { journal, scope, file: join(directory, filename), reopen: () => new FileLayaJournal({ root }) };
}

test('journal timestamps preserve UTC, explicit offsets and producer year boundaries on reload', async t => {
  const { journal, scope, reopen } = await createJournalFixture(t);
  for (const [createdAt, updatedAt] of [
    ['2026-12-04T13:00:00.000Z', '2026-12-04T13:00:01.000Z'],
    ['2024-02-29T09:00:00+09:00', '2024-02-29T01:00:00Z'],
    ['2024-02-29T00:00:00-05:30', '2024-02-29T06:00:00.123456Z'],
    ['0000-02-29T00:00:00Z', '2000-02-29T00:00:00Z'],
    [new Date(-62198755200000).toISOString(), new Date(253402300800000).toISOString()],
  ]) {
    await journal.transaction(scope, entries => Object.assign(entries[0], { createdAt, updatedAt }));
    const [entry] = await reopen().read(scope);
    assert.equal(entry.createdAt, createdAt);
    assert.equal(entry.updatedAt, updatedAt);
    assert.equal(entry.data.state, 'failed');
    assert.equal(Object.hasOwn(entry.data, 'verdict'), false);
  }
});

test('invalid calendar dates and missing journal timezones cannot replace the saved review', async t => {
  const { journal, scope, file, reopen } = await createJournalFixture(t);
  const beforeBytes = await readFile(file);
  const before = await reopen().read(scope);
  for (const field of ['createdAt', 'updatedAt']) {
    for (const timestamp of [
      '2026-02-30T12:00:00Z', '2025-02-29T12:00:00+09:00', '2026-04-31T12:00:00-05:00',
      '1900-02-29T12:00:00Z', '2100-02-29T12:00:00Z',
      '2026-12-04T13:00:00', '2026-12-04', '2026-12-04T24:00:00Z',
      '2026-00-04T13:00:00Z', '2026-12-00T13:00:00Z', '2026-12-04T13:00:00+24:00',
    ]) {
      await assert.rejects(journal.transaction(scope, entries => {
        entries[0][field] = timestamp;
      }), { code: 'invalid' }, `${field}: ${timestamp}`);
      assert.deepEqual(await readFile(file), beforeBytes);
      assert.deepEqual(await reopen().read(scope), before);
    }
  }
});

test('malformed persisted journal dates report corruption without modifying the original', async t => {
  const { journal, scope, file, reopen } = await createJournalFixture(t);
  const original = JSON.parse(await readFile(file, 'utf8'));
  for (const field of ['createdAt', 'updatedAt']) {
    for (const timestamp of ['2026-02-30T12:00:00Z', '2026-12-04T13:00:00']) {
      const fixture = structuredClone(original);
      fixture.entries[0][field] = timestamp;
      const bytes = Buffer.from(JSON.stringify(fixture));
      await writeFile(file, bytes);
      await assert.rejects(reopen().read(scope), { code: 'corrupt' });
      let mutationRan = false;
      await assert.rejects(journal.transaction(scope, () => { mutationRan = true; }), { code: 'corrupt' });
      assert.equal(mutationRan, false);
      assert.deepEqual(await readFile(file), bytes);
    }
  }
});

test('journal scopes require own enumerable data identifiers before reading or updating records', async t => {
  const { journal, scope, file, reopen } = await createJournalFixture(t);
  const before = await readFile(file);
  const original = await journal.read(scope);
  const malformed = [Object.create(scope), Object.assign([], scope)];
  for (const field of Object.keys(scope)) {
    const hidden = { ...scope };
    Object.defineProperty(hidden, field, { value: scope[field], enumerable: false });
    malformed.push(hidden);
    const accessor = { ...scope };
    Object.defineProperty(accessor, field, {
      enumerable: true, get() { assert.fail('A scope getter must not be evaluated'); },
    });
    malformed.push(accessor);
  }
  for (const invalidScope of malformed) {
    await assert.rejects(journal.read(invalidScope), { code: 'invalid' });
    let mutationRan = false;
    await assert.rejects(journal.transaction(invalidScope, () => { mutationRan = true; }), { code: 'invalid' });
    assert.equal(mutationRan, false);
    assert.deepEqual(await readFile(file), before);
    assert.deepEqual(await reopen().read(scope), original);
  }
});

test('plain and null-prototype journal scopes keep their existing identities and owner separation', async t => {
  const { journal, scope, file, reopen } = await createJournalFixture(t);
  const before = await readFile(file);
  const original = await journal.read(scope);
  const reordered = Object.fromEntries(Object.entries(scope).reverse());
  const withoutPrototype = Object.assign(Object.create(null), scope);
  for (const equivalent of [reordered, withoutPrototype]) {
    assert.deepEqual(await reopen().read(equivalent), original);
    await journal.transaction(equivalent, entries => { assert.deepEqual(entries, original); });
    assert.deepEqual(await reopen().read(scope), original);
  }
  const other = { ...scope, ownerId: 'another-owner' };
  assert.deepEqual(await journal.read(other), []);
  await journal.transaction(other, entries => setJournalEntry(entries, 'review', 'first', {
    state: 'pending', reason: 'Separate synthetic owner.', timestamp: '2026-12-05T22:00:00+09:00',
  }));
  assert.deepEqual(await reopen().read(scope), original);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), JSON.parse(before.toString('utf8')));
});
