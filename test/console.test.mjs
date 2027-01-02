// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy YAONG1230 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-16
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createContext, runInContext, runInNewContext } from 'node:vm';

import {
  detectDownloadPlatform,
  launcherHandles,
  loadConsoleInstallers,
  loadDownloads,
  parseInstallerRelease,
  windowsLauncherHandles,
} from '../web-console/storage-downloads.mjs';

const release = { tag_name: 'console-installers', draft: false, prerelease: false, assets: [] };
const unavailable = { state: 'unavailable', downloads: {} };
const unpublished = { state: 'unpublished', downloads: {} };

test('setup and paused prompts follow whether the toolbar can start AI', async () => {
  const scripts = await Promise.all(['haema-console.js', 'haema-storage-modal.js'].map(
    name => readFile(new URL('../web-console/' + name, import.meta.url), 'utf8')
  ));
  const state = { connection: 'connected', runtimeMode: 'setup-only', apiConfigured: true };
  const messages = [];
  const browser = createContext({
    document: { querySelector: () => null },
    HAEMA_STORAGE_DOWNLOADS: { launcherHandles, detectPlatform: () => 'windows' },
    HAEMA_LOCAL_CONNECTION: { status: () => state },
    HAEMA_API_KEY_MODAL: { confirmedProfile: () => ({}) },
    HAEMA_DIALOG: { alert: message => messages.push(message) },
  });
  browser.window = browser;
  for (const script of scripts) runInContext(script, browser);

  const app = browser.HAEMA_CONSOLE;
  const modal = browser.HAEMA_STORAGE_MODAL;
  app.isStorageReady = () => true;
  app.isApiKeyReady = () => false;
  app.localConnectionState = state;
  app.storageIdentity = { storageId: 'file:' + '1'.repeat(64) };
  modal.setConsole(app);

  assert.equal(modal.canStartAiFromWeb(), false);
  const launcher = modal.renderHeaderLauncher();
  assert.match(launcher, /id="header-launcher-ai-start"[^>]* disabled>/);
  assert.match(launcher, /같은 설치 폴더의 연결 파일을 열어 주세요/);
  await app.handleInputAreaClick();
  assert.match(messages.at(-1), /실행기에서 대화 모드를 열어 주세요/);

  app.storageIdentity.launcherId = 'file:' + '2'.repeat(64);
  assert.equal(modal.canStartAiFromWeb(), true);
  await app.handleInputAreaClick();
  assert.match(messages.at(-1), /상단의 .*버튼을 누르고/);

  state.runtimeMode = 'full';
  state.aiPaused = true;
  await app.handleInputAreaClick();
  assert.match(messages.at(-1), /시작하기.*를 누르면/);

  delete app.storageIdentity.launcherId;
  assert.equal(modal.canStartAiFromWeb(), false);
  await app.handleInputAreaClick();
  assert.match(messages.at(-1), /실행기에서 AI 대화를 다시 시작해 주세요/);
});

test('earlier messages are read once, never submitted, and isolated by conversation and storage', async () => {
  const browser = { setTimeout, clearTimeout };
  for (const file of ['haema-incremental-client.js', 'haema-incremental-controller.js']) {
    runInNewContext(await readFile(new URL('../web-console/' + file, import.meta.url), 'utf8'), { window: browser });
  }
  const scope = { ownerId: 'test', storageId: 'store', storageRoot: '/test' };
  const history = [{ inputId: 'first', text: 'earlier', at: 10, saved: 1 }];
  const session = { ...scope, conversationId: 'chat', sessionId: 'new', disposed: false, submittedCount: 0,
    nextSequence: 1, analysisGeneration: 0, processGeneration: 0, submissions: [], turns: [], draft: null,
    hostHandoff: 'policy_pending', retrievedIds: [], candidates: [], carryoverFragments: [],
    recallScores: { status: 'uncomputed', values: null, generation: 0, inputId: null, revision: null } };
  const response = (extra = {}) => Response.json({ success: true, session: { ...session, ...extra } });
  const factory = request => browser.HAEMA_INCREMENTAL_CLIENT.create({ request, restoreHistory: true });
  for (const extra of [{ storageId: 'another' }, { ownerId: 'another' }, { conversationId: 'another' },
    { history: [...history, ...history] }, { history: [{ ...history[0], text: null }] }]) {
    assert.equal((await factory(() => response(extra)).open(scope, 'chat')).ok, false);
  }
  const oldInput = { sessionId: 'old', inputId: 'first', sequence: 1, revision: 1, text: 'earlier', at: 10 };
  for (const restart of [false, true]) {
    const calls = [];
    const client = factory((name, data) => {
      calls.push([name, data.restoreHistory]);
      if (data.sessionId === 'old') return Response.json({ code: 'SESSION_REQUIRED' }, { status: 409 });
      return response(data.restoreHistory ? { history } : {});
    });
    let raw = restart ? JSON.stringify({ version: 1, scope, conversationId: 'chat', sessionId: 'old',
      nextSequence: 3, draft: { ...oldInput, inputId: 'draft', sequence: 3, text: 'draft' }, reported: {},
      entries: [{ input: oldInput, delivery: 'accepted' }, { delivery: 'queued',
        input: { ...oldInput, inputId: 'pending', text: 'unsent', sequence: 2 } }] }) : null;
    const seen = [];
    const controller = browser.HAEMA_INCREMENTAL_CONTROLLER.create({ scope, conversationId: 'chat', client,
      storage: { getItem: () => raw, setItem: (key, value) => { raw = value; } },
      onHistory: archive => seen.push(archive.rows[0].text), onResult: () => seen.push('unexpected') });
    try {
      assert.equal((await controller.start()).ok, true);
      await controller.refresh();
      assert.deepEqual(seen, ['earlier']);
      assert.ok(!raw.includes('earlier'));
      assert.deepEqual(calls, [...(restart ? [['conversation.session.get', true]] : []),
        ['conversation.session.create', true], ['conversation.session.get', undefined]]);
      if (restart) {
        assert.equal(controller.getState().entries[0].delivery, 'uncertain');
        assert.equal(controller.getState().draft.text, 'draft');
      }
    } finally { controller.stop(); }
  }
});

