// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-16
// @editedBy SherrySherry 2026-12-14
// @editedBy SherrySherry 2026-12-03
// @editedBy YAONG1230 2026-12-03
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-23: load current launcher and chat controls
// @editedBy SherrySherry 2026-11-22
import { connection } from './haema-local-connection.mjs?v=20270102-thunder-maintenance-17941deb';
import { createConnectionPanel } from './haema-connection-panel.mjs?v=20270102-thunder-memory';
globalThis.HAEMA_CONNECTION_PANEL = createConnectionPanel(connection);
import { detectDownloadPlatform, loadDownloads, launcherHandles } from './storage-downloads.mjs?v=20270102-thunder-maintenance-17941deb';
const maintenanceDownloads = {
    "windows": {
        "fileName": "haema-ai-update-thunder-windows-x64-thunder-20270102-17941deb.zip",
        "url": "https://drive.google.com/uc?export=download&id=1YJcQ9mIl8-g8Hkwlz4s8zGdhEWQtqaM8",
        "version": "thunder-20270102-17941deb"
    },
    "macos": {
        "fileName": "haema-ai-update-thunder-macos-thunder-20270102-17941deb.zip",
        "url": "https://drive.google.com/uc?export=download&id=1mWkxVu2TnT-z2niUypRsnqqw1ZQaujpi",
        "version": "thunder-20270102-17941deb"
    }
};
globalThis.HAEMA_STORAGE_DOWNLOADS = Object.freeze({ edition: 'thunder',
    getUpdateHelper(platform) {
        if (platform === 'windows' || platform === 'macos') return { ...maintenanceDownloads[platform] };
    },
    detectPlatform: detectDownloadPlatform, load: loadDownloads, launcherHandles, windowsLauncherHandles: launcherHandles });
const connectionStarted = connection.start();
// Refresh the open installation guide when setup finishes in another console tab.
const consoleRoot = new URL('../', import.meta.url);
globalThis.addEventListener('storage', event => {
    if (!event.isTrusted || event.oldValue !== null || !event.newValue || !event.key?.startsWith('haema.windows-launcher.v1.')) return;
    const state = connection.status();
    if (state.connection !== 'setup-required' || state.remembered || state.firstFailure || state.rememberNoticeCode ||
        !document.querySelector('#storageModalOverlay.active #storageDownloadSetup')) return;
    try {
        const sender = new URL(event.url);
        if (sender.origin !== consoleRoot.origin || (sender.pathname !== consoleRoot.pathname && sender.pathname !== consoleRoot.pathname + 'index.html')) return;
        if (event.storageArea !== localStorage || !localStorage.getItem('haema_storage_onboarding')) return;
    } catch { return; }
    void connection.start();
});
const setupMessage = '① 쩜통 연결에서 이 컴퓨터에 맞는 설치 파일을 내려받고 연결 안내를 따라 주세요.';
const resettable = new Set(['REMEMBERED_CONNECTION_REJECTED', 'REMEMBERED_CONNECTION_IDENTITY_MISMATCH',
    'REMEMBERED_CONNECTION_GRANT_EXPIRED', 'REMEMBERED_CONNECTION_KEY_INVALID', 'REMEMBERED_CONNECTION_INVALID']);
