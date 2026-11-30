// @editedBy SherrySherry 2026-11-30
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-23
// @editedBy SherrySherry 2026-11-22
const repository = 'SherrySherry-1230/HaemaAI_SherrySherry';
const tag = 'console-installers';
const releaseApi = 'https://api.github.com/repos/' + repository + '/releases/tags/' + tag;
const downloadBase = 'https://github.com/' + repository + '/releases/download/' + tag + '/';
const installers = Object.freeze({
    windows: Object.freeze({
        fileName: 'haema-ai-windows-20261130-connect-ko.zip',
        registrationFile: '🪣쩜통🪣_연결🖇️.cmd',
        readyMessage: '해마.ai가 준비됐어요.',
    }),
    macos: Object.freeze({
        fileName: 'haema-ai-macos-20261130-setup.zip',
        registrationFile: '쩜통_연결.command',
        readyMessage: '해마.ai가 준비됐어요.',
    }),
});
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
        const { fileName } = installer;
        const matches = release.assets.filter(asset => asset?.name === fileName);
        if (matches.length !== 1) continue;
        const [asset] = matches;
        const url = downloadBase + fileName;
        if (asset.state === 'uploaded' && Number.isSafeInteger(asset.size) && asset.size > 0 &&
            asset.browser_download_url === url) downloads[platform] = { ...installer, url };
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
    } catch { /* Published installers also have stable download URLs. */ }
    // GitHub limits anonymous metadata requests independently of release downloads.
    const downloads = {};
    for (const [platform, installer] of Object.entries(installers)) {
        downloads[platform] = { ...installer, url: downloadBase + installer.fileName };
    }
    return { state: 'unavailable', downloads };
}