test('relationship thickness preserves raw values in both memory formats', async () => {
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', {});
  const labels = jjum => Array.from(app.displayRelations(jjum), row => app.seonDisplay(row.weight).label);
  assert.deepEqual(labels({seons: [{weight: 1}, {weight: 0}, {}]}), ['두께 1', '두께 0', '두께 확인 전']);
  assert.deepEqual(labels({schemaVersion: 5, seons: {
    general: [{targetId: 'a', weight: 0.25}], parentChild: [{targetId: 'b', weight: 2}],
    upperLower: [{targetId: 'c', receivedWeight: 8.5}],
  }}), ['두께 0.25', '두께 2', '두께 8.5']);
});

test('an introduction review cannot refresh a different store or reload the foreground list twice', async () => {
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const scope = { ownerId: 'test', storageRoot: '/one', storageId: 'one' };
  let current = scope, reloads = 0, release, deadline;
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', {
    HAEMA_LOCAL_CONNECTION: { request: () => new Promise(resolve => { release = state => resolve(Response.json({state})); }) },
    HAEMA_CONVERSATION_SESSION: { sameScope: (a, b) => a === b },
    setTimeout: (fn, ms) => { assert.equal(ms, 30000); deadline = fn; }, clearTimeout() {},
  });
  Object.assign(app, {isStorageReady: () => true, getConversationScope: () => current,
    loadLocalServerData: async () => { reloads++; }});
  assert.equal(await app.refreshSelfReview(scope, true), 'skipped');
  app.selfReviewSupported = true;
  for (const state of ['reviewed', 'failed']) {
    const result = app.refreshSelfReview(scope, true);
    release(state);
    assert.equal(await result, state);
  }
  const stale = app.refreshSelfReview(scope, true);
  current = { ...scope, storageId: 'two' };
  release('reviewed');
  assert.equal(await stale, 'stale');
  assert.equal(reloads, 0);
  current = scope;
  let finish;
  const foreground = new Promise(resolve => { finish = resolve; });
  const deferred = app.refreshSelfReview(scope, true, foreground);
  deadline();
  assert.equal(await deferred, 'pending');
  release('reviewed');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reloads, 0);
  app.statusText = '자기소개 검토 대기';
  finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reloads, 1);
  assert.equal(app.statusText, '자기소개 검토 완료');
});

test('solo mode separates confirmed writes, skipped candidates and sanitized failure details', async () => {
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', {});
  const result = payload => app.soloResult({ inputId: 'test' }, { processing: { result: payload } });
  const saved = result({ receipts: [{ status: 'applied', jjumId: 'first' }], heldNames: 1 });
  assert.match(saved.storageOutcome, /저장된 쩜 1개/);
  assert.match(saved.storageOutcome, /1개 보류/);
  assert.match(result({ receipts: [] }).storageOutcome, /저장된 쩜 0개/);
  assert.match(result({}).storageOutcome, /미확인/);
  assert.match(result({ receipts: [{ status: 'already-applied', jjumId: 'first' }] }).storageOutcome, /저장된 쩜 1개/);
  assert.match(result({ receipts: [{status:'applied',jjumId:'test'}], failedSummaries: 1 }).storageOutcome, /저장된 쩜 1개 · 요약 실패 1건/);
  assert.match(app.hostMemorySummary({status:'partial',storedCount:1,failedSummaries:1}), /요약 실패 1건/);
  assert.equal(app.processingTimes({memoryMs:2345,replyMs:100,totalMs:2445,raw:'ignored'}), '쩜 처리 2.35초 · 답변 생성 0.10초 · 전체 2.44초');
  assert.equal(app.processingTimes({memoryMs:-12,replyMs:'untrusted'}), '');
  for (const [reason, label] of Object.entries({LOCAL_QUEUE_LIMIT:/이 컴퓨터/,RATE_LIMITED:/해마.ai 서버/,
      UPSTREAM_RATE_LIMITED:/연결한 AI 서비스/,UPSTREAM_QUOTA_EXCEEDED:/소진/,LIMIT_UNCLASSIFIED:/미확인/})) {
    assert.match(app.soloFailure({ status:'failed',reason }),label);
  }
  assert.match(app.soloFailure({ status: 'failed', reason: 'STORAGE' }), /저장/);
  assert.equal(app.soloFailure({ status: 'failed', reason: 'unknown raw response' }), '');
  assert.equal(app.soloFailure({ status: 'completed', reason: 'LIMIT' }), '');
  assert.match(app.renderSoloGuide(saved), /자리표시자 \(가이드 전달용\)/);
});

test('saved API profiles stay inside the connected store, including duplicate IDs and delayed reads', async () => {
  const source = await readFile(new URL('../web-console/haema-api-key-modal.js', import.meta.url), 'utf8');
  const a = { ownerId: 'sample', storageRoot: '/first', storageId: 'one' };
  const b = { ...a, storageRoot: '/second', storageId: 'two' };
  const row = (name, scope, keyId = 'same') => ({
    name, scope, keyId, provider: 'openai', model: 'test', requiresKey: false, metadataOnly: true,
  });
  const metadata = 'haema_api_profile_metadata_v1';
  const storage = new Map([
    [metadata, JSON.stringify([row('One', a), row('Two', b), row('Unknown'), row('Only first', a, 'unique')])],
    ['haema_api_keys', JSON.stringify([row('Legacy first', a, 'old'), row('Legacy unknown', undefined, 'orphan')])],
  ]);
  const modal = runInNewContext(source + '\nHAEMA_API_KEY_MODAL;', {
    URL, document: { readyState: 'complete', getElementById: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: id => storage.get(id), setItem: (id, value) => storage.set(id, value) },
  });
  let scope = a;
  const app = { isStorageReady: () => !!scope, getConversationScope: () => scope };
  modal.setConsole(app);
  const names = async () => Array.from(await modal.getSavedKeys(), item => item.name).sort();
  assert.deepEqual(await names(), ['Legacy first', 'One', 'Only first']);
  const pending = names();
  scope = b;
  assert.deepEqual(await pending, []);
  assert.deepEqual(await names(), ['Two']);
  assert.equal(await modal.deleteKey('unique'), false);
  assert.equal(await modal.deleteKey('same'), true);
  assert.deepEqual(await names(), []);
  for (scope of [null, { ...a, storageRoot: '/new' }, { ...a, storageId: 'new' }, { ...a, ownerId: 'new' }]) {
    assert.deepEqual(await names(), []);
  }
  scope = a;
  assert.deepEqual(await names(), ['Legacy first', 'One', 'Only first']);
  assert.ok(JSON.parse(storage.get(metadata)).some(item => item.name === 'Unknown'));
});

