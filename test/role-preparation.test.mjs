// @editedBy SherrySherry 2027-01-02
// @editedBy YAONG1230 2026-12-27
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-03
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConsoleConnection } from '../web-console/haema-local-connection.mjs';

const message = '🤖해마.ai 기밀학습 완료🤖';
const active = {
  mode: 'full', configured: true, providerConfigured: true, aiPaused: false,
  provider: 'example', model: 'first', rolePreparation: 'ready', memoryRulesReady: true,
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
    { memoryRulesReady: false }, { memoryRulesReady: undefined },
  ]) await f.status({ ...active, ...change });
  f.next('settings.save', Response.json({ success: true, rolePreparation: 'ready' }));
  await f.connection.request('settings.save');
  f.next('settings.status', Response.json(active, { status: 503 }));
  await f.connection.recheck();
  assert.deepEqual(f.log, []);
});

test('a preparation failure survives setup mode and clears when the current settings are ready', async t => {
  const failed = { ...active, aiReady: false, configured: false, mode: 'setup-only', rolePreparation: 'failed' };
  const f = fixture(t, { ...failed, preparationIssue: 'timeout' });
  await f.connection.start();
  assert.equal(f.connection.status().aiReady, false);
  assert.equal(f.connection.status().rolePreparation, 'failed');
  assert.equal(f.connection.status().preparationIssue, 'timeout');
  await f.status({ ...failed, preparationIssue: 'unexpected diagnostic' });
  assert.equal(f.connection.status().preparationIssue, '');
  assert.deepEqual(f.log, []);
  await f.status(active);
  assert.equal(f.connection.status().rolePreparation, 'ready');
  assert.equal(f.connection.status().preparationIssue, '');
  assert.deepEqual(f.log.map(entry => entry.args), [[message]]);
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

async function pairedTab(t, { supported = true, deny = false } = {}) {
  const descriptor = { version: 1, baseUrl: 'http://127.0.0.1:12345', webOrigin: 'https://example.test',
    pairingPath: '/pair', revocationPath: '/end', revocationMethod: 'POST', sessionHeader: 'x-test',
    requestPath: '/requests', eventsPath: '/events' };
  const data = { descriptor, code: 'a'.repeat(43) };
  const location = { origin: descriptor.webOrigin, pathname: '/', search: '',
    hash: '#local-connection=' + Buffer.from(JSON.stringify(data)).toString('base64url') };
  let clock = 0, timer, token = 'b'.repeat(43), renewals = 0, stopped = false;
  const calls = [], callbacks = new Map();
  const document = { visibilityState: 'visible', addEventListener: (type, fn) => callbacks.set(type, fn),
    removeEventListener: type => callbacks.delete(type) };
  async function fetch(url, options) {
    if (stopped) throw new TypeError('offline');
    const path = new URL(url).pathname;
    if (path === '/pair') return Response.json({ token, expiresAt: 1_800_000 },
      { headers: supported ? { 'x-haema-active-renewal': '1' } : {} });
    if (options.headers['x-test'] !== token) return new Response(null, { status: 401 });
    if (path === '/events') {
      return new Response(new ReadableStream({ start(stream) {
        options.signal.addEventListener('abort', () => stream.close(), { once: true });
      } }), { headers: { 'content-type': 'text/event-stream' } });
    }
    if (path === '/pair/renew') {
      renewals++;
      if (deny) return new Response(null, { status: 401 });
      token = 'c'.repeat(43);
      return Response.json({ token, expiresAt: clock + 1_800_000 });
    }
    assert.equal(path, '/requests');
    const { operation } = JSON.parse(options.body);
    if (operation === 'settings.status') return Response.json({ mode: 'full', configured: true });
    calls.push(operation);
    return Response.json({ success: true });
  }
  const connection = createConsoleConnection({
    location, history: { replaceState() { location.hash = ''; } }, document, window: document,
    permissions: { query: async () => ({ state: 'granted' }) }, rememberedStore: { load: async () => null },
    clientOptions: { now: () => clock, currentOrigin: descriptor.webOrigin, fetch },
    setTimeout(fn, delay) { timer = { fn, at: clock + delay }; return timer; },
    clearTimeout(handle) { if (timer === handle) timer = null; },
  });
  t.after(() => connection.close());
  assert.equal((await connection.start()).connection, 'connected');
  return { connection, calls, document, renewals: () => renewals, time(ms) { clock = ms; },
    stopLauncher() { stopped = true; },
    event(type, isTrusted = true) { callbacks.get(type)?.({ isTrusted }); },
    tick() { clock = timer.at; timer.fn(); } };
}

test('a stopped one-time launcher directs the old tab to the same launcher folder without replay', async t => {
  const f = await pairedTab(t);
  assert.equal(f.connection.describeFailure(), null);
  f.stopLauncher();
  await f.connection.recheck();
  await f.connection.connect();
  const message = f.connection.describeFailure();
  assert.match(message, /같은 폴더의 쩜통 연결 파일.*새로 열린 탭/);
  assert.doesNotMatch(message, /연결 버튼|offline|127\.0\.0\.1/);
  assert.deepEqual(f.calls, []);
});

test('a remembered connection keeps its own recovery guidance', async t => {
  const f = fixture(t);
  await f.connection.start();
  f.next('settings.status', Promise.reject(new TypeError('offline')));
  await f.connection.recheck();
  assert.match(f.connection.describeFailure(), /연결 버튼/);
});

test('a recent interaction renews one visible session before expiry and sends each operation once', async t => {
  const f = await pairedTab(t);
  f.time(1_490_000);
  f.event('keydown');
  f.tick();
  f.event('focus');
  await Promise.all(['host.conversation.send', 'memory.list'].map(op => f.connection.request(op)));
  assert.equal(f.renewals(), 1);
  f.time(1_801_000);
  await f.connection.request('host.status');
  assert.deepEqual(f.calls, ['host.conversation.send', 'memory.list', 'host.status']);
});

test('a hidden tab waits for foreground recovery and never renews expired authority', async t => {
  const f = await pairedTab(t);
  f.time(1_490_000);
  f.event('pointerdown');
  f.document.visibilityState = 'hidden';
  f.tick();
  assert.equal(f.renewals(), 0);
  f.document.visibilityState = 'visible';
  f.event('pageshow');
  await f.connection.request('memory.list');
  assert.equal(f.renewals(), 1);
  f.time(3_400_000);
  f.event('resume');
  await assert.rejects(f.connection.request('host.conversation.send'), { code: 'CONNECTION_EXPIRED' });
  assert.equal(f.renewals(), 1);
  assert.deepEqual(f.calls, ['memory.list']);
});

test('idle tabs and older launchers require fresh pairing after expiry', async t => {
  for (const supported of [true, false]) {
    const f = await pairedTab(t, { supported });
    f.time(1_600_000);
    f.event('keydown', !supported);
    f.time(1_800_000);
    f.event('focus');
    await assert.rejects(f.connection.request('host.conversation.send'), { code: 'CONNECTION_EXPIRED' });
    assert.equal(f.renewals(), 0);
    assert.match(f.connection.describeFailure(), /쩜통 연결 파일/);
    assert.deepEqual(f.calls, []);
  }
});

test('a refused renewal releases no queued operation', async t => {
  const f = await pairedTab(t, { deny: true });
  f.time(1_600_000);
  f.event('pointerdown');
  await assert.rejects(f.connection.request('host.conversation.send'), { code: 'CONNECTION_EXPIRED' });
  assert.equal(f.renewals(), 1);
  assert.deepEqual(f.calls, []);
});
