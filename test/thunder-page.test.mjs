// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-08
// @editedBy SherrySherry 2026-12-03
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { approvedSiteFiles, buildThunderPage, LAN_HOST_KEY, STORAGE_LITERALS, STORAGE_PREFIX, TEST_DIRECTORY,
  transformInstallerConsole, transformLanConsole, transformStorageLiterals, validateTestInstallers } from '../scripts/build-thunder-page.mjs';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const quietConsole = { warn() {}, error() {}, log() {} };
const syntheticInstallers = {
  windows: { fileName: 'haema-ai-thunder-test-windows-x64-20270102-abcde123.zip', sha256: 'a'.repeat(64),
    url: 'https://drive.google.com/uc?export=download&id=synthetic_windows_1234' },
  macos: { fileName: 'haema-ai-thunder-test-macos-20270102-abcde123.zip', sha256: 'b'.repeat(64),
    url: 'https://drive.google.com/uc?export=download&id=synthetic_macos_1234' },
};

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'haema-test-page-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = await approvedSiteFiles();
  for (const file of files) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    if (file === '.nojekyll') await writeFile(join(root, file), '');
    else await copyFile(join(repositoryRoot, file), join(root, file));
  }
  return { root, files };
}

async function hashes(root, files) {
  return Promise.all(files.map(async file => [file,
    createHash('sha256').update(await readFile(join(root, file))).digest('hex')]));
}

async function listFiles(root, prefix = '') {
  const files = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(root, name));
    else files.push(name);
  }
  return files.sort();
}

function memoryStorage(initial = []) {
  const values = new Map(initial), calls = [];
  return {
    values, calls,
    getItem(key) { calls.push(['read', key]); return values.get(key) ?? null; },
    setItem(key, value) { calls.push(['write', key]); values.set(key, String(value)); },
    removeItem(key) { calls.push(['remove', key]); values.delete(key); },
  };
}