async function showConnectionNotice(state) {
    const code = state.firstFailure?.code || state.rememberNoticeCode;
    if (resettable.has(code)) return globalThis.HAEMA_STORAGE_MODAL.open();
    await globalThis.HAEMA_DIALOG.alert(connection.describeFailure() || setupMessage,
        { title: '이 컴퓨터와 연결하기', tone: 'warning' });
}
globalThis.HAEMA_RECONNECT_LOCAL = () => {
    // Begin the connection in the confirming click, before awaiting another task.
    const pending = connection.status().connection === 'connected' ? connection.recheck() : connection.connect();
    void pending.then(async state => {
        if (state.connection === 'connected') return;
        await showConnectionNotice(state);
    });
    return pending;
};
import { conversationSession } from "./haema-conversation-session.js?v=20270102-thunder-memory";
globalThis.HAEMA_CONVERSATION_SESSION = conversationSession;
const scripts = ["web-console/haema-dialog.js?v=2", "web-console/configStore.js?v=12", "web-console/haema-api-key-modal.js?v=20270102-thunder-api-form", "web-console/haema-incremental-client.js?v=20270102-thunder-memory", "web-console/haema-incremental-controller.js?v=20270102-thunder-memory", "web-console/haema-token-usage.js?v=6", "web-console/haema-token-meter.js?v=5", "web-console/haema-introduction.js?v=20261119-intro-memory", "web-console/haema-introduction-modal.js?v=20270102-thunder-maintenance-17941deb", "web-console/haema-test-host.js?v=20270102-thunder-maintenance-17941deb", "web-console/haema-seon.js?v=20270102-thunder-memory", "web-console/haema-source-history.js?v=20261130-schema-headings", "web-console/haema-console.js?v=20270102-thunder-maintenance-17941deb", "web-console/haema-storage-db.js?v=20261202", "web-console/haema-storage-modal.js?v=20270102-thunder-maintenance-17941deb"];
for (const source of scripts) {
    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = source; script.onload = resolve;
        script.onerror = () => reject(new Error('Console asset could not be loaded'));
        document.body.append(script);
    });
}
const app = document.getElementById('app');
if (!app.hasChildNodes()) {
    app.innerHTML = '<div class="storage-signal storage-startup" data-tone="checking">' +
        '<span class="storage-signal-icon" aria-hidden="true"></span>' +
        '<div class="storage-signal-copy" role="status"><strong>쩜통 연결 확인 중</strong><span></span></div></div>';
}
const startupHint = app.querySelector('.storage-startup .storage-signal-copy span');
const slowStartup = setTimeout(() => {
    if (startupHint?.isConnected) startupHint.textContent = '응답이 늦어지고 있어요. 실행 창과 브라우저의 권한 요청을 확인해 주세요.';
}, 12000);
let connectionState = await connectionStarted.finally(() => clearTimeout(slowStartup));
if (connectionState.connection === 'awaiting-permission') {
    let connecting;
    const confirmed = await globalThis.HAEMA_DIALOG.confirm(
        '이 컴퓨터에서 실행 중인 해마.ai와 연결해요. 브라우저가 로컬 네트워크 접근을 물으면 허용해 주세요. 처음 연결을 기억하면 다음부터 이 웹주소로 바로 열 수 있어요. 기억은 실행기가 연결한 테스트용 쩜통에 저장돼요.',
        { title: '내 컴퓨터와 연결할까요?', confirmText: '연결', cancelText: '나중에',
            onConfirm() { connecting = connection.connect(); } }
    );
    if (confirmed && connecting) {
        if (startupHint) startupHint.textContent = '브라우저가 로컬 네트워크 접근을 물으면 허용해 주세요.';
        connectionState = await connecting;
    }
}
await globalThis.HAEMA_CONSOLE.mount();
const updateRequested = new URLSearchParams(location.search).get('update') === '1' &&
    !connection.status().connectionOnly && !location.hash;
const resumed = !connection.status().connectionOnly && (updateRequested || globalThis.HAEMA_STORAGE_MODAL.resumeOnboarding());
if (updateRequested) globalThis.HAEMA_STORAGE_MODAL.open();
const restoreIssue = resettable.has(connectionState.firstFailure?.code) || resettable.has(connectionState.rememberNoticeCode);
if (!connection.status().connectionOnly && !resumed && !restoreIssue && (connectionState.firstFailure || connectionState.connection === 'permission-denied' ||
    (connectionState.connection === 'setup-required' && connectionState.rememberNoticeCode))) {
    await showConnectionNotice(connectionState);
}
