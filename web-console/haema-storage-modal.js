// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy YAONG1230 2026-12-27
// @editedBy YAONG1230 2026-12-23
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-16
// @editedBy SherrySherry 2026-12-03
// @editedBy YAONG1230 2026-12-03
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-24
// @editedBy YAONG1230 2026-11-23: guide installation and confirm the current storage before API setup
// @editedBy SherrySherry 2026-11-22
// @editedBy SherrySherry 2026-09-24
// @editedBy YAONG1230 2026-10-18
// @editedBy YAONG1230 2026-10-28: 저장소 모달 키보드와 초점 복원
// @editedBy SherrySherry 2026-11-17
// ============================================================
// haema-storage-modal.js
// 로컬 저장소(쩜통) 연결/생성 모달
// ============================================================

window.HAEMA_STORAGE_MODAL = (function () {
    let consoleRef = null;
    let storageRequestGeneration = 0;
    let pendingInit = null;
    const reloadKey = "haema_storage_reload_required";
    let reloadRequired = false;
    try { reloadRequired = sessionStorage.getItem(reloadKey) === "1"; } catch { /* This tab still tracks it in memory. */ }
    function storedReloadRequired(suffix) {
        try { return !!suffix && localStorage.getItem(reloadKey + suffix) === "1"; } catch { return false; }
    }
    function requireReload(required, suffix = "") {
        reloadRequired = required;
        try {
            if (required) sessionStorage.setItem(reloadKey, "1");
            else sessionStorage.removeItem(reloadKey);
        } catch { /* Storage can be unavailable in private browsing. */ }
        if (suffix) {
            try {
                if (required) localStorage.setItem(reloadKey + suffix, "1");
                else localStorage.removeItem(reloadKey + suffix);
            } catch { /* The tab-local barrier still applies. */ }
        }
    }
    // The browser handshake and storage.status are independent. The page outlives the dialog.
    let folderPhase = "idle";
    let resetPhase = "";
    let webCheck = false;
    let checkResult = "";
    let busyPhase = "";
    let slowTimer;
    let slow = false;

    function connectionFeedback() {
        const bridge = globalThis.HAEMA_LOCAL_CONNECTION;
        const state = bridge?.status?.() || {};
        const phase = state.connection;
        const notice = (tone, title, detail, action = "연결 안내") => ({ tone, title, detail, action });
        const waiting = (title, detail) => notice("checking", title, detail, "진행 상황");
        if (resetPhase === "clearing") return waiting("연결 기억 재설정 중", "이 브라우저의 연결 정보를 정리하고 있어요.");
        if (state.recovering || phase === "reconnecting") return waiting("쩜통 다시 연결 중", "실행기와 연결을 복원하고 있어요.");
        if (phase === "connected") {
            if (pendingInit || folderPhase === "checking") return waiting("저장 폴더 확인 중", "실행기에 연결했어요. 선택한 쩜통을 확인하고 있어요.");
            if (reloadRequired) return notice("waiting", "쩜통 불러오기 대기", "이어서 사용할 쩜통을 다시 불러와 주세요.", "쩜통 확인");
            if (consoleRef?.isStorageReady?.()) {
                if (!consoleRef.storageIdentity?.bucketPath) return notice("waiting", "쩜통 경로 미확인",
                    "이 실행기는 장기기억저장소만 알려줘요. 기존 설치 폴더에서 실행기를 업데이트해 주세요.", "연결 정보");
                const next = !consoleRef.apiStatusUnconfirmed && !consoleRef.apiConfigured ? "② API 연결에서 대화할 모델을 설정해 주세요." :
                    state.runtimeMode === "setup-only" && consoleRef.apiConfigured && globalThis.HAEMA_STORAGE_DOWNLOADS?.launcherHandles?.aiStart ? "상단의 ‘🤖AI🤖시작하기▶️’를 누르면 대화를 시작해요." : "";
                return notice("ready", "쩜통 연결 완료", consoleRef.storageIdentity.pathChanged ? "이 브라우저에서 직전에 사용한 저장소와 경로가 달라요." :
                    state.rememberNoticeCode ? "현재 연결은 사용할 수 있어요. 다음에 다시 연결해야 할 수 있어요." : next, "연결 정보");
            }
            if (folderPhase === "unavailable") return notice("error", "저장 폴더 확인 실패", "실행기에 연결했지만 쩜통을 읽지 못했어요. 저장 폴더 연결을 다시 확인해 주세요.", "폴더 확인");
            if (folderPhase === "select") return notice("waiting", "저장 폴더 선택 필요", "저장할 폴더를 선택한 뒤 ‘생성 + 연결’을 눌러 주세요.", "폴더 선택");
            return waiting("저장 폴더 확인 중", "웹콘솔과 실행기가 연결됐어요.");
        }
        if (phase === "connecting" || webCheck) return waiting("웹콘솔 연결 중", "실행 창을 열어 두고 브라우저가 권한을 물으면 허용해 주세요.");
        if (bridge?.canResetRememberedConnection?.()) {
            return notice("error", "이전 연결 복원 실패", "연결 기억을 재설정한 뒤 기존 폴더의 쩜통 연결 파일을 다시 열어 주세요. 저장한 쩜은 그대로 남아요.", "해결 방법");
        }
        if (phase === "permission-denied") return notice("error", "로컬 네트워크 접근 차단됨", "주소창 왼쪽 사이트 설정에서 로컬 네트워크 접근을 허용하고 다시 확인해 주세요.", "권한 안내");
        if (phase === "awaiting-permission") return notice("waiting", "브라우저 허용 대기", "‘웹 연결 허용’을 누른 뒤 브라우저에서 로컬 네트워크 접근을 허용해 주세요.", "권한 안내");
        if (resetPhase === "failed" || state.rememberNoticeCode === "REMEMBERED_CONNECTION_STORE_UNAVAILABLE") {
            return notice("error", "브라우저 연결 정보 확인 실패", "이 사이트의 데이터 저장을 허용한 뒤 쩜통 연결 파일을 다시 열어 주세요.", "해결 방법");
        }
        if (state.firstFailure || state.rememberNoticeCode) {
            return notice("error", "웹콘솔 연결 실패", bridge?.describeFailure?.() || "실행 창이 열려 있는지 확인한 뒤 다시 연결해 주세요.", "해결 방법");
        }
        const file = { windows: "🪣쩜통🪣_연결🖇️.cmd", macos: "🪣쩜통🪣_연결🖇️.command" }[globalThis.HAEMA_STORAGE_DOWNLOADS?.detectPlatform?.()] || "쩜통 연결 파일";
        if (resetPhase === "reopen") return notice("waiting", "실행기에서 다시 연결해 주세요", "기존 폴더의 " + file + " 파일을 열고 자동으로 열린 탭에서 계속해 주세요.");
        if (checkResult === "failed") return notice("error", "연결 확인 실패", "실행 창을 열어 둔 상태에서 연결을 다시 확인해 주세요.", "해결 방법");
        if (checkResult === "no-link") return notice("error", "이 탭에 연결 정보가 없어요", "실행기가 연 탭에서 계속해 주세요. 새 탭이 없다면 기존 폴더의 " + file + " 파일을 다시 열어 주세요.", "연결 방법");
        if (installStep === "verify" || state.remembered) return notice("waiting", "실행기 연결 대기", "실행기가 연 탭에서 계속해 주세요. 새 탭이 없다면 같은 폴더의 " + file + " 파일을 다시 열어 주세요.");
        return notice("idle", "쩜통 연결 전", "① 쩜통 연결에서 설치하거나 기존 쩜통을 연결해 주세요.", "쩜통 연결");
    }

    function renderConnectionFeedback(inChat = false) {
        return '<div class="storage-signal" id="' + (inChat ? "storageSignalBar" : "storageSignalNotice") + '" tabindex="-1" hidden>' +
            '<span class="storage-signal-icon" aria-hidden="true"></span>' +
            '<div class="storage-signal-copy" role="status" aria-atomic="true"><strong></strong><span></span></div>' +
            (inChat ? '<button type="button" id="storageSignalAction" aria-haspopup="dialog"></button>' : "") + '</div>';
    }

    function refreshFeedback() {
        if (globalThis.HAEMA_LOCAL_CONNECTION?.status?.().connection === "connected") {
            resetPhase = "";
            checkResult = "";
        }
        const view = connectionFeedback();
        const pending = view.tone === "checking" ? view.title : "";
        if (busyPhase !== pending) {
            clearTimeout(slowTimer);
            busyPhase = pending;
            slow = false;
            if (pending) slowTimer = setTimeout(() => {
                slow = true;
                refreshFeedback();
            }, 12000);
        }
        const overlay = document.getElementById("storageModalOverlay");
        const modal = isOpen(overlay);
        const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
        for (const id of ["storageSignalBar", "storageSignalNotice"]) {
            const box = document.getElementById(id);
            if (!box) continue;
            const inChat = id === "storageSignalBar";
            box.hidden = !inChat && (view.tone === "idle" || (overlay?.querySelector("#storageDownloadSetup") && installStep !== "verify"));
            if (box.hidden) continue;
            box.dataset.tone = view.tone;
            const copy = box.querySelector(".storage-signal-copy");
            copy.setAttribute("aria-live", inChat && modal ? "off" : "polite");
            setText(copy.querySelector("strong"), view.title);
            setText(copy.querySelector("span"), slow ? "응답이 늦어지고 있어요. 실행 창과 브라우저의 권한 요청을 확인해 주세요." : view.detail);
            if (inChat) setText(box.querySelector("button"), view.tone === "ready" && currentLauncher(maintenance) &&
                maintenance.phase === "available" ? "실행기 업데이트" : view.action);
        }
        if (modal) {
            modalFocus.get(overlay)?.syncCreate?.();
            const next = overlay.querySelector("#storageNextApi");
            if (next) next.disabled = view.tone !== "ready";
        }
        return view;
    }

    const modalFocus = new WeakMap();
    const safeMessages = new WeakMap();
    const missingConnections = new WeakSet();

    function connectionFailure(error) {
        if (missingConnections.has(error)) return "쩜통 버튼에서 이 컴퓨터에 맞는 설치·연결 안내를 확인해 주세요. 입력한 경로는 그대로 남아 있어요.";
        try {
            const message = globalThis.HAEMA_LOCAL_CONNECTION?.describeFailure?.(error);
            return typeof message === "string" && message ? message : null;
        } catch { return null; }
    }
    function safeError(message, status) {
        const http = Number.isInteger(status) && status >= 100 && status <= 599 ? ` (HTTP ${status})` : "";
        const error = new Error("STORAGE_OPERATION_FAILED");
        safeMessages.set(error, message + http);
        return error;
    }
    function safeFailure(error, fallback) { return connectionFailure(error) || safeMessages.get(error) || fallback; }
    function showFailure(error, fallback) {
        const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
        const openDownload = connectionFailure(error) && (missingConnections.has(error)
            || state?.connection === 'setup-required' && !state.remembered);
        const reconnect = openDownload ? openModal : connectionFailure(error) && globalThis.HAEMA_RECONNECT_LOCAL;
        return HAEMA_DIALOG.alert(safeFailure(error, fallback), { tone: 'error',
            ...(typeof reconnect === 'function' ? { confirmText: openDownload ? '쩜통 다운로드' : '다시 연결', onConfirm: reconnect } : {}) });
    }

    async function requestLocal(operation, input = {}) {
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        if (!connection || typeof connection.request !== "function") {
            const error = new Error("CONNECTION_REQUIRED");
            missingConnections.add(error);
            throw error;
        }
        return connection.request(operation, input);
    }

    function isOpen(overlay) {
        return !!overlay && overlay.isConnected && overlay.classList.contains("active");
    }

    function availableControl(element) {
        return element && element !== document.body && !element.disabled && element.isConnected && element.getClientRects().length &&
            getComputedStyle(element).visibility !== "hidden";
    }

    function focusReference(element) {
        return { element, id: element?.id || "" };
    }

    function focusInside(overlay) {
        if (!isOpen(overlay) || document.querySelector("dialog[open]")) return;
        const options = overlay.querySelector("#storageManageOptions");
        const preferred = [...overlay.querySelectorAll("#storageNextApi, #storageRetryStatus, #storageResetConnection, #storageInstallNext, #storageCheckConnection, #storageDownloadPlatform, #storagePathInput:not(:disabled), #storageDirectInputBtn, #existingStorageConnectBtn")]
            .find(availableControl) || (options && !options.open ? overlay.querySelector("#storageManageSummary") : null);
        const target = availableControl(preferred) ? preferred : overlay.querySelector("button:not(:disabled)");
        if (availableControl(target)) target.focus({ preventScroll: true });
    }

    function restoreFocus(reference, fallbackOverlay) {
        if (document.querySelector("dialog[open]")) return;
        const target = availableControl(reference?.element) ? reference.element :
            reference?.id ? document.getElementById(reference.id) : null;
        if (availableControl(target) && (!fallbackOverlay || fallbackOverlay.contains(target))) {
            target.focus({ preventScroll: true });
        } else if (isOpen(fallbackOverlay)) {
            focusInside(fallbackOverlay);
        } else {
            const storageButton = document.getElementById("storageBtn");
            if (availableControl(storageButton)) storageButton.focus({ preventScroll: true });
        }
    }

    function bindModalKeyboard(overlay, close) {
        overlay.addEventListener("keydown", function(event) {
            const top = [...document.querySelectorAll(".modal-overlay.active")].at(-1);
            if (!isOpen(overlay) || top !== overlay || event.defaultPrevented || event.isComposing ||
                event.keyCode === 229 || document.querySelector("dialog[open]")) return;
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close();
                return;
            }
            if (event.key !== "Tab") return;
            const controls = [...overlay.querySelectorAll("button, input, select, textarea, summary, a[href], [tabindex]")]
                .filter(element => element.tabIndex >= 0 && availableControl(element));
            const first = controls[0], last = controls.at(-1);
            if (!first) return;
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
    }

    // 실제 저장소 연결 상태 표시용
    const STORAGE_PATH_KEY = "haema_storage_root";

    function setConsole(consoleObj) {
        storageRequestGeneration += 1;
        consoleRef = consoleObj;
        folderPhase = "idle";
    }

    function getStoredPath() {
        try { return localStorage.getItem(STORAGE_PATH_KEY) || ""; } catch { return ""; }
    }

    function clearStoredPath() {
        localStorage.removeItem(STORAGE_PATH_KEY);
    }

    function absoluteFolder(value) {
        if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value) ||
            !/^(?:[a-z]:[\\/]|\\\\[^\\]+\\[^\\]+\\|\/)[^\\/]/i.test(value)) return false;
        return !value.split(/[\\/]/).some(part => part === "." || part === "..");
    }

    function checkedFolders(status) {
        if (!absoluteFolder(status.storageRoot)) return false;
        // An older launcher can provide a usable list without confirming the exact bucket.
        if (status.bucketPath === undefined) return true;
        const separator = status.storageRoot.startsWith("/") ? "/" : "\\";
        const parent = status.storageRoot.replace(/[\\/]$/, "") + separator;
        return absoluteFolder(status.bucketPath) && status.bucketPath.startsWith(parent) &&
            /^[^\\/]+$/.test(status.bucketPath.slice(parent.length)) &&
            Number.isSafeInteger(status.jjumCount) && status.jjumCount >= 0 &&
            (!status.jjums || status.jjumCount === status.jjums.length);
    }

    // 서버가 확인한 저장소 상태만 연결 상태로 사용한다.
    async function applyStorageStatus(status, refreshSettings = false) {
        const connected = status.connected === true;
        if (connected && !checkedFolders(status)) throw safeError("쩜통의 전체 경로를 확인하지 못했어요.");
        folderPhase = connected ? "ready" : "select";
        const previousPath = getStoredPath();
        let readSettings = false;
        try {
            if (connected) {
                localStorage.setItem(STORAGE_PATH_KEY, status.storageRoot);
                localStorage.setItem("haema_storage_path", status.storageRoot);
                localStorage.setItem("haema_storage_mode", "direct_input");
            } else {
                clearStoredPath();
                localStorage.removeItem("haema_storage_path");
            }
        } catch { /* A browser preference failure does not change the authenticated runtime state. */ }
        if (consoleRef) {
            const sameStore = consoleRef.storageIdentity?.storageId === status.storageId && consoleRef.storageIdentity?.storageRoot === status.storageRoot;
            const wasReady = consoleRef.storageConnected && !consoleRef.storageStatusUnconfirmed;
            consoleRef.storageStatusUnconfirmed = false;
            consoleRef.storageConnected = connected;
            const hasIdentity = connected && typeof status.storageRoot === "string" && status.storageRoot.length > 0 &&
                typeof status.storageId === "string" && status.storageId.length > 0 &&
                status.storageId.length <= 512 && status.storageId.trim() === status.storageId;
            consoleRef.storageIdentity = hasIdentity
                ? { storageRoot: status.storageRoot, storageId: status.storageId, launcherId: status.launcherId,
                    bucketPath: status.bucketPath, pathChanged: sameStore ? consoleRef.storageIdentity.pathChanged :
                        !!previousPath && previousPath.normalize("NFC") !== status.storageRoot.normalize("NFC") }
                : null;
            rememberLauncherTarget(consoleRef.storageIdentity);
            const suffix = targetSuffix(consoleRef.storageIdentity);
            if (stopTarget && suffix && suffix !== stopTarget) setStopTarget("");
            if (!sameStore || !wasReady || !hasIdentity) {
                // A provider or a late status response from another store cannot unlock this one.
                if (typeof HAEMA_API_KEY_MODAL !== "undefined") {
                    HAEMA_API_KEY_MODAL.invalidateAiConnection();
                    if (!sameStore && hasIdentity) HAEMA_API_KEY_MODAL.resetConnectionForm?.();
                }
                consoleRef.apiProfileStore = null;
                consoleRef.apiStatusRequest = (consoleRef.apiStatusRequest || 0) + 1;
                consoleRef.confirmedApiProfile = null;
                consoleRef.apiConfigured = false;
                consoleRef.apiModelCatalogue = false;
                consoleRef.apiStatusUnconfirmed = true;
                consoleRef.introductionAvailable = false;
                consoleRef.apiKeyName = "";
            }
            readSettings = hasIdentity && (refreshSettings || !sameStore || !wasReady);
            if (hasIdentity) consoleRef.restoreHostPreference?.(previousPath);
            if (!sameStore) consoleRef.selectedJJumId = null;
            if (hasIdentity && Array.isArray(status.jjums)) {
                consoleRef.updateJJumList(status.jjums);
                // The connection snapshot contains rows, but only memory.list reports an upgrade offer.
                if (status.jjums.some(row => row?.schemaVersion === 4 || row?.needsAssessment === true)) {
                    void consoleRef.loadLocalServerData({ background: true }).catch(() => {});
                }
            } else {
                if (!hasIdentity || !sameStore) consoleRef.updateJJumList(null);
                if (hasIdentity) {
                    // A connected store can omit the list. Its separate read reports its own status.
                    void consoleRef.loadLocalServerData().catch(() => {});
                }
            }
        }
        const overlay = document.getElementById("storageModalOverlay");
        if (globalThis.HAEMA_STORAGE_DOWNLOADS) syncMaintenance(status);
        if (isOpen(overlay)) modalFocus.get(overlay)?.showStatus?.(status);
        refreshFeedback();
        if (readSettings) await consoleRef.refreshApiStatus?.();
    }

    async function autoConnectStorage({ refreshSettings = false, userInitiated = false } = {}) {
        // 연결 도중의 이전 상태를 읽어 실제 연결 완료 응답을 덮지 않는다.
        while (pendingInit) {
            try { await pendingInit; } catch { /* 연결 오류는 해당 모달에서 안내한다. */ }
        }
        function promptReload() {
            folderPhase = "idle";
            refreshFeedback();
            const status = { connected: false, state: "reload-required" };
            const overlay = document.getElementById("storageModalOverlay");
            if (isOpen(overlay)) modalFocus.get(overlay)?.showStatus?.(status);
            return status;
        }
        if (reloadRequired && !userInitiated) return promptReload();
        const generation = ++storageRequestGeneration;
        folderPhase = "checking";
        refreshFeedback();
        try {
            const response = await requestLocal("storage.status");
            if (!response.ok) throw safeError("저장소 상태를 확인할 수 없습니다.", response.status);
            const status = await response.json();
            if (generation !== storageRequestGeneration) return { stale: true };
            if (!status || typeof status.connected !== "boolean" ||
                (status.connected && (typeof status.storageRoot !== "string" || !status.storageRoot.trim() ||
                    typeof status.storageId !== "string" || !status.storageId || status.storageId.trim() !== status.storageId || status.storageId.length > 512 ||
                    (status.jjums !== undefined && !Array.isArray(status.jjums))))) {
                throw safeError("저장소 상태를 확인할 수 없습니다.", response.status);
            }
            const suffix = targetSuffix(status);
            if (!userInitiated && status.connected && storedReloadRequired(suffix)) {
                requireReload(true);
                if (consoleRef) {
                    consoleRef.storageConnected = false;
                    consoleRef.storageStatusUnconfirmed = true;
                    consoleRef.render?.();
                }
                return promptReload();
            }
            if (userInitiated && status.connected) requireReload(false, suffix);
            await applyStorageStatus(status, refreshSettings);
            return generation === storageRequestGeneration ? status : { stale: true };
        } catch {
            if (generation !== storageRequestGeneration) return { stale: true };
            folderPhase = "unavailable";
            // A failed check must not clear saved paths or the visible memory list.
            if (consoleRef) {
                consoleRef.storageConnected = false;
                consoleRef.storageStatusUnconfirmed = true;
                // Retain the last confirmed identity for this tab's read-only history.
                consoleRef.render?.();
            }
            refreshFeedback();
            const unavailable = { connected: false, state: "unavailable" };
            const overlay = document.getElementById("storageModalOverlay");
            if (isOpen(overlay)) modalFocus.get(overlay)?.showStatus?.(unavailable);
            return unavailable;
        }
    }

    async function handleFolderSelect(overlay) {
        const pathInput = overlay.querySelector("#storagePathInput");
        const hint = overlay.querySelector("#storageFolderHint");
        const response = await requestLocal("storage.pick");
        if (!isOpen(overlay)) return false;
        if (!response.ok) {
            if (response.status === 409) throw safeError("다른 폴더 선택이 진행 중이에요. 먼저 열린 선택창을 확인해 주세요.", response.status);
            throw safeError("폴더 선택을 마치지 못했어요. 입력한 경로는 그대로예요. 다시 선택해 주세요.", response.status);
        }
        const selected = await response.json();
        if (!isOpen(overlay)) return false;
        if (selected?.cancelled === true) return false;
        if (selected?.success !== true || selected?.cancelled !== false ||
            typeof selected.storageRoot !== "string" || !selected.storageRoot.trim() ||
            /[\u0000-\u001f\u007f]/.test(selected.storageRoot)) {
            throw safeError("선택한 폴더 경로를 확인할 수 없어요. 다시 선택해 주세요.", response.status);
        }
        pathInput.value = selected.storageRoot;
        pathInput.disabled = false;
        hint.textContent = "폴더가 선택됐어요. [생성 + 연결]을 눌러주세요.";
        pathInput.focus();
        return true;
    }

    function handleDirectInput(storagePath, forceCreate = false, connectExisting = false) {
        if (pendingInit) throw safeError("앞서 요청한 쩜통 연결을 처리하고 있어요. 완료된 뒤 다시 시도해 주세요.");
        const generation = ++storageRequestGeneration;
        folderPhase = "select";
        const operation = (async function() {
            try {
                const response = await requestLocal("storage.init", {
                    storageRoot: storagePath, forceCreate, connectExisting
                });
                const result = await response.json();
                if (generation !== storageRequestGeneration) return { stale: true };
                if (!response.ok || !result.success) {
                    throw safeError("저장소 연결 요청을 완료하지 못했어요. 입력한 경로는 그대로 남아 있어요.", response.status);
                }
                if (result.exists && result.connected !== true && !forceCreate && !connectExisting) {
                    return { exists: true, path: result.path, result };
                }
                if (result.connected !== true) {
                    throw safeError("저장소 연결 완료를 확인할 수 없어요.", response.status);
                }
                if (typeof result.storageRoot === "string" && result.storageRoot && typeof result.storageId === "string" && result.storageId) {
                    requireReload(false, targetSuffix(result));
                    await applyStorageStatus(result);
                }
                if (generation !== storageRequestGeneration) return { stale: true };
                return { exists: false, connected: true, path: result.path, result };
            } catch (error) {
                if (generation !== storageRequestGeneration) return { stale: true };
                throw error;
            }
        })();
        const pending = operation.finally(function() {
            if (pendingInit === pending) {
                pendingInit = null;
                refreshLauncherControls();
            }
        });
        pendingInit = pending;
        refreshLauncherControls();
        return pending;
    }

    const onboardingKey = "haema_storage_onboarding";
    let installStep = "download";
    let installPlatform = "";
    let updatingInstall = false;
    let readyMessageSeen = false;

    // Only the guide step is shared with the tab opened by the launcher.
    function rememberStep(step, withdrawnStep) {
        installStep = step;
        try {
            if (["unpack", "run", "verify"].includes(step)) {
                localStorage.setItem(onboardingKey, JSON.stringify({ step, platform: installPlatform, updating: updatingInstall, ready: readyMessageSeen }));
            } else {
                if (withdrawnStep) {
                    const saved = JSON.parse(localStorage.getItem(onboardingKey));
                    if (saved?.step !== withdrawnStep || saved.platform !== installPlatform) return;
                }
                localStorage.removeItem(onboardingKey);
            }
        } catch { /* The guide remains usable within this tab. */ }
    }

    function resumeOnboarding() {
        let saved;
        try { saved = JSON.parse(localStorage.getItem(onboardingKey)); } catch { return false; }
        if (!saved || !["unpack", "run", "verify"].includes(saved.step) || !["windows", "macos"].includes(saved.platform)) return false;
        installStep = saved.step;
        installPlatform = saved.platform;
        updatingInstall = saved.updating === true;
        readyMessageSeen = saved.ready === true;
        openModal();
        return true;
    }

    function refreshInstallGuide() {
        // A request can outlive the dialog that started it.
        const active = document.getElementById("storageModalOverlay");
        if (isOpen(active)) modalFocus.get(active)?.renderInstallStep?.();
        refreshFeedback();
    }

    function bindDownloads(overlay) {
        const platform = overlay.querySelector("#storageDownloadPlatform");
        const link = overlay.querySelector("#storageDownloadLink");
        const notice = overlay.querySelector("#storageDownloadReason");
        const title = overlay.querySelector("#storageInstallTitle");
        const next = overlay.querySelector("#storageInstallNext");
        const back = overlay.querySelector("#storageInstallBack");
        const instructions = overlay.querySelector("#storageInstallInstructions");
        const retry = overlay.querySelector("#storageCheckConnection");
        const downloads = globalThis.HAEMA_STORAGE_DOWNLOADS;
        let release = { state: "loading" };
        const reset = overlay.querySelector('#storageResetAction');
        // The user can select a platform before the connected panel's toggle event fires.
        installPlatform = platform.value || installPlatform || downloads?.detectPlatform?.() || "";
        platform.value = installPlatform;

        function renderStep() {
            const asset = release.downloads?.[installPlatform];
            const windows = installPlatform === "windows";
            const entry = asset?.registrationFile;
            const missingInstaller = !asset && (installStep === "unpack" || installStep === "run");
            if (missingInstaller && (release.state === "unpublished" || release.state === "available")) {
                readyMessageSeen = false;
                rememberStep("download", installStep);
            }
            // Keep saved progress until the catalog confirms whether this platform has an installer.
            const visibleStep = missingInstaller ? "download" : installStep;
            const download = visibleStep === "download";
            const unpack = visibleStep === "unpack";
            const run = visibleStep === "run";
            const verify = visibleStep === "verify";
            const view = refreshFeedback();
            const checking = view.tone === "checking";
            const launcherControls = overlay.querySelector("#storageWindowsControls");
            const managingStore = !!overlay.querySelector("#storageManageOptions");
            const bridge = globalThis.HAEMA_LOCAL_CONNECTION;
            const state = bridge?.status?.();
            const offerLauncher = verify && !readyMessageSeen && (view.tone === "waiting" || checkResult === "no-link") && !resetPhase &&
                state?.connection !== "awaiting-permission";
            if (launcherControls) launcherControls.hidden = (!managingStore && !offerLauncher) ||
                installPlatform !== downloads?.detectPlatform?.();
            title.textContent = download ? (updatingInstall ? "1. 전체 설치 파일 다운로드" : "1. 설치 파일 다운로드") : unpack ? "2. 새 폴더에 압축 풀기" :
                run ? "3. 압축을 푼 폴더의 실행 파일 열기" : "웹콘솔 연결 확인";
            overlay.querySelector("#storageDownloadChoice").hidden = !download;
            overlay.querySelector(".storage-download-location").hidden = !asset || !(download || unpack);
            showLauncherFiles(overlay, asset ? installPlatform : "");
            overlay.querySelector("#storageInstalledOptions").hidden = !download || managingStore;
            overlay.querySelector("#storageUpdateGuide").textContent = updatingInstall ? "처음 설치 안내" : "새 폴더에 전체 설치";
            const resetNeeded = verify && !!bridge?.canResetRememberedConnection?.();
            reset.hidden = !resetNeeded;
            reset.querySelector("button").disabled = checking;
            instructions.hidden = verify;
            title.hidden = verify;
            back.parentElement.hidden = download;
            next.parentElement.hidden = !unpack && !run;
            next.textContent = run ? "준비 문구를 확인했어요 · 웹 연결" : "압축을 풀었어요";
            next.disabled = !asset || (run && (!asset.registrationFile || !asset.readyMessage));
            back.disabled = checking;
            retry.disabled = checking;
            retry.parentElement.hidden = !verify || resetNeeded || checking ||
                state?.rememberNoticeCode === "REMEMBERED_CONNECTION_STORE_UNAVAILABLE";
            retry.textContent = state?.connection === "awaiting-permission" ? "웹 연결 허용" : "연결 다시 확인";
            instructions.textContent = "";
            link.textContent = "설치 파일 다운로드";
            link.removeAttribute("download");
            if (asset) {
                link.href = asset.url;
                link.setAttribute("aria-disabled", "false");
                if (!asset.restricted) link.download = asset.fileName;
                notice.textContent = "다운로드 파일 · " + asset.fileName +
                    (asset.restricted ? " · 권한이 있는 Google 계정으로 받아 주세요." : "");
            } else {
                link.removeAttribute("href");
                link.setAttribute("aria-disabled", "true");
                notice.textContent = !installPlatform ? "사용할 컴퓨터의 운영체제를 선택해 주세요." :
                    release.state === "loading" ? "다운로드 파일을 확인하고 있어요." :
                    release.state === "unavailable" ? "설치 파일 목록을 불러오지 못했어요. 잠시 후 쩜통 연결창을 다시 열어 주세요." :
                    "작업 중입니다. " + (windows ? "Windows" : "macOS") + " 설치 파일은 아직 공개되지 않았어요.";
            }
            if (download && asset) {
                instructions.textContent = "웹콘솔을 새로 열어도 기존 설치본은 바뀌지 않아요. 시험판을 확인하려면 여기에 표시된 ZIP을 새 폴더에 풀어 실행해 주세요. 기존 쩜통이나 설치 폴더에는 덮어쓰지 마세요.";
            } else if (unpack) {
                instructions.textContent = "테스트 ZIP 파일을 새 폴더에 모두 풀어 주세요. 기존 쩜통이나 설치 폴더에 덮어쓰지 마세요.";
            } else if (run && entry) {
                instructions.textContent = "압축을 푼 폴더에서 " + entry + " 파일을 열면 새 쩜통과 웹콘솔이 열려요. " +
                    "실행 창을 열어 두면 다음 업데이트는 웹콘솔에서 진행하고 자동으로 다시 연결해요.";
            } else if (run) {
                instructions.textContent = notice.textContent;
            }
        }

        function moveTo(step) {
            rememberStep(step);
            renderStep();
            const heading = title.hidden ? overlay.querySelector("#storageSignalNotice") : title;
            heading.focus({ preventScroll: true });
        }
        async function checkConnection() {
            if (webCheck || !isOpen(overlay) || resetPhase === "clearing") return;
            webCheck = true;
            checkResult = "";
            moveTo("verify");
            try {
                const connection = globalThis.HAEMA_LOCAL_CONNECTION;
                if (connection?.status().connection !== "connected") await connection?.connect();
                const state = connection?.status();
                if (state?.connection === "connected" && isOpen(overlay)) {
                    await autoConnectStorage({ userInitiated: true });
                } else if (!state || (state.connection === "setup-required" && !state.remembered && !state.firstFailure)) {
                    checkResult = "no-link";
                }
            } catch {
                checkResult = "failed";
            } finally {
                webCheck = false;
                refreshInstallGuide();
            }
        }
        platform.addEventListener("change", () => {
            installPlatform = platform.value;
            moveTo("download");
        });
        link.addEventListener("click", event => {
            if (!link.hasAttribute("href")) {
                event.preventDefault();
                link.focus({ preventScroll: true });
                return;
            }
            readyMessageSeen = false;
            moveTo("unpack");
        });
        back.addEventListener("click", () => moveTo(installStep === "run" ? "unpack" : installStep === "verify" && readyMessageSeen ? "run" : "download"));
        overlay.querySelector("#storageUseInstalled").addEventListener("click", checkConnection);
        overlay.querySelector("#storageUpdateGuide").addEventListener("click", () => {
            updatingInstall = !updatingInstall;
            readyMessageSeen = false;
            overlay.querySelector("#storageInstalledOptions").open = false;
            moveTo("download");
        });
        overlay.querySelector("#storageResetConnection").addEventListener("click", async () => {
            const bridge = globalThis.HAEMA_LOCAL_CONNECTION;
            if (!bridge?.canResetRememberedConnection?.()) return;
            await HAEMA_DIALOG.confirm("이 브라우저에 저장된 실행기 연결 기억을 지울까요? 쩜통과 저장된 내용은 보존돼요.", {
                title: "연결 기억을 다시 설정할까요?", confirmText: "연결 기억 재설정", cancelText: "유지",
                onConfirm: async () => {
                    if (!isOpen(overlay) || !bridge.canResetRememberedConnection() || resetPhase === "clearing") return;
                    checkResult = "";
                    resetPhase = "clearing";
                    renderStep();
                    try {
                        await bridge.disconnect();
                        const current = bridge.status();
                        resetPhase = current.connection !== "disconnected" ? "" :
                            current.rememberNoticeCode === "REMEMBERED_CONNECTION_STORE_UNAVAILABLE" ? "failed" : "reopen";
                    } catch { resetPhase = "failed"; }
                    readyMessageSeen = false;
                    refreshInstallGuide();
                    if (isOpen(overlay)) focusInside(overlay);
                },
            });
        });
        retry.addEventListener("click", checkConnection);
        next.addEventListener("click", () => {
            if (installStep === "unpack") return moveTo("run");
            if (installStep !== "run" || !release.downloads?.[installPlatform]?.readyMessage) return;
            readyMessageSeen = true;
            void checkConnection();
        });
        modalFocus.get(overlay).renderInstallStep = renderStep;
        renderStep();
        void (async () => {
            try { release = await downloads.load(); }
            catch { release = { state: "unavailable" }; }
            if (isOpen(overlay)) renderStep();
        })();
    }

    const connectLabel = "🪣쩜통🪣_연결🖇️";
    const aiStartAction = { id: "header-launcher-ai-start", handle: "aiStart", label: "🤖AI🤖시작하기▶️", name: "AI 대화 시작" };
    const launcherActions = [
        { id: "storageStartHaema", handle: "start", label: connectLabel, name: "준비 모드 연결" },
        { id: "header-launcher-power", handle: "power", label: connectLabel },
        aiStartAction,
        { id: "header-launcher-stop", handle: "stop", label: "🛑모두 정지🛑", name: "현재 쩜통의 해마.ai 종료" },
    ];
    const registrationHint = "현재 쩜통의 준비 모드를 열어요. 실행기 확인 창에서 쩜통 위치를 확인해 주세요.";
    const updateHint = "쩜통은 연결됐어요. 이 탭에서는 실행기를 제어할 수 없어 시작·정지는 실행기에서 해 주세요. 다시 연결할 때는 같은 설치 폴더의 연결 파일을 열어 주세요.";
    const storageHint = "① 쩜통 연결과 ② 🔑API 🔑연결을 마치면 실행할 수 있어요.";
    const apiHint = "② 🔑API 🔑연결에서 이 쩜통의 설정을 확인하면 실행할 수 있어요.";
    const checkingHint = "실행기와 쩜통 위치를 확인하고 있어요. 연결을 확인한 뒤 다시 눌러 주세요.";
    const confirmationHint = "브라우저에서 실행기 열기를 허용한 뒤 표시된 쩜통과 동작을 확인해 주세요. 창이 열리지 않으면 쩜통 설치 안내에서 등록 파일을 확인해 주세요.";
    const platformHint = "macOS와 Windows에 설치한 해마.ai 실행기에서 사용할 수 있어요.";
    const supportsLauncher = platform => platform === "macos" || platform === "windows";
    let checkOnLauncherReturn = false;
    const stopIntentKey = "haema_launcher_stop_choice_v2";
    let stopTarget = "";
    let issuedStopTarget = "";
    try {
        const saved = sessionStorage.getItem(stopIntentKey);
        if (/^\?store=[0-9a-f]{64}&runner=[0-9a-f]{64}$/.test(saved || "")) stopTarget = saved;
    } catch { /* The stop request can still be tracked without tab storage. */ }
    let releasing = false;
    let launcherNotice = "";
    const stopHint = "연결 유지를 누르면 AI 호출만 멈춰요. 연결 해제를 누르면 쩜통 실행기도 종료해요.";

    function setStopTarget(suffix) {
        if (stopTarget !== suffix) issuedStopTarget = "";
        stopTarget = suffix;
        try {
            if (suffix) sessionStorage.setItem(stopIntentKey, suffix);
            else sessionStorage.removeItem(stopIntentKey);
        } catch { /* The current tab still has the request. */ }
    }

    function recheckAfterLauncher() {
        if (!checkOnLauncherReturn || document.visibilityState === "hidden") return;
        checkOnLauncherReturn = false;
        void globalThis.HAEMA_LOCAL_CONNECTION?.recheck?.();
    }
    globalThis.addEventListener?.("focus", recheckAfterLauncher);
    globalThis.document?.addEventListener?.("visibilitychange", recheckAfterLauncher);

    function validFileId(value) {
        return typeof value === "string" && value.length === 69 && /^file:[0-9a-f]{64}$/.test(value);
    }

    function targetSuffix(identity) {
        return validFileId(identity?.storageId) && validFileId(identity?.launcherId)
            ? "?store=" + identity.storageId.slice(5) + "&runner=" + identity.launcherId.slice(5) : "";
    }

    function rememberLauncherTarget(identity, configured) {
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        const scope = connection?.rememberedLauncherScope?.();
        if (!scope || connection.status().connection !== "connected") return;
        try {
            if (!targetSuffix(identity)) return localStorage.removeItem(scope);
            const previous = localStorage.getItem(scope);
            let saved;
            try { saved = JSON.parse(previous); } catch { /* Replace incomplete cache entries. */ }
            const same = identity.storageId === saved?.storageId && identity.launcherId === saved?.launcherId;
            const next = JSON.stringify({ storageId: identity.storageId, launcherId: identity.launcherId,
                configured: configured ?? (same && saved.configured === true) });
            if (next !== previous) localStorage.setItem(scope, next);
        } catch { /* Online controls use the authenticated identity directly. */ }
    }

    function launcherTarget() {
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        const state = connection?.status?.();
        const storageReady = !reloadRequired && state?.connection === "connected" && consoleRef?.isStorageReady?.();
        const configured = storageReady && state.apiConfigured && !!HAEMA_API_KEY_MODAL.confirmedProfile();
        const online = storageReady && ["setup-only", "full"].includes(state.runtimeMode);
        const target = { storageReady, configured, online, canStartAi: online && configured && (state.runtimeMode === "setup-only" || state.aiPaused),
            playing: online && state.runtimeMode === "full" && state.aiReady, hint: storageHint };
        if (!supportsLauncher(globalThis.HAEMA_STORAGE_DOWNLOADS?.detectPlatform?.())) return { ...target, hint: platformHint };
        if (pendingInit || state?.recovering || ["connecting", "reconnecting"].includes(state?.connection)) return { ...target, online: false, playing: false, hint: checkingHint };
        if (storageReady) {
            const suffix = targetSuffix(consoleRef.storageIdentity);
            if (!suffix) return { ...target, hint: updateHint };
            return { ...target, startSuffix: suffix, actionSuffix: online ? suffix : undefined, hint: configured ? registrationHint : apiHint };
        }
        // A remembered launcher can be woken while its server is offline, using only its own last confirmed target.
        if (state?.remembered && ["disconnected", "awaiting-permission"].includes(state.connection)) {
            const scope = connection.rememberedLauncherScope?.();
            let identity;
            try { if (scope) identity = JSON.parse(localStorage.getItem(scope)); } catch { /* No verified target is cached. */ }
            const suffix = targetSuffix(identity);
            if (suffix) return { ...target, startSuffix: suffix, coldStart: !reloadRequired && !storedReloadRequired(suffix) && identity.configured === true };
        }
        if (state && ["setup-required", "disconnected"].includes(state.connection) &&
            !state.remembered && !state.firstFailure && !state.rememberNoticeCode) return { ...target, startSuffix: "" };
        return target;
    }

    function launcherHref(action, target) {
        const handle = globalThis.HAEMA_STORAGE_DOWNLOADS?.launcherHandles?.[action.handle];
        const suffix = action.handle === "start" ? target.startSuffix : target.actionSuffix;
        return handle && suffix !== undefined ? handle + suffix : "";
    }

    function launcherControl(action, target) {
        if (action.handle === "power") {
            const lamp = stopTarget ? "red" : target.online ? "green" : "white";
            const help = !stopTarget && target.coldStart ? "마지막으로 연결한 쩜통의 준비 모드를 열어요." :
                target.storageReady ? "현재 쩜통의 연결과 저장 폴더 설정을 확인해요." : "쩜통 설치와 연결 안내를 열어요.";
            return { lamp, help, disabled: false, href: "" };
        }
        const href = launcherHref(action, target);
        const disabled = releasing || !href || !!stopTarget || (action.handle === "aiStart" && !target.canStartAi);
        const lamp = action.handle === "aiStart" && target.playing && !stopTarget ? "green" : disabled ? "off" : action.handle === "stop" ? "red" : "white";
        const help = action.handle === "stop" ? "선택한 쩜통에서 실행 중인 해마.ai만 종료해요." :
            action.handle === "aiStart" && lamp === "green" ? "AI 대화 모드 실행 중" :
            stopTarget ? "정지 확인 대기 중" : action.handle === "aiStart" && target.online && !target.canStartAi ? "실행기에서 AI 준비 상태를 확인해 주세요." :
            href ? "해마.ai 실행기에 " + action.name + " 요청" : target.hint;
        return { href, disabled, lamp, help };
    }

    function renderLauncherKeys(inHeader) {
        const target = launcherTarget();
        return launcherActions.filter(action => inHeader === (action.handle !== "start")).map(action => {
            const { href, help, disabled, lamp } = launcherControl(action, target);
            const classes = inHeader ? "launcher-key" : "btn storage-connect";
            const description = inHeader ? ' aria-label="' + action.label + ' · ' + help + '"' : ' aria-describedby="storageWindowsHint"';
            const face = inHeader ? '<span class="launcher-key-face" aria-hidden="true"></span><span class="launcher-key-label" aria-hidden="true">' + action.label + '</span>' : action.label;
            const targetAttribute = href && !disabled ? ' data-target="' + href.replace("&", "&amp;") + '"' : '';
            return '<button type="button" id="' + action.id + '" class="' + classes + '" data-launcher="' + action.handle +
                '" title="' + help + '" data-lamp="' + lamp + '"' + description + targetAttribute + (disabled ? ' disabled' : '') + '>' + face + '</button>';
        }).join("");
    }

    function refreshLauncherControls() {
        refreshFeedback();
        const target = launcherTarget();
        if (target.storageReady && !pendingInit && consoleRef.apiStatusUnconfirmed === false) {
            rememberLauncherTarget(consoleRef.storageIdentity, !!target.configured);
        }
        for (const action of launcherActions) {
            const button = document.getElementById(action.id);
            if (!button) continue;
            const { href, help, disabled, lamp } = launcherControl(action, target);
            button.disabled = disabled;
            button.dataset.lamp = lamp;
            if (href && !disabled) button.dataset.target = href;
            else delete button.dataset.target;
            button.title = help;
            if (action.handle !== "start") button.setAttribute("aria-label", action.label + " · " + help);
        }
        const text = document.getElementById("header-launcher-notice");
        const message = launcherNotice || (stopTarget ? stopHint : "");
        if (text && text.textContent !== message) text.textContent = message;
        for (const id of ["header-launcher-keep", "header-launcher-disconnect"]) {
            const button = document.getElementById(id);
            if (button) {
                button.hidden = !stopTarget;
                button.disabled = releasing || (id === "header-launcher-keep" && !!issuedStopTarget);
            }
        }
        const hint = document.getElementById("storageWindowsHint");
        if (hint && hint.dataset.launcherHint !== target.hint) {
            hint.dataset.launcherHint = target.hint;
            hint.textContent = target.hint;
        }
    }

    function renderHeaderLauncher() {
        return '<div class="header-launcher" id="headerLauncher" role="group" aria-label="해마.ai 실행 제어">' +
            renderLauncherKeys(true) + '<p class="header-launcher-hint" role="status"><span id="header-launcher-notice"></span>' +
            '<button type="button" id="header-launcher-keep" hidden>연결 유지</button>' +
            '<button type="button" id="header-launcher-disconnect" hidden>연결 해제</button></p></div>';
    }

    function setLauncherNotice(message) {
        launcherNotice = message;
        refreshLauncherControls();
    }

    async function releaseStorage() {
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        if (!connection?.disconnect) return;
        const requestedTarget = stopTarget;
        // A newly opened launcher may already be serving a different store.
        if (connection.status().connection === "connected" && !consoleRef?.isStorageReady?.()) {
            await autoConnectStorage();
        }
        if (!requestedTarget || requestedTarget !== stopTarget) return;
        if (!issuedStopTarget && (!consoleRef?.isStorageReady?.() || targetSuffix(consoleRef.storageIdentity) !== requestedTarget)) {
            setStopTarget("");
            setLauncherNotice("쩜통 연결이 바뀌었어요. 현재 쩜통에서 다시 선택해 주세요.");
            return;
        }
        if (connection.status().connection === "connected" && targetSuffix(consoleRef.storageIdentity) !== requestedTarget) return;
        const handle = globalThis.HAEMA_STORAGE_DOWNLOADS?.launcherHandles?.stop;
        if (!handle) { setLauncherNotice("실행기의 정지 동작을 확인할 수 없어요."); return; }
        try {
            if (issuedStopTarget !== requestedTarget) {
                globalThis.location.assign(handle + requestedTarget);
                issuedStopTarget = requestedTarget;
            }
        }
        catch { setLauncherNotice("실행기를 열지 못했어요. 다시 눌러 주세요."); return; }
        const previousPath = consoleRef?.storageIdentity?.storageRoot;
        const previousReload = reloadRequired;
        storageRequestGeneration++;
        requireReload(true, requestedTarget);
        checkOnLauncherReturn = false;
        try {
            // Only the remembered local pairing and current selection are released.
            const released = await connection.disconnect();
            if (!released?.disconnected) throw new Error("DISCONNECT_UNCONFIRMED");
        } catch {
            requireReload(previousReload, requestedTarget);
            setLauncherNotice("해마.ai 연결 해제를 확인하지 못했어요. 다시 시도해 주세요.");
            return;
        }
        // A new pairing or user's new selection owns the newer state.
        if (requestedTarget !== stopTarget) return;
        setStopTarget("");
        if (connection.status().connection === "connected" || !reloadRequired) {
            refreshLauncherControls();
            return;
        }
        try {
            if (previousPath && getStoredPath() === previousPath) {
                clearStoredPath();
                localStorage.removeItem("haema_storage_path");
                localStorage.removeItem("haema_storage_mode");
            }
        } catch { /* The reload requirement still applies to this tab. */ }
        if (consoleRef) {
            consoleRef.storageIdentity = null;
            consoleRef.storageConnected = false;
            consoleRef.storageStatusUnconfirmed = false;
            consoleRef.apiStatusRequest = (consoleRef.apiStatusRequest || 0) + 1;
            consoleRef.apiConfigured = false;
            consoleRef.apiModelCatalogue = false;
            consoleRef.confirmedApiProfile = null;
            consoleRef.apiStatusUnconfirmed = false;
            consoleRef.introductionAvailable = false;
            consoleRef.updateJJumList(null);
        }
        rememberStep("download");
        const state = connection.status();
        const notice = state.rememberNoticeCode === "REMEMBERED_CONNECTION_STORE_UNAVAILABLE"
            ? "이 탭의 연결을 해제했어요. 브라우저에 저장된 연결 정보의 삭제 여부는 확인하지 못했어요."
            : state.noticeCode === "CONNECTION_DISCONNECT_UNCONFIRMED"
                ? "이 브라우저의 연결을 해제했어요. 실행기의 해제 응답은 확인하지 못했어요. 다시 사용하려면 쩜통을 불러오세요."
                : "해마.ai 연결을 해제했어요. 쩜통을 다시 불러오려면 " + connectLabel + "을 눌러 주세요.";
        setLauncherNotice(notice);
        consoleRef?.render?.();
    }

    function openLauncherConnection() {
        const target = launcherTarget();
        if (!stopTarget && target.coldStart) {
            const href = launcherHref({ handle: "start" }, target);
            if (href) {
                try {
                    globalThis.location.assign(href);
                    checkOnLauncherReturn = true;
                    setLauncherNotice(confirmationHint);
                } catch { setLauncherNotice("실행기 열기를 요청하지 못했어요. 다시 시도해 주세요."); }
                return;
            }
        }
        openModal();
    }

    async function setInferencePaused(paused, expectedTarget) {
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        const identity = consoleRef?.storageIdentity;
        if (!expectedTarget || !consoleRef?.isStorageReady?.() || targetSuffix(identity) !== expectedTarget) {
            setLauncherNotice("선택한 쩜통을 다시 확인해 주세요.");
            return;
        }
        if (!connection.status().aiPauseSupported) {
            setStopTarget("");
            setLauncherNotice("이 실행기는 AI 일시 정지를 지원하지 않아요. AI 호출을 멈추려면 쩜통 실행기를 업데이트해 주세요.");
            return;
        }
        releasing = true;
        refreshLauncherControls();
        try {
            const response = await connection.request("settings.ai-state", {storageId: identity.storageId, paused});
            const result = await response.json();
            if (!response.ok || !result.success || result.storageId !== identity.storageId || result.aiPaused !== paused) throw Error();
            const status = await connection.request("settings.status", {});
            const settings = await status.json();
            if (!status.ok || settings.aiPaused !== paused || !consoleRef?.isStorageReady?.() || targetSuffix(consoleRef.storageIdentity) !== expectedTarget) throw Error();
            setStopTarget("");
            setLauncherNotice(paused ? "쩜통 연결을 유지하고 AI 호출을 멈췄어요." : "AI 호출을 다시 시작했어요.");
        } catch {
            setLauncherNotice("AI 실행 상태를 확인하지 못했어요. 선택한 쩜통에서 다시 시도해 주세요.");
        } finally {
            releasing = false;
            refreshLauncherControls();
        }
    }

    function bindLauncherClick(group, hint) {
        group.addEventListener("click", event => {
            const key = event.target.closest("[data-launcher]");
            if (!key || key.disabled) return;
            const action = launcherActions.find(item => item.handle === key.dataset.launcher);
            if (!action) return;
            if (action.handle === "power") {
                openLauncherConnection();
                return;
            }
            const target = launcherTarget();
            const { href, disabled } = launcherControl(action, target);
            if (disabled || !href || key.dataset.target !== href) {
                refreshLauncherControls();
                return;
            }
            if (releasing) return;
            if (action.handle === "stop") {
                setStopTarget(target.actionSuffix);
                setLauncherNotice("");
                document.getElementById("header-launcher-keep")?.focus({ preventScroll: true });
                return;
            }
            if (action.handle === "aiStart" && globalThis.HAEMA_LOCAL_CONNECTION?.status().aiPaused) {
                void setInferencePaused(false, target.actionSuffix);
                return;
            }
            try { globalThis.location.assign(href); }
            catch { hint.textContent = "실행기 열기를 요청하지 못했어요. 다시 시도해 주세요."; return; }
            checkOnLauncherReturn = true;
            setLauncherNotice(confirmationHint);
        });
    }

    function bindHeaderLauncher(group) {
        if (!group) return;
        const hint = group.querySelector("#header-launcher-notice");
        bindLauncherClick(group, hint);
        group.querySelector("#header-launcher-keep").addEventListener("click", () => {
            if (releasing) return;
            if (!stopTarget || !consoleRef?.isStorageReady?.() || targetSuffix(consoleRef.storageIdentity) !== stopTarget) {
                setStopTarget("");
                setLauncherNotice("쩜통 연결이 바뀌었어요. 현재 쩜통에서 다시 선택해 주세요.");
                return;
            }
            if (globalThis.HAEMA_LOCAL_CONNECTION?.status().runtimeMode === "setup-only") {
                setStopTarget("");
                setLauncherNotice("쩜통이 연결된 준비 모드예요.");
                return;
            }
            void setInferencePaused(true, stopTarget);
        });
        group.querySelector("#header-launcher-disconnect").addEventListener("click", async () => {
            if (releasing || !stopTarget) return;
            releasing = true;
            refreshLauncherControls();
            try { await releaseStorage(); }
            finally {
                releasing = false;
                refreshLauncherControls();
                document.getElementById("header-launcher-power")?.focus({ preventScroll: true });
            }
        });
        group.addEventListener("keydown", event => {
            if (event.key === "Escape" && !releasing && !issuedStopTarget) { setStopTarget(""); setLauncherNotice(""); }
        });
        refreshLauncherControls();
    }

    function showLauncherFiles(overlay, platform) {
        const guide = overlay.querySelector("#storageLauncherFiles");
        if (!guide) return;
        guide.hidden = !supportsLauncher(platform);
        guide.querySelectorAll("[data-launcher-platform]").forEach(list => {
            list.hidden = list.dataset.launcherPlatform !== platform;
        });
    }

    function renderLauncherFiles() {
        const guide = "<dd>다시 연결할 때도 이 파일을 여세요. 사용하는 동안 창을 열어 두고 종료하려면 그 창에서 Ctrl+C를 누르세요.</dd>";
        return '<details id="storageLauncherFiles" hidden><summary>새 버전 실행 파일 안내</summary>' +
            '<dl data-launcher-platform="windows" hidden><dt>🪣쩜통🪣_연결🖇️.cmd</dt>' + guide + '</dl>' +
            '<dl data-launcher-platform="macos" hidden><dt>🪣쩜통🪣_연결🖇️.command</dt>' + guide + '</dl></details>';
    }

    function renderStorageControls() {
        return '<div class="form-group" id="storageWindowsControls">' +
            '<div class="storage-connect-row">' + renderLauncherKeys(false) +
            '<span class="form-label">설치한 실행기를 준비 모드로 열기</span></div>' +
            '<p class="form-hint" id="storageRuntimeState" role="status">' + (consoleRef?.runtimeReadinessLabel?.() || "") + '</p>' +
            '<p class="form-hint" id="storageWindowsHint" role="status">' + launcherTarget().hint + '</p></div>';
    }

    // Keep verification and checks tied to the connected launcher, never to the last saved folder.
    let maintenance;
    function maintenanceNode(parent, tag, content, style) {
        const node = document.createElement(tag);
        if (content !== undefined) node.textContent = content;
        if (style) node.className = style;
        parent.append(node);
        return node;
    }

    function maintenanceButton(parent, label, run, primary = false) {
        const button = maintenanceNode(parent, "button", label, primary ? "btn btn-create" : "btn");
        button.type = "button";
        button.addEventListener("click", run);
        return button;
    }

    function currentLauncher(target) {
        const identity = consoleRef?.storageIdentity;
        const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
        return maintenance === target && target && !reloadRequired && !state?.recovering &&
            state?.connection === "connected" && !state.connectionOnly && consoleRef?.isStorageReady?.() &&
            target.storageId === identity?.storageId && target.launcherId === identity?.launcherId &&
            target.storageRoot === identity?.storageRoot && target.owner === consoleRef.conversationOwnerId;
    }

    function launcherVersion(value) {
        return typeof value === "string" && /^[\w.-]{1,64}$/.test(value) ? value : "";
    }

    function syncMaintenance(status) {
        const supported = status.maintenance === true;
        const version = launcherVersion(status.launcherVersion);
        const catalog = globalThis.HAEMA_STORAGE_DOWNLOADS;
        if (!status.connected || !consoleRef?.storageIdentity || !catalog) { maintenance = null; return; }
        if (currentLauncher(maintenance) && maintenance.version === version &&
            maintenance.supported === supported && maintenance.edition === status.edition) return;
        const target = maintenance = { ...consoleRef.storageIdentity, version, supported, edition: status.edition, owner: consoleRef.conversationOwnerId };
        const windows = catalog.detectPlatform?.() === "windows";
        if ((!supported || (windows && status.managedRestart !== true)) &&
            (!target.edition || target.edition === catalog.edition)) target.phase = windows ? "full-install" : "legacy";
        else if (!catalog.edition || catalog.edition !== target.edition) target.phase = "mismatch";
        else void requestUpdate(target, "update.check");
    }

    async function requestUpdate(target, operation, extra = {}) {
        if (!currentLauncher(target) || target.busy) return;
        target.busy = true;
        if (operation !== "update.status") target.started = Date.now();
        target.phase = operation === "update.apply" ? "updating" :
            operation === "maintenance.login" ? "login" : operation === "update.check" ? "checking" : target.phase;
        target.note = "";
        target.progress = undefined;
        renderUpdate(target);
        try {
            const response = await requestLocal(operation, { storageId: target.storageId, ...extra });
            const result = await response.json();
            if (!currentLauncher(target)) return;
            if (result?.code === "UPDATE_AUTH_REQUIRED" || result?.status === "auth-required") {
                target.phase = "auth-required";
                if (extra.code) target.note = "인증하지 못했어요. 등록된 Google 계정으로 새 코드를 받아 주세요.";
            } else if (result?.code === "UPDATE_BUSY") target.phase = "updating";
            else if (!response.ok || result?.success !== true) throw new Error();
            else {
                const phase = result.status;
                const nextVersion = launcherVersion(result.version);
                if (nextVersion) target.next = nextVersion;
                if (phase === "available" && !nextVersion) throw new Error();
                if (Number.isFinite(result.progress)) target.progress = Math.round(Math.max(0, Math.min(100, result.progress)));
                if (!["current", "available", "updating", "restarting", "checking", "ready", "signing-in"].includes(phase)) throw new Error();
                target.phase = phase;
            }
            if (["updating", "checking"].includes(target.phase) && Date.now() - target.started > 15 * 60 * 1000) {
                target.phase = "delayed";
            }
        } catch {
            target.phase = operation === "maintenance.login" && extra.code ? "signing-in" : "failed";
            target.note = target.phase === "signing-in" ? "인증을 확인하지 못했어요. 새 코드를 받아 다시 입력해 주세요." :
                operation === "update.apply" || operation === "update.status" ?
                    "업데이트 결과를 확인하지 못했어요. 새로 열린 웹콘솔에서 실행기 버전을 확인해 주세요." :
                    "실행기와 인터넷 연결을 확인하고 다시 시도해 주세요.";
        } finally {
            target.busy = false;
            if (currentLauncher(target)) {
                renderUpdate(target);
                refreshFeedback();
                if (target.phase === "ready" && operation === "maintenance.login") void requestUpdate(target, "update.check");
                else if (["updating", "checking"].includes(target.phase)) {
                    clearTimeout(target.timer);
                    target.timer = setTimeout(() => requestUpdate(target, "update.status"), 1600);
                }
            }
        }
    }

    function renderUpdate(target) {
        const panel = document.getElementById("storageUpdate");
        if (!panel || !currentLauncher(target) || !isOpen(panel.closest(".modal-overlay"))) return;
        const catalog = globalThis.HAEMA_STORAGE_DOWNLOADS;
        const { phase, version, next, progress } = target;
        panel.replaceChildren();
        panel.hidden = false;
        const header = maintenanceNode(panel, "div", undefined, "maintenance-row");
        maintenanceNode(header, "strong", "실행기 업데이트");
        const versions = maintenanceNode(header, "span", "현재 " + (version || "버전 미확인"), "maintenance-meta");
        const text = maintenanceNode(panel, "p");
        text.setAttribute("role", "status");
        const actions = maintenanceNode(panel, "div", undefined, "maintenance-row");
        const check = () => requestUpdate(target, "update.check");
        if (phase === "mismatch") {
            text.textContent = "연결한 실행기와 이 웹콘솔의 종류가 달라요. 기존 설치 폴더의 쩜통 연결 파일로 열어 주세요.";
            return;
        }
        if (phase === "full-install") {
            text.textContent = "이번에는 전체 ZIP을 새 폴더에 풀고 쩜통 연결 파일을 한 번 열어 주세요. " +
                "이전 쩜은 원래 폴더에 남아요. 다음 업데이트부터는 여기서 바로 진행해요.";
            // Reuse the regular installer and its platform picker. Repeated status checks must leave the current step intact.
            const options = panel.closest(".modal-overlay").querySelector("#storageDownloadOptions");
            if (options && !options.dataset.fullInstall) {
                options.dataset.fullInstall = "true";
                panel.closest("#storageMaintenance").after(options);
                if (!options.open) {
                    options.querySelector("#storageDownloadPlatform").value = "windows";
                    options.open = true;
                }
            }
            return;
        }
        if (phase === "legacy") {
            const helper = catalog.getUpdateHelper?.(catalog.detectPlatform?.());
            if (!helper?.url) {
                text.textContent = "현재 컴퓨터용 업데이트 도구를 확인하지 못했어요. 설치한 컴퓨터에서 이 창을 다시 열어 주세요.";
                return;
            }
            if (launcherVersion(helper.version)) versions.append(" · 최신 " + helper.version);
            text.textContent = "이번 한 번은 업데이트 도구가 필요해요. ZIP을 별도 폴더에 풀고 기존 실행기를 종료하세요. " +
                "해마.ai_업데이트.command를 열어 쩜통 연결 파일이 있는 기존 설치 폴더를 선택하세요. " +
                "업데이트 후 원래 폴더에서 다시 연결해 주세요.";
            const link = maintenanceNode(actions, "a", "업데이트 도구 받기", "btn btn-create");
            link.href = helper.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            return;
        }
        if (next && ["current", "available", "updating", "restarting"].includes(phase)) versions.append(" · 최신 " + next);
        const messages = {
            "current": "최신 버전을 사용하고 있어요.",
            "available": "기존 쩜통을 유지하고 달라진 파일만 업데이트한 뒤 자동으로 다시 연결해요.",
            "checking": "새 버전을 확인하고 있어요.",
            "updating": "업데이트 중이에요. 실행 창을 열어 두세요.",
            "delayed": "확인이 지연되고 있어요. 실행 창을 열어 둔 채 진행 상황을 다시 확인해 주세요.",
            "restarting": "자동으로 다시 연결하고 있어요. 새로 열리는 웹콘솔에서 계속해 주세요.",
            "auth-required": "테스터 Google 계정으로 인증하면 업데이트를 확인하고, 이후 변경된 쩜의 암호화 사본과 처리 기록을 최대 90일간 보관해요.",
            "login": "Google 인증을 확인하고 있어요.",
            "signing-in": "열린 브라우저에서 Google 인증을 마친 뒤 일회용 코드를 입력해 주세요.",
        };
        text.textContent = target.note || messages[phase] || "버전을 다시 확인해 주세요.";
        if (phase === "updating" && progress !== undefined) {
            const meter = maintenanceNode(actions, "progress");
            meter.max = 100;
            meter.value = progress;
            meter.setAttribute("aria-label", "업데이트 진행률");
            maintenanceNode(actions, "span", progress + "%");
        }
        if (target.busy || phase === "updating" || phase === "checking" || phase === "restarting") return;
        if (phase === "delayed") {
            maintenanceButton(actions, "진행 상황 확인", () => {
                target.started = Date.now();
                void requestUpdate(target, "update.status");
            });
            return;
        }
        if (phase === "auth-required" || phase === "signing-in") {
            if (phase === "signing-in") {
                const field = maintenanceNode(actions, "input", undefined, "form-input");
                field.type = "password";
                field.autocomplete = "off";
                field.inputMode = "numeric";
                field.placeholder = "일회용 코드 12자리";
                field.setAttribute("aria-label", field.placeholder);
                const submit = maintenanceButton(actions, "인증 확인", () => {
                    const code = field.value.trim();
                    field.value = "";
                    if (/^\d{12}$/.test(code)) void requestUpdate(target, "maintenance.login", { code });
                    else { text.textContent = "숫자 12자리를 입력해 주세요."; field.focus(); }
                }, true);
                field.addEventListener("keydown", event => {
                    if (event.key === "Enter" && !event.isComposing) submit.click();
                });
                field.focus();
            }
            maintenanceButton(actions, phase === "signing-in" ? "코드 다시 받기" : "Google로 인증", () =>
                requestUpdate(target, "maintenance.login"), phase === "auth-required");
            return;
        }
        if (phase === "available") maintenanceButton(actions, "최신 버전으로 업데이트", async () => {
            if (await HAEMA_DIALOG.confirm("기존 쩜통을 유지하고 실행기 파일을 업데이트해요. 실행 창을 열어 두면 웹콘솔이 자동으로 다시 열려요.", {
                title: next + " 버전으로 업데이트할까요?", confirmText: "업데이트", cancelText: "취소"
            }) && panel.isConnected && target.phase === "available" && target.next === next) {
                await requestUpdate(target, "update.apply", { version: next });
            }
        }, true);
        maintenanceButton(actions, "버전 다시 확인", check);
    }

    function diagnosticTime(value) {
        const date = new Date(value);
        return Number.isFinite(value) && !Number.isNaN(+date) ? date.toLocaleString("ko-KR") : "시간 미확인";
    }

    function diagnosticComparison(parent, entries, complete = false) {
        const names = {
            jjumName: "쩜 이름", summary: "요약", aliases: "별칭", facts: "사실", events: "사건", seons: "연결된 쩜",
            schemaVersion: "형식 버전", mentionCount: "언급 횟수", recallCount: "회상 횟수", edits: "수정 횟수",
        };
        for (const { before, after } of entries) {
            const row = maintenanceNode(parent, "div", undefined, "maintenance-comparison");
            const fields = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])];
            const changed = fields.filter(key => complete || key === "jjumName" ||
                JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]));
            for (const [label, value] of [["변경 전", before], ["변경 후", after]]) {
                const cell = maintenanceNode(row, "div");
                maintenanceNode(cell, "strong", label);
                if (!value) maintenanceNode(cell, "p", "쩜 없음");
                else for (const key of changed) {
                    const content = Array.isArray(value[key]) ? value[key].join(", ") : value[key];
                    maintenanceNode(cell, "p", (names[key] || key) + " · " + (content === "" || content == null ? "없음" : content));
                }
            }
        }
    }

    function openDiagnostics(panel, target) {
        const root = panel.querySelector(".maintenance-body");
        root.replaceChildren();
        if (!panel.open || !currentLauncher(target)) return;
        const status = maintenanceNode(root, "p", undefined, "maintenance-meta");
        status.setAttribute("role", "status");
        const content = maintenanceNode(root, "div");
        const valid = () => currentLauncher(target) && panel.open && status.isConnected &&
            isOpen(panel.closest(".modal-overlay"));
        let busy = false;
        function failure(code) {
            const text = {
                DIAGNOSTIC_AUTH_REQUIRED: "테스터 인증이 필요해요. 위의 실행기 업데이트에서 Google 인증 후 다시 시도해 주세요.",
                DIAGNOSTIC_OFFLINE: "인터넷 연결을 확인한 뒤 공유 상태를 다시 확인해 주세요.",
                DIAGNOSTIC_PASSWORD_REQUIRED: "비밀번호는 앞뒤 공백을 제외하고 12자 이상 입력해 주세요.",
                DIAGNOSTIC_KEY_REQUIRED: "복구 파일과 비밀번호로 진단 기록을 복구해 주세요.",
                DIAGNOSTIC_KEY_UNAVAILABLE: "이 컴퓨터의 잠금을 풀고 다시 시도해 주세요.",
                DIAGNOSTIC_RECOVERY_FAILED: "복구 파일과 비밀번호가 맞는지 확인해 주세요.",
                DIAGNOSTIC_RECOVERY_INCOMPLETE: "모든 진단 기록을 열 수 있는 최신 복구 파일을 선택해 주세요.",
                DIAGNOSTIC_OWNER_MISMATCH: "이 쩜통에서 저장한 복구 파일을 선택해 주세요.",
                DIAGNOSTIC_PREVIEW_REQUIRED: "공유할 내용을 다시 미리 확인해 주세요.",
                DIAGNOSTIC_EXPIRED: "기록이 만료됐어요. 목록을 새로고침해 주세요.",
                DIAGNOSTIC_STORAGE_UNAVAILABLE: "저장 폴더에 접근할 수 있는지 확인해 주세요.",
            }[code];
            if (code === "DIAGNOSTIC_AUTH_REQUIRED" && !target.busy && !["checking", "updating", "restarting", "signing-in"].includes(target.phase)) {
                target.phase = "auth-required";
                target.note = "";
                renderUpdate(target);
            }
            status.textContent = text || "처리 결과를 확인하지 못했어요. 연결을 확인한 뒤 목록을 새로고침해 주세요.";
            status.dataset.error = "true";
            status.scrollIntoView({ block: "nearest" });
        }

        async function run(task) {
            if (busy || !valid()) return;
            busy = true;
            status.textContent = "확인 중이에요…";
            delete status.dataset.error;
            const controls = [...root.querySelectorAll("input:enabled,button:enabled,select:enabled")];
            for (const control of controls) control.disabled = true;
            try {
                const message = await task();
                if (valid()) {
                    status.textContent = message || "";
                    if (message) status.scrollIntoView({ block: "nearest" });
                }
            } catch (error) {
                if (valid()) failure(error?.code);
            } finally {
                busy = false;
                for (const control of controls) control.disabled = false;
            }
        }

        async function request(action, data = {}) {
            if (!valid()) throw new Error();
            const response = await requestLocal("diagnostics", { storageId: target.storageId, action, ...data });
            const result = await response.json();
            if (!valid() || !response.ok || result?.ok !== true) throw { code: result?.error };
            return result;
        }

        async function read(record, view) {
            view.replaceChildren();
            if (!record) return;
            const { id } = record;
            if (record.shared || record.revokePending) {
                maintenanceNode(view, "p", record.revokePending ? "공유 취소 확인 대기 중이에요." :
                    "공유 중 · " + diagnosticTime(record.shareExpiresAt) + "까지");
                maintenanceButton(view, "공유 취소", () => run(async () => {
                    if (!await HAEMA_DIALOG.confirm("이 기록의 공유를 지금 중단할까요?", {
                        title: "공유 취소", confirmText: "공유 중단", cancelText: "유지"
                    })) return;
                    await request("revoke", { id, confirmed: true });
                    await refresh(id);
                    return "공유를 취소했어요.";
                }));
            }
            const { record: masked, choices } = await request("read", { id, masked: true });
            if (masked?.id !== id || !Array.isArray(masked.entries) || !Array.isArray(choices)) throw new Error();
            maintenanceNode(view, "p", "같은 번호는 같은 내용을 가리켜요. 바뀐 항목을 나란히 표시해요.", "maintenance-meta");
            diagnosticComparison(view, masked.entries);
            const original = document.createElement("div");
            const preview = document.createElement("div");
            function hideOriginal() {
                original.replaceChildren();
                local.textContent = "이 컴퓨터에서 원문 보기";
                local.setAttribute("aria-expanded", "false");
            }
            const local = maintenanceButton(view, "이 컴퓨터에서 원문 보기", () => run(async () => {
                if (original.hasChildNodes()) return hideOriginal();
                preview.replaceChildren();
                const { record: item } = await request("read", { id, masked: false });
                if (item?.id !== id || !Array.isArray(item.entries) || !Array.isArray(item.evidence)) throw new Error();
                maintenanceNode(original, "strong", "원문 · 공유 대상에서 제외");
                for (const { before, after } of item.entries) {
                    for (const [title, value] of [["변경 전", before], ["변경 후", after]]) {
                        maintenanceNode(original, "p", title);
                        maintenanceNode(original, "pre", value ? JSON.stringify(value, null, 2) : "쩜 없음");
                    }
                }
                item.evidence.forEach(({ role, text }, i) => maintenanceNode(original, "p",
                    (i + 1) + ". " + (role === "assistant" ? "AI" : "사용자") + " · " + text));
                local.textContent = "원문 닫기";
                local.setAttribute("aria-expanded", "true");
            }));
            local.setAttribute("aria-expanded", "false");
            view.append(original);
            if (record.shared || record.revokePending) return;
            const evidence = maintenanceNode(view, "fieldset");
            maintenanceNode(evidence, "legend", "함께 보낼 근거 발화 · 선택 사항");
            if (!choices.length) maintenanceNode(evidence, "p", "이 기록에 연결된 발화가 없어요.");
            const checks = choices.map(({ role, text }, i) => {
                const label = maintenanceNode(evidence, "label");
                const check = maintenanceNode(label, "input");
                check.type = "checkbox";
                check.autocomplete = "off";
                label.append((i + 1) + ". " + (role === "assistant" ? "AI" : "사용자") + " · " + text);
                return check;
            });
            evidence.addEventListener("change", () => preview.replaceChildren());
            maintenanceButton(view, "공유할 내용 미리보기", () => run(async () => {
                hideOriginal();
                preview.replaceChildren();
                const evidenceIndexes = checks.flatMap((box, index) => box.checked ? [index] : []);
                if (evidenceIndexes.length > 128) return "근거 발화는 128개까지 선택할 수 있어요.";
                const result = await request("preview", { id, evidenceIndexes });
                if (!result.previewToken || !Array.isArray(result.preview?.entries) || !Array.isArray(result.preview?.evidence) ||
                    result.preview.evidence.length !== evidenceIndexes.length) throw new Error();
                maintenanceNode(preview, "strong", "공유 미리보기 · 근거 발화 " + evidenceIndexes.length + "개");
                diagnosticComparison(preview, result.preview.entries, true);
                for (const { role, text } of result.preview.evidence) {
                    maintenanceNode(preview, "p", (role === "assistant" ? "AI" : "사용자") + " · " + text);
                }
                const exact = maintenanceNode(preview, "details");
                maintenanceNode(exact, "summary", "전송할 전체 데이터 보기");
                maintenanceNode(exact, "pre", JSON.stringify(result.preview, null, 2));
                maintenanceNode(preview, "p", "공유하면 개발팀이 위 내용을 최대 24시간 동안 볼 수 있어요. 5분이 지나면 미리보기를 다시 열어 주세요.");
                maintenanceButton(preview, "24시간 공유", () => run(async () => {
                    const selected = checks.flatMap((box, index) => box.checked ? [index] : []);
                    if (String(selected) !== String(evidenceIndexes) || !preview.isConnected || !preview.hasChildNodes()) throw new Error();
                    await request("share", { id, previewToken: result.previewToken, confirmed: true });
                    preview.replaceChildren();
                    await refresh(id);
                    return "공유를 시작했어요. 이 기록에서 언제든지 취소할 수 있어요.";
                }), true);
                preview.scrollIntoView({ block: "start" });
            }));
            view.append(preview);
        }

        async function refresh(selectedId) {
            const result = await request("status");
            if (!Array.isArray(result.records)) throw new Error();
            content.replaceChildren();
            if (result.issue === "DIAGNOSTIC_TOO_LARGE") maintenanceNode(content, "p", "크기 제한을 넘긴 기록은 전송할 수 없어요.");
            else if (!result.available) maintenanceNode(content, "p", "진단 기록을 열 수 없어요. 이 컴퓨터의 잠금을 풀거나 복구 파일을 사용해 주세요.");
            if (result.online === false) maintenanceNode(content, "p", "이 컴퓨터에 있는 기록만 표시해요. 연결을 복구한 뒤 공유 상태를 다시 확인해 주세요.");
            if (result.pending > 0) {
                maintenanceNode(content, "p", "전송 대기 중 · " + result.pending + "건");
                maintenanceButton(content, "대기 중인 전송 다시 시도", () => run(async () => {
                    await request("flush");
                    await refresh();
                }));
            }
            if (!result.records.length) {
                if (result.available) maintenanceNode(content, "p", "아직 쩜 변경 기록이 없어요.");
                return;
            }
            const list = maintenanceNode(content, "select", undefined, "form-input");
            list.setAttribute("aria-label", "진단 기록 선택");
            for (const entry of result.records) {
                const option = maintenanceNode(list, "option", diagnosticTime(entry.createdAt) +
                    (Number.isSafeInteger(entry.changeCount) ? " · 쩜 " + entry.changeCount + "개" : "") +
                    (entry.revokePending ? " · 공유 취소 대기" : entry.shared ? " · 공유 중" : ""));
                option.value = entry.id;
            }
            if (result.records.some(item => item.id === selectedId)) list.value = selectedId;
            const view = maintenanceNode(content, "div");
            const show = () => read(result.records[list.selectedIndex], view);
            list.addEventListener("change", () => run(show));
            await show();
        }

        maintenanceButton(root, "목록 새로고침", () => run(() => refresh()));
        const recovery = maintenanceNode(root, "details");
        maintenanceNode(recovery, "summary", "진단 기록 복구 파일");
        maintenanceNode(recovery, "p", "진단 기록을 다시 열 때 필요한 파일이에요. 비밀번호는 12자 이상으로 정하고 파일과 따로 보관해 주세요.");
        const password = maintenanceNode(recovery, "input", undefined, "form-input");
        password.type = "password";
        password.autocomplete = "new-password";
        password.placeholder = "복구 파일 비밀번호 · 12자 이상";
        password.setAttribute("aria-label", password.placeholder);
        password.maxLength = 1024;
        const file = document.createElement("input");
        file.type = "file";
        file.accept = ".json";
        file.setAttribute("aria-label", "불러올 진단 복구 파일");
        recovery.addEventListener("toggle", () => {
            if (!recovery.open) { password.value = ""; file.value = ""; }
        });
        const actions = maintenanceNode(recovery, "div", undefined, "maintenance-row");
        function consumePassword() {
            const value = password.value;
            password.value = "";
            if (value.trim().length < 12) throw { code: "DIAGNOSTIC_PASSWORD_REQUIRED" };
            return value;
        }
        maintenanceButton(actions, "복구 파일 저장", () => run(async () => {
            const result = await request("export", { password: consumePassword(), confirmed: true });
            if (typeof result.file !== "string" || !result.file) throw new Error();
            const link = document.createElement("a");
            link.download = "haema-diagnostic-recovery.json";
            link.href = URL.createObjectURL(new Blob([result.file], { type: "application/json" }));
            try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(link.href), 30000); }
            return "브라우저의 다운로드 목록에서 복구 파일을 확인해 주세요.";
        }));
        recovery.append(file);
        maintenanceButton(recovery, "선택한 파일로 복구", () => run(async () => {
            const selected = file.files[0];
            if (!selected || selected.size > 65536 || !selected.size) throw { code: "DIAGNOSTIC_RECOVERY_FAILED" };
            if (!await HAEMA_DIALOG.confirm("이 쩜통의 진단 기록을 열 수 있도록 선택한 복구 파일을 적용할까요?", {
                title: "진단 기록 복구", confirmText: "복구", cancelText: "취소"
            })) return;
            await request("import", { file: await selected.text(), password: consumePassword(), confirmed: true });
            file.value = "";
            await refresh();
            return "복구 파일을 적용했어요.";
        }));
        void run(() => refresh());
    }

    function renderStorageDetails(confirmed, status) {
        const group = (parent, tag, style, text) => {
            const el = document.createElement(tag);
            el.className = style;
            if (text !== undefined) el.textContent = text;
            parent.append(el);
            return el;
        };
        const paths = group(confirmed, "div", "storage-locations");
        function location(icon, label, path) {
            const row = group(paths, "div", "storage-location");
            const heading = group(row, "strong", "storage-location-title");
            group(heading, "span", "storage-location-icon", icon).setAttribute("aria-hidden", "true");
            heading.append(label);
            const value = group(row, "div", "storage-location-path");
            value.dir = "ltr";
            if (!path) {
                value.textContent = "경로 미확인";
                return;
            }
            // Keep folder names together while allowing an oversized segment to wrap.
            for (const segment of path.split(/(?<=[\\/])/)) {
                group(value, "span", "storage-segment", segment);
            }
            const feedback = group(heading, "span", "storage-copy-result");
            feedback.setAttribute("role", "status");
            const copy = group(row, "button", "storage-copy");
            copy.type = "button";
            copy.title = label + " 경로 복사";
            copy.setAttribute("aria-label", copy.title);
            let timer;
            copy.addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(path);
                    feedback.textContent = "복사했어요";
                } catch {
                    if (!value.isConnected) return;
                    const range = document.createRange();
                    range.selectNodeContents(value);
                    const selection = window.getSelection();
                    selection?.removeAllRanges();
                    selection?.addRange(range);
                    feedback.textContent = "직접 복사해 주세요";
                }
                clearTimeout(timer);
                timer = setTimeout(() => { feedback.textContent = ""; }, 2500);
            });
        }
        location("🧠", "장기기억저장소", status.storageRoot);
        location("🪣", "쩜통", status.bucketPath);

        const count = Number.isSafeInteger(status.jjumCount) && status.jjumCount >= 0 ?
            status.jjumCount : status.jjums?.length;
        const version = typeof status.launcherVersion === "string" && /^[\w.-]{1,64}$/.test(status.launcherVersion) ?
            status.launcherVersion : "확인 불가";
        const details = group(confirmed, "dl", "storage-facts");
        details.setAttribute("aria-live", "polite");
        function fact(label, value) {
            const item = group(details, "div", "storage-fact");
            group(item, "dt", "storage-fact-label", label);
            group(item, "dd", "storage-fact-value", value);
        }
        fact("저장된 쩜", count === undefined ? "개수 미확인" : count.toLocaleString("ko-KR") + "개");
        fact("연결 상태", !status.bucketPath ? "실행기 업데이트 필요" :
            status.storageCreated === true ? "새 쩜통 생성 후 연결됨" :
            status.storageCreated === false ? "기존 쩜통 연결됨" : "쩜통 연결됨");
        fact("실행기 버전", version);
    }

    function openModal(previous) {
        const app = document.getElementById("app");
        if (!app) return;
        const existing = document.getElementById("storageModalOverlay");
        if (isOpen(existing)) {
            focusInside(document.getElementById("existingStorageModalOverlay") || existing);
            return;
        }
        // 닫힘 전환 중 재열어도 같은 ID의 폼이 두 개 남지 않는다.
        if (existing) existing.remove();
        const returnFocus = previous?.returnFocus || focusReference(document.activeElement);
        const connected = globalThis.HAEMA_LOCAL_CONNECTION?.status?.().connection === 'connected';
        const platform = globalThis.HAEMA_STORAGE_DOWNLOADS?.detectPlatform?.();
        const showControls = supportsLauncher(platform);
        const pathPlaceholder = { windows: "C:\\Users\\yourname\\Documents\\해마", macos: "/Users/yourname/Documents/해마" }[platform] || "저장할 폴더의 전체 경로";
        const downloadControls = [
            '        <h3 class="form-label" id="storageInstallTitle" tabindex="-1"></h3>',
            '        <div id="storageDownloadChoice">',
            '        <label class="form-label" for="storageDownloadPlatform">내 컴퓨터의 운영체제</label>',
            '        <div class="storage-download-row">',
            '        <select class="form-input" id="storageDownloadPlatform">',
            '          <option value="">운영체제를 선택해 주세요</option>',
            '          <option value="windows">Windows (x64)</option>',
            '          <option value="macos">macOS</option>',
            '        </select>',
            '        <a class="btn" id="storageDownloadLink" role="link" tabindex="0" target="_blank" rel="noopener noreferrer" aria-disabled="true" aria-describedby="storageDownloadNotice">설치 파일 다운로드</a>',
            '        </div>',
            '        <p class="form-hint" id="storageDownloadNotice" role="status"><img src="Resources/haema-design/crying-haema.png" width="32" height="32" alt=""><span id="storageDownloadReason"></span></p>',
            '        </div>',
            '        <figure class="storage-download-location">',
            '          <span class="storage-download-toolbar"><img src="Resources/haema-design/chrome-download-toolbar.png" width="276" height="82" alt="Chrome 주소창 오른쪽에 있는 아래쪽 화살표 버튼"></span>',
            '          <figcaption>받은 ZIP 파일은 브라우저의 다운로드 목록에서 찾을 수 있어요. 그림은 Chrome의 예시예요.</figcaption>',
            '        </figure>',
            '        <p id="storageInstallInstructions" aria-live="polite"></p>',
            '        <div class="input-group">',
            '          <span><button class="btn" id="storageInstallBack" type="button">이전</button></span>',
            '          <span><button class="btn btn-create" id="storageInstallNext" type="button">다음</button></span>',
            '          <span><button class="btn btn-create" id="storageCheckConnection" type="button">연결 다시 확인</button></span>',
            '          <span id="storageResetAction" hidden><button class="btn btn-create" id="storageResetConnection" type="button">저장된 연결 기억 재설정</button></span>',
            '        </div>',
            '        <details id="storageInstalledOptions"><summary>이미 설치하셨나요?</summary>',
            '          <button class="btn" id="storageUseInstalled" type="button">설치된 쩜통 연결 확인</button>',
            '          <button class="btn" id="storageUpdateGuide" type="button">새 폴더에 전체 설치</button>',
            '        </details>',
        ].join("\n");
        const body = !connected ? [
            '      <div class="form-group" id="storageDownloadSetup">',
            downloadControls,
            '      </div>',
        ].join("\n") : [
            '      <div id="storageConfirmedPath" role="group" aria-label="저장소 정보"></div>',
            '      <p id="storageContinueAction" hidden><button class="btn btn-create" id="storageNextApi" type="button">다음 · ② API 연결</button></p>',
            '      <p id="storageRetryAction" hidden><button class="btn" id="storageRetryStatus" type="button">연결 다시 확인</button></p>',
            '      <section id="storageMaintenance" aria-label="실행기와 처리 진단" hidden>',
            '        <div id="storageUpdate" hidden></div>',
            '        <details id="storageDiagnostics" hidden><summary>처리 진단 · 쩜 변경 기록</summary>',
            '          <p>최근 90일간 바뀐 쩜을 확인해요. 개발팀에 공유할 때는 내용을 가린 미리보기만 보내요.</p>',
            '          <div class="maintenance-body"></div>',
            '        </details>',
            '      </section>',
            '      <details id="storageManageOptions">',
            '        <summary id="storageManageSummary">저장 폴더 설정</summary>',
            '      <div class="form-group">',
            '        <label class="form-label" for="storagePathInput">저장소 경로</label>',
            '        <div class="input-group">',
            '          <input type="text" class="form-input" id="storagePathInput" placeholder="' + pathPlaceholder + '" />',
            '          <button class="btn" id="storageFolderSelectBtn" type="button">',
            '            📁 폴더 선택',
            '          </button>',
            '          <button class="btn" id="storageDirectInputBtn" type="button">',
            '            ✏️ 직접 입력',
            '          </button>',
            '          <button class="btn" id="storagePathClearBtn" type="button" style="display: none;">',
            '            ❌ 지우기',
            '          </button>',
            '        </div>',
            '        <div class="form-hint" id="storageFolderHint">',
            '          해마 장기기억 저장소가 생성될 상위 폴더 경로를 입력하거나 폴더를 선택하세요.',
            '        </div>',
            '      </div>',

            '      <div class="form-group">',
            '        <button class="btn btn-create" id="storageCreateBtn" type="button" disabled>',
            '          생성 + 연결',
            '        </button>',
            '        <button class="btn btn-clear" id="storageClearBtn" type="button" style="display: none;">',
            '          캐시 지우기',
            '        </button>',
            '      </div>',

            '      </details>',
            '      <details id="storageDownloadOptions">',
            '        <summary>새 폴더에 전체 설치</summary>',
            downloadControls,
            '      </details>',
        ].join("\n");

        const modalHtml = [
            '<div class="modal-overlay" id="storageModalOverlay">',
            '  <div class="modal" id="storageModal" role="dialog" aria-modal="true" aria-labelledby="storageModalTitle" aria-describedby="storageModalDescription">',
            '    <div class="modal-header">',
            '      <div class="storage-modal-heading">',
            '        <div class="modal-title" id="storageModalTitle">① <span class="storage-modal-bucket" aria-hidden="true"></span>쩜통<span class="storage-modal-bucket" aria-hidden="true"></span> 연결</div>',
            '        <p class="storage-modal-description" id="storageModalDescription">쩜통은 생각의 가장 작은 단위인 ‘쩜’을 내 컴퓨터에 보관하는 해마AI 전용 데이터베이스예요.</p>',
            '      </div>',
            '      <button class="modal-close" id="storageModalClose" type="button" aria-label="쩜통 창 닫기">&times;</button>',
            '    </div>',

            '    <div class="modal-body">',
            renderConnectionFeedback(),
            body,
            renderLauncherFiles(),
            showControls ? renderStorageControls() : '',
            '    </div>',
            '  </div>',
            '</div>',
        ].join("\n");

        app.insertAdjacentHTML("beforeend", modalHtml);

        const overlay = document.getElementById("storageModalOverlay");
        const closeBtn = document.getElementById("storageModalClose");
        if (!overlay || !closeBtn) return;
        overlay.classList.add("active");
        const state = { returnFocus, draft: previous?.draft };
        modalFocus.set(overlay, state);
        showLauncherFiles(overlay, platform);
        closeBtn.addEventListener("click", () => closeModal(overlay));
        bindModalKeyboard(overlay, () => closeModal(overlay));
        if (showControls) bindLauncherClick(overlay.querySelector("#storageWindowsControls"), overlay.querySelector("#storageWindowsHint"));
        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeModal(overlay);
        });

        state.unsubscribe = globalThis.HAEMA_LOCAL_CONNECTION?.subscribe?.(next => {
            if (!isOpen(overlay)) return;
            if ((next.connection === "connected") === connected) {
                if (!connected && (next.connection === "permission-denied" || next.connection === "awaiting-permission" ||
                    globalThis.HAEMA_LOCAL_CONNECTION?.canResetRememberedConnection?.())) installStep = "verify";
                state.renderInstallStep?.();
                return;
            }
            const child = document.getElementById("existingStorageModalOverlay");
            if (modalFocus.get(child)?.parent === overlay) closeExistingModal(child, false);
            state.unsubscribe?.();
            overlay.remove();
            openModal({ returnFocus, draft: state.draft });
        });
        if (!connected) {
            const feedback = connectionFeedback();
            if (feedback.tone !== "idle") installStep = "verify";
            bindDownloads(overlay);
            focusInside(overlay);
            return;
        }

        const downloadOptions = overlay.querySelector("#storageDownloadOptions");
        function openDownloads() {
            if (!downloadOptions.open) return;
            downloadOptions.removeEventListener("toggle", openDownloads);
            updatingInstall = true;
            readyMessageSeen = false;
            rememberStep("download");
            bindDownloads(overlay);
        }
        downloadOptions.addEventListener("toggle", openDownloads);

        const createBtn = overlay.querySelector("#storageCreateBtn");
        const folderSelectBtn = overlay.querySelector("#storageFolderSelectBtn");
        const directInputBtn = overlay.querySelector("#storageDirectInputBtn");
        const pathInput = overlay.querySelector("#storagePathInput");
        const pathClearBtn = overlay.querySelector("#storagePathClearBtn");
        const clearBtn = overlay.querySelector("#storageClearBtn");
        const folderHint = overlay.querySelector("#storageFolderHint");

        const confirmed = overlay.querySelector("#storageConfirmedPath");
        const continueAction = overlay.querySelector("#storageContinueAction");
        const retryAction = overlay.querySelector("#storageRetryAction");
        overlay.querySelector("#storageNextApi").addEventListener("click", () => {
            if (!consoleRef?.isStorageReady() || continueAction.hidden || connectionFeedback().tone !== "ready") return;
            closeModal(overlay);
            consoleRef.openApiKeyModal();
        });
        overlay.querySelector("#storageRetryStatus").addEventListener("click", async function() {
            this.disabled = true;
            state.showStatus(null);
            try { await autoConnectStorage({ userInitiated: true }); } finally { this.disabled = false; }
        });
        const options = overlay.querySelector("#storageManageOptions");
        const storedPath = getStoredPath();
        let selectingFolder = false;
        let submitting = false;
        function busy() {
            const connection = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
            return selectingFolder || submitting || !!pendingInit || folderPhase === "checking" ||
                connection?.connection !== "connected" || connection.connectionOnly === true;
        }
        function syncCreate() {
            const path = pathInput.value.trim();
            const absolute = /^(?:[a-z]:[\\/]|\\\\[^\\]+\\[^\\]+|\/)/i.test(path);
            const invalid = !absolute || /[\u0000-\u001f\u007f]/.test(path);
            createBtn.disabled = busy() || invalid;
            folderSelectBtn.disabled = busy();
            if (invalid && path) {
                folderHint.textContent = "저장할 폴더의 전체 경로를 입력하거나 폴더를 선택해 주세요.";
                folderHint.dataset.pathError = "true";
            } else if (folderHint.dataset.pathError) {
                delete folderHint.dataset.pathError;
                folderHint.textContent = path ? "‘생성 + 연결’을 눌러 주세요." : "저장할 폴더를 선택해 주세요.";
            }
        }
        state.syncCreate = syncCreate;
        function setInitialPath(value) {
            pathInput.value = value;
            pathInput.disabled = !!value;
            folderSelectBtn.textContent = value ? "📁 다시 선택" : "📁 폴더 선택";
            pathClearBtn.style.display = value ? "inline-block" : "none";
            clearBtn.style.display = value ? "inline-block" : "none";
        }
        function keepDraft() {
            syncCreate();
            state.draft = { value: pathInput.value, hint: folderHint.textContent };
        }
        const tools = overlay.querySelector("#storageMaintenance");
        const diagnostics = overlay.querySelector("#storageDiagnostics");
        diagnostics.addEventListener("toggle", () => openDiagnostics(diagnostics, maintenance));
        state.showStatus = status => {
            const ready = status?.connected === true && !!consoleRef?.isStorageReady?.() && !!consoleRef.storageIdentity &&
                status.storageRoot === consoleRef.storageIdentity.storageRoot && status.storageId === consoleRef.storageIdentity.storageId;
            continueAction.hidden = !ready || !status.bucketPath;
            retryAction.hidden = !["reload-required", "unavailable"].includes(status?.state);
            overlay.querySelector("#storageRetryStatus").textContent = reloadRequired ? "쩜통 다시 불러오기" : "저장 폴더 연결 다시 확인";
            tools.hidden = !ready || !currentLauncher(maintenance);
            if (tools.hidden || state.target !== maintenance) {
                diagnostics.open = false;
                diagnostics.querySelector(".maintenance-body").replaceChildren();
                tools.querySelector("#storageUpdate").replaceChildren();
            }
            state.target = maintenance;
            if (!tools.hidden) {
                diagnostics.hidden = !maintenance.supported || maintenance.phase === "mismatch";
                renderUpdate(maintenance);
            }
            confirmed.hidden = !ready;
            confirmed.replaceChildren();
            if (ready) {
                renderStorageDetails(confirmed, status);
                if (!state.draft) setInitialPath(status.storageRoot);
            } else {
                if (status?.connected === false && retryAction.hidden) options.open = true;
            }
            refreshFeedback();
        };
        setInitialPath(reloadRequired ? "" : storedPath);
        state.showStatus(null);
        if (state.draft) {
            options.open = true;
            pathInput.disabled = false;
            pathInput.value = state.draft.value;
            folderHint.textContent = state.draft.hint;
            pathClearBtn.style.display = pathInput.value ? "inline-block" : "none";
        }
        syncCreate();
        pathInput.addEventListener("input", keepDraft);

        // [📁 폴더 선택] 버튼 클릭
        folderSelectBtn.addEventListener("click", async function() {
            if (busy()) return;
            selectingFolder = true;
            const inputWasDisabled = pathInput.disabled;
            let selected = false;
            try {
                folderSelectBtn.disabled = true;
                directInputBtn.disabled = true;
                pathClearBtn.disabled = true;
                clearBtn.disabled = true;
                pathInput.disabled = true;
                createBtn.disabled = true;
                createBtn.textContent = "폴더 선택 중...";
                selected = await handleFolderSelect(overlay);
                if (selected && isOpen(overlay)) {
                    keepDraft();
                    folderSelectBtn.textContent = "📁 다시 선택";
                    pathClearBtn.style.display = "inline-block";
                }
            } catch (error) {
                if (isOpen(overlay)) await showFailure(error, "폴더 선택을 완료하지 못했어요. 입력한 경로는 그대로 남아 있어요.");
            } finally {
                selectingFolder = false;
                folderSelectBtn.disabled = false;
                directInputBtn.disabled = false;
                pathClearBtn.disabled = false;
                clearBtn.disabled = false;
                pathInput.disabled = selected ? false : inputWasDisabled;
                syncCreate();
                createBtn.textContent = "생성 + 연결";
            }
        });

        // [✏️ 직접 입력] 버튼 클릭
        directInputBtn.addEventListener("click", function() {
            pathInput.disabled = false;
            pathInput.focus();
            folderHint.textContent = "실제 절대 경로를 직접 입력해주세요.";
            folderHint.style.color = "";
            folderHint.style.fontWeight = "normal";
            keepDraft();
        });

        // 지우기 버튼 클릭
        pathClearBtn.addEventListener("click", function() {
            pathInput.value = "";
            pathInput.disabled = false;
            folderSelectBtn.textContent = "📁 폴더 선택";
            pathClearBtn.style.display = "none";
            folderHint.textContent = "해마 장기기억 저장소가 생성될 상위 폴더 경로를 입력하거나 폴더를 선택하세요.";
            keepDraft();
        });

        // 캐시 지우기 버튼 클릭
        clearBtn.addEventListener("click", function() {
            clearStoredPath();
            pathInput.value = "";
            pathInput.disabled = false;
            folderSelectBtn.textContent = "📁 폴더 선택";
            pathClearBtn.style.display = "none";
            clearBtn.style.display = "none";
            folderHint.textContent = "캐시가 지워졌습니다. 새로운 저장소를 설정하세요.";
            keepDraft();
        });

        createBtn.addEventListener("click", async function() {
            syncCreate();
            if (createBtn.disabled) return;
            const storagePath = pathInput.value.trim();
            submitting = true;
            syncCreate();
            createBtn.textContent = "처리 중...";

            try {
                // 직접입력 방식 사용
                const result = await handleDirectInput(storagePath);
                if (result.stale || !isOpen(overlay)) return;

                if (result.exists) {
                    // 기존 저장소 존재 - 중첩 모달 표시
                    showExistingStorageModal(result.path, overlay, createBtn);
                } else await finishStorageSelection(overlay);

            } catch (error) {
                if (!isOpen(overlay)) return;

                await showFailure(error, "저장소 연결을 완료하지 못했어요. 입력한 경로는 그대로 남아 있어요.");
            } finally {
                submitting = false;
                syncCreate();
                createBtn.textContent = "생성 + 연결";
            }
        });
        focusInside(overlay);
        void autoConnectStorage();
    }

    async function finishStorageSelection(overlay) {
        const status = await autoConnectStorage({ userInitiated: true });
        if (status?.connected !== true || !isOpen(overlay)) return;
        modalFocus.get(overlay).draft = null;
        modalFocus.get(overlay).showStatus(status);
        overlay.querySelector("#storageManageOptions").open = false;
        overlay.querySelector("#storageNextApi").focus();
    }

    function closeModal(overlay) {
        if (isOpen(overlay)) {
            if (overlay.querySelector("#storageContinueAction")?.hidden === false) {
                updatingInstall = false;
                readyMessageSeen = false;
                rememberStep("download");
            }
            modalFocus.get(overlay)?.unsubscribe?.();
            const child = document.getElementById("existingStorageModalOverlay");
            if (modalFocus.get(child)?.parent === overlay) closeExistingModal(child, false);
            overlay.classList.remove("active");
            refreshFeedback();
            setTimeout(() => overlay.remove(), 180);
            restoreFocus(modalFocus.get(overlay)?.returnFocus);
        }
    }

    function closeExistingModal(overlay, restore = true) {
        if (!isOpen(overlay)) return;
        const state = modalFocus.get(overlay);
        overlay.classList.remove("active");
        overlay.remove();
        if (restore) restoreFocus(state?.returnFocus, state?.parent);
    }

    // 기존 저장소 중첩 모달 표시
    function showExistingStorageModal(existingPath, parent, trigger) {
        const app = document.getElementById("app");
        if (!app || !isOpen(parent)) return;
        const existing = document.getElementById("existingStorageModalOverlay");
        if (isOpen(existing)) { focusInside(existing); return; }
        const returnFocus = focusReference(trigger || document.activeElement);

        const modalHtml = [
            '<div class="modal-overlay active" id="existingStorageModalOverlay">',
            '  <div class="modal" id="existingStorageModal" role="dialog" aria-modal="true" aria-labelledby="existingStorageModalTitle" tabindex="-1">',
            '    <div class="modal-header">',
            '      <div class="modal-title" id="existingStorageModalTitle">⚠️ 기존 저장소 발견</div>',
            '      <button class="modal-close" id="existingStorageModalClose" type="button" aria-label="기존 저장소 확인 닫기">&times;</button>',
            '    </div>',
            '    <div class="modal-body">',
            '      <div class="haema-modal-character"><img src="Resources/haema-emoji/haema-default.svg" width="104" height="104" alt="" aria-hidden="true"></div>',
            '      <p>이미 해당 위치에 기억 저장소가 있습니다.</p>',
            '      <p>기존 저장소를 연결하시겠습니까, 아니면 새로 만드시겠습니까?</p>',
            '      <div class="form-group">',
            '        <button class="btn" id="existingStorageConnectBtn" type="button">',
            '          기존 저장소 연결',
            '        </button>',
            '        <button class="btn" id="existingStorageCreateBtn" type="button">',
            '          새로 만들기',
            '        </button>',
            '      </div>',
            '    </div>',
            '  </div>',
            '</div>',
        ].join("\n");

        app.insertAdjacentHTML("beforeend", modalHtml);

        const overlay = document.getElementById("existingStorageModalOverlay");
        const modal = document.getElementById("existingStorageModal");
        const closeBtn = document.getElementById("existingStorageModalClose");
        const connectBtn = document.getElementById("existingStorageConnectBtn");
        const createBtn = document.getElementById("existingStorageCreateBtn");
        modalFocus.set(overlay, { returnFocus, parent });
        bindModalKeyboard(overlay, () => closeExistingModal(overlay));

        closeBtn.addEventListener("click", function() {
            closeExistingModal(overlay);
        });

        overlay.addEventListener("click", function (e) {
            if (e.target === overlay) {
                closeExistingModal(overlay);
            }
        });

        async function submitChoice(connectExisting) {
            const button = connectExisting ? connectBtn : createBtn;
            if (button.disabled) return;
            const label = button.textContent;
            connectBtn.disabled = true;
            createBtn.disabled = true;
            button.textContent = connectExisting ? "연결 중..." : "생성 중...";
            modal.focus({ preventScroll: true });
            try {
                const result = await handleDirectInput(existingPath, !connectExisting, connectExisting);
                if (result.stale || !isOpen(overlay) || !isOpen(parent)) return;
                closeExistingModal(overlay, false);
                await finishStorageSelection(parent);
            } catch (error) {
                if (isOpen(overlay)) await showFailure(error, connectExisting ? "기존 저장소 연결을 완료하지 못했어요." : "새 저장소 생성을 완료하지 못했어요.");
            } finally {
                connectBtn.disabled = false;
                createBtn.disabled = false;
                button.textContent = label;
                if (isOpen(overlay) && document.activeElement === modal) button.focus({ preventScroll: true });
            }
        }
        connectBtn.addEventListener("click", () => submitChoice(true));
        createBtn.addEventListener("click", () => submitChoice(false));
        focusInside(overlay);
    }

    // API 키 이관 함수
    async function migrateApiKeysToStorage() {
        if (typeof ConsoleConfigStore === "undefined" || typeof WebCryptoCipher === "undefined") {
            return;
        }

        try {
            const cipher = new WebCryptoCipher();
            const store = new ConsoleConfigStore(cipher);
            const config = await store.load();

            if (!config.sets || config.sets.length === 0) {
                return;
            }

            // 암호화된 데이터를 서버로 전송
            const encryptedRaw = localStorage.getItem(window.STORAGE_KEY || "haema.console.config.v1");

            if (encryptedRaw) {
                const response = await requestLocal("credentials.save", {
                    encrypted: JSON.parse(encryptedRaw)
                });

                if (response.ok) {
                    // Keep the existing browser profiles available after copying.
                } else {
                }
            }
        } catch (error) {
        }
    }

    return {
        renderHeaderLauncher,
        renderConnectionFeedback,
        bindHeaderLauncher,
        refreshLauncherControls,
        canStartAiFromWeb() { return !launcherControl(aiStartAction, launcherTarget()).disabled; },
        setConsole: setConsole,
        open: openModal,
        resumeOnboarding,
        getPath: getStoredPath,
        autoConnect: autoConnectStorage,
        invalidateChecks() { storageRequestGeneration += 1; folderPhase = "idle"; maintenance = null; },
    };
})();