async function verifyReferences(root, files) {
  const page = pathToFileURL(join(root, 'index.html'));
  const checked = new Set();
  async function check(value, base) {
    if (!value || value.includes('${') || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return;
    const resolved = new URL(value, base);
    resolved.search = ''; resolved.hash = '';
    const prefix = pathToFileURL(`${root}/`).href;
    assert.ok(resolved.href.startsWith(prefix), `Reference escapes test page: ${value}`);
    const target = await stat(fileURLToPath(resolved));
    assert.ok(value.endsWith('/') ? target.isDirectory() : target.isFile(), `Missing local reference: ${value}`);
    checked.add(resolved.href);
  }
  for (const file of files.filter(value => /\.(?:html|css|js|mjs)$/.test(value))) {
    const source = await readFile(join(root, file), 'utf8');
    const ownUrl = pathToFileURL(join(root, file));
    if (file.endsWith('.html')) {
      for (const match of source.matchAll(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/g)) await check(match[1], ownUrl);
    }
    if (/\.(?:html|css)$/.test(file)) {
      for (const match of source.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)) await check(match[1], ownUrl);
    }
    if (/\.(?:js|mjs)$/.test(file)) {
      for (const match of source.matchAll(/\b(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) await check(match[1], ownUrl);
      for (const match of source.matchAll(/['"]((?:\.\/)?(?:Resources|web-console)\/[^'"]+)['"]/g)) {
        // A concatenated filename prefix is not itself a resource request.
        if (/\.[a-z\d]+(?:[?#].*)?$/i.test(match[1]) || match[1].endsWith('/')) await check(match[1], page);
      }
    }
  }
  assert.ok(checked.size > 60, 'The check must cover the console asset graph');
}

test('build preserves every source byte and copies complete isolated console assets', async t => {
  const { root, files } = await fixture(t);
  const before = await hashes(root, files);
  const result = await buildThunderPage(root);
  assert.equal(result.files, files.length);
  assert.equal(result.storageFiles, Object.keys(STORAGE_LITERALS).length);
  assert.deepEqual(await hashes(root, files), before);
  const target = join(root, TEST_DIRECTORY);
  assert.deepEqual(await listFiles(target), files);
  const index = await readFile(join(target, 'index.html'), 'utf8');
  assert.match(index, /<title>해마\.ai \| 한국어 후보 검색 테스트<\/title>/);
  assert.match(index, /<meta name="robots" content="noindex, nofollow">/);
  const original = await readFile(join(root, 'index.html'), 'utf8');
  const originalPolicy = original.match(/<meta http-equiv="Content-Security-Policy" content="[^"]+">/)?.[0];
  const restored = index.replace('\n    <meta name="robots" content="noindex, nofollow">', '')
    .replace('<title>해마.ai | 한국어 후보 검색 테스트</title>', '<title>해마.ai | 기억 관리 웹 콘솔</title>')
    .replace(/<script id="thunder-test-network-policy">[\s\S]*?<\/script>/, () => originalPolicy);
  assert.equal(restored, original);
  assert.ok(index.indexOf('id="thunder-test-network-policy"') < index.indexOf('<script src='));
  for (const file of files.filter(value => /^web-console\/.+\.(?:js|mjs)$/.test(value))) {
    const source = await readFile(join(root, file), 'utf8');
    const copied = await readFile(join(target, file), 'utf8');
    if (!['web-console/haema-test-host.js', 'web-console/haema-console.js', 'web-console/local-connection-client.mjs', 'web-console/haema-local-connection.mjs',
      'web-console/storage-downloads.mjs', 'web-console/haema-storage-modal.js'].includes(file)) {
      assert.equal(copied.split(STORAGE_PREFIX).join(''), source);
    }
  }
  await verifyReferences(target, files);
  await assert.rejects(buildThunderPage(root), /snapshot differs/);
  await assert.rejects(stat(join(target, TEST_DIRECTORY)), { code: 'ENOENT' });
  assert.deepEqual(await hashes(root, files), before);
});

test('copied config localStorage and encryption sessionStorage do not read existing console values', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const localStorage = memoryStorage([['haema.console.config.v1', 'original-config']]);
  const sessionStorage = memoryStorage([['haema.encryption.key', 'original-session']]);
  const window = { localStorage };
  const context = vm.createContext({ window, sessionStorage, console: quietConsole,
    crypto: { subtle: {
      async generateKey() { return {}; },
      async exportKey() { return { synthetic: true }; },
      async importKey() { throw new Error('The original session key must not be read'); },
    } },
  });
  vm.runInContext(await readFile(join(root, TEST_DIRECTORY, 'web-console/configStore.js'), 'utf8'), context);
  const store = new window.ConsoleConfigStore(new window.PlaceholderCipher());
  assert.equal(store.rawStored(), null);
  store.rawStore('test-config');
  assert.equal(store.rawStored(), 'test-config');
  store.rawStore(null);
  await new window.WebCryptoCipher().generateSessionKey();
  assert.equal(localStorage.values.get('haema.console.config.v1'), 'original-config');
  assert.equal(sessionStorage.values.get('haema.encryption.key'), 'original-session');
  assert.ok(sessionStorage.values.has(`${STORAGE_PREFIX}haema.encryption.key`));
  assert.ok([...localStorage.calls, ...sessionStorage.calls].every(([, key]) => key.startsWith(STORAGE_PREFIX)));
});

test('both IndexedDB defaults are isolated before connection restoration', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const opens = [];
  const indexedDB = { open(name) { opens.push(name); throw new Error('Synthetic unavailable database'); } };
  const target = join(root, TEST_DIRECTORY, 'web-console');
  const { createRememberedConnectionStore } = await import(pathToFileURL(join(target, 'remembered-connection-store.mjs')).href);
  await assert.rejects(createRememberedConnectionStore({ indexedDB, currentOrigin: 'https://example.test' }).load());
  const window = { indexedDB };
  vm.runInNewContext(await readFile(join(target, 'haema-storage-db.js'), 'utf8'), { window, console: quietConsole });
  assert.equal(await window.HAEMA_STORAGE_DB.isStorageConnected(), false);
  assert.deepEqual(opens, [`${STORAGE_PREFIX}haema-local-connection`, `${STORAGE_PREFIX}haema-storage-db`]);
});

test('a test connection check reads its dedicated entry in the test database only', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const target = join(root, TEST_DIRECTORY, 'web-console');
  const { createRememberedConnectionStore } = await import(pathToFileURL(join(target, 'remembered-connection-store.mjs')).href);
  const reads = [];
  const indexedDB = {
    open(dbName) {
      const request = { result: {
        objectStoreNames: { contains: name => name === 'connections' },
        close() {},
        transaction(storeName, mode) {
          const tx = { objectStore: () => ({ get(key) {
            reads.push([dbName, storeName, mode, key]);
            const result = {};
            queueMicrotask(() => { result.onsuccess(); tx.oncomplete(); });
            return result;
          } }) };
          return tx;
        },
      } };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
  const marker = '0123456789abcdef01234567';
  const store = connectionSearch => createRememberedConnectionStore({ indexedDB, connectionSearch, currentOrigin: 'https://example.test' });
  assert.equal(await store('?connection-check=' + marker).load(), null);
  assert.throws(() => store('?connection-check=bad'), { code: 'REMEMBERED_CONNECTION_STORE_UNAVAILABLE' });
  assert.equal(await store('').load(), null);
  assert.deepEqual(reads, ['check:' + marker, 'current'].map(key => [
    STORAGE_PREFIX + 'haema-local-connection', 'connections', 'readonly', key,
  ]));
});

test('launcher cache producer and storage-event consumer share only the test prefix', async () => {
  const producer = transformStorageLiterals('haema-local-connection.mjs',
    await readFile(join(repositoryRoot, 'web-console/haema-local-connection.mjs'), 'utf8'));
  const consumer = transformStorageLiterals('haema-bootstrap.mjs',
    await readFile(join(repositoryRoot, 'web-console/haema-bootstrap.mjs'), 'utf8'));
  const emittedPrefix = producer.match(/return \['([^']+)', pin\.serverId/)?.[1];
  const acceptedPrefix = consumer.match(/event\.key\?\.startsWith\('([^']+)'\)/)?.[1];
  assert.equal(emittedPrefix, `${STORAGE_PREFIX}haema.windows-launcher.v1`);
  assert.equal(acceptedPrefix, `${emittedPrefix}.`);
  assert.equal('haema.windows-launcher.v1.synthetic'.startsWith(acceptedPrefix), false);
  assert.equal(`${emittedPrefix}.synthetic`.startsWith(acceptedPrefix), true);
  const protocols = "'haema-ai://start' 'haema-local/v1' 'haema-only' 'haema-host'";
  assert.equal(transformStorageLiterals('unscoped.js', protocols), protocols);
});

test('changed storage inventory and unexpected files stop before any test tree is written', async t => {
  const { root } = await fixture(t);
  const file = join(root, 'web-console/configStore.js');
  const source = await readFile(file, 'utf8');
  await writeFile(file, source.replace("'haema.encryption.key'", "'new-session-key'"));
  await assert.rejects(buildThunderPage(root), /storage inventory changed/);
  await assert.rejects(stat(join(root, TEST_DIRECTORY)), { code: 'ENOENT' });
  await writeFile(file, `${source}\nlocalStorage.getItem('haema_unknown');\n`);
  await assert.rejects(buildThunderPage(root), /Unreviewed browser storage literal/);
  await assert.rejects(stat(join(root, TEST_DIRECTORY)), { code: 'ENOENT' });
  await writeFile(file, source);
  const unexpected = join(root, 'unexpected.txt');
  await writeFile(unexpected, 'synthetic');
  await assert.rejects(buildThunderPage(root), /snapshot differs/);
  await rm(unexpected);
  await symlink(file, unexpected);
  await assert.rejects(buildThunderPage(root), /symbolic links/);
  await assert.rejects(stat(join(root, TEST_DIRECTORY)), { code: 'ENOENT' });
});

const descriptor = baseUrl => ({ version: 1, baseUrl, webOrigin: 'https://example.test',
  pairingPath: '/connect', revocationPath: '/disconnect', revocationMethod: 'DELETE', sessionHeader: 'x-test-session' });
const fragment = value => `#local-connection=${Buffer.from(JSON.stringify({ descriptor: value, code: 'a'.repeat(43) })).toString('base64url')}`;

test('test-only descriptors accept canonical RFC1918 endpoints and preserve loopback', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const moduleUrl = pathToFileURL(join(root, TEST_DIRECTORY, 'web-console/local-connection-client.mjs')).href;
  const { validateConnectionDescriptor, createLocalConnectionClient } = await import(moduleUrl);
  for (const host of ['127.0.0.1', '10.0.0.1', '10.255.255.254', '172.16.0.1', '172.31.255.254', '192.168.1.2']) {
    const value = descriptor(`http://${host}:18777`);
    assert.equal(validateConnectionDescriptor(value, value.webOrigin).baseUrl, value.baseUrl);
    const calls = [];
    const client = createLocalConnectionClient(value, { currentOrigin: value.webOrigin,
      fetch: async (url, options) => { calls.push({ url, options }); return Response.json({ token: 'b'.repeat(43), expiresAt: Date.now() + 10_000 }); },
    });
    await client.pair('a'.repeat(43));
    client.close();
    assert.equal(calls[0].url, `${value.baseUrl}/connect`);
    assert.equal(calls[0].options.targetAddressSpace, host === '127.0.0.1' ? 'loopback' : 'local');
    assert.equal(calls[0].options.mode, 'cors');
    assert.equal(calls[0].options.redirect, 'error');
    assert.equal(calls[0].options.credentials, 'omit');
  }
  const rejected = [
    'https://10.0.0.1:18777', 'http://8.8.8.8:18777', 'http://172.15.1.1:18777', 'http://172.32.1.1:18777',
    'http://192.169.1.1:18777', 'http://169.254.1.1:18777', 'http://100.64.1.1:18777', 'http://0.0.0.0:18777',
    'http://127.0.0.2:18777', 'http://localhost:18777', 'http://router.local:18777', 'http://[::1]:18777',
    'http://10.0.0.1.example.test:18777', 'http://10.0.0.256:18777', 'http://010.0.0.1:18777',
    'http://10.00.0.1:18777', 'http://0x0a.0.0.1:18777', 'http://167772161:18777', 'http://10.1:18777',
    'http://user:pass@10.0.0.1:18777', 'http://10.0.0.1:18777/', 'http://10.0.0.1:18777/path',
    'http://10.0.0.1:18777?x=1', 'http://10.0.0.1:18777#x', 'http://10.0.0.1:0', 'http://10.0.0.1:018777',
    'http://10.0.0.1:65536', 'http://10.0.0.1:80', ' http://10.0.0.1:18777',
  ];
  for (const base of rejected) assert.throws(() => validateConnectionDescriptor(descriptor(base), 'https://example.test'),
    error => ['INVALID_LOCAL_ADDRESS', 'INVALID_CONNECTION_DESCRIPTOR'].includes(error.code), base);
  assert.throws(() => validateConnectionDescriptor(descriptor('http://10.0.0.1:18777'), 'https://other.test'), { code: 'INVALID_WEB_ORIGIN' });
  const original = await import(pathToFileURL(join(root, 'web-console/local-connection-client.mjs')).href);
  assert.throws(() => original.validateConnectionDescriptor(descriptor('http://10.0.0.1:18777'), 'https://example.test'), { code: 'INVALID_LOCAL_ADDRESS' });
});

test('test copy queries the correct LAN or loopback permission before pairing', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const { createConsoleConnection } = await import(pathToFileURL(join(root, TEST_DIRECTORY, 'web-console/haema-local-connection.mjs')).href);
  for (const [host, permission] of [['10.0.0.2', 'local-network'], ['127.0.0.1', 'loopback-network']]) {
    const location = { origin: 'https://example.test', pathname: '/thunder_test1230/', search: '', hash: fragment(descriptor(`http://${host}:18777`)) };
    const queried = [];
    const connection = createConsoleConnection({ location, history: { replaceState() { location.hash = ''; } },
      rememberedStore: { async load() { return null; } },
      permissions: { async query(value) { queried.push(value.name); return { state: 'denied' }; } },
      clientFactory() { assert.fail('Denied permission must prevent pairing'); },
    });
    const state = await connection.start();
    assert.equal(state.connection, 'permission-denied');
    assert.deepEqual(queried, [permission]);
  }
});

test('initial policy allows one validated LAN host without persisting a connection credential', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const index = await readFile(join(root, TEST_DIRECTORY, 'index.html'), 'utf8');
  const code = index.match(/<script id="thunder-test-network-policy">([\s\S]*?)<\/script>/)?.[1];
  const original = (await readFile(join(root, 'index.html'), 'utf8')).match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1];
  function run(hash, stored, protocol = 'https:') {
    const sessionStorage = memoryStorage(stored === undefined ? [] : [[LAN_HOST_KEY, stored]]);
    const metas = [];
    const document = { createElement(type) { assert.equal(type, 'meta'); return {}; }, currentScript: { before(meta) { metas.push(meta); } } };
    vm.runInNewContext(code, { document, sessionStorage, location: { hash, origin: 'https://example.test', protocol }, atob, TextDecoder, URL });
    assert.equal(metas.length, 1);
    assert.equal(metas[0].httpEquiv, 'Content-Security-Policy');
    assert.ok(sessionStorage.calls.every(([, key]) => key === LAN_HOST_KEY));
    return { policy: metas[0].content, sessionStorage };
  }
  const active = run(fragment(descriptor('http://192.168.1.2:18777')));
  assert.equal(active.policy, original.replace('http://127.0.0.1:*', 'http://127.0.0.1:* http://192.168.1.2:*'));
  assert.deepEqual([...active.sessionStorage.values.values()], ['192.168.1.2']);
  assert.equal(run('', '192.168.1.2').policy, active.policy);
  for (const host of ['8.8.8.8', '010.0.0.1', '192.168.1.2; connect-src *', '127.0.0.1']) assert.equal(run('', host).policy, original);
  const malicious = ['http://8.8.8.8:18777', 'http://user@10.0.0.1:18777', 'http://10.0.0.1:18777/?x=1',
    'http://10.0.0.1:18777"><script>alert(1)</script>', 'http://10.0.0.1:18777; connect-src *'];
  for (const base of malicious) {
    const result = run(fragment(descriptor(base)), '192.168.1.2');
    assert.equal(result.policy, original);
    assert.equal(result.sessionStorage.values.size, 0);
  }
  assert.equal(run('', undefined).policy, original);
  assert.equal(run('#local-connection=invalid', '192.168.1.2').policy, original);
  assert.equal(run(fragment({ ...descriptor('http://10.0.0.1:18777'), webOrigin: 'https://other.test' })).policy, original);
  assert.equal(run(fragment(descriptor('http://10.0.0.1:18777')), undefined, 'http:').policy, original);
  assert.equal(run('', '192.168.1.2', 'http:').policy, original);
  assert.ok(!active.policy.includes('connect-src http:'));
});