test('selecting a saved profile uses its local reference and keeps the credential out of the form', async () => {
  const source = await readFile(new URL('../web-console/haema-api-key-modal.js', import.meta.url), 'utf8');
  const storage = new Map();
  const scope = { ownerId: 'owner', storageRoot: '/test', storageId: 'local' };
  const masks = { first: 'abcd****wxyz', second: 'sk-proj-••...Js4A' };
  const rows = Object.entries(masks).map(([keyId, maskedKey]) => ({ keyId, provider: 'openai', model: 'demo', baseUrl: '', maskedKey }));
  const inputs = { modalApiKey: { value: '' }, modalApiKeyHint: {}, modalApiBaseUrl: { value: '' } };
  const writes = [];
  let active = 'first';
  const document = { readyState: 'complete', getElementById: id => inputs[id], querySelectorAll: () => [] };
  const modal = runInNewContext(source + '\nHAEMA_API_KEY_MODAL;', {
    URL, document, AbortController, setTimeout, clearTimeout,
    localStorage: { getItem: id => storage.get(id), setItem: (id, value) => storage.set(id, value) },
    HAEMA_LOCAL_CONNECTION: {
      status: () => ({ connection: 'connected', runtimeMode: 'full' }),
      request: async (operation, input) => {
        writes.push([operation, input]);
        active = input.profileId;
        return Response.json({ success: true });
      },
    },
  });
  const app = {
    apiConfigured: true, isStorageReady: () => true, getConversationScope: () => scope,
    refreshApiStatus() {
      this.apiProfileStore = modal.readProfileStore({ activeProfileId: active, savedProfiles: rows }, scope);
      return this.confirmedApiProfile = { scope, profileId: active, provider: 'openai', model: 'demo', baseURL: '', maskedKey: masks[active] };
    },
    render() {
      modal.renderApiKeyModalContent(this.modalData);
      inputs.modalApiProvider = { value: this.modalData.provider };
      modal.refreshKeyHint();
    },
  };
  modal.setConsole(app);
  app.refreshApiStatus();
  assert.equal(modal.displayMaskedKey('sk-proj-synthetic-raw-value'), undefined);
  assert.equal(modal.displayMaskedKey('abcd••••••...Js4A'), undefined);
  assert.equal(modal.displayMaskedKey('••••••'), '••');
  assert.equal(modal.displayMaskedKey('••'), '••');
  assert.equal(modal.displayMaskedKey('sk-proj-••...Js4A'), masks.second);
  assert.equal(modal.displayMaskedKey('sk-proj-••••••...Js4A'), masks.second);
  assert.equal(modal.displayMaskedKey('abcd****wxyz'), masks.first);
  assert.equal(await modal.startEditingKey('first'), true);
  assert.equal(inputs.modalApiKey.placeholder, '••...wxyz');
  app.confirmedApiProfile.maskedKey = 'sk-p****Js4A';
  modal.refreshKeyHint();
  assert.equal(inputs.modalApiKey.placeholder, 'sk-••...Js4A');
  app.confirmedApiProfile.maskedKey = '****';
  modal.refreshKeyHint();
  assert.equal(inputs.modalApiKey.placeholder, '••');
  app.refreshApiStatus();
  assert.equal(await modal.startEditingKey('second'), true);
  assert.equal(inputs.modalApiKey.placeholder, masks.second);
  assert.equal(inputs.modalApiKey.value, '');
  assert.equal(writes.length, 0);
  inputs.modalApiBaseUrl.value = 'https://another.invalid/v1';
  modal.refreshKeyHint();
  assert.equal(inputs.modalApiKey.placeholder, 'API 키 입력');
  inputs.modalApiBaseUrl.value = '';
  assert.equal(await modal.switchToKey('second'), true);
  assert.deepEqual(JSON.parse(JSON.stringify(writes)), [['settings.save', {
    provider: 'openai', model: 'demo', baseUrl: '', savedKeyStorageId: scope.storageId, profileId: 'second',
  }]]);
  assert.doesNotMatch(modal.renderApiKeyModalContent({ apiKey: 'synthetic-value' }), /synthetic-value/);
  assert.doesNotMatch(JSON.stringify([...storage]), /abcd|wxyz|Js4A|••|\*\*\*\*/);
});

test('the console offers one restricted full installer per desktop platform', () => {
  const { state, downloads } = loadConsoleInstallers();
  assert.equal(state, 'available');
  assert.deepEqual(Object.keys(downloads).sort(), ['macos', 'windows']);
  assert.notEqual(downloads.windows.url, downloads.macos.url);
  for (const [os, name, extension] of [['windows', 'windows-x64', 'cmd'], ['macos', 'macos', 'command']]) {
    const asset = downloads[os];
    assert.equal(asset.restricted, true);
    assert.ok(asset.fileName.startsWith('haema-ai-' + name + '-'));
    assert.match(asset.fileName, /-\d{8}-[0-9a-f]+\.zip$/);
    assert.doesNotMatch(asset.fileName, /update|patch/i);
    assert.match(asset.sha256, /^[a-f0-9]{64}$/);
    assert.match(asset.url, /^https:\/\/drive\.google\.com\/uc\?export=download&id=[\w-]+$/);
    assert.equal(asset.registrationFile, '🪣쩜통🪣_연결🖇️.' + extension);
    assert.ok(asset.readyMessage);
  }
});

test('an unreachable or malformed release never produces a download link', async () => {
  const responses = [
    () => Promise.reject(new Error('offline')),
    () => new Response(null, { status: 403 }),
    () => new Response(null, { status: 500 }),
    () => new Response('unreadable'),
    () => Response.json({}),
  ];
  for (const fetcher of responses) assert.deepEqual(await loadDownloads(fetcher), unavailable);
  assert.deepEqual(await loadDownloads(() => new Response(null, { status: 404 })), unpublished);
});

test('only the published release and independently listed assets can provide downloads', () => {
  assert.deepEqual(parseInstallerRelease(release), unpublished);
  for (const change of [{ tag_name: 'other' }, { draft: true }, { prerelease: true }, { assets: null }]) {
    assert.deepEqual(parseInstallerRelease({ ...release, ...change }), unavailable);
  }
  const otherAsset = { name: 'example.zip', state: 'uploaded', size: 1, browser_download_url: 'https://example.org/example.zip' };
  assert.deepEqual(parseInstallerRelease({ ...release, assets: [otherAsset] }), unpublished);
});

