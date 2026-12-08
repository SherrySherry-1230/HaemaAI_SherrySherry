// @editedBy SherrySherry 2026-12-08
// @editedBy SherrySherry 2026-12-03
import { copyFile, lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEST_DIRECTORY = 'thunder_test1230';
export const STORAGE_PREFIX = `${TEST_DIRECTORY}__`;
export const LAN_HOST_KEY = `${STORAGE_PREFIX}lan_host_v1`;
const installerRelease = 'https://github.com/SherrySherry-1230/HaemaAI_SherrySherry/releases/download/thunder-test-installers-20261208/';
// These earlier internal packages shared names with the test assets.
const retiredDigests = new Set([
  '5a401ecdb78302511bc1f1846bafe2c40a13639a34c573a77cbc7c4d5db08c5d',
  '58b2fca7ef570d6c4ef243238401214d6a5afac0a41586d5bb3c1c42b0bc7843',
]);
const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));

export function validateTestInstallers(catalog) {
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)
    || Object.keys(catalog).some(platform => !['windows', 'macos'].includes(platform))) {
    throw new Error('Invalid test installer catalog');
  }
  const downloads = {}, names = new Set();
  for (const [platform, value] of Object.entries(catalog)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)
      || Object.keys(value).sort().join(',') !== 'fileName,sha256'
      || typeof value.fileName !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.zip$/.test(value.fileName)
      || !value.fileName.includes(platform === 'windows' ? '-windows-' : '-macos-')
      || typeof value.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.sha256)
      || retiredDigests.has(value.sha256) || names.has(value.fileName)) throw new Error('Invalid test installer asset');
    names.add(value.fileName);
    downloads[platform] = {
      fileName: value.fileName, sha256: value.sha256,
      url: installerRelease + value.fileName,
      registrationFile: platform === 'windows' ? '🪣쩜통🪣_연결🖇️.cmd' : '🪣쩜통🪣_연결🖇️.command',
    };
  }
  return downloads;
}

