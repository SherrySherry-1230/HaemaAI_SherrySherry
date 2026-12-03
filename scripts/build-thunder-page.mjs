// @editedBy SherrySherry 2026-12-03
import { copyFile, lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEST_DIRECTORY = 'thunder_test1230';
export const STORAGE_PREFIX = `${TEST_DIRECTORY}__`;
export const LAN_HOST_KEY = `${STORAGE_PREFIX}lan_host_v1`;
const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));

// The test console accepts canonical loopback or RFC1918 IPv4 endpoints only.
export function testConnectionHost(value) {
  if (typeof value !== 'string') return null;
  const match = /^http:\/\/((?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}):([1-9]\d{0,4})$/.exec(value);
  if (!match || Number(match[2]) > 65535) return null;
  const host = match[1], parts = host.split('.').map(Number);
  if (parts.some(part => part > 255) || new URL(value).origin !== value) return null;
  return host === '127.0.0.1' || parts[0] === 10 || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168) ? host : null;
}

// Runs synchronously before all console assets; no connection credential is retained.
export function installTestNetworkPolicy(policy, storageKey, parseHost) {
  let host = null;
  try {
    if (location.protocol !== 'https:') throw new Error();
    if (location.hash) {
      const marker = '#local-connection=';
      if (!location.hash.startsWith(marker)) throw new Error();
      const encoded = location.hash.slice(marker.length);
      if (!/^[A-Za-z0-9_-]{1,8192}$/.test(encoded)) throw new Error();
      const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - encoded.length % 4) % 4));
      const envelope = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0))));
      if (!envelope || Object.keys(envelope).sort().join(',') !== 'code,descriptor'
        || typeof envelope.code !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(envelope.code)
        || envelope.descriptor?.webOrigin !== location.origin) throw new Error();
      host = parseHost(envelope.descriptor.baseUrl);
      if (!host) throw new Error();
    } else {
      const stored = sessionStorage.getItem(storageKey);
      host = stored && parseHost(`http://${stored}:1`) === stored ? stored : null;
    }
  } catch { host = null; }
  if (host === '127.0.0.1') host = null;
  try {
    if (host) sessionStorage.setItem(storageKey, host);
    else sessionStorage.removeItem(storageKey);
  } catch { /* Storage is optional; the current page keeps its validated endpoint. */ }
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = host ? policy.replace('http://127.0.0.1:*', `http://127.0.0.1:* http://${host}:*`) : policy;
  document.currentScript.before(meta);
}

function replaceExpected(source, before, after, name) {
  if (source.split(before).length !== 2) throw new Error(`Test console source changed in ${name}`);
  return source.replace(before, () => after);
}

export function transformLanConsole(name, source) {
  if (name === 'local-connection-client.mjs') {
    source = replaceExpected(source, 'export function validateConnectionDescriptor(',
      `${testConnectionHost.toString()}\n\nexport function validateConnectionDescriptor(`, name);
    source = replaceExpected(source, String.raw`!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(value.baseUrl)`,
      '!testConnectionHost(value.baseUrl)', name);
    source = replaceExpected(source, "targetAddressSpace: 'loopback',",
      "targetAddressSpace: descriptor.baseUrl.startsWith('http://127.0.0.1:') ? 'loopback' : 'local',", name);
  } else if (name === 'haema-local-connection.mjs') {
    source = replaceExpected(source, "const value = await permissions.query({ name: 'loopback-network' });",
      "const endpoint = pendingEnvelope?.descriptor ?? binding?.descriptor ?? descriptor;\n"
      + "      const local = endpoint && !endpoint.baseUrl.startsWith('http://127.0.0.1:');\n"
      + "      const value = await permissions.query({ name: local ? 'local-network' : 'loopback-network' });", name);
  }
  return source;
}

function transformNetworkPolicy(index) {
  const policies = [...index.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/g)];
  if (policies.length !== 1 || !policies[0][1].includes("connect-src 'self' http://127.0.0.1:* https://api.github.com;")) {
    throw new Error('Console network policy changed');
  }
  const policy = policies[0][1];
  if (policy.split('http://127.0.0.1:*').length !== 2 || /<script\b/.test(index.slice(0, policies[0].index))) {
    throw new Error('Console network policy must precede scripts');
  }
  const quoted = value => JSON.stringify(value).replaceAll('<', '\\u003c');
  const script = `<script id="thunder-test-network-policy">(${installTestNetworkPolicy.toString()})`
    + `(${quoted(policy)}, ${quoted(LAN_HOST_KEY)}, ${testConnectionHost.toString()});</script>`;
  return index.replace(policies[0][0], () => script);
}

