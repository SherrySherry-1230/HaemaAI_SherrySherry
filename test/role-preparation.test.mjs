// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-03
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConsoleConnection } from '../web-console/haema-local-connection.mjs';

const message = '🤖해마.ai 기밀학습 완료🤖';
const active = {
  mode: 'full', configured: true, providerConfigured: true, aiPaused: false,
  provider: 'example', model: 'first', rolePreparation: 'ready',
};

function fixture(t, initial = active, stream) {
  let current = initial;
  const responses = new Map(), log = [], operations = [];
  const binding = { descriptor: {}, expiresAt: Date.now() + 600_000 };
  const connection = createConsoleConnection({
    location: { hash: '' }, permissions: { query: async () => ({ state: 'granted' }) },
    rememberedStore: { load: async () => binding },
    clientFactory: () => ({
      resume: async () => ({}), status: () => ({ state: 'connected' }),
      async invoke(operation) {
        operations.push(operation);
        const queued = responses.get(operation)?.shift();
        if (queued) return queued;
        return operation === 'settings.status' ? Response.json(current) : Response.json({ success: true });
      },
      events: stream?.events ?? (async function* () {}), close() {}, forget: async () => ({ forgotten: true }),
    }),
  });
  t.mock.method(console, 'info', (...args) => { log.push({ args, state: connection.status().connection }); });
  t.after(() => connection.close());
  return {
    connection, log, operations,
    status(value) { current = value; return connection.recheck(); },
    next(operation, value) {
      if (!responses.has(operation)) responses.set(operation, []);
      responses.get(operation).push(value);
    },
  };
}

function eventStream() {
  let control;
  const readable = new ReadableStream({ start(stream) { control = stream; } });
  return {
    async *events({ signal, onOpen }) {
      signal.addEventListener('abort', () => control.close(), { once: true });
      onOpen(200);
      for await (const packet of readable) {
        yield { data: JSON.stringify(packet.value) };
        packet.acknowledge();
      }
    },
    send(value) {
      return new Promise(acknowledge => control.enqueue({ value, acknowledge }));
    },
  };
}

