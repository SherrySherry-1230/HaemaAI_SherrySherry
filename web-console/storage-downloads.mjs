// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-16
// @editedBy SherrySherry 2026-12-02
// @editedBy SherrySherry 2026-11-30
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-23
// @editedBy SherrySherry 2026-11-22
const repository = 'SherrySherry-1230/HaemaAI_SherrySherry';
const tag = 'console-installers';
const releaseApi = 'https://api.github.com/repos/' + repository + '/releases/tags/' + tag;
const downloadBase = 'https://github.com/' + repository + '/releases/download/' + tag + '/';

// Published assets are pinned by name and SHA-256.
const installers = Object.freeze({
    windows: {
        fileName: 'haema-ai-windows-x64-20261227-1138.zip',
        sha256: '959a38763aded246b04f7ed181b811aad95d762cb62578726bb02bdd8c6661b0',
        registrationFile: '🪣쩜통🪣_연결🖇️.cmd',
        readyMessage: '해마.ai 연결 준비가 끝났어요.',
    },
    macos: {
        fileName: 'haema-ai-macos-20261227-1138.zip',
        sha256: '637dfe15868b1208e733f672d09d687ab0aeeeda9d2784cfb151053f1dfa4aef',
        registrationFile: '🪣쩜통🪣_연결🖇️.command',
        readyMessage: '해마.ai 연결 준비가 끝났어요.',
    },
});

// The console uses complete, access-controlled builds. Public release checks stay independent.
export function loadConsoleInstallers() {
    return {
        state: 'available',
        downloads: {
            windows: {
                fileName: 'haema-ai-windows-x64-20270102-a3745785.zip',
                sha256: '0afbcd1d4d0d64dd1ae8311220f4e312c677967d590fa1458600784c40f75404',
                url: 'https://drive.google.com/uc?export=download&id=16w4xe3OsydPUjV51_ci6dhA5JenfS_wq',
                restricted: true,
                registrationFile: installers.windows.registrationFile,
                readyMessage: installers.windows.readyMessage,
            },
            macos: {
                fileName: 'haema-ai-macos-20270102-a3745785.zip',
                sha256: 'be30c80e325c51e5a28de239a4feceffb76608819ac9c7f6b7bfad3dd11c6e74',
                url: 'https://drive.google.com/uc?export=download&id=14YkPcOMH8KbCEYNoSNx4TVXUlTceWONO',
                restricted: true,
                registrationFile: installers.macos.registrationFile,
                readyMessage: installers.macos.readyMessage,
            },
        },
    };
}

// Unpaired setup uses these handles. Paired controls also pin the active store and launcher.
export const launcherHandles = Object.freeze({
    aiStart: 'haema-ai://ai-start',
    start: 'haema-ai://start',
    stop: 'haema-ai://stop',
});
// Keep the existing export for Windows console integrations.
export const windowsLauncherHandles = launcherHandles;

export function detectDownloadPlatform(navigator = globalThis.navigator) {
    const platform = navigator?.userAgentData?.platform || navigator?.platform || navigator?.userAgent || '';
    if (/Windows|Win32|Win64|WinCE/i.test(platform)) return 'windows';
    if (/mac/i.test(platform) && !(navigator?.maxTouchPoints > 1 && platform === 'MacIntel')) return 'macos';
    return '';
}

export function parseInstallerRelease(release) {
    const downloads = {};
    if (!release || release.tag_name !== tag || release.draft !== false || release.prerelease !== false ||
        !Array.isArray(release.assets)) return { state: 'unavailable', downloads };

    for (const [platform, installer] of Object.entries(installers)) {
        const matches = release.assets.filter(asset => asset?.name === installer.fileName);
        if (matches.length !== 1) continue;
        const asset = matches[0];
        const url = downloadBase + installer.fileName;
        if (asset.state === 'uploaded' && Number.isSafeInteger(asset.size) && asset.size > 0 &&
            asset.digest === 'sha256:' + installer.sha256 && asset.browser_download_url === url) {
            downloads[platform] = { ...installer, url };
        }
    }
    return { state: Object.keys(downloads).length ? 'available' : 'unpublished', downloads };
}

export async function loadDownloads(fetcher = globalThis.fetch) {
    try {
        const response = await fetcher(releaseApi, {
            credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
            headers: { Accept: 'application/vnd.github+json' },
            signal: AbortSignal.timeout(8000),
        });
        if (response.status === 404) return { state: 'unpublished', downloads: {} };
        if (response.ok) return parseInstallerRelease(await response.json());
    } catch {
        // An unreachable catalog cannot confirm any downloads.
    }
    return { state: 'unavailable', downloads: {} };
}
