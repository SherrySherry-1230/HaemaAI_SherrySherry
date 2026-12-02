import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createJJum, FileIntroductionStore } from '../src/index.ts';

test('the public entry creates a memory with a stable identity and creation record', () => {
  const now = 1700000000000;
  const record = createJJum({ ownerId: 'example-user', jjumName: '예시', now });
  assert.match(record.jjumId, /^[0-9a-f-]{36}$/);
  assert.equal(record.jjumName, '예시');
  assert.equal(record.schemaVersion, 4);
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