test('LAN copy changes fail closed when an expected source fragment changes', async () => {
  const source = await readFile(join(repositoryRoot, 'web-console/local-connection-client.mjs'), 'utf8');
  assert.throws(() => transformLanConsole('local-connection-client.mjs', source.replace("targetAddressSpace: 'loopback',", '')), /source changed/);
  const manager = await readFile(join(repositoryRoot, 'web-console/haema-local-connection.mjs'), 'utf8');
  assert.throws(() => transformLanConsole('haema-local-connection.mjs', manager.replace("name: 'loopback-network'", "name: 'changed'")), /source changed/);
});

test('test catalog embeds both restricted OS downloads without calling production releases or protocols', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root, { installers: syntheticInstallers });
  const published = await import(pathToFileURL(join(root, TEST_DIRECTORY, 'web-console/storage-downloads.mjs')));
  let networkCalls = 0;
  const loaded = await published.loadDownloads(() => { networkCalls += 1; throw new Error('Unexpected release lookup'); });
  assert.equal(networkCalls, 0);
  assert.equal(loaded.state, 'available');
  assert.deepEqual(published.launcherHandles, {});
  assert.deepEqual(published.windowsLauncherHandles, {});
  const downloadSource = await readFile(join(root, TEST_DIRECTORY, 'web-console/storage-downloads.mjs'), 'utf8');
  assert.doesNotMatch(downloadSource, /github\.com|haema-ai:\/\/|console-installers/);
  const bootstrap = await readFile(join(root, TEST_DIRECTORY, 'web-console/haema-bootstrap.mjs'), 'utf8');
  assert.match(bootstrap, /load: loadDownloads,/);
  assert.doesNotMatch(bootstrap, /loadConsoleInstallers/);
  for (const [os, entry] of [['windows', '🪣쩜통🪣_연결🖇️.cmd'], ['macos', '🪣쩜통🪣_연결🖇️.command']]) {
    const asset = loaded.downloads[os];
    assert.equal(asset.url, syntheticInstallers[os].url);
    assert.equal(asset.fileName, syntheticInstallers[os].fileName);
    assert.equal(asset.sha256, syntheticInstallers[os].sha256);
    assert.equal(asset.restricted, true);
    assert.equal(asset.registrationFile, entry);
  }
  loaded.downloads.windows.url = 'https://invalid.example';
  assert.equal((await published.loadDownloads()).downloads.windows.url,
    syntheticInstallers.windows.url);
  const original = await import(pathToFileURL(join(root, 'web-console/storage-downloads.mjs')));
  assert.equal(original.launcherHandles.start, 'haema-ai://start');
  assert.equal((await original.loadDownloads(async () => { networkCalls += 1; return { status: 404 }; })).state, 'unpublished');
  assert.equal(networkCalls, 1);
});