const officialAssets = [
  {
    name: 'haema-ai-windows-x64-20261227-1138.zip',
    digest: 'sha256:959a38763aded246b04f7ed181b811aad95d762cb62578726bb02bdd8c6661b0',
  },
  {
    name: 'haema-ai-macos-20261227-1138.zip',
    digest: 'sha256:637dfe15868b1208e733f672d09d687ab0aeeeda9d2784cfb151053f1dfa4aef',
  },
].map(asset => ({
  ...asset, state: 'uploaded', size: 1234,
  browser_download_url: 'https://github.com/SherrySherry-1230/HaemaAI_SherrySherry/releases/download/console-installers/' + asset.name,
}));

test('published desktop downloads point to the verified archives and their launchers', async () => {
  const catalog = await loadDownloads(() => Response.json({ ...release, assets: officialAssets }));
  assert.equal(catalog.state, 'available');
  assert.deepEqual(Object.keys(catalog.downloads).sort(), ['macos', 'windows']);
  for (const [platform, asset, extension] of [['windows', officialAssets[0], 'cmd'], ['macos', officialAssets[1], 'command']]) {
    assert.deepEqual(catalog.downloads[platform], {
      fileName: asset.name, sha256: asset.digest.slice('sha256:'.length), url: asset.browser_download_url,
      registrationFile: '🪣쩜통🪣_연결🖇️.' + extension, readyMessage: '해마.ai 연결 준비가 끝났어요.',
    });
  }
});

test('mismatched or duplicate installers fail closed for the affected platform', () => {
  for (const [asset, other, remaining] of [[officialAssets[0], officialAssets[1], 'macos'], [officialAssets[1], officialAssets[0], 'windows']]) {
    for (const change of [
      { digest: other.digest }, { digest: undefined }, { browser_download_url: other.browser_download_url },
      { state: 'new' }, { size: 0 }, { size: -1 }, { size: 0.5 }, { name: 'different.zip' },
    ]) {
      assert.deepEqual(parseInstallerRelease({ ...release, assets: [{ ...asset, ...change }] }), unpublished);
    }
    for (const duplicate of [asset, { ...asset, digest: other.digest }]) {
      const catalog = parseInstallerRelease({ ...release, assets: [asset, duplicate, other] });
      assert.equal(catalog.state, 'available');
      assert.deepEqual(Object.keys(catalog.downloads), [remaining]);
    }
  }
});

test('installation and existing launcher controls use the selected desktop platform', () => {
  assert.equal(detectDownloadPlatform({ platform: 'Win32' }), 'windows');
  assert.equal(detectDownloadPlatform({ platform: 'MacIntel', maxTouchPoints: 0 }), 'macos');
  assert.equal(detectDownloadPlatform({ platform: 'MacIntel', maxTouchPoints: 5 }), '');
  assert.equal(detectDownloadPlatform({ platform: 'Linux' }), '');
  assert.equal(windowsLauncherHandles, launcherHandles);
  assert.deepEqual(launcherHandles, {
    aiStart: 'haema-ai://ai-start', start: 'haema-ai://start', stop: 'haema-ai://stop',
  });
});