// Only these exact browser-storage literals are changed, only in the test copy.
// Counts make upstream storage changes fail closed until this inventory is reviewed.
export const STORAGE_LITERALS = Object.freeze({
  'configStore.js': { 'haema.console.config.v1': 1, 'haema.encryption.key': 2 },
  'haema-api-key-modal.js': {
    'haema_api_profile_metadata_v1': 1, 'haema.console.config.v1': 4, 'haema_api_keys': 5,
    'haema_current_key_id': 2, 'haema_api_provider': 2, 'haema_api_model': 2,
    'haema_api_base_url': 2, 'haema_api_key': 1, 'haema_api_configured': 3,
  },
  'haema-bootstrap.mjs': { 'haema.windows-launcher.v1.': 1, 'haema_storage_onboarding': 1 },
  'haema-console.js': {
    'haema_api_provider': 2, 'haema_api_model': 2, 'haema_storage_path': 2,
    'haema_selected_host:': 1, 'haema_test_host': 3, 'haema_api_base_url': 1,
    'haema_storage_root': 1, 'haema_introduction_token_usage_v2': 1,
    'haema_input': 2, 'haema_memory_draft:': 1,
  },
  'haema-conversation-session.js': { 'haema_conversation_pending_v1': 1, 'haema_conversation_identity_v1': 1 },
  'haema-incremental-controller.js': { 'haema_incremental_session_v1:': 1 },
  'haema-introduction-modal.js': { 'haema_introduction_drafts_v1': 1 },
  'haema-local-connection.mjs': { 'haema.windows-launcher.v1': 1 },
  'haema-storage-db.js': { 'haema_storage_path': 1, 'haema-storage-db': 1 },
  'haema-storage-modal.js': {
    'haema_storage_reload_required': 1, 'haema_storage_root': 1, 'haema_storage_path': 3,
    'haema_storage_mode': 2, 'haema_storage_onboarding': 1,
    'haema_launcher_stop_choice_v2': 1, 'haema.console.config.v1': 1,
  },
  'haema-test-host.js': { 'haema_host_unconnected_v1:': 1, 'haema_host_v1:': 1 },
  'haema-token-usage.js': { 'haema_token_usage_v2': 1 },
  'remembered-connection-store.mjs': { 'haema-local-connection': 1 },
});
const literalPattern = /(['"])(haema[._][^'"\r\n]*|haema-storage-db|haema-local-connection)\1/g;

export function transformStorageLiterals(name, source) {
  const inventory = STORAGE_LITERALS[name] ?? {};
  const counts = new Map();
  const result = source.replace(literalPattern, (literal, quote, value) => {
    if (!Object.hasOwn(inventory, value)) throw new Error(`Unreviewed browser storage literal in ${name}`);
    counts.set(value, (counts.get(value) ?? 0) + 1);
    return `${quote}${STORAGE_PREFIX}${value}${quote}`;
  });
  for (const [value, count] of Object.entries(inventory)) {
    if (counts.get(value) !== count) throw new Error(`Browser storage inventory changed in ${name}`);
  }
  return result;
}

export async function approvedSiteFiles() {
  const workflow = await readFile(join(repositoryRoot, '.github/workflows/pages.yml'), 'utf8');
  const block = workflow.match(/\bfiles\s*=\s*\(\s*\n([\s\S]*?)\n\s*\)/)?.[1];
  if (!block) throw new Error('The public site file allowlist was not found');
  const files = block.split('\n').filter(line => line.trim()).map(line => {
    const name = line.match(/^\s*"([^"\\]+)",?\s*$/)?.[1];
    if (!name || name.split('/').some(part => !part || part === '.' || part === '..')
      || !/^(?:Resources\/[^\n]+\.(?:svg|png|ico|woff2?|ttf|pdf|txt)|web-console\/[A-Za-z0-9-]+\.(?:js|mjs|css)|index\.html|mobile-notice\.html|sitemap\.xml)$/.test(name)) {
      throw new Error('The public site file allowlist changed');
    }
    return name;
  });
  files.push('.nojekyll');
  if (new Set(files).size !== files.length) throw new Error('Duplicate public site file');
  return files.sort();
}

async function snapshot(root, relative = '') {
  const info = await lstat(join(root, relative));
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error('Site folders must be ordinary directories');
  const files = [];
  for (const entry of await readdir(join(root, relative), { withFileTypes: true })) {
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error('Site symbolic links are not allowed');
    if (entry.isDirectory()) files.push(...await snapshot(root, name));
    else if (entry.isFile()) files.push(name);
    else throw new Error('Unsupported site file type');
  }
  return files.sort();
}

export async function buildThunderPage(siteDirectory = '_site') {
  const root = resolve(siteDirectory);
  const sourceFiles = await snapshot(root);
  const approved = await approvedSiteFiles();
  if (JSON.stringify(sourceFiles) !== JSON.stringify(approved)) {
    throw new Error('Site snapshot differs from the public allowlist; no test files were written');
  }
  const transformed = new Map();
  for (const name of sourceFiles) {
    if (/^web-console\/[^/]+\.(?:js|mjs)$/.test(name)) {
      const source = await readFile(join(root, name), 'utf8');
      const filename = name.slice('web-console/'.length);
      transformed.set(name, transformLanConsole(filename, transformStorageLiterals(filename, source)));
    }
  }
  for (const name of Object.keys(STORAGE_LITERALS)) {
    if (!transformed.has(`web-console/${name}`)) throw new Error('A required browser storage file is missing');
  }
  const index = await readFile(join(root, 'index.html'), 'utf8');
  if ((index.match(/<title>[^<]*<\/title>/g) ?? []).length !== 1 || !index.includes('<head>')) {
    throw new Error('Console document structure changed');
  }
  transformed.set('index.html', transformNetworkPolicy(index).replace(/<title>[^<]*<\/title>/,
    '<title>해마.ai | 한국어 후보 검색 테스트</title>').replace('<head>',
    '<head>\n    <meta name="robots" content="noindex, nofollow">'));
  // Take the complete snapshot before creating the child directory.
  const targetRoot = join(root, TEST_DIRECTORY);
  await mkdir(targetRoot);
  for (const name of sourceFiles) {
    const target = join(targetRoot, name);
    await mkdir(dirname(target), { recursive: true });
    if (transformed.has(name)) await writeFile(target, transformed.get(name), 'utf8');
    else await copyFile(join(root, name), target);
  }
  return { directory: TEST_DIRECTORY, files: sourceFiles.length, storageFiles: Object.keys(STORAGE_LITERALS).length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildThunderPage(process.argv[2] ?? '_site');
  console.log('Isolated test console created from approved public assets.');
}