test('missing test installers stay unpublished or absent without falling back to official installers', async () => {
  const source = await readFile(join(repositoryRoot, 'web-console/storage-downloads.mjs'), 'utf8');
  for (const catalog of [{}, { windows: syntheticInstallers.windows }]) {
    const code = transformInstallerConsole('storage-downloads.mjs', source, validateTestInstallers(catalog));
    const module = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
    const result = await module.loadDownloads(() => { throw new Error('Unexpected production fallback'); });
    assert.equal(result.state, catalog.windows ? 'available' : 'unpublished');
    assert.equal(result.downloads.macos, undefined);
    assert.deepEqual(module.launcherHandles, {});
  }
});

test('installer catalog and source drift fail closed before writing the test subtree', async t => {
  const catalog = JSON.parse(await readFile(join(repositoryRoot, 'scripts/thunder-installers.json'), 'utf8'));
  validateTestInstallers(catalog);
  const invalid = [null, [], { linux: syntheticInstallers.windows },
    { windows: { ...syntheticInstallers.windows, fileId: 'https://invalid.example' } },
    { windows: { ...syntheticInstallers.windows, fileName: '../bad-windows.zip' } },
    { windows: { ...syntheticInstallers.windows, sha256: 'unknown' } },
    { macos: { ...syntheticInstallers.macos, sha256: '58b2fca7ef570d6c4ef243238401214d6a5afac0a41586d5bb3c1c42b0bc7843' } },
    { windows: { ...syntheticInstallers.windows, folderId: 'not-public' } },
    { windows: syntheticInstallers.macos },
    { windows: { ...syntheticInstallers.windows, url: 'https://other.invalid/uc?export=download&id=synthetic_windows_1234' } },
    { windows: { ...syntheticInstallers.windows, url: syntheticInstallers.windows.url + '&redirect=bad' } },
    { windows: { ...syntheticInstallers.windows, fileName: 'haema-ai-windows-x64-20270102-abcde123.zip' } },
    { ...syntheticInstallers, macos: { ...syntheticInstallers.macos, url: syntheticInstallers.windows.url } },
    { ...syntheticInstallers, macos: { ...syntheticInstallers.macos, sha256: syntheticInstallers.windows.sha256 } },
    { windows: { ...syntheticInstallers.windows, fileName: 'test-windows-macos-combined.zip' },
      macos: { ...syntheticInstallers.macos, fileName: 'test-windows-macos-combined.zip' } }];
  for (const value of invalid) assert.throws(() => validateTestInstallers(value), /Invalid test installer/);
  const { root } = await fixture(t);
  await assert.rejects(buildThunderPage(root, { installers: { linux: {} } }), /Invalid test installer/);
  await assert.rejects(stat(join(root, TEST_DIRECTORY)), { code: 'ENOENT' });
  const source = await readFile(join(repositoryRoot, 'web-console/storage-downloads.mjs'), 'utf8');
  await assert.rejects(buildThunderPage(root, { installers: { windows: syntheticInstallers.windows } }), /Both test installers/);
  assert.throws(() => transformInstallerConsole('storage-downloads.mjs', source.replace('detectDownloadPlatform(', 'changed('), {}), /detector changed/);
  assert.throws(() => transformInstallerConsole('storage-downloads.mjs', source + source, {}), /detector changed/);
});