test('Pages contains the local scripts and styles required by the console entry points', async () => {
  const root = new URL('../', import.meta.url);
  const workflow = await readFile(new URL('.github/workflows/pages.yml', root), 'utf8');
  for (const entry of ['index.html', 'web-console/haema-entry.js', 'web-console/haema-bootstrap.mjs']) {
    const content = await readFile(new URL(entry, root), 'utf8');
    const sources = content.matchAll(/["']((?:\.\/)?web-console\/[a-z0-9-]+\.(?:mjs|js|css)|\.\/[a-z0-9-]+\.mjs)(?:\?[^"']*)?["']/gi);
    let count = 0;
    for (const [, asset] of sources) {
      const path = asset.startsWith('./') && !asset.startsWith('./web-console/') ? 'web-console/' + asset.slice(2) : asset.replace(/^\.\//, '');
      assert.ok(workflow.includes('"' + path + '"'), 'Missing Pages asset ' + path);
      assert.ok((await readFile(new URL(path, root))).length > 0, 'Empty asset ' + path);
      count += 1;
    }
    assert.ok(count > 0, 'No console assets checked for ' + entry);
  }
});

test('malformed or ambiguous connection check markers cannot fall back to the ordinary store', async () => {
  const { createRememberedConnectionStore } = await import('../web-console/remembered-connection-store.mjs');
  const marker = '0123456789abcdef01234567';
  for (const query of ['?connection-check=', '?connection-check=short', '?connection-check=' + marker.toUpperCase(),
    '?connection-check=' + marker + '&connection-check=' + marker]) {
    assert.throws(() => createRememberedConnectionStore({ connectionSearch: query }), { code: 'REMEMBERED_CONNECTION_STORE_UNAVAILABLE' });
  }
  assert.doesNotThrow(() => createRememberedConnectionStore({ connectionSearch: '?connection-check=' + marker }));
  assert.doesNotThrow(() => createRememberedConnectionStore({ connectionSearch: '?other=value' }));
});

test('a replaced connection cannot display the former folder or its late disconnect result', async () => {
  const { createConnectionPanel } = await import('../web-console/haema-connection-panel.mjs');
  const online = { connectionOnly: true, connection: 'connected' };
  let state = online;
  const first = Promise.withResolvers(), revoked = Promise.withResolvers();
  const folderResponse = storageRoot => Response.json({
    connected: true, connectionOnly: true, storageRoot, storageId: 'a'.repeat(64),
  });
  const replies = [first.promise, folderResponse('selected'), folderResponse('new selection')];
  const nodes = {};
  const app = { firstElementChild: { querySelector(selector) {
    const node = { addEventListener(_type, callback) { this.click = callback; } };
    nodes[selector] = node;
    return node;
  } } };
  const offline = { connectionOnly: true, connection: 'disconnected' };
  const panel = createConnectionPanel({
    status: () => state,
    async request(operation) {
      assert.equal(operation, 'storage.status');
      return replies.shift();
    },
    disconnect() { panel.show(app, state = offline); return revoked.promise; },
  });
  const folder = () => nodes['[data-connection-folder]'].textContent;
  const tick = () => new Promise(resolve => setImmediate(resolve));
  panel.show(app, state);
  panel.show(app, state = offline);
  panel.show(app, state = online);
  await tick();
  assert.equal(folder(), 'selected');
  first.resolve(folderResponse('old selection'));
  await tick();
  assert.equal(folder(), 'selected');
  const ending = nodes['[data-connection-end]'].click();
  panel.show(app, state = online);
  await tick();
  revoked.resolve({ confirmed: true });
  await ending;
  assert.equal(folder(), 'new selection');
  assert.equal(nodes['[data-connection-end]'].disabled, false);
  assert.equal(nodes['[data-connection-state]'].textContent, '브라우저와 실행기가 연결됐어요.');
});

async function feedbackHarness() {
  const script = await readFile(new URL('../web-console/haema-storage-modal.js', import.meta.url), 'utf8');
  const title = {}, detail = {}, action = {};
  const copy = { setAttribute() {}, querySelector: selector => selector === 'strong' ? title : detail };
  const bar = { dataset: {}, querySelector: selector => selector === 'button' ? action : copy };
  const state = { connection: 'setup-required' };
  const bridge = { status: () => state, canResetRememberedConnection: () => false };
  let afterDelay;
  const window = {};
  const app = {
    isStorageReady() { return this.storageConnected && !this.storageStatusUnconfirmed; },
    updateJJumList() {},
  };
  runInNewContext(script, {
    window,
    document: { getElementById: id => id === 'storageSignalBar' ? bar : null },
    HAEMA_LOCAL_CONNECTION: bridge,
    setTimeout(callback) { afterDelay = callback; return 1; },
    clearTimeout() { afterDelay = undefined; },
  });
  const modal = window.HAEMA_STORAGE_MODAL;
  modal.setConsole(app);
  function update(changes = {}) {
    Object.assign(state, changes);
    modal.refreshLauncherControls();
    return [bar.dataset.tone, title.textContent];
  }
  return { update, bridge, app, modal, detail, action, delay: () => afterDelay?.() };
}

test('the conversation keeps the actionable restoration error when the dialog is closed', async () => {
  const { update, bridge, modal, action, detail } = await feedbackHarness();
  assert.match(modal.renderConnectionFeedback(true), /storageSignalAction/);
  assert.match(modal.renderConnectionFeedback(), /role="status"/);
  bridge.canResetRememberedConnection = () => true;
  assert.deepEqual(update(), ['error', '이전 연결 복원 실패']);
  assert.equal(action.textContent, '해결 방법');
  assert.match(detail.textContent, /재설정/);
  bridge.canResetRememberedConnection = () => false;
  assert.deepEqual(update({ connection: 'awaiting-permission' }), ['waiting', '브라우저 허용 대기']);
  assert.deepEqual(update({ connection: 'permission-denied' }), ['error', '로컬 네트워크 접근 차단됨']);
});

test('a slow reply remains pending, and a connected browser still needs a verified store', async () => {
  const { update, delay, detail, bridge, modal } = await feedbackHarness();
  assert.deepEqual(update({ connection: 'connecting' }), ['checking', '웹콘솔 연결 중']);
  delay();
  assert.match(detail.textContent, /늦어지고/);
  assert.deepEqual(update({ connection: 'connected' }), ['checking', '저장 폴더 확인 중']);
  assert.doesNotMatch(detail.textContent, /늦어지고/);
  bridge.request = async () => Response.json({ connected: false });
  await modal.autoConnect();
  assert.deepEqual(update(), ['waiting', '저장 폴더 선택 필요']);
  bridge.request = async () => Response.json({ connected: true });
  await modal.autoConnect();
  assert.deepEqual(update(), ['error', '저장 폴더 확인 실패']);
});

test('a stale store check cannot hide a verified connection or reveal a local path', async () => {
  const { update, detail, bridge, modal } = await feedbackHarness();
  update({ connection: 'connected' });
  const late = Promise.withResolvers();
  bridge.request = () => late.promise;
  const pending = modal.autoConnect();
  bridge.request = async () => Response.json({
    connected: true, storageId: 'sample', storageRoot: '/fixture/private-folder',
    bucketPath: '/fixture/private-folder/bucket', jjumCount: 0, jjums: [],
  });
  await modal.autoConnect();
  late.resolve(Response.json({ connected: false }));
  assert.equal((await pending).stale, true);
  assert.deepEqual(update({ eventFailure: { stage: 'events-read' } }), ['ready', '쩜통 연결 완료']);
  assert.doesNotMatch(detail.textContent, /private-folder/);
  assert.deepEqual(update({ recovering: true }), ['checking', '쩜통 다시 연결 중']);
  assert.deepEqual(update({ recovering: false, connection: 'disconnected', firstFailure: { stage: 'resume' } }), ['error', '웹콘솔 연결 실패']);
});

async function hostFixture(t, store = new Map(), friendTurns = false) {
  const source = await readFile(new URL('../web-console/haema-test-host.js', import.meta.url), 'utf8');
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const calls = [], turns = [], scope = { storageId: 'fixture', ownerId: 'demo' };
  const ok = value => Response.json({ success: true, ...value });
  let host, revision = 1;
  const context = {
    crypto, Response, AbortSignal, setTimeout, clearTimeout, window: {}, localStorage: storage, sessionStorage: storage,
    HAEMA_CONVERSATION_SESSION: { sameScope: (a, b) => a.storageId === b.storageId && a.ownerId === b.ownerId },
    HAEMA_API_KEY_MODAL: {
      beginReplyCheck() { revision++; },
      captureAiConnection: () => ({ revision, profile: { provider: 'fixture', model: 'sample' } })
    },
    HAEMA_LOCAL_CONNECTION: {
      status: () => ({ connection: 'connected', aiReady: true }),
      request(operation, input) {
        if (operation === 'host.list') return ok({ defaultMode: 'haema-only', hosts: host.hosts,
          modes: [{id:'haema-only',name:'local',hostReply:false},{id:'host',name:'chat',hostReply:true}] });
        if (operation === 'host.status') return ok({ ...input, ready: true, friendTurns });
        if (operation === 'host.conversation.get') return ok({ ...input, turns });
        assert.equal(operation, 'host.conversation.send');
        return new Promise(resolve => {
          calls.push({ input, finish(state = 'complete') {
            turns.push({turnId: input.turnId, text: input.text, state, reply: {text: 'ok'}});
            resolve(ok({ ...input, turns }));
          } });
        });
      }
    }
  };
  runInNewContext(source, context);
  host = context.window.HAEMA_TEST_HOST;
  t.after(() => host.reset());
  await new Promise(resolve => host.activate(scope, 'friend', () => {
    if (host.state.ready && !host.state.loading) resolve();
  }));
  return { host, calls, store, scope, changeProfile: () => revision++, send(text) { host.setDraft(text); return host.send(text); } };
}

test('switching to solo flushes submitted friend inputs once and keeps the draft separate', async t => {
  const { host, calls, scope, send } = await hostFixture(t, new Map(), true);
  const friend = host.state;
  await send('하나');
  await send('둘');
  host.setDraft('초안');
  assert.equal(calls.length, 0);
  host.leaveForSolo(scope);
  assert.notEqual(host.state, friend);
  assert.deepEqual(calls.map(c => c.input.text), ['하나\n둘']);
  calls[0].finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(friend.pending, null);
  assert.equal(friend.draft, '초안');
  assert.equal(friend.queue.length, 0);
  assert.equal(friend.records.length, 1);
  assert.equal(calls.length, 1);
});

test('leaving a friend conversation for another store never submits its queue', async t => {
  const { host, calls, scope, send } = await hostFixture(t, new Map(), true);
  const friend = host.state;
  await send('하나');
  host.leaveForSolo({ ...scope, storageId: 'other' });
  assert.equal(calls.length, 0);
  assert.equal(friend.queuePaused, true);
  assert.equal(friend.queue[0].text, '하나');
});

test('host turns wait in order while a new draft stays editable', async t => {
  const { host, calls, send } = await hostFixture(t);
  const first = send('하나');
  await send('둘');
  await send('셋');
  host.setDraft('다음 글');
  assert.equal(calls.length, 1);
  calls[0].finish();
  await first;
  assert.equal(calls[1].input.text, '둘');
  calls[1].finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls[2].input.text, '셋');
  calls[2].finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(new Set(calls.map(x => x.input.turnId)).size, 3);
  assert.equal(host.state.queue.length, 0);
  assert.equal(host.state.draft, '다음 글');
  assert.equal(host.state.sending, false);
});