export function transformInstallerConsole(name, source, downloads) {
  if (name === 'storage-downloads.mjs') {
    const handles = "export const launcherHandles = Object.freeze({\n"
      + "    aiStart: 'haema-ai://ai-start',\n    start: 'haema-ai://start',\n    stop: 'haema-ai://stop',\n});";
    source = replaceExpected(source, handles, 'export const launcherHandles = Object.freeze({});', name);
    const loader = source.match(/export async function loadDownloads\(fetcher = globalThis\.fetch\) \{[\s\S]*?\n\}\s*$/)?.[0];
    if (!loader) throw new Error('Test installer loader changed');
    return replaceExpected(source, loader, `// This page uses only its reviewed test installers. No production fallback.\n`
      + `const testDownloads = ${JSON.stringify(downloads)};\n`
      + `export function loadDownloads() {\n`
      + `    return { state: Object.keys(testDownloads).length ? 'available' : 'unpublished',\n`
      + `        downloads: Object.fromEntries(Object.entries(testDownloads).map(([platform, asset]) => [platform, { ...asset }])) };\n}\n`, name);
  }
  if (name === 'haema-local-connection.mjs') {
    const heartbeat = "if (value?.status === 'streaming' && Number.isFinite(value.timestamp)) continue;";
    return replaceExpected(source, heartbeat, `if (value?.status === 'streaming' && Number.isFinite(value.timestamp)) {
            if (value.event?.type === 'memory.candidates') globalThis.HAEMA_TEST_HOST?.applyDraftScores?.(value.event);
            continue;
          }`, name);
  }
  if (name === 'haema-test-host.js') {
    const readiness = `            if (checkReadiness) {
                session.ready = false; session.loading = true;
                await Promise.all([loadHosts(), checkHostReady(session)]);
            }`;
    const readHistory = readiness + "\n            accept(session, await request('host.conversation.get', session.scope));";
    source = replaceExpected(source, readHistory, `            const history = await request('host.conversation.get', session.scope);
            accept(session, history);
            const close = history.unverifiedClose;
            const tail = history.turns.at(-1);
            if (session === active && session.scope.hostId === 'schedule' && !history.legacyRecovery &&
                close && typeof close.token === 'string' && close.turnId === tail?.turnId && tail.state === 'pending') {
                if (checkReadiness || session.lastCloseOffer !== close.turnId) {
                    session.lastCloseOffer = close.turnId;
                    const approved = await globalThis.HAEMA_DIALOG.confirm([
                        tail.text, '이 요청을 기기에서 미확인으로 닫고 다음 대화를 계속합니다. 원문은 쩜통에 남습니다.'
                    ].join('\\n'), { title: '이 일정 요청을 미확인으로 닫을까요?', confirmText: '이 기기에서 닫기', cancelText: '유지하기' });
                    if (approved && session === active) {
                        const result = await request('host.conversation.closeUnverified', {
                            ...session.scope, turnId: close.turnId, token: close.token, approved: true
                        });
                        if (session === active) {
                            accept(session, result);
                            await Promise.all([loadHosts(), checkHostReady(session)]);
                        }
                    }
                }
                return true;
            }
${readiness}
            const offer = history.legacyRecovery;
            if (session === active && session.scope.hostId === 'schedule' &&
                offer && typeof offer.token === 'string' && ['create','update'].includes(offer.action) &&
                typeof offer.title === 'string' && typeof offer.when === 'string' &&
                history.turns.at(-1)?.state === 'pending' && history.turns.at(-1).turnId === offer.turnId &&
                (checkReadiness || session.lastRecoveryTurn !== offer.turnId)) {
                session.lastRecoveryTurn = offer.turnId;
                const question = [offer.title, offer.when,
                    '이 일정 한 건의 처리 상태를 조회합니다. 해마.ai 테스트 서버에는 요청 종류와 처리 결과, 이번 확인용 식별자만 보냅니다.'].filter(Boolean).join('\\n');
                const approved = await globalThis.HAEMA_DIALOG.confirm(question, {
                    title: '예전 일정 한 건을 확인할까요?', confirmText: '이 일정만 확인', cancelText: '나중에'
                });
                if (approved && session === active) {
                    const checked = await request('calendar.legacy.confirm', { ...session.scope, turnId: offer.turnId, token: offer.token, approved: true });
                    if (session === active) {
                        accept(session, checked);
                        if (checked.confirmationText) await globalThis.HAEMA_DIALOG.alert(checked.confirmationText);
                    }
                }
                return true;
            }`, name);
    const notice = "        HOST_RESPONSE_INVALID: '";
    source = replaceExpected(source, notice,
      "        CALENDAR_CLOSED_UNVERIFIED: '이 기기에서 닫은 요청입니다. 실제 일정 처리 결과는 미확인입니다.',\n" + notice, name);
    const anchor = '    return { hosts, get state()';
    const apply = `    function applyDraftScores(event) {
        const session = active, observer = session?.observer, scope = session?.scope;
        if (!observer || !scope || !event?.scope || event.inputId !== observer.inputId ||
            event.revision !== observer.revision || session.draft !== observer.text ||
            !['storageId','ownerId','hostId','conversationId'].every(k => scope[k] === event.scope[k]) ||
            !Array.isArray(event.tentativeScores) || !event.tentativeScores.every(row =>
                typeof row?.jjumId === 'string' && Number.isFinite(row.score) && row.score >= 0 && row.score <= 1)) return;
        session.draftRecall = { inputId: event.inputId, revision: event.revision, text: observer.text, values: event.tentativeScores, refined: true };
        globalThis.HAEMA_CONSOLE?.updateHostDraftScores?.(session);
    }
    return { applyDraftScores, hosts, get state()`;
    source = replaceExpected(source, anchor, apply, name);
    const assign = 'session.draftRecall = {inputId: sample.inputId, text: sample.text, values: result.tentativeScores};';
    return replaceExpected(source, assign,
      'if (session.draftRecall?.refined && session.draftRecall.inputId === sample.inputId && session.draftRecall.revision === sample.revision) return;\n                ' + assign, name);
  }
  if (name === 'haema-console.js') {
    return replaceExpected(source, 'if (!response.ok || status.connected !== true || status.storageRoot !== scope.storageRoot ||',
      'if (!response.ok || status.connected !== true || (status.ownerId ?? "demo") !== scope.ownerId || status.storageRoot !== scope.storageRoot ||', name);
  }
  if (name !== 'haema-storage-modal.js') return source;
  const edits = [
    ['const connected = status.connected === true;', `const ownerId = status.ownerId ?? "demo";
        const validOwner = typeof ownerId === "string" && ownerId.length > 0 && ownerId.length <= 512 &&
            ownerId.trim() === ownerId && !Array.from(ownerId).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);
        const connected = status.connected === true && validOwner;`],
    ['const sameStore = consoleRef.storageIdentity?.storageId === status.storageId',
      'const sameStore = consoleRef.conversationOwnerId === ownerId && consoleRef.storageIdentity?.storageId === status.storageId'],
    ['consoleRef.storageIdentity = hasIdentity', 'if (hasIdentity) consoleRef.conversationOwnerId = ownerId;\n            consoleRef.storageIdentity = hasIdentity'],
    ['    function showFailure(error, fallback) {', `    function openTestDownload(platform) {
        const child = document.getElementById("existingStorageModalOverlay");
        if (isOpen(child)) closeExistingModal(child, false);
        openModal();
        const overlay = document.getElementById("storageModalOverlay");
        if (!overlay) return;
        const options = overlay.querySelector("#storageDownloadOptions");
        if (options) {
            options.open = true;
            const state = modalFocus.get(overlay);
            if (!state?.renderInstallStep) state?.openDownloads?.();
        }
        const select = overlay.querySelector("#storageDownloadPlatform");
        select.value = platform;
        select.dispatchEvent(new Event("change"));
        if (platform) overlay.querySelector("#storageDownloadLink").click();
        else select.focus();
    }
    function showFailure(error, fallback) {`],
    ['const reconnect = openDownload ? openModal :', `const catalog = globalThis.HAEMA_STORAGE_DOWNLOADS;
        const detected = openDownload && catalog?.detectPlatform?.();
        const platform = detected && catalog.load?.()?.downloads?.[detected] ? detected : "";
        const reconnect = openDownload ? () => openTestDownload(platform) :`],
    ["confirmText: openDownload ? '쩜통 다운로드' : '다시 연결'",
      "confirmText: openDownload ? (platform ? '쩜통 다운로드' : '운영체제 선택') : '다시 연결'"],
    ['downloadOptions.addEventListener("toggle", openDownloads);',
      'state.openDownloads = openDownloads;\n        downloadOptions.addEventListener("toggle", openDownloads);'],
    ['let release = { state: "loading" };', 'const release = downloads?.load?.() ?? { state: "unavailable", downloads: {} };'],
    [`        void (async () => {
            try { release = await downloads.load(); }
            catch { release = { state: "unavailable" }; }
            if (isOpen(overlay)) renderStep();
        })();`, ''],
    ['asset?.restricted ? "Windows 테스트용 쩜통 다운로드" : "설치 파일 다운로드"', '"쩜통 다운로드"'],
    ['if (!asset.restricted) link.download = asset.fileName;', 'link.download = asset.fileName;'],
    ['id="storageDownloadLink" role="link" tabindex="0" target="_blank" rel="noopener noreferrer"',
      'id="storageDownloadLink" role="link" tabindex="0" rel="noreferrer"'],
    [`notice.textContent = asset.restricted ? "공유받은 Google 계정으로 다운로드해 주세요." :
                    "다운로드 파일 · " + asset.fileName + (windows ? " · 처음 연결할 때는 인터넷에 연결해 주세요." :
                        " · 처음 연결할 때 인터넷과 Google Chrome이 필요해요.");`, 'notice.textContent = "다운로드 파일 · " + asset.fileName;'],
    ['"작업 중입니다. " + (windows ? "Windows" : "macOS") + " 설치 파일은 아직 공개되지 않았어요."',
      '(windows ? "Windows" : "macOS") + " 테스트용 설치 파일이 아직 준비되지 않았어요."'],
    ['next.textContent = run ? "준비 문구를 확인했어요 · 웹 연결" : "압축을 풀었어요";',
      'next.textContent = run ? "실행 파일을 열었어요 · 웹 연결" : "압축을 풀었어요";'],
    ['next.disabled = !asset || (run && (!asset.registrationFile || !asset.readyMessage));',
      'next.disabled = !asset || (run && !asset.registrationFile);'],
    ['if (installStep !== "run" || !release.downloads?.[installPlatform]?.readyMessage) return;',
      'if (installStep !== "run" || !release.downloads?.[installPlatform]?.registrationFile) return;'],
    ['const prefix = readyMessageSeen ? "실행기 준비 문구를 확인했어요. " : "";',
      'const prefix = readyMessageSeen ? "테스트 실행 파일을 열었어요. " : "";'],
    ['const registrationHint = "현재 쩜통의 준비 모드를 열어요. 실행기 확인 창에서 쩜통 위치를 확인해 주세요.";',
      'const registrationHint = "테스트 ZIP의 쩜통 연결 파일을 열어 이 테스트본에 연결해 주세요.";'],
    ['const confirmationHint = "브라우저에서 실행기 열기를 허용한 뒤 표시된 쩜통과 동작을 확인해 주세요. 창이 열리지 않으면 쩜통 설치 안내에서 등록 파일을 확인해 주세요.";',
      'const confirmationHint = "테스트 ZIP의 쩜통 연결 파일이 연 웹콘솔에서 연결을 확인해 주세요.";'],
    ['const help = !stopTarget && target.coldStart ? "마지막으로 연결한 쩜통의 준비 모드를 열어요." :\n                target.storageReady ?',
      'const help = target.storageReady ?'],
    ['const href = launcherHref(action, target);\n        const disabled = releasing',
      'if (!globalThis.HAEMA_STORAGE_DOWNLOADS?.launcherHandles?.[action.handle]) {\n'
      + '            return { href: "", disabled: true, lamp: "off", help: "이 테스트본은 ZIP의 쩜통 연결 파일로 실행해 주세요." };\n'
      + '        }\n        const href = launcherHref(action, target);\n        const disabled = releasing'],
    ['<span class="form-label">설치한 실행기를 준비 모드로 열기</span>',
      '<span class="form-label">테스트 ZIP의 쩜통 연결 파일로 실행</span>'],
  ];
  for (const [before, after] of edits) source = replaceExpected(source, before, after, name);
  const runInstructions = 'instructions.textContent = "압축을 푼 폴더에서 " + entry + "를 열고 " +\n'
    + '                    (updatingInstall ? "기존 쩜통 폴더" : "사용할 쩜통 폴더") + "를 선택하세요. " +\n'
    + '                    (asset.readyMessage ? terminal + "에 ‘" + asset.readyMessage + "’가 뜨면 창을 열어 둔 채 연결하세요." : "실행기가 연 Chrome 탭에서 연결하세요.");';
  source = replaceExpected(source, runInstructions,
    'instructions.textContent = "압축을 푼 폴더에서 " + entry + "를 여세요. 이 설치본의 테스트 쩜통을 컴퓨터에 저장하고 테스트 웹콘솔을 엽니다.";', name);
  const unpackInstructions = 'instructions.textContent = updatingInstall && windows\n'
    + '                    ? "기존 폴더에서 🛑모두 정지🛑.cmd(구판은 Stop.cmd)를 실행한 뒤 새 ZIP을 별도 폴더에 풀어 주세요."\n'
    + '                    : "내려받은 ZIP 파일의 압축을 원하는 폴더에 모두 풀어 주세요.";';
  source = replaceExpected(source, unpackInstructions,
    'instructions.textContent = "내려받은 테스트 ZIP 파일의 압축을 새 폴더에 모두 풀어 주세요.";', name);
  const filesGuide = source.match(/    function renderLauncherFiles\(\) \{[\s\S]*?\n    \}/)?.[0];
  if (!filesGuide) throw new Error('Test installer guide changed');
  return replaceExpected(source, filesGuide, `    function renderLauncherFiles() {
        return '<details id="storageLauncherFiles" hidden><summary>테스트 실행 파일 안내</summary>' +
            '<dl data-launcher-platform="windows" hidden><dt>🪣쩜통🪣_연결🖇️.cmd</dt>' +
            '<dd>이 설치본의 테스트 쩜통과 웹콘솔을 엽니다.</dd></dl>' +
            '<dl data-launcher-platform="macos" hidden><dt>🪣쩜통🪣_연결🖇️.command</dt>' +
            '<dd>이 설치본의 테스트 쩜통과 웹콘솔을 엽니다.</dd></dl></details>';
    }`, name);
}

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

export async function buildThunderPage(siteDirectory = '_site', options = {}) {
  const root = resolve(siteDirectory);
  const sourceFiles = await snapshot(root);
  const approved = await approvedSiteFiles();
  if (JSON.stringify(sourceFiles) !== JSON.stringify(approved)) {
    throw new Error('Site snapshot differs from the public allowlist; no test files were written');
  }
  const catalog = options.installers ?? JSON.parse(await readFile(join(repositoryRoot, 'scripts/thunder-installers.json'), 'utf8'));
  const downloads = validateTestInstallers(catalog);
  const transformed = new Map();
  for (const name of sourceFiles) {
    if (/^web-console\/[^/]+\.(?:js|mjs)$/.test(name)) {
      const source = await readFile(join(root, name), 'utf8');
      const filename = name.slice('web-console/'.length);
      transformed.set(name, transformInstallerConsole(filename,
        transformLanConsole(filename, transformStorageLiterals(filename, source)), downloads));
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