function downloadGuide(source, downloads, platformName, bindInitially = true) {
  const elements = new Map();
  function element(selector) {
    if (selector === '#storageManageOptions') return null;
    if (!elements.has(selector)) elements.set(selector, {
      hidden: false, disabled: false, parentElement: {}, listeners: {}, attributes: {},
      querySelector: sub => element(selector + " " + sub),
      addEventListener(event, callback) { this.listeners[event] = callback; },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; if (name === 'href') delete this.href; },
      hasAttribute(name) { return name === 'href' ? Boolean(this.href) : Object.hasOwn(this.attributes, name); },
      focus() {},
    });
    return elements.get(selector);
  }
  const overlay = { querySelector: element };
  const begin = source.indexOf('    function bindDownloads(overlay) {');
  const end = source.indexOf('\n    const connectLabel', begin);
  assert.ok(begin >= 0 && end > begin);
  const context = { overlay, refreshFeedback: () => ({ tone: 'idle' }), refreshInstallGuide() {},
    webCheck: false, resetPhase: '', checkResult: '', HAEMA_STORAGE_DOWNLOADS: { detectPlatform: () => platformName, load: () => downloads },
    modalFocus: new WeakMap([[overlay, {}]]), showLauncherFiles() {}, isOpen: () => true };
  vm.runInNewContext(`let installPlatform = '', installStep = 'download', updatingInstall = false, readyMessageSeen = false;
    function rememberStep(step) { installStep = step; }
    ${source.slice(begin, end)}
    if (${bindInitially}) bindDownloads(overlay);
    globalThis.guideStep = () => installStep;`, context);
  return { element, context };
}