test('a failed reply holds the queue across reload until explicit resume', async t => {
  const f = await hostFixture(t);
  const first = f.send('하나');
  await f.send('둘');
  f.host.setDraft('수정 중');
  const id = f.host.state.queue[0].turnId;
  f.calls[0].finish('failed');
  await first;
  assert.equal(f.calls.length, 1);
  f.host.reset();
  const restored = await hostFixture(t, f.store);
  assert.equal(restored.calls.length, 0);
  assert.equal(restored.host.state.queuePaused, true);
  const done = restored.host.resumeQueue();
  assert.equal(restored.calls[0].input.turnId, id);
  restored.calls[0].finish();
  await done;
  assert.equal(restored.host.state.draft, '수정 중');
});

test('a settings change never automatically forwards queued text to another profile', async t => {
  const f = await hostFixture(t);
  const first = f.send('하나');
  await f.send('둘');
  f.changeProfile();
  f.calls[0].finish();
  await first;
  assert.equal(f.calls.length, 1);
  assert.equal(f.host.state.queuePaused, true);
  assert.equal(f.host.state.queue[0].text, '둘');
});

test('a friend reads a burst once and leaves an unsent draft out', async t => {
  const f = await hostFixture(t, new Map(), true);
  const lines = ['오늘', '비가 와서', '집에 있었어.\n따뜻해.'];
  for (const line of lines) await f.send(line);
  f.host.setDraft('아직 쓰는 중');
  assert.equal(f.calls.length, 0);
  const sending = f.host.resumeQueue();
  assert.equal(f.calls.length, 1);
  const { turnId, text } = f.calls[0].input;
  assert.equal(text, lines.join('\n'));
  assert.deepEqual([...f.host.fragments(turnId, text)], lines);
  f.calls[0].finish();
  await sending;
  assert.equal(f.host.state.draft, '아직 쓰는 중');
  assert.equal(f.host.state.queue.length, 0);
});

test('a failed friend turn is not replayed when resuming three later fragments', async t => {
  const f = await hostFixture(t, new Map(), true);
  await f.send('처음');
  const first = f.host.resumeQueue();
  for (const text of ['하나', '둘', '셋']) await f.send(text);
  f.host.setDraft('초안');
  f.calls[0].finish('failed');
  await first;
  assert.equal(f.host.state.queuePaused, true);
  assert.equal(f.calls.length, 1);
  f.host.reset();
  const next = await hostFixture(t, f.store, true);
  assert.equal(next.host.state.queuePaused, true);
  assert.equal(next.calls.length, 0);
  const resumed = next.host.resumeQueue();
  assert.equal(next.calls[0].input.text, '하나\n둘\n셋');
  next.calls[0].finish();
  await resumed;
  assert.equal(next.host.state.draft, '초안');
});

test('a standalone draft accepts a short wait marker and isolates stale assessments', async () => {
  const context = { window: {} };
  runInNewContext(await readFile(new URL('../web-console/haema-incremental-client.js', import.meta.url), 'utf8'), context);
  const scope = {ownerId:'owner', storageId:'store', storageRoot:'sample'};
  const session = { ...scope, conversationId:'example', sessionId:'local', disposed:false, submittedCount:0,
    nextSequence:1, analysisGeneration:1, processGeneration:0, turns:[], submissions:[], draft:null,
    candidates:[], retrievedIds:[], carryoverFragments:[], hostHandoff:'policy_pending',
    recallScores:{status:'uncomputed',generation:1,inputId:null,revision:null,values:null},
    responseReadiness:{status:'wait',provisional:true,executeHost:false} };
  const client = context.window.HAEMA_INCREMENTAL_CLIENT.create({
    request: async () => Response.json({success:true,session})
  });
  const read = () => client.read(scope, 'example', 'local');
  assert.equal((await read()).ok, true);
  session.responseReadiness.executeHost = true;
  assert.equal((await read()).ok, false);
  session.responseReadiness = {status:'ready',provisional:true,executeHost:false};
  assert.equal((await read()).ok, false);
  Object.assign(session.responseReadiness, {source:'content_heuristic',reasons:[],
    basis:{sessionId:'local',processGeneration:0,analysisGeneration:0,inputIds:[]}});
  const late = await read();
  assert.equal(late.ok, true);
  assert.equal(late.session.responseReadiness, undefined);
  session.responseReadiness.basis.analysisGeneration = 2;
  assert.equal((await read()).ok, false);
  session.storageId = 'different';
  assert.equal((await read()).code, 'INCREMENTAL_SCOPE_MISMATCH');
});

