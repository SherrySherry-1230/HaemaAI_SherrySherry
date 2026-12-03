// @editedBy SherrySherry 2026-12-03
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConsoleConnection } from '../web-console/haema-local-connection.mjs';

const message = '🤖해마.ai 기밀학습 완료🤖';
const active = {
  mode: 'full', configured: true, providerConfigured: true, aiPaused: false,
  provider: 'example', model: 'first', rolePreparation: 'ready',
};

function fixture(t, initial = active) {
  let current = initial;
  const responses = new Map(), log = [];
  const binding = { descriptor: {}, expiresAt: Date.now() + 600_000 };
  const connection = createConsoleConnection({
    location: { hash: '' }, permissions: { query: async () => ({ state: 'granted' }) },
    rememberedStore: { load: async () => binding },
    clientFactory: () => ({
      resume: async () => ({}), status: () => ({ state: 'connected' }),
      async invoke(operation) {
        const queued = responses.get(operation)?.shift();
        if (queued) return queued;
        return operation === 'settings.status' ? Response.json(current) : Response.json({ success: true });
      },
      async *events() {}, close() {}, forget: async () => ({ forgotten: true }),
    }),
  });
  t.mock.method(console, 'info', (...args) => { log.push({ args, state: connection.status().connection }); });
  t.after(() => connection.close());
  return {
    connection, log,
    status(value) { current = value; return connection.recheck(); },
    next(operation, value) {
      if (!responses.has(operation)) responses.set(operation, []);
      responses.get(operation).push(value);
    },
  };
}

test('ready on the active connection prints exactly one fixed message', async t => {
  const f = fixture(t);
  await f.connection.start();
  await f.connection.recheck();
  await f.connection.recheck();
  assert.deepEqual(f.log, [{ args: [message], state: 'connected' }]);
});

test('inactive, unconfirmed and older settings stay silent', async t => {
  const f = fixture(t, { ...active, rolePreparation: 'pending' });
  await f.connection.start();
  for (const change of [
    { rolePreparation: 'failed' }, { rolePreparation: undefined }, { rolePreparation: true },
    { mode: 'setup-only' }, { mode: undefined }, { configured: false },
    { providerConfigured: false }, { aiReady: false }, { aiPaused: true },
  ]) await f.status({ ...active, ...change });
  f.next('settings.save', Response.json({ success: true, rolePreparation: 'ready' }));
  await f.connection.request('settings.save');
  f.next('settings.status', Response.json(active, { status: 503 }));
  await f.connection.recheck();
  assert.deepEqual(f.log, []);
});

test('a newer status supersedes a delayed ready response', async t => {
  const f = fixture(t, { ...active, rolePreparation: 'pending' });
  await f.connection.start();
  const slow = Promise.withResolvers();
  f.next('settings.status', slow.promise);
  const old = f.connection.request('settings.status');
  await f.status({ ...active, rolePreparation: 'failed' });
  slow.resolve(Response.json(active));
  await old;
  assert.deepEqual(f.log, []);
  await f.status(active);
  await f.status(active);
  assert.deepEqual(f.log.map(entry => entry.args), [[message]]);
});

test('an outstanding change invalidates old status and a confirmed new profile is announced once', async t => {
  const f = fixture(t, { ...active, rolePreparation: 'pending' });
  await f.connection.start();
  const slowRead = Promise.withResolvers(), slowSave = Promise.withResolvers();
  f.next('settings.status', slowRead.promise);
  const old = f.connection.request('settings.status');
  f.next('settings.save', slowSave.promise);
  const saving = f.connection.request('settings.save', { provider: 'example', model: 'second' });
  slowRead.resolve(Response.json(active));
  await old;
  await f.status(active);
  slowSave.resolve(Response.json({ success: true, rolePreparation: 'ready' }));
  await saving;
  assert.deepEqual(f.log, []);
  await f.status({ ...active, model: 'second' });
  await f.connection.recheck();
  assert.deepEqual(f.log.map(entry => entry.args), [[message]]);
});

test('a ready response from a disconnected session stays silent', async t => {
  const f = fixture(t, { ...active, rolePreparation: 'pending' });
  await f.connection.start();
  const slow = Promise.withResolvers();
  f.next('settings.status', slow.promise);
  const old = f.connection.request('settings.status');
  await f.connection.disconnect();
  slow.resolve(Response.json(active));
  await assert.rejects(old, { code: 'CONNECTION_CLOSED' });
  assert.deepEqual(f.log, []);
});

test('a cancelled status cannot announce a result', async t => {
  const f = fixture(t, { ...active, rolePreparation: 'pending' });
  await f.connection.start();
  const slow = Promise.withResolvers(), controller = new AbortController();
  f.next('settings.status', slow.promise);
  const read = f.connection.request('settings.status', {}, { signal: controller.signal });
  controller.abort();
  slow.resolve(Response.json(active));
  await read;
  assert.deepEqual(f.log, []);
});