test('both OS setup guides show the restricted download and actual ZIP entry without ready-message or old launcher prerequisites', async () => {
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-storage-modal.js'), 'utf8');
  const downloads = validateTestInstallers(syntheticInstallers);
  const source = transformInstallerConsole('haema-storage-modal.js', raw, downloads);
  new vm.Script(source);
  assert.match(source, /id="storageDownloadLink"[^>]*target="_blank"/);
  assert.match(source, /id="storageDownloadLink"[^>]*rel="noopener noreferrer"/);
  assert.doesNotMatch(source, /drive\.google\.com|Drive 화면|\/view\b/);
  assert.ok(!source.includes('Stop.cmd'));
  assert.ok(!source.includes('<dt>Start.command</dt>'));
  assert.ok(!source.includes('등록 파일을 확인해 주세요'));
  assert.ok(!source.includes('마지막으로 연결한 쩜통의 준비 모드를 열어요'));
  assert.match(source, /테스트 ZIP의 쩜통 연결 파일로 실행/);
  const controlStart = source.indexOf('    function launcherControl(action, target) {');
  const controlEnd = source.indexOf('\n    function renderLauncherKeys', controlStart);
  const controlContext = { HAEMA_STORAGE_DOWNLOADS: { launcherHandles: {} }, stopTarget: '',
    launcherHref() { assert.fail('Test controls must not request an official launcher'); } };
  vm.runInNewContext(source.slice(controlStart, controlEnd), controlContext);
  for (const handle of ['start', 'aiStart', 'stop']) {
    const control = controlContext.launcherControl({ handle }, { online: true, canStartAi: true });
    assert.equal(control.disabled, true);
    assert.equal(control.href, '');
    assert.match(control.help, /ZIP의 쩜통 연결 파일/);
  }
  const power = controlContext.launcherControl({ handle: 'power' }, { coldStart: true });
  assert.equal(power.disabled, false);
  assert.equal(power.help, '쩜통 설치와 연결 안내를 열어요.');
  for (const os of ['windows', 'macos']) {
    const { element, context } = downloadGuide(source, { state: 'available', downloads }, os);
    await new Promise(resolve => setImmediate(resolve));
    const link = element('#storageDownloadLink'), next = element('#storageInstallNext');
    assert.equal(link.href, downloads[os].url);
    assert.equal(link.textContent, '설치 파일 다운로드');
    assert.equal(link.download, undefined);
    assert.equal(element('#storageDownloadReason').textContent, '다운로드 파일 · ' + downloads[os].fileName + ' · 권한이 있는 Google 계정으로 받아 주세요.');
    assert.match(element('#storageInstallInstructions').textContent, /기존 설치본은 바뀌지 않아요.*ZIP.*새 폴더.*덮어쓰지/);
    element('#storageUpdateGuide').listeners.click();
    link.listeners.click({ preventDefault() { assert.fail('Available download should be accessible'); } });
    assert.match(element('#storageInstallInstructions').textContent, /테스트 ZIP.*새 폴더/);
    next.listeners.click();
    assert.equal(context.guideStep(), 'run');
    assert.ok(element('#storageInstallInstructions').textContent.includes(downloads[os].registrationFile));
    assert.match(element('#storageInstallInstructions').textContent, /새 쩜통.*다음 업데이트.*웹콘솔.*자동/);
    assert.equal(next.disabled, false);
    next.listeners.click();
    assert.equal(context.guideStep(), 'verify');
  }
  const manual = downloadGuide(source, { state: 'available', downloads }, '');
  await new Promise(resolve => setImmediate(resolve));
  const manualLink = manual.element('#storageDownloadLink'), select = manual.element('#storageDownloadPlatform');
  assert.equal(manualLink.hasAttribute('href'), false);
  for (const os of ['macos', 'windows']) {
    select.value = os;
    select.listeners.change();
    assert.equal(manualLink.href, downloads[os].url);
    assert.equal(manualLink.textContent, '설치 파일 다운로드');
  }
  const { element } = downloadGuide(source, { state: 'available', downloads: { windows: downloads.windows } }, 'macos');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(element('#storageDownloadLink').hasAttribute('href'), false);
  assert.match(element('#storageDownloadReason').textContent, /macOS 테스트용 설치 파일이 아직 준비되지/);
});

test('the setup error confirmation starts the selected file in the confirming click or opens the OS choice', async () => {
  const downloads = validateTestInstallers(syntheticInstallers);
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-storage-modal.js'), 'utf8');
  const source = transformInstallerConsole('haema-storage-modal.js', raw, downloads);
  const handlers = source.slice(source.indexOf('    function openTestDownload('), source.indexOf('    async function requestLocal('));
  for (const [platform, available, managed] of [
    ['windows', downloads, true], ['macos', downloads, false], ['', downloads, false], ['macos', { windows: downloads.windows }, true],
  ]) {
    const { element, context } = downloadGuide(source, { state: 'available', downloads: available }, platform, !managed);
    const { overlay } = context, nested = {}, error = {}, requests = [];
    const select = element('#storageDownloadPlatform'), link = element('#storageDownloadLink');
    const detectedAsset = available[platform];
    let childClosed = false;
    const options = managed ? element('#storageDownloadOptions') : null;
    if (managed) context.modalFocus.get(overlay).openDownloads = () => vm.runInNewContext('bindDownloads(overlay)', context);
    const find = overlay.querySelector;
    overlay.querySelector = name => name === '#storageDownloadOptions' ? options : find(name);
    select.dispatchEvent = event => select.listeners[event.type]();
    link.click = () => {
      assert.ok(link.href);
      link.listeners.click({ preventDefault() { assert.fail('Download link must be enabled'); } });
      requests.push(link.href);
    };
    Object.assign(context, {
      Event, document: { getElementById: id => id === 'storageModalOverlay' ? overlay : managed ? nested : null },
      isOpen: target => target === overlay || target === nested,
      closeExistingModal: target => { assert.equal(target, nested); childClosed = true; },
      openModal() {}, error, missingConnections: new Set([error]), connectionFailure: () => true, safeFailure: () => 'test',
      HAEMA_DIALOG: { alert: (_message, actions) => actions },
    });
    const actions = vm.runInNewContext(handlers + '\nshowFailure(error, "test")', context);
    assert.deepEqual(requests, []);
    assert.equal(actions.confirmText, detectedAsset ? '쩜통 다운로드' : '운영체제 선택');
    actions.onConfirm();
    assert.deepEqual(requests, detectedAsset ? [detectedAsset.url] : []);
    assert.equal(context.guideStep(), detectedAsset ? 'unpack' : 'download');
    assert.equal(select.value, detectedAsset ? platform : '');
    assert.equal(childClosed, managed);
    if (managed) assert.equal(options.open, true);
  }
});