test('editing samples the latest revision every half second and reads pending IDs before the next sample', async () => {
  let time = 0, handle = 0, stored = null;
  const timers = new Map(), calls = [], browser = {};
  const advance = async target => {
    for (;;) {
      const [id, timer] = [...timers].sort((a, b) => a[1].at - b[1].at)[0] || [];
      if (!timer || timer.at > target) break;
      timers.delete(id);
      time = timer.at;
      await timer.run();
      await new Promise(resolve => setImmediate(resolve));
    }
    time = target;
  };
  const source = await readFile(new URL('../web-console/haema-incremental-controller.js', import.meta.url), 'utf8');
  runInNewContext(source, { window: browser });
  const scope = { storageId: 'fixture', storageRoot: '/fixture', ownerId: 'one' };
  const view = { ...scope, sessionId: 'session', conversationId: 'chat', nextSequence: 1,
    analysisGeneration: 0, processGeneration: 0, submissions: [], retrievedIds: [] };
  const reply = () => ({ ok: true, session: structuredClone(view) });
  const client = {
    open: reply,
    snapshot(_scope, _chat, input) {
      calls.push([time, input.text]);
      view.draft = input;
      view.recallScores = { status: 'pending', generation: ++view.analysisGeneration, revision: input.revision, inputId: input.inputId };
      return reply();
    },
    read() {
      view.recallScores = { ...view.recallScores, status: 'ready', values: [] };
      view.retrievedIds = ['first'];
      return reply();
    },
  };
  const controller = browser.HAEMA_INCREMENTAL_CONTROLLER.create({ client, scope, conversationId: 'chat',
    now: () => time, uuid: () => 'draft', storage: { getItem: () => stored, setItem: (_, data) => { stored = data; } },
    setTimeout(run, delay) { timers.set(++handle, { run, at: time + delay }); return handle; },
    clearTimeout(id) { timers.delete(id); } });
  try {
    assert.ok((await controller.start()).ok);
    for (const [at, text] of [[0, '가'], [220, '가나'], [480, '가나다'], [590, '가나다라'], [840, '가나다라마']]) {
      await advance(at);
      if (at === 590) assert.deepEqual([...controller.getState().session.retrievedIds], ['first']);
      controller.sample(text);
    }
    await advance(1800);
    assert.deepEqual(calls, [[500, '가나다'], [1000, '가나다라마']]);
    assert.equal(controller.getState().entries.length, 0);
  } finally { controller.stop(); }
});

test('local candidate counts are independent of scores and disappear on edits and storage switches', async () => {
  const field = {}, editor = { value: '가나다' };
  const scope = { ownerId: 'one', storageId: 'fixture' };
  const document = { querySelector: () => field, getElementById: () => editor };
  const host = { scope: { ...scope, hostId: 'friend' }, observer: { text: editor.value, matchIds: ['one', 'one', 'two'] } };
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', { document, HAEMA_TEST_HOST: { state: host } });
  const draft = { inputId: 'test', revision: 2, text: editor.value, sequence: 1 };
  const session = { draft, analysisGeneration: 2, retrievedIds: ['one'],
    recallScores: { status: 'ready', inputId: draft.inputId, revision: 2, generation: 2, values: [] } };
  Object.assign(app, { getConversationScope: () => scope, isConversationReady: () => true, selectedTestHost: '',
    incrementalState: { scope, draft, session } });
  app.paintDraftJJums();
  assert.match(field.textContent, /1개/);
  session.recallScores.revision--;
  app.paintDraftJJums();
  assert.equal(field.textContent, '');
  app.selectedTestHost = 'friend';
  app.paintDraftJJums();
  assert.match(field.textContent, /2개/);
  editor.value = '다른 입력';
  app.paintDraftJJums();
  assert.equal(field.textContent, '');
  editor.value = draft.text;
  host.scope.storageId = 'another';
  app.paintDraftJJums();
  assert.equal(field.textContent, '');
});

test('the guide and generic topic prompts follow the storage total without expanding host access', async () => {
  const { conversationSession: session } = await import('../web-console/haema-conversation-session.js');
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', {
    HAEMA_CONVERSATION_SESSION: { ...session, scheduleTopics: () => () => {} },
  });
  const ownerId = 'fixture';
  const rows = Array.from({ length: 37 }, (_, i) => ({
    ownerId, jjumId: String(i), jjumName: 'fixture-' + i, schemaVersion: 4, status: 'active',
    memoryAccess: { scope: i < 2 ? 'private' : 'public' },
  }));
  rows[0].type = '사용자 자아쩜';
  rows[1].context = { userSelfIntroduction: true };
  Object.assign(app, {
    isStorageReady: () => true, getConversationScope: () => ({ ownerId }),
    topicScope: () => app.selectedTestHost || 'solo', memoryListStatus: 'ready',
  });
  for (const host of ['', 'friend']) {
    app.selectedTestHost = host;
    app.allJJums = [];
    for (const count of [0, 2, 36, 37, 36]) {
      app.allJJums.splice(0, app.allJJums.length, ...rows.slice(0, count));
      app.syncTopicSession();
      const guide = app.renderTopicGuide();
      assert.ok(guide.includes(count < 37 ? '쩜 ' + count + '/37개' : '쩜 37개 · 먼저 꺼내는 회상 가능'));
      assert.equal(app.topicView.stage.canSuggest, count >= 37);
      assert.doesNotMatch(guide, /fixture-/);
    }
  }
  assert.equal(session.conversationRows(rows, ownerId, 'friend').length, 35);
  app.memoryListStatus = 'loading';
  assert.match(app.renderTopicGuide(), /쩜 수 확인 중/);
  app.memoryListStatus = 'unavailable';
  assert.match(app.renderTopicGuide(), /쩜 수 확인 필요/);
});

