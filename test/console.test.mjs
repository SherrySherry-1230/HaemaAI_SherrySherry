// @editedBy SherrySherry 2026-12-19
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  detectDownloadPlatform,
  launcherHandles,
  loadDownloads,
  parseInstallerRelease,
  windowsLauncherHandles,
} from '../web-console/storage-downloads.mjs';

const release = { tag_name: 'console-installers', draft: false, prerelease: false, assets: [] };
const unavailable = { state: 'unavailable', downloads: {} };
const unpublished = { state: 'unpublished', downloads: {} };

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
  bridge.request = async () => Response.json({ connected: true, storageId: 'sample', storageRoot: 'private-folder', jjums: [] });
  await modal.autoConnect();
  late.resolve(Response.json({ connected: false }));
  assert.equal((await pending).stale, true);
  assert.deepEqual(update({ eventFailure: { stage: 'events-read' } }), ['ready', '쩜통 연결 완료']);
  assert.doesNotMatch(detail.textContent, /private-folder/);
  assert.deepEqual(update({ recovering: true }), ['checking', '쩜통 다시 연결 중']);
  assert.deepEqual(update({ recovering: false, connection: 'disconnected', firstFailure: { stage: 'resume' } }), ['error', '웹콘솔 연결 실패']);
});