test('both local installers must match the ZIP signatures and reviewed hashes without an external request', async t => {
  const { checkThunderDownloads } = await import('../scripts/check-thunder-downloads.mjs');
  const root = await mkdtemp(join(tmpdir(), 'haema-test-archives-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const catalog = structuredClone(syntheticInstallers);
  let id = 0;
  for (const asset of Object.values(catalog)) {
    const bytes = Buffer.from([0x50, 0x4b, 3, 4, ++id]);
    asset.sha256 = createHash('sha256').update(bytes).digest('hex');
    await writeFile(join(root, asset.fileName), bytes);
  }
  await assert.rejects(checkThunderDownloads({}, root), /Both test installers/);
  await checkThunderDownloads(catalog, root);
  await writeFile(join(root, catalog.windows.fileName), Buffer.from([0x50, 0x4b, 3, 4, 9]));
  await assert.rejects(checkThunderDownloads(catalog, root), /differ/);
  const html = Buffer.from('sign in');
  await writeFile(join(root, catalog.windows.fileName), html);
  catalog.windows.sha256 = createHash('sha256').update(html).digest('hex');
  await assert.rejects(checkThunderDownloads(catalog, root), /differ/);
});

test('test console scopes follow the owner confirmed by the paired local store', async t => {
  const { root } = await fixture(t);
  await buildThunderPage(root);
  const modal = await readFile(join(root,TEST_DIRECTORY,'web-console/haema-storage-modal.js'),'utf8');
  const content = modal.slice(modal.indexOf('    function absoluteFolder'), modal.indexOf('    async function applyStorageStatus')) + modal.match(/async function applyStorageStatus\(status, refreshSettings = false\) \{[\s\S]*?\n    \}/)[0];
  const consoleRef={conversationOwnerId:'demo', updateJJumList(){}};
  const ctx={consoleRef,safeError:message=>new Error(message),folderPhase:'idle',refreshFeedback(){},getStoredPath:()=>'',clearStoredPath(){},localStorage:{setItem(){},removeItem(){}},STORAGE_PATH_KEY:'test',rememberLauncherTarget(){},targetSuffix:()=>'',stopTarget:'',document:{getElementById:()=>null},isOpen:()=>false};
  vm.runInNewContext(content,ctx);
  const status={connected:true,storageRoot:'/fixture',bucketPath:'/fixture/store',jjumCount:0,storageId:'fixture-id',ownerId:'우리집',jjums:[]};
  await ctx.applyStorageStatus(status);
  assert.equal(consoleRef.conversationOwnerId,'우리집');
  assert.equal(consoleRef.storageIdentity.bucketPath, '/fixture/store');
  await assert.rejects(ctx.applyStorageStatus({...status,bucketPath:'/foreign/store'}), /전체 경로/);
  await ctx.applyStorageStatus({...status,ownerId:'  '});
  assert.equal(consoleRef.storageConnected,false);
  const js=await readFile(join(root,TEST_DIRECTORY,'web-console/haema-console.js'),'utf8');
  assert.ok(js.includes('(status.ownerId ?? "demo") !== scope.ownerId'));
});


test('host score updates apply only to the matching current editor and paired scope', async t => {
  const {root}=await fixture(t);
  await buildThunderPage(root);
  const js=await readFile(join(root,TEST_DIRECTORY,'web-console/haema-test-host.js'),'utf8');
  const apply=js.match(/function applyDraftScores\(event\) \{[\s\S]*?\n    \}/)[0];
  const scope={storageId:'s',ownerId:'o',hostId:'friend',conversationId:'c'};
  const active={scope,draft:'핑크한테',observer:{inputId:'u',revision:3,text:'핑크한테'}};
  let count=0;
  const context={active,HAEMA_CONSOLE:{updateHostDraftScores(){count++}}};
  vm.runInNewContext(apply,context);
  const event={scope,inputId:'u',revision:3,tentativeScores:[{jjumId:'pink',score:0.4}]};
  context.applyDraftScores({...event,scope:{...scope,hostId:'pet'}});
  context.applyDraftScores({...event,revision:2});
  context.applyDraftScores({...event,tentativeScores:[{jjumId:'pink',score:null}]});
  assert.equal(count,0);
  context.applyDraftScores(event);
  assert.equal(count,1);
  assert.equal(active.draftRecall.values[0].jjumId,'pink');
});

test('an older calendar item requires approval for that item in the active schedule conversation', async () => {
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-test-host.js'), 'utf8');
  const source = transformInstallerConsole('haema-test-host.js', raw, {});
  const fragment = source.slice(source.indexOf('    async function refresh('), source.indexOf('    function activate('));
  const scope = { storageId: 'local', ownerId: 'fixture', hostId: 'schedule', conversationId: 'c' };
  const item = { token: 'consent', action: 'create', turnId: 't', title: '핑크와 까페', when: '09:00' };
  async function exercise({ approve, fresh = false, switchHost = false, hostId = 'schedule' }) {
    const session = { scope: { ...scope, hostId } }, sent = [], prompts = [];
    const history = { turns: [{ state: 'pending', turnId: 't' }], ...(fresh ? {} : { legacyRecovery: item }) };
    const context = { active: session, async request(op, input) {
      if (op === 'host.conversation.get') return history;
      sent.push([op, input]); return { confirmationText: '확인했어요' };
    }, accept() {}, changed() {}, updateReady() {}, schedulePoll() {}, message() {},
    HAEMA_DIALOG: { async confirm(message) {
      prompts.push(message); if (switchHost) context.active = null; return approve;
    }, async alert() {} } };
    vm.runInNewContext(fragment, context);
    await context.refresh(session, false);
    if (!approve) await context.refresh(session, false);
    return { sent, prompts };
  }
  for (const input of [{ approve: false }, { approve: true, switchHost: true },
    { approve: true, fresh: true }, { approve: true, hostId: 'friend' }]) {
    const { sent, prompts } = await exercise(input);
    assert.equal(sent.length, 0);
    assert.equal(prompts.length, input.fresh || input.hostId === 'friend' ? 0 : 1);
  }
  const { sent, prompts } = await exercise({ approve: true });
  assert.match(prompts[0], /핑크와 까페\n09:00/);
  assert.equal(sent.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0])), ['calendar.legacy.confirm',
    { ...scope, turnId: 't', token: 'consent', approved: true }]);
});

