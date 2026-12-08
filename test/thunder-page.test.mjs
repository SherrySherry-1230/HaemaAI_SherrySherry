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
  windows: { fileId: 'synthetic-windows-id', fileName: 'haema-test-windows-x64.zip', sha256: 'a'.repeat(64) },
  macos: { fileId: 'synthetic-macos-id', fileName: 'haema-test-macos-arm64.zip', sha256: 'b'.repeat(64) },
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
    if (!['web-console/local-connection-client.mjs', 'web-console/haema-local-connection.mjs',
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
  for (const [os, entry] of [['windows', '🪣쩜통🪣_연결🖇️.cmd'], ['macos', '🪣쩜통🪣_연결🖇️.command']]) {
    const asset = loaded.downloads[os];
    assert.equal(asset.url, `https://drive.google.com/file/d/${syntheticInstallers[os].fileId}/view`);
    assert.equal(asset.fileName, syntheticInstallers[os].fileName);
    assert.equal(asset.sha256, syntheticInstallers[os].sha256);
    assert.equal(asset.restricted, true);
    assert.equal(asset.registrationFile, entry);
  }
  loaded.downloads.windows.url = 'https://invalid.example';
  assert.equal((await published.loadDownloads()).downloads.windows.url,
    `https://drive.google.com/file/d/${syntheticInstallers.windows.fileId}/view`);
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
  assert.deepEqual(Object.keys(validateTestInstallers(catalog)).sort(), ['macos', 'windows']);
  const invalid = [null, [], { linux: syntheticInstallers.windows },
    { windows: { ...syntheticInstallers.windows, fileId: 'https://invalid.example' } },
    { windows: { ...syntheticInstallers.windows, fileName: '../bad-windows.zip' } },
    { windows: { ...syntheticInstallers.windows, sha256: 'unknown' } },
    { windows: { ...syntheticInstallers.windows, folderId: 'not-public' } },
    { windows: syntheticInstallers.macos },
    { ...syntheticInstallers, macos: { ...syntheticInstallers.macos, fileId: syntheticInstallers.windows.fileId } }];
  for (const value of invalid) assert.throws(() => validateTestInstallers(value), /Invalid test installer/);
  const { root } = await fixture(t);
  await assert.rejects(buildThunderPage(root, { installers: { linux: {} } }), /Invalid test installer/);
  await assert.rejects(stat(join(root, TEST_DIRECTORY)), { code: 'ENOENT' });
  const source = await readFile(join(repositoryRoot, 'web-console/storage-downloads.mjs'), 'utf8');
  assert.throws(() => transformInstallerConsole('storage-downloads.mjs', source.replace('haema-ai://start', 'changed'), {}), /source changed/);
  assert.throws(() => transformInstallerConsole('storage-downloads.mjs', source.replace('loadDownloads(', 'changed('), {}), /loader changed/);
});

function downloadGuide(source, downloads, platformName) {
  const elements = new Map();
  function element(selector) {
    if (selector === '#storageManageOptions') return null;
    if (!elements.has(selector)) elements.set(selector, {
      hidden: false, disabled: false, parentElement: {}, listeners: {}, attributes: {},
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
  const context = { overlay, HAEMA_STORAGE_DOWNLOADS: { detectPlatform: () => platformName, load: async () => downloads },
    modalFocus: new WeakMap([[overlay, {}]]), showLauncherFiles() {}, isOpen: () => true };
  vm.runInNewContext(`let installPlatform = '', installStep = 'download', updatingInstall = false, readyMessageSeen = false;
    function rememberStep(step) { installStep = step; }
    ${source.slice(begin, end)}
    bindDownloads(overlay);
    globalThis.guideStep = () => installStep;`, context);
  return { element, context };
}

test('both OS setup guides show the restricted download and actual ZIP entry without ready-message or old launcher prerequisites', async () => {
  const raw = await readFile(join(repositoryRoot, 'web-console/haema-storage-modal.js'), 'utf8');
  const downloads = validateTestInstallers(syntheticInstallers);
  const source = transformInstallerConsole('haema-storage-modal.js', raw, downloads);
  new vm.Script(source);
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
    assert.equal(link.textContent, `${os === 'windows' ? 'Windows' : 'macOS'} 테스트용 쩜통 다운로드`);
    assert.equal(link.hasAttribute('download'), false);
    assert.match(element('#storageDownloadReason').textContent, /공유 권한이 있는 Google 계정.*Drive 화면의 다운로드 버튼/);
    element('#storageUpdateGuide').listeners.click();
    link.listeners.click({ preventDefault() { assert.fail('Available download should be accessible'); } });
    assert.match(element('#storageInstallInstructions').textContent, /테스트 ZIP.*새 폴더/);
    next.listeners.click();
    assert.equal(context.guideStep(), 'run');
    assert.ok(element('#storageInstallInstructions').textContent.includes(downloads[os].registrationFile));
    assert.equal(next.disabled, false);
    next.listeners.click();
    assert.equal(context.guideStep(), 'verify');
  }
  const { element } = downloadGuide(source, { state: 'available', downloads: { windows: downloads.windows } }, 'macos');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(element('#storageDownloadLink').hasAttribute('href'), false);
  assert.match(element('#storageDownloadReason').textContent, /macOS 테스트용 설치 파일이 아직 준비되지/);
});