function observedResponse(value) {
  const read = Promise.withResolvers();
  const source = Response.json(value);
  return {
    response: {
      ok: source.ok, status: source.status, headers: source.headers, clone: () => source.clone(),
      body: { cancel: async () => { await source.body.cancel(); read.resolve(); } },
    },
    read: read.promise,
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

const changed = { status: 'settings-changed' };
const pending = { ...active, rolePreparation: 'pending' };

test('the subscription notice catches completion between initial status and subscription', async t => {
  const events = eventStream(), f = fixture(t, pending, events);
  await f.connection.start();
  await events.send({ status: 'streaming', timestamp: 123 });
  await events.send({ ...changed, rolePreparation: 'ready' });
  assert.deepEqual(f.operations, ['settings.status']);
  const result = observedResponse(active);
  f.next('settings.status', result.response);
  await events.send(changed);
  await result.read;
  assert.deepEqual(f.log.map(entry => entry.args), [[message]]);
  assert.deepEqual(f.operations, ['settings.status', 'settings.status']);
});

test('an already confirmed subscription skips the initial status reread', async t => {
  const events = eventStream(), f = fixture(t, active, events);
  await f.connection.start();
  await events.send(changed);
  assert.deepEqual(f.operations, ['settings.status']);
  assert.equal(f.log.length, 1);
});

test('a burst during a status read triggers one final read and a failed result stays silent', async t => {
  const events = eventStream(), f = fixture(t, pending, events);
  await f.connection.start();
  const delayed = Promise.withResolvers(), result = observedResponse({ ...active, rolePreparation: 'failed' });
  f.next('settings.status', delayed.promise);
  f.next('settings.status', result.response);
  await events.send(changed);
  await events.send(changed);
  await events.send(changed);
  assert.equal(f.operations.length, 2);
  delayed.resolve(Response.json(pending));
  await result.read;
  assert.deepEqual(f.log, []);
  assert.deepEqual(f.operations, Array(3).fill('settings.status'));
});

test('completion during a settings write gets one readback after the write', async t => {
  const events = eventStream(), f = fixture(t, pending, events);
  await f.connection.start();
  const delayed = Promise.withResolvers(), result = observedResponse({ ...active, model: 'second' });
  f.next('settings.save', delayed.promise);
  const saving = f.connection.request('settings.save', { model: 'second' });
  f.next('settings.status', result.response);
  await events.send(changed);
  await events.send(changed);
  assert.deepEqual(f.operations, ['settings.status', 'settings.save']);
  assert.deepEqual(f.log, []);
  delayed.resolve(Response.json({ success: true }));
  await saving;
  await result.read;
  assert.deepEqual(f.operations, ['settings.status', 'settings.save', 'settings.status']);
  assert.deepEqual(f.log.map(entry => entry.args), [[message]]);
});

const folderOnly = {
  mode: 'setup-only', connectionOnly: true, configured: false, providerConfigured: false, aiReady: false,
};

test('a confirmed connection-only session limits requests to settings and folder status', async t => {
  const f = fixture(t, folderOnly);
  await f.connection.start();
  assert.equal(f.connection.status().connectionOnly, true);
  assert.equal(f.connection.status().aiReady, false);
  const before = f.operations.length;
  for (const op of ['settings.save', 'introduction.get', 'host.send', 'settings.ai-state', 'storage.activate']) {
    await assert.rejects(f.connection.request(op), { code: 'CONNECTION_ONLY' });
  }
  assert.equal(f.operations.length, before);
  assert.equal((await f.connection.request('storage.status')).ok, true);
  assert.equal(f.operations.at(-1), 'storage.status');
  await f.connection.disconnect();
  assert.equal(f.connection.status().connectionOnly, true);
  assert.deepEqual(f.log, []);
});

test('regular setup and full runtimes retain their own capabilities', async t => {
  const f = fixture(t, folderOnly);
  await f.connection.start();
  await f.status({ mode: 'setup-only', configured: false });
  assert.equal(f.connection.status().connectionOnly, false);
  assert.equal((await f.connection.request('settings.save')).ok, true);
  await f.status(active);
  assert.equal(f.connection.status().aiReady, true);
  assert.equal(f.connection.status().connectionOnly, false);
  assert.equal(f.log.length, 1);
});

test('a contradictory capability announcement cannot establish a connection-only session', async t => {
  for (const changes of [{ aiReady: true }, { configured: true }, { providerConfigured: true }, { mode: 'full' }]) {
    const f = fixture(t, { ...folderOnly, ...changes });
    await f.connection.start();
    assert.notEqual(f.connection.status().connection, 'connected');
    assert.equal(f.connection.status().connectionOnly, false);
  }
});

test('chat reflects only validated preparation changes for the current connection', async t => {
  const f = fixture(t, pending);
  const seen = [];
  f.connection.subscribe(s => seen.push(s.rolePreparation));
  await f.connection.start();
  assert.equal(f.connection.status().rolePreparation, 'pending');
  await f.status(active);
  assert.equal(seen.at(-1), 'ready');
  for (const rolePreparation of ['failed', 'pending', undefined, 'untrusted-text']) {
    await f.status({ ...active, rolePreparation });
    assert.equal(f.connection.status().rolePreparation,
      ['failed', 'pending'].includes(rolePreparation) ? rolePreparation : 'unknown');
  }
  await f.status(active);
  await f.status({ ...active, aiPaused: true });
  assert.equal(f.connection.status().rolePreparation, 'unknown');
  await f.status(active);
  await f.connection.request('settings.save');
  assert.equal(f.connection.status().rolePreparation, 'unknown');
  assert.equal(f.connection.status().settingsUpdating, true);
  await f.status(active);
  assert.equal(f.connection.status().settingsUpdating, false);
  assert.equal(f.connection.status().rolePreparation, 'ready');
  f.connection.close();
  assert.equal(f.connection.status().rolePreparation, 'unknown');
});