test('closing one interrupted schedule request requires local confirmation in the active conversation', async () => {
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-test-host.js'), 'utf8');
  const source = transformInstallerConsole('haema-test-host.js', raw, {});
  const fragment = source.slice(source.indexOf('    async function refresh('), source.indexOf('    function activate('));
  const scope = { storageId: 's', ownerId: 'o', hostId: 'schedule', conversationId: 'c' };
  async function exercise(approved, switchHost = false) {
    const session = { scope, hostReady: false, catalogReady: false }, calls = [], dialogs = [];
    const open = { turns: [{ state: 'pending', turnId: 'old', text: '까페 약속' }], unverifiedClose: { turnId: 'old', token: 'local' } };
    const context = {
      active: session, accept() {}, changed() {}, schedulePoll() {}, message() {},
      updateReady() { session.ready = session.hostReady && session.catalogReady; },
      loadHosts() { session.catalogReady = true; calls.push('loadHosts'); },
      checkHostReady() { session.hostReady = true; calls.push('checkHostReady'); },
      async request(name, input) { calls.push([name, input]); return name === 'host.conversation.get' ? open : { turns: [] }; },
      HAEMA_DIALOG: { async confirm(text, options) { dialogs.push([text, options.confirmText]); if (switchHost) context.active = null; return approved; } }
    };
    vm.runInNewContext(fragment,context);
    await context.refresh(session,true);
    return { calls: JSON.parse(JSON.stringify(calls)), dialogs, ready: session.ready };
  }
  for (const [approved, switchHost] of [[false, false], [true, true], [true, false]]) {
    const { calls, dialogs, ready } = await exercise(approved, switchHost);
    assert.equal(ready, approved && !switchHost);
    assert.match(dialogs[0][0], /까페 약속/);
    assert.equal(dialogs[0][1], '이 기기에서 닫기');
    const expected = [['host.conversation.get', scope]];
    if (approved && !switchHost) expected.push(['host.conversation.closeUnverified', { ...scope, turnId: 'old', token: 'local', approved: true }], 'loadHosts', 'checkHostReady');
    assert.deepEqual(calls, expected);
  }
});

test('Windows offers the full installer once and uses web updates on restart-capable launchers', async () => {
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-storage-modal.js'), 'utf8');
  const source = transformInstallerConsole('haema-storage-modal.js', raw, validateTestInstallers(syntheticInstallers));
  const routing = source.slice(source.indexOf('function launcherVersion('), source.indexOf('async function requestUpdate('));
  const context = {
    consoleRef: { storageIdentity: {} },
    HAEMA_STORAGE_DOWNLOADS: { edition: 'thunder', detectPlatform: () => 'windows' },
    currentLauncher: () => false,
    requestUpdate: (target, operation) => { target.phase = operation; },
  };
  vm.runInNewContext(`let maintenance;
    ${routing}
    globalThis.route = status => { syncMaintenance({ connected: true, ...status }); return maintenance.phase; };
  `, context);
  const launcher = { edition: 'thunder', maintenance: true };
  assert.equal(context.route({}), 'full-install');
  assert.equal(context.route(launcher), 'full-install');
  assert.equal(context.route({ ...launcher, managedRestart: true }), 'update.check');
  assert.equal(context.route({ ...launcher, edition: 'official' }), 'mismatch');
});
