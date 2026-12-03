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