async function upgradeFixture() {
  const scope = { storageRoot: '/fixture', storageId: 'local-a', ownerId: 'person-a' };
  const state = {
    rows: [{ jjumId: 'a' }, { jjumId: 'b' }], calls: [], reads: 0,
    api: { profile: { scope }, revision: 1 }, confirm: () => true,
    result: () => ({ success: false, code: 'UPGRADE_FAILED' })
  };
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', {
    HAEMA_CONVERSATION_SESSION: { sameScope: (a, b) => ['ownerId', 'storageId', 'storageRoot'].every(k => a?.[k] === b?.[k]) },
    HAEMA_API_KEY_MODAL: { captureAiConnection: () => state.api },
    HAEMA_DIALOG: { confirm: message => state.confirm(message) },
    HAEMA_LOCAL_CONNECTION: {
      status: () => ({ connection: 'connected' }),
      request: async (op, params) => {
        const response = data => ({ ok: true, json: async () => data });
        if (op === 'storage.status') return response({ ...scope, connected: true });
        if (op === 'memory.list') {
          state.reads++;
          if (state.offline) throw Error('offline');
          return response({ jjums: state.rows, upgradeCount: state.count });
        }
        state.calls.push({ op, ...params });
        return response(await state.result());
      }
    }
  });
  Object.assign(app, { storageConnected: true, storageIdentity: scope, conversationOwnerId: scope.ownerId, render() {} });
  return { app, state };
}

test('manual upgrade requires an offer and explicit consent for the same store and API', async () => {
  const { app, state } = await upgradeFixture();
  for (const value of [undefined, null, 0, -1, 0.5, '1']) {
    state.count = value;
    await app.loadLocalServerData();
    assert.equal(app.renderMemoryUpgrade(), '');
    await app.upgradeJJums();
  }
  state.count = 2;
  await app.loadLocalServerData();
  assert.match(app.renderMemoryUpgrade(), /쩜 2개 평가하고 옮기기/);
  let notice;
  state.confirm = message => { notice = message; return false; };
  await app.upgradeJJums();
  assert.match(notice, /API.*비용.*쩜 이름.*유형.*요약.*쩜 정보.*사건.*언급 횟수.*연결 횟수.*백업/);
  state.confirm = () => { state.api = { ...state.api, revision: 2 }; return true; };
  await app.upgradeJJums();
  state.confirm = () => { app.storageIdentity = { ...app.storageIdentity, storageId: 'local-b' }; return true; };
  await app.upgradeJJums();
  assert.equal(app.renderMemoryUpgrade(), '');
  assert.equal(state.calls.length, 0);
});

test('manual upgrade locks repeated clicks, reloads partial results and retries only on request', async () => {
  const { app, state } = await upgradeFixture();
  state.count = 2;
  await app.loadLocalServerData();
  const started = app.upgradeJJums();
  assert.match(app.renderMemoryUpgrade(), /disabled/);
  await Promise.all([started, app.upgradeJJums()]);
  assert.deepEqual(state.calls, [{ op: 'memory.upgrade', ownerId: 'person-a', storageId: 'local-a', confirmed: true }]);
  assert.equal(state.reads, 2);
  assert.equal(app.allJJums.length, 2);
  assert.match(app.renderMemoryUpgrade(), /원본 그대로/);
  state.result = () => ({ success: true, converted: 1, held: --state.count });
  await app.upgradeJJums();
  assert.match(app.renderMemoryUpgrade(), /보류한 1개.*쩜 1개 평가하고 옮기기/);
  await app.upgradeJJums();
  assert.match(app.renderMemoryUpgrade(), /쩜 1개를 옮겼어요/);
  assert.doesNotMatch(app.renderMemoryUpgrade(), /<button/);
  assert.equal(state.calls.length, 3);
  assert.equal(state.reads, 4);
});

test('manual upgrade checks the list after a lost receipt without sending a second payment', async () => {
  const { app, state } = await upgradeFixture();
  state.count = 1;
  await app.loadLocalServerData();
  state.api = null;
  await app.upgradeJJums();
  assert.match(app.renderMemoryUpgrade(), /API 연결/);
  assert.equal(state.calls.length, 0);
  state.api = { profile: { scope: app.getConversationScope() }, revision: 2 };
  state.result = () => { state.offline = true; throw Error('connection interrupted'); };
  await app.upgradeJJums();
  assert.match(app.renderMemoryUpgrade(), /목록 다시 확인/);
  state.offline = false;
  state.count = 0;
  await app.upgradeJJums();
  assert.equal(state.calls.length, 1);
  assert.doesNotMatch(app.renderMemoryUpgrade(), /<button/);
});

test('owner edit changes only the summary and keeps grouped and unclassified relations', async () => {
  const source = await readFile(new URL('../web-console/haema-console.js', import.meta.url), 'utf8');
  const scope = { ownerId: 'owner', storageRoot: '/test', storageId: 'test' };
  const values = { modalType: 'a, b', modalSummary: 'changed', modalJJumName: 'sample', modalFacts: 'fact' };
  const requests = [];
  const context = {
    document: { getElementById: key => ({ value: values[key] || '' }) },
    HAEMA_CONVERSATION_SESSION: { sameScope: (a, b) => a === b },
    HAEMA_LOCAL_CONNECTION: { request: async (operation, input) => {
      requests.push({ operation, input: JSON.parse(JSON.stringify(input)) });
      return { ok: true, json: async () => ({}) };
    }}
  };
  const app = runInNewContext(source + '\nHAEMA_CONSOLE;', context);
  const row = { jjumId: 'item', jjumName: 'sample', type: ['a', 'b'], schemaVersion: 5, canEditV5: true,
    facts: [{ text: 'fact', source: 'conversation' }], summary: 'before',
    seons: { general: [{ targetId: 'x', weight: 3 }] }, archivedSeons: [{ targetId: 'y', weight: 4 }] };
  Object.assign(app, { modalMode: 'edit', modalData: row, allJJums: [row], memoryFormScope: scope,
    isStorageReady: () => true, getConversationScope: () => scope, verifyConversationScope: async () => {},
    syncMemoryForm: () => {}, closeModal: () => {}, loadLocalServerData: async () => {} });
  assert.equal(app.canEditRecord({ schemaVersion: 5 }), false);
  assert.equal(app.canEditRecord({ schemaVersion: 4, canEditV5: false }), false);
  assert.deepEqual(Array.from(app.displayRelations(row), e => e.weight), [3, 4]);
  assert.match(app.renderModalContent(), /id="modalSeons"[^>]*readonly/);
  await app.saveModal();
  assert.deepEqual(requests, [{ operation: 'memory.update',
    input: { ownerId: 'owner', jjumId: 'item', value: { summary: 'changed' } } }]);
  app.allJJums = [{ ...row, canEditV5: false }];
  await app.saveModal();
  assert.equal(requests.length, 1);
});
