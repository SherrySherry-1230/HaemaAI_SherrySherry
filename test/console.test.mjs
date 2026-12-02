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
