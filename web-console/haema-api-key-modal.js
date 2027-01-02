// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30: show the connected provider's discovered models.
// @editedBy YAONG1230 2026-11-23: confirm onboarding settings against the connected store.
// @editedBy YAONG1230 2026-11-20: adapt the open model field to the confirmed runtime mode.
// @editedBy YAONG1230 2026-11-19: preserve the open model picker during refresh.
// @editedBy SherrySherry 2026-11-19
// @editedBy SherrySherry 2026-09-24
// @editedBy YAONG1230 2026-10-07
// @editedBy YAONG1230 2026-10-16
// @editedBy SherrySherry 2026-11-17
// User-selected API profiles and model settings.
const HAEMA_API_KEY_MODAL = (() => {
const keyPlaceholder = "••";
const safeMessages = new WeakMap();
const missingConnections = new WeakSet();
function connectionFailure(error) {
    if (missingConnections.has(error)) return "쩜통 버튼에서 쩜통을 다운로드한 뒤 압축을 풀고 시작 파일을 열어 주세요. 이미 준비했다면 같은 시작 파일을 다시 열어 주세요. 입력한 설정은 그대로 남아 있어요.";
    try {
        const message = globalThis.HAEMA_LOCAL_CONNECTION?.describeFailure?.(error);
        return typeof message === "string" && message ? message : null;
    } catch { return null; }
}
function operationMessage(message, status) {
    const http = Number.isInteger(status) && status >= 100 && status <= 599 ? ` (HTTP ${status})` : "";
    return message + http;
}
function safeError(message, status) {
    const error = new Error("API_CONFIGURATION_OPERATION_FAILED");
    safeMessages.set(error, operationMessage(message, status));
    return error;
}
function safeFailure(error, fallback) { return safeMessages.get(error) || fallback; }
async function notifyConnectionFailure(error) {
    const message = connectionFailure(error);
    if (!message) return false;
    if (consoleRef) consoleRef.statusText = "⚠️ " + message;
    const connection = globalThis.HAEMA_LOCAL_CONNECTION;
    const state = connection?.status?.();
    const openDownload = (!connection || state?.connection === 'setup-required' && !state.remembered)
        && globalThis.HAEMA_STORAGE_MODAL?.open;
    const reconnect = openDownload || globalThis.HAEMA_RECONNECT_LOCAL;
    await HAEMA_DIALOG.alert(message, { title: '실행 프로그램 연결을 확인해 주세요', tone: 'warning',
        ...(typeof reconnect === 'function' ? { confirmText: openDownload ? '쩜통 다운로드' : '다시 연결', onConfirm: reconnect } : {}) });
    return true;
}
function requestLocal(operation, input = {}, settings) {
    const connection = globalThis.HAEMA_LOCAL_CONNECTION;
    if (!connection || typeof connection.request !== "function") {
        const error = new Error("CONNECTION_REQUIRED");
        missingConnections.add(error);
        throw error;
    }
    return connection.request(operation, input, settings);
}
    const PROVIDER_BASE_URLS = {
        openai: "https://api.openai.com/v1",
        anthropic: "https://api.anthropic.com",
        google: "https://generativelanguage.googleapis.com",
        groq: "https://api.groq.com",
        upstage: "https://api.upstage.ai/v1/solar",
        grok: "https://api.x.ai/v1",
        deepseek: "https://api.deepseek.com",
        openrouter: "https://openrouter.ai/api/v1",
        ollama: "http://127.0.0.1:11434/v1",
        lmstudio: "http://127.0.0.1:1234/v1",
        "openai-compatible": "https://api.openai.com/v1"
    };

// =========================================================
// 2. 내부 상태
// =========================================================
// 콘솔 참조는 선택적으로 전달받는다.
// 전달받으면 저장 완료 후 상태 텍스트 갱신이나 모달 닫기 등을 콘솔과 맞출 수 있다.
let consoleRef = null;

// 로컬 서버 저장 엔드포인트
// =========================================================
// 3. 콘솔 참조 연결
// =========================================================
// haema-console.js에서 이 파일을 사용할 때 호출한다.
// 예: HAEMA_API_KEY_MODAL.setConsole(HAEMA_CONSOLE)
function setConsole(consoleObj) {
    if (!consoleObj) {
        consoleRef = null;
        return;
    }
    consoleRef = consoleObj;
}

// =========================================================
// 유틸리티 함수
// =========================================================
function getDefaultBaseUrl(provider) {
    return PROVIDER_BASE_URLS[provider] || "";
}

// Providers append paths such as /models or /chat/completions to this base.
function safeBaseUrl(value) {
    if (!value) return '';
    if (typeof value !== 'string' || /[?#\\\u0000-\u001f\u007f]/.test(value)) return null;
    try {
        const url = new URL(value);
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? value : null;
    } catch { return null; }
}
const baseUrlNotice = 'Base URL에는 http(s) 주소와 경로만 입력해 주세요. 인증 키는 API 키 입력칸에 넣어 주세요.';

function isLocalProvider(provider) {
    return provider === "ollama" || provider === "lmstudio";
}

function isSetupOnlyRuntime() {
    const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
    return state?.connection === "connected" && state.runtimeMode === "setup-only";
}

// 선택한 제공자의 모델 목록을 확인한다.
function supportsCatalogue(provider) {
    return consoleRef?.apiModelCatalogue === true && ["openai", "anthropic", "google", "groq", "grok", "deepseek", "upstage", "openai-compatible"].includes(provider);
}

// The deadline includes session recovery and reading the response body.
const modelTimeout = "15초 동안 모델 응답이 없어요. 실행 창과 네트워크 연결을 확인하고 ‘모델 다시 조회’를 눌러 주세요.";
const writeTimeout = "저장 결과를 확인하지 못했어요. API 연결 창을 다시 열어 현재 설정을 확인해 주세요.";
async function withDeadline(controller, read, message = modelTimeout) {
    const signal = controller.signal;
    let timer;
    const cancelled = new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        timer = setTimeout(() => controller.abort(safeError(message)), 15000);
    });
    try {
        return await Promise.race([read(signal), cancelled]);
    } finally {
        clearTimeout(timer);
    }
}

function readSettings() {
    return withDeadline(new AbortController(), async signal => {
        const response = await requestLocal("settings.status", {}, { signal });
        if (!response.ok) throw safeError("AI 설정 상태를 확인하지 못했어요.", response.status);
        return response.json();
    }, "현재 설정을 확인하지 못했어요. API 연결 창을 다시 열어 주세요.");
}

async function readModels(input, signal) {
    const response = await requestLocal("models.list", input, { signal });
    if (!response.ok) {
        const message = {
            401: "인증을 확인할 수 없어요. API 키와 실행기 연결을 확인해 주세요.",
            403: "모델 목록에 접근할 권한이 없어요. 키의 권한을 확인해 주세요.",
            429: "요청 한도에 도달했어요. 잠시 후 다시 조회해 주세요."
        }[response.status];
        throw safeError(message || "모델 목록을 가져오지 못했어요. 제공자와 실행기 연결을 확인해 주세요.", response.status);
    }
    const data = await response.json().catch(() => null);
    if (!data || data.success !== true || !Array.isArray(data.models)) {
        throw safeError("모델 목록 응답을 확인하지 못했어요. 제공자와 키를 확인하고 다시 조회해 주세요.");
    }
    return data.models;
}

// =========================================================
// 5. HTML 이스케이프 헬퍼
// =========================================================
// 모달 콘텐츠 생성 시 XSS 방지를 위해 사용한다.
function escapeHtml(text) {
    if (text == null) return "";
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeAttr(text) {
    if (text == null) return "";
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

// =========================================================
// 6. API 키 모달 콘텐츠 렌더링
// =========================================================
// haema-console.js의 renderModalContent()에서 API 키 모달일 때
// 이 함수를 호출해 HTML을 받아온다.
//
// 입력
// - data: 모달에 표시할 기존 값 객체
//   - keyId, provider, model, baseURL
//
// 출력
// - 모달 body에 넣을 HTML 문자열
function renderModelControl(manual, model) {
    return manual ? `
        <input class="form-input" id="modalApiModel" type="text"
            value="${escapeAttr(model)}" placeholder="모델 ID 입력" autocomplete="off">
        <div class="form-hint">이 실행기에서는 준비 모드의 모델 목록 조회를 지원하지 않아요. 모델 ID를 입력하거나 실행기를 갱신해 주세요.</div>` : `
        <select class="form-select" id="modalApiModel" data-selected-model="${escapeAttr(model)}" hidden>
            <option value="">모델을 선택하세요</option>
        </select>
        <button class="btn btn-small btn-ghost" type="button" id="modalRefreshModels">모델 다시 조회</button>`;
}

function renderApiKeyModalContent(data = {}) {
    // The edit identity belongs to this form, not a previously closed modal.
    editingKeyId = data.keyId || "";
    const savedProvider = data.provider || "";
    const savedModel = data.model || "";
    const savedBaseUrl = safeBaseUrl(data.baseURL) || "";
    const displayedBaseUrl = savedBaseUrl || getDefaultBaseUrl(savedProvider);
    const savedName = data.name || "";

    // 제공자 선택
    const providerOptions = [
        { value: "openai", label: "OpenAI" },
        { value: "anthropic", label: "Anthropic" },
        { value: "google", label: "Google Gemini" },
        { value: "groq", label: "Groq" },
        { value: "upstage", label: "Upstage" },
        { value: "grok", label: "Grok" },
        { value: "deepseek", label: "DeepSeek" },
        { value: "openrouter", label: "OpenRouter" },
        { value: "litellm", label: "LiteLLM" },
        { value: "ollama", label: "Ollama" },
        { value: "lmstudio", label: "LM Studio" },
        { value: "aws-bedrock", label: "AWS Bedrock" },
        { value: "openai-compatible", label: "OpenAI Compatible" },
        { value: "302ai", label: "302.AI" },
        { value: "abacus", label: "Abacus" },
        { value: "custom", label: "직접 입력 (Custom)" }
    ].map(opt => {
        const sel = opt.value === savedProvider ? ' selected' : '';
        return `<option value="${escapeAttr(opt.value)}"${sel}>${escapeHtml(opt.label)}</option>`;
    }).join("");

    const providerSelect = `
        <div class="form-group">
            <label class="form-label" for="modalApiProvider">API 제공자 (Provider)</label>
            <select class="form-select" id="modalApiProvider">
                <option value="">선택하세요</option>
                ${providerOptions}
            </select>
            <div class="form-hint">사용할 API 제공자를 선택하세요.</div>
        </div>
    `;

    // 키 이름 입력칸
    const apiKeyNameInput = `
        <div class="form-group">
            <label class="form-label" for="modalApiKeyName">설정 이름 (선택사항)</label>
            <input class="form-input" id="modalApiKeyName" type="text" maxlength="512"
                value="${escapeHtml(savedName)}"
                placeholder="예: OpenAI 테스트">
            <div class="form-hint">테스트 편의를 위해 API 설정을 구분할 이름을 입력하세요.</div>
        </div>
    `;

    // API 키 입력칸
    const apiKeyInput = `
        <div class="form-group">
            <label class="form-label" id="modalApiKeyLabel" for="modalApiKey">${isLocalProvider(savedProvider) ? "API 키 (선택사항)" : "API 키"}</label>
            <input class="form-input" id="modalApiKey" type="password" autocomplete="off"
                aria-describedby="modalApiKeyHint" placeholder="API 키 입력">
            <div class="form-hint" id="modalApiKeyHint">${isLocalProvider(savedProvider) ? "인증을 설정한 로컬 서버에서만 키를 입력하세요." : "키는 연결된 내 컴퓨터의 실행 프로그램에 저장해요."}</div>
        </div>
    `;

    // 모델 목록은 현재 제공자의 조회 결과로 채운다.
    const modelSelect = `
        <div class="form-group" id="modalModelGroup" hidden>
            <label class="form-label" for="modalApiModel">모델</label>
            <div id="modalModelControl">${renderModelControl(isSetupOnlyRuntime() && !supportsCatalogue(savedProvider), savedModel)}</div>
        </div>
        <div class="form-hint" id="modalApiConnectionStatus" role="status"></div>
    `;

    // Base URL
    const baseUrlGroup = `
        <div class="form-group" id="modalBaseUrlGroup">
            <label class="form-label" for="modalApiBaseUrl">Base URL (선택사항)</label>
            <input class="form-input" id="modalApiBaseUrl" type="url"
                value="${escapeHtml(displayedBaseUrl)}"
                placeholder="https://api.example.com/v1">
            <div class="form-hint">OpenAI 호환 API나 자체 서버의 Base URL입니다.</div>
        </div>
    `;

    return `
        <section class="form-group" aria-label="현재 쩜통의 API 설정">
            <strong class="form-label">현재 쩜통의 API 설정</strong>
            <div class="form-hint" id="currentApiSettings" role="status">저장된 설정 확인 중…</div>
        </section>
        <form id="modalApiForm" autocomplete="off" method="dialog" novalidate>
            ${apiKeyNameInput}
            ${providerSelect}
            ${baseUrlGroup}
            ${apiKeyInput}
            ${modelSelect}
        </form>
        <div class="form-group">
            <label class="form-label">저장된 연결 설정</label>
            <div class="saved-keys-list" id="savedKeysList">
                <div class="saved-keys-empty">로딩 중...</div>
            </div>
            <div class="form-hint">저장된 설정을 확인하거나 새로 저장할 수 있습니다.</div>
        </div>
    `;
}

// =========================================================
// 7. 저장된 키 목록 렌더링
// =========================================================
// localStorage에 저장된 키 목록을 보여준다.
// 목록이 없으면 안내 문구를 표시한다.
async function renderSavedKeysList() {
    const keys = await getSavedKeys();
    const disconnect = '<button type="button" class="btn btn-small btn-ghost" id="apiDisconnect">API 연결 해제</button>';
    let activeRow = false;
    const cards = keys.map(item => {
        const displayProvider = item.provider || "제공자 없음";
        const displayModel = item.model || "모델 없음";
        const state = savedProfileState(item);
        const stored = storedProfile(item);
        const receipt = stored?.maskedKey || (state === "active" && confirmedProfile()?.maskedKey) || browserKeyHint(item);
        const maskedKey = receipt ? keyHint(receipt) + " · 저장된 키" :
            item.requiresKey ? "키 입력 필요" : isLocalProvider(item.provider) ? "키 없이 연결" : "";
        const isSelected = state === "active" || (!item.requiresKey && item.keyId === activeId());
        const connected = isSelected && !activeRow && sameConnection(item, confirmedProfile());
        if (connected) activeRow = true;
        return `
            <div class="saved-key-item ${isSelected ? "selected" : ""}" data-key-id="${escapeAttr(item.keyId)}">
                <button type="button" class="saved-key-main edit-key-btn" data-key-id="${escapeAttr(item.keyId)}">
                    <span class="saved-key-dot"></span>
                    <span class="saved-key-info">
                        <span class="saved-key-name">${escapeHtml(item.name || "이름 없음")}</span>
                        <span class="saved-key-provider">${connected ? '<span class="saved-key-status">선택됨</span>' : ''}${escapeHtml(displayProvider)}</span>
                        <span class="saved-key-model">${escapeHtml(displayModel)}</span>
                    </span>
                    <span class="saved-key-value">${escapeHtml(maskedKey)}</span>
                </button>
                <div class="saved-key-actions">
                    ${connected ? disconnect : `<button type="button" class="btn btn-small btn-ghost use-key-btn" data-key-id="${escapeAttr(item.keyId)}">사용</button>`}
                    <button type="button" class="btn btn-small btn-ghost edit-key-btn" data-key-id="${escapeAttr(item.keyId)}">편집</button>
                    <button type="button" class="btn btn-small btn-ghost delete-key-btn" data-key-id="${escapeAttr(item.keyId)}">삭제</button>
                </div>
            </div>
        `;
    }).join("");
    // Older launchers may have an active configuration without a list entry.
    if (confirmedProfile() && !activeRow) return cards + `<div class="saved-key-actions">${disconnect}</div>`;
    return cards || '<div class="saved-keys-empty">저장된 연결 설정이 없습니다.</div>';
}

// =========================================================
// 8. API 키 마스킹
// =========================================================
function maskApiKey(key) {
    if (!key) return "";
    const prefix = key.match(/^(?:sk-proj-|sk-svcacct-|sk-ant-|sk-or-v1-|sk-|AIza|xai-|gsk_|hf_)/)?.[0] || "";
    if (key.length <= prefix.length + 8 || !/[A-Za-z0-9._~+=\/-]{4}$/.test(key)) return keyPlaceholder;
    return prefix + keyPlaceholder + "..." + key.slice(-4);
}

function browserKeyHint(item) {
    if (typeof item.apiKey !== "string" || (item.scope && !sameStorageScope(item.scope, currentStorageScope()))) return "";
    return maskApiKey(item.apiKey);
}

// Older launchers used six bullets or a four-character receipt.
function displayMaskedKey(value) {
    if (value === "") return "";
    if (typeof value !== "string") return undefined;
    if (/^(?:\*{1,8}|[^\s]{4}\*{4}[^\s]{4})$/.test(value)) return value;
    if (/^(?:••|••••••)$/.test(value)) return keyPlaceholder;
    return /^(?:sk-proj-|sk-svcacct-|sk-ant-|sk-or-v1-|sk-|AIza|xai-|gsk_|hf_)?(?:••|••••••)\.\.\.[A-Za-z0-9._~+=\/-]{4}$/.test(value)
        ? value.replace("••••••", keyPlaceholder) : undefined;
}

function keyHint(receipt) {
    const value = displayMaskedKey(receipt);
    if (!value || /^\*+$/.test(value)) return keyPlaceholder;
    if (!value.includes("****")) return value;
    const prefix = value.match(/^(?:sk-|AIza|xai-|gsk_|hf_)/)?.[0] || "";
    return /[A-Za-z0-9._~+=\/-]{4}$/.test(value) ? prefix + keyPlaceholder + "..." + value.slice(-4) : keyPlaceholder;
}

function matchesKeyReceipt(key, receipt) {
    const legacy = key.length <= 8 ? "*".repeat(key.length) : key.slice(0, 4) + "****" + key.slice(-4);
    return displayMaskedKey(receipt) === maskApiKey(key) || receipt === legacy;
}

// =========================================================
// 9. 저장된 키 목록 관리
// =========================================================
// 여러 키를 목록 형태로 저장/불러오기/삭제/전환할 수 있게 한다.
// 암호화된 ConsoleConfigStore를 사용한다.

// Preserve other stores and unassigned profiles on disk. Only show confirmed matches.
const profilesKey = 'haema_api_profile_metadata_v1';
function readProfileMetadata() {
    const parsed = JSON.parse(localStorage.getItem(profilesKey) ?? '[]');
    if (!Array.isArray(parsed) || parsed.some(item => !item || typeof item.keyId !== 'string' ||
        typeof item.provider !== 'string' || typeof item.model !== 'string' || typeof item.requiresKey !== 'boolean' ||
        (item.metadataOnly !== undefined && typeof item.metadataOnly !== 'boolean'))) {
        throw safeError('저장된 연결 설정 목록을 읽지 못했어요.');
    }
    return parsed;
}
function matchesProfile(keyId, scope) {
    return item => item?.keyId === keyId && sameStorageScope(item?.scope, scope);
}

async function getSavedKeys() {
    const scope = currentStorageScope();
    if (!scope) return [];
    const profiles = await getLegacyKeys(scope);
    if (!sameStorageScope(scope, currentStorageScope())) return [];
    for (const item of readProfileMetadata()) {
        if (sameStorageScope(item.scope, scope)) profiles.set(item.keyId, item);
    }
    const store = profileStore();
    for (const row of store?.rows || []) {
        const existing = profiles.get(row.keyId);
        const previous = sameStorageScope(existing?.scope, store.scope) && sameConnection(row, existing) ? existing.name : "";
        profiles.set(row.keyId, { ...row, name: row.name ?? previous ?? "", scope: store.scope, requiresKey: true });
    }
    return [...profiles.values()];
}

// Only a fresh launcher status can grant access to additional saved keys.
function readProfileStore(config, scope) {
    if (!scope || !Array.isArray(config.savedProfiles)) return null;
    const rows = config.savedProfiles.filter(row => typeof row?.keyId === "string" && row.keyId &&
        typeof row.provider === "string" && typeof row.model === "string" && safeBaseUrl(row.baseUrl) !== null)
        .map(({ keyId, provider, model, baseUrl, maskedKey, name }) => ({
            keyId, provider, model, baseURL: baseUrl || "", maskedKey: displayMaskedKey(maskedKey),
            ...(config.profileNames === true && typeof name === "string" && name.length <= 512 && {name})
        }));
    return { scope, rows, activeId: config.activeProfileId || "", canDisconnect: config.profileDisconnect === true,
        canSaveNames: config.profileNames === true };
}

function profileStore() {
    const store = consoleRef?.apiProfileStore;
    return !consoleRef?.apiStatusUnconfirmed && sameStorageScope(store?.scope, currentStorageScope()) ? store : null;
}

function activeId() {
    if (!confirmedProfile()) return "";
    return profileStore()?.activeId || getCurrentKeyId();
}

function storedProfile(item) {
    const store = profileStore();
    return sameStorageScope(store?.scope, item?.scope) &&
        store.rows.find(row => row.keyId === item.keyId && sameConnection(row, item));
}
async function getLegacyKeys(scope) {
    const encrypted = localStorage.getItem('haema.console.config.v1');
    let current;
    if (encrypted) {
        try { current = (await loadEncryptedConfig(encrypted)).config.sets; }
        catch { return new Map(); }
    }
    let previous = [];
    try { previous = readPlainProfiles(localStorage.getItem('haema_api_keys')); }
    catch { /* Encrypted profiles are independent of the older list. */ }
    // Filter before merging by ID. Different stores can reuse the same ID.
    return new Map([...previous, ...(current || [])]
        .filter(item => sameStorageScope(item?.scope, scope))
        .map(item => [item.keyId, item]));
}
function readPlainProfiles(raw) {
    if (!raw) return [];
    const profiles = JSON.parse(raw);
    if (!Array.isArray(profiles) || profiles.some(item => !item || typeof item.keyId !== 'string')) {
        throw safeError('기존 API 프로필 목록을 확인하지 못했어요.');
    }
    return profiles;
}

async function loadEncryptedConfig(raw = localStorage.getItem('haema.console.config.v1')) {
    if (typeof ConsoleConfigStore === "undefined" || typeof WebCryptoCipher === "undefined") {
        throw safeError("암호화된 API 설정 저장소를 사용할 수 없습니다.");
    }

    const cipher = new WebCryptoCipher();
    await cipher.generateSessionKey();
    try {
        const config = raw ? await cipher.decrypt(JSON.parse(raw)) : { sets: [], apiKeySet: null };
        if (!Array.isArray(config?.sets)) throw new Error();
        return { cipher, config };
    } catch {
        throw safeError('기존 API 프로필을 읽을 수 없어요. 해당 프로필을 저장한 탭에서 다시 시도해 주세요.');
    }
}

function persistProfileMetadata(keyItem, isNew, scope) {
    const { keyId, name, provider, model, baseURL, updatedAt } = keyItem;
    const profiles = readProfileMetadata();
    const matches = matchesProfile(keyId, scope);
    const previous = profiles.find(matches);
    const metadataOnly = isNew || previous?.metadataOnly === true ||
        (!localStorage.getItem('haema.console.config.v1') && !localStorage.getItem('haema_api_keys'));
    const next = profiles.filter(item => !matches(item));
    next.push({ keyId, name, provider, model, baseURL, updatedAt, requiresKey: !!keyItem.apiKey || !!keyItem.savedKeyStorageId, metadataOnly, ...(scope && { scope }) });
    localStorage.setItem(profilesKey, JSON.stringify(next));
}

function currentStorageScope() {
    if (!consoleRef?.isStorageReady?.() || consoleRef.storageStatusUnconfirmed) return null;
    const scope = consoleRef.getConversationScope?.();
    if (!scope?.ownerId || !scope.storageRoot || !scope.storageId) return null;
    return { ownerId: scope.ownerId, storageRoot: scope.storageRoot, storageId: scope.storageId };
}

function sameStorageScope(left, right) {
    return !!left && !!right && left.ownerId === right.ownerId &&
        left.storageId === right.storageId && left.storageRoot === right.storageRoot;
}

function checkProfileActionScope(scope) {
    if (scope && !sameStorageScope(scope, currentStorageScope())) {
        throw safeError("쩜통 연결이 바뀌었어요. 현재 쩜통의 설정을 확인한 뒤 다시 시도해 주세요.");
    }
}

function sameConnection(left, right) {
    return !!left?.model && left.model === right?.model && sameEndpoint(left, right.provider, right.baseURL);
}

function sameEndpoint(profile, provider, url) {
    if (!provider || profile?.provider !== provider) return false;
    const base = value => safeBaseUrl(value || getDefaultBaseUrl(provider))?.replace(/\/$/u, "");
    return base(url) !== undefined && base(url) === base(profile.baseURL);
}

function confirmedProfile() {
    const profile = consoleRef?.confirmedApiProfile;
    return consoleRef?.apiConfigured && !consoleRef.apiStatusUnconfirmed && sameStorageScope(profile?.scope, currentStorageScope())
        ? profile : null;
}

let settingsRevision = 0;
let verifiedAiConnection = null;

function invalidateAiConnection() {
    ++settingsRevision;
    verifiedAiConnection = null;
}

// Recheck the saved profile through the launcher. No prompt, key material or turn is sent by the page.
async function checkActiveModel() {
    const proof = captureAiConnection();
    if (!proof) return null;
    const { provider, baseURL, model, scope, maskedKey } = proof.profile;
    if (!supportsCatalogue(provider) || !maskedKey || !model || !scope?.storageId) return null;
    try {
        const models = await withDeadline(new AbortController(), signal => readModels({
            provider, baseUrl: baseURL, catalogue: true, savedKeyStorageId: scope.storageId,
            ...(proof.profile.profileId && { profileId: proof.profile.profileId })
        }, signal));
        if (!isCurrentAiConnection(proof)) return null;
        return models.some(item => item?.id === model) ? 'listed' : 'missing';
    } catch {
        return isCurrentAiConnection(proof) ? 'unavailable' : null;
    }
}

function captureAiConnection() {
    const profile = confirmedProfile();
    const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
    if (!profile || state?.connection !== "connected" || state.runtimeMode !== "full" || !state.aiReady ||
        state.aiPaused || state.settingsUpdating || state.recovering) return null;
    return { profile, revision: settingsRevision };
}

function isCurrentAiConnection(proof) {
    const current = captureAiConnection();
    return !!current && !!proof && proof.revision === current.revision &&
        sameStorageScope(proof.profile.scope, current.profile.scope) &&
        sameConnection(proof.profile, current.profile) && proof.profile.profileId === current.profile.profileId &&
        proof.profile.maskedKey === current.profile.maskedKey;
}

// Only a newly returned model answer verifies the AI. A stored configuration or model list can exist offline.
function confirmAiConnection(proof) {
    if (!isCurrentAiConnection(proof)) return;
    verifiedAiConnection = proof;
    syncOpenForm();
}

async function readBackSettings(item, scope) {
    checkProfileActionScope(scope);
    const saved = await consoleRef.refreshApiStatus();
    checkProfileActionScope(scope);
    if (!saved || saved !== confirmedProfile() || !sameConnection(item, saved) ||
        (item.keyId && saved.profileId && item.keyId !== saved.profileId) ||
        (item.apiKey && !matchesKeyReceipt(item.apiKey, saved.maskedKey))) {
        throw safeError("저장 요청은 받았지만 현재 쩜통에서 같은 설정을 다시 확인하지 못했어요. 입력한 설정을 유지했어요.");
    }
}

function savedProfileState(item) {
    const profile = confirmedProfile();
    if (!item?.requiresKey || !item.keyId || item.keyId !== activeId() || !sameConnection(item, profile)) return "";
    return sameStorageScope(item.scope, profile.scope) ? "active" : "";
}

function keepServerSettings(item) {
    if (consoleRef) consoleRef.statusText = `현재 쩜통의 ${item.provider} / ${item.model} 설정을 그대로 사용해요.`;
}

function getCurrentKeyId() {
    try {
        return localStorage.getItem("haema_current_key_id") || "";
    } catch (e) {
        return "";
    }
}

function setCurrentKeyId(keyId) {
    try {
        localStorage.setItem("haema_current_key_id", keyId || "");
    } catch (e) {
        console.warn("HAEMA_API_KEY_MODAL: 현재 키 ID 저장에 실패했습니다.");
    }
}

function setActiveKeyMetadata(keyItem) {
    localStorage.setItem("haema_api_provider", keyItem.provider || "");
    localStorage.setItem("haema_api_model", keyItem.model || "");
    localStorage.setItem("haema_api_base_url", safeBaseUrl(keyItem.baseURL) || "");
    setCurrentKeyId(keyItem.keyId || "");
}

function clearActiveKeyMetadata() {
    localStorage.removeItem("haema_api_key");
    localStorage.removeItem("haema_api_provider");
    localStorage.removeItem("haema_api_model");
    localStorage.removeItem("haema_api_base_url");
    localStorage.setItem("haema_api_configured", "false");
    setCurrentKeyId("");
}

function resetConnectionForm() {
    editingKeyId = "";
    if (!consoleRef) return;
    consoleRef.apiKeyName = "";
    if (consoleRef.modalMode !== "apiKey") return;
    boundModalBodies.get(document.getElementById("modalBody"))?.cancelLookup();
    consoleRef.modalData = { apiKey: "", name: "", provider: "", baseURL: "", model: "" };
}

async function disconnectApi() {
    const profile = confirmedProfile();
    if (!profile || profileActionBusy) return false;
    if (!profileStore()?.canDisconnect) {
        await HAEMA_DIALOG.alert("저장한 설정을 유지하며 연결을 해제하려면 쩜통 실행기를 업데이트해 주세요.", { tone: "warning" });
        return false;
    }
    setProfileActionBusy(true);
    invalidateAiConnection();
    try {
        const profileId = profile.profileId || verifiedActiveId() || newProfileId();
        // A status request already in flight must not restore the previous selection.
        consoleRef.apiStatusRequest = (consoleRef.apiStatusRequest || 0) + 1;
        await withDeadline(new AbortController(), async signal => {
            const response = await requestLocal("settings.disconnect", {
                savedKeyStorageId: profile.scope.storageId, profileId, ...(!profile.profileId && { legacy: true }),
                ...(!profile.profileId && profileStore()?.canSaveNames && profile.name && { profileName: profile.name })
            }, { signal });
            const body = await response.json().catch(() => null);
            if (!response.ok || body?.success !== true || body.providerConfigured !== false) {
                throw safeError("API 연결 해제를 확인하지 못했어요. 현재 설정을 확인해 주세요.", response.status);
            }
        }, "API 연결 해제 응답이 늦어지고 있어요. 현재 설정을 다시 확인해 주세요.");
        checkProfileActionScope(profile.scope);
        consoleRef.apiStatusRequest++;
        consoleRef.confirmedApiProfile = null;
        consoleRef.apiConfigured = false;
        consoleRef.introductionAvailable = false;
        consoleRef.apiStatusUnconfirmed = true;
        resetConnectionForm();
        try { clearActiveKeyMetadata(); } catch { /* The launcher owns the selection. */ }
        consoleRef.render();
        await consoleRef.refreshApiStatus();
        checkProfileActionScope(profile.scope);
        if (consoleRef.apiStatusUnconfirmed || consoleRef.apiConfigured || !profileStore()?.rows.some(row => row.keyId === profileId)) {
            throw safeError("현재 연결 상태와 저장된 설정을 다시 확인해 주세요.");
        }
        consoleRef.statusText = "API 연결을 해제했어요. 저장한 설정은 다시 사용할 수 있어요.";
        return true;
    } catch (error) {
        if (sameStorageScope(profile.scope, currentStorageScope())) await consoleRef.refreshApiStatus();
        if (!await notifyConnectionFailure(error)) {
            await HAEMA_DIALOG.alert(safeFailure(error, "API 연결 해제를 확인하지 못했어요."), { tone: "warning" });
        }
        return false;
    } finally {
        setProfileActionBusy(false);
    }
}

// =========================================================
// 10. 단일 키 저장
// =========================================================
// 후보 프로필의 암호화를 먼저 확인하고 서버 수락 뒤 프로필과 활성 메타데이터를 저장한다.
// 서버 저장 실패 시 같은 폼의 프로필 ID를 유지해 수동 재시도할 수 있다.
let editingKeyId = "";
let profileActionBusy = false;
let savingApiKey = false;

function newProfileId() {
    return "key_" + crypto.randomUUID();
}

function setProfileActionBusy(busy, saving = busy && savingApiKey) {
    profileActionBusy = busy;
    savingApiKey = saving;
    if (!document.getElementById("modalApiProvider")) return;
    const save = document.getElementById("modalSave");
    if (saving) {
        save?.setAttribute("aria-busy", "true");
        save?.setAttribute("aria-label", "저장 중");
    } else {
        save?.removeAttribute("aria-busy");
        save?.removeAttribute("aria-label");
    }
    for (const id of ["modalClose", "modalCancel"]) {
        const button = document.getElementById(id);
        if (button) button.disabled = saving;
    }
    document.querySelectorAll('#modalBody input, #modalBody select, #savedKeysList button, #modalRefreshModels, #modalSave')
        .forEach(control => { control.disabled = busy; });
    syncOpenForm();
}

async function saveApiKeyModal() {
    if (profileActionBusy) return false;
    const form = boundModalBodies.get(document.getElementById("modalBody"));
    if (!form?.canSave()) return false;
    const provider = document.getElementById("modalApiProvider")?.value;
    let apiKey = document.getElementById("modalApiKey")?.value.trim();
    const baseURL = document.getElementById("modalApiBaseUrl")?.value.trim();
    const model = document.getElementById("modalApiModel")?.value.trim();
    const name = document.getElementById("modalApiKeyName")?.value.trim() || "";
    const setupOnly = isSetupOnlyRuntime();
    const formData = consoleRef?.modalData;
    const targetKeyId = editingKeyId;
    const targetScope = form?.scope ?? currentStorageScope();
    const savedKey = !apiKey && keyReference(provider, baseURL);

    // 입력 검증
    if (safeBaseUrl(baseURL) === null) {
        await HAEMA_DIALOG.alert(baseUrlNotice, { tone: 'warning' });
        return false;
    }
    if (!provider) {
        await HAEMA_DIALOG.alert("API 제공자를 선택해주세요!", { tone: 'warning' });
        return false;
    }
    if (!isLocalProvider(provider) && !apiKey && !savedKey && !hasLegacyKey(provider, baseURL)) {
        await HAEMA_DIALOG.alert("API 키를 입력해주세요!", { tone: 'warning' });
        return false;
    }
    if (!model) {
        await HAEMA_DIALOG.alert(setupOnly ? "모델 ID를 입력해 주세요." : "모델을 선택해주세요!", { tone: 'warning' });
        return false;
    }
    const serverProfile = confirmedProfile();
    if (savedKey && sameConnection({ provider, model, baseURL }, serverProfile)) {
        setProfileActionBusy(true, true);
        try {
            const target = targetKeyId ? (await getSavedKeys()).find(item => item.keyId === targetKeyId) : serverProfile;
            const needsNameSave = profileStore()?.canSaveNames && name &&
                !profileStore().rows.some(row => row.keyId === serverProfile.profileId && row.name === name);
            const reuse = !needsNameSave && (targetKeyId ? savedProfileState(target) && target.name === name :
                (serverProfile.name || "") === name);
            if (reuse) {
                await readBackSettings(target, targetScope);
                keepServerSettings(target);
                form?.markSaved();
                return true;
            }
        } catch (error) {
            await HAEMA_DIALOG.alert(safeFailure(error, "저장된 설정을 다시 확인하지 못했어요."), { tone: "warning" });
            return false;
        } finally {
            setProfileActionBusy(false);
        }
    }
    const modalSaveButton = document.getElementById("modalSave");
    if (modalSaveButton?.disabled) return false;
    setProfileActionBusy(true, true);
    let serverSaved = false;

    try {
        let reusedProfileId = "";
        const savedKeyStorageId = savedKey && (supportsCatalogue(provider) || profileStore()) ? savedKey.savedKeyStorageId : undefined;
        if (savedKeyStorageId) {
            reusedProfileId = savedKey.profileId || verifiedActiveId();
        } else if (!apiKey) {
            apiKey = await existingBrowserKey(provider, baseURL, targetScope);
            checkProfileActionScope(targetScope);
            if (apiKey) reusedProfileId = editingKeyId || activeId();
        }
        const sameKeyedProvider = serverProfile?.provider === provider && serverProfile.maskedKey;
        if ((!isLocalProvider(provider) || sameKeyedProvider || (consoleRef?.modalData?.requiresKey && consoleRef.modalData.provider === provider)) && !apiKey && !savedKeyStorageId) {
            await HAEMA_DIALOG.alert("API 키를 입력해주세요!", { tone: 'warning' });
            return false;
        }
        if (!setupOnly) {
            let validation;
            try {
                validation = await validateProviderConnection(provider, apiKey, baseURL, model, savedKeyStorageId ? savedKey : undefined);
            } catch (error) {
                form.rejectSelection(safeFailure(error, "모델 연결을 확인하지 못했어요. 다시 조회해 주세요."));
                throw error;
            }
            if (!validation.ok) {
                form.rejectSelection(validation.message);
                await notifySaveResult(false, provider, model, false, validation.message);
                return false;
            }
        }

        checkProfileActionScope(targetScope);
        if (!form.active()) return false;
        const keyItem = {
            keyId: targetKeyId || reusedProfileId || newProfileId(),
            name,
            provider,
            model,
            apiKey,
            ...(savedKeyStorageId && { savedKeyStorageId }),
            baseURL: baseURL || "",
            updatedAt: new Date().toISOString()
        };

        // An unreadable profile list must never be replaced by a partial copy.
        readProfileMetadata();
        // Retrying this draft reuses its profile instead of appending a duplicate.
        if (!consoleRef || consoleRef.modalData === formData) {
            editingKeyId = keyItem.keyId;
            if (formData) formData.keyId = keyItem.keyId;
        }
        checkProfileActionScope(targetScope);
        serverSaved = await saveConnectionSettings(keyItem);
        checkProfileActionScope(targetScope);
        if (!serverSaved) {
            await notifySaveResult(false, provider, model, false, "로컬 서버에 API 설정을 저장하지 못했습니다.");
            return false;
        }

        await readBackSettings(keyItem, targetScope);
        persistProfileMetadata(keyItem, !targetKeyId && !reusedProfileId, targetScope);
        setActiveKeyMetadata(keyItem);
        localStorage.setItem("haema_api_configured", "true");

        if (consoleRef) {
            consoleRef.apiKeyName = name;
            if (confirmedProfile()) consoleRef.confirmedApiProfile.name = name;
            if (consoleRef.modalData === formData) consoleRef.modalData = {
                keyId: keyItem.keyId,
                scope: targetScope,
                requiresKey: !!apiKey || !!savedKeyStorageId,
                provider,
                model,
                baseURL: baseURL || "",
                name,
                apiKey: ""
            };
            consoleRef.render();
        }

        form?.markSaved();
        await notifySaveResult(true, provider, model, setupOnly);
        return true;
    } catch (error) {
        if (await notifyConnectionFailure(error)) return false;
        if (serverSaved) {
            const message = safeFailure(error, "저장 요청을 보냈지만 결과를 확인하는 중 문제가 생겼어요. 입력한 설정은 그대로 두었어요.");
            if (consoleRef) consoleRef.statusText = message;
            await HAEMA_DIALOG.alert(message, { title: '저장 결과를 확인해 주세요', tone: 'warning' });
            return false;
        }
        await notifySaveResult(false, provider, model, false, safeFailure(error, "API 설정을 저장하지 못했어요. 입력한 설정을 유지한 채 다시 확인해 주세요."));
        return false;
    } finally {
        setProfileActionBusy(false);
    }
}

async function validateProviderConnection(provider, apiKey, baseUrl, model, reference) {
    const models = await withDeadline(new AbortController(), signal =>
        readModels({ provider, ...(apiKey && { apiKey }), baseUrl, ...reference }, signal));
    if (!models.some(item => item?.id === model)) {
        return { ok: false, message: "이 실행기의 AI 대화에서 선택한 모델을 사용할 수 없어요. 다른 대화 모델을 선택해 주세요." };
    }
    return { ok: true };
}

// =========================================================
// 11. 연결 설정 저장
// =========================================================
// 명시적인 성공 응답을 받은 뒤 선택한 프로필을 반영한다.
async function saveConnectionSettings(keyItem) {
    invalidateAiConnection();
    const controller = new AbortController();
    const form = boundModalBodies.get(document.getElementById("modalBody"));
    try {
        return await withDeadline(controller, signal => sendSettings(keyItem, signal), writeTimeout);
    } catch (error) {
        // A lost acknowledgement is not proof the write failed. Never replay it.
        if (controller.signal.aborted) {
            form?.requireRecheck();
            throw controller.signal.reason;
        }
        throw error;
    }
}

async function sendSettings(keyItem, signal) {
    const store = profileStore();
    const previousProfileId = store && !store.activeId && confirmedProfile()?.maskedKey &&
        (verifiedActiveId() || (keyItem.apiKey && newProfileId()));
    const response = await requestLocal("settings.save", {
        provider: keyItem.provider,
        model: keyItem.model,
        ...(keyItem.apiKey && { apiKey: keyItem.apiKey }),
        baseUrl: keyItem.baseURL,
        ...(keyItem.savedKeyStorageId && { savedKeyStorageId: keyItem.savedKeyStorageId }),
        ...(store && { profileId: keyItem.keyId, savedKeyStorageId: store.scope.storageId }),
        ...(store?.canSaveNames && typeof keyItem.name === "string" && { profileName: keyItem.name.trim() }),
        ...(store?.canSaveNames && previousProfileId && previousProfileId !== keyItem.keyId &&
            confirmedProfile()?.name && { previousProfileName: confirmedProfile().name }),
        ...(previousProfileId && previousProfileId !== keyItem.keyId && { previousProfileId })
    }, { signal });

    if (!response.ok) {
        throw safeError("실행 프로그램에 API 설정을 저장하지 못했어요.", response.status);
    }

    const data = await response.json().catch(() => null);
    if (data?.success !== true) {
        throw safeError("API 설정 저장 완료를 확인할 수 없어요.", response.status);
    }

    return true;
}

// =========================================================
// 12. 저장 결과 안내
// =========================================================
// 상태 텍스트를 유지하고, 연결 실패는 캐릭터 알림으로도 안내한다.
function savedSettingsMessage(provider, model, setupOnly) {
    return setupOnly ? `✅ 이 컴퓨터에 연결 설정을 저장했어요. ${provider} / ${model}의 모델 연결은 아직 확인하지 않았어요.`
        : `✅ 연결 설정 저장 완료: ${provider} / ${model}`;
}
async function notifySaveResult(success, provider, model, setupOnly = false, errorMessage = "") {
    const message = !success
        ? `❌ API 연결 실패: ${errorMessage || "제공자와 Base URL, 필요한 경우 키를 확인해주세요."}`
        : savedSettingsMessage(provider, model, setupOnly);

    if (consoleRef && typeof consoleRef.render === "function") {
        consoleRef.statusText = message;
    } else if (success) {
        await HAEMA_DIALOG.alert(message, { title: '연결 설정을 저장했어요', tone: 'info' });
    }
    if (!success) await HAEMA_DIALOG.alert(message, { title: 'API 연결을 확인해주세요', tone: 'error' });
}

async function refreshConsoleAfterProfileAction(message) {
    if (!consoleRef) {
        await HAEMA_DIALOG.alert(message, { tone: 'info' });
        return;
    }

    const list = document.getElementById("savedKeysList");
    consoleRef.statusText = message;
    if (typeof consoleRef.refreshApiStatus === "function") {
        await consoleRef.refreshApiStatus();
    } else if (typeof consoleRef.render === "function") {
        consoleRef.render();
    }
    if (list && list === document.getElementById("savedKeysList")) await updateSavedList(list);
}

async function clearLocalServerConfig(profile) {
    if (!profile && profileStore()?.rows.length) {
        throw safeError("현재 설정의 키를 구분할 수 없어요. 연결 설정을 다시 열어 주세요.");
    }
    invalidateAiConnection();
    const response = await requestLocal("settings.clear", profile ?
        { profileId: profile.keyId, savedKeyStorageId: profile.scope.storageId } : {});
    const payload = await response.json().catch(() => null);
    return response.ok && payload?.success === true;
}

// =========================================================
// 13. 저장된 키 전환
// =========================================================
// 목록에서 선택한 키로 현재 사용 키를 바꾼다.
async function switchToKey(keyId) {
    if (profileActionBusy) return false;
    setProfileActionBusy(true);
    const targetScope = currentStorageScope();
    try {
        const keys = await getSavedKeys();
        checkProfileActionScope(targetScope);
        const target = keys.find(item => item.keyId === keyId);
        if (!target) {
            await refreshConsoleAfterProfileAction("선택한 API 키를 찾을 수 없습니다.");
            return false;
        }

        if (target.scope && !sameStorageScope(target.scope, targetScope)) {
            await HAEMA_DIALOG.alert("다른 쩜통에 저장한 설정이에요. 그 설정을 저장한 쩜통에서 열어 주세요.", { tone: "warning" });
            return false;
        }
        if (safeBaseUrl(target.baseURL) === null) {
            await HAEMA_DIALOG.alert(baseUrlNotice, { tone: 'warning' });
            return false;
        }
        if (savedProfileState(target)) {
            showProfileForm(target);
            keepServerSettings(target);
            return true;
        }
        const stored = storedProfile(target);
        if (target.requiresKey && !target.apiKey && !stored) {
            showProfileForm(target);
            if (consoleRef) consoleRef.statusText = '이 설정을 적용하려면 API 키를 입력한 뒤 저장해 주세요.';
            document.getElementById('modalApiKey')?.focus?.();
            return false;
        }
        const setupOnly = isSetupOnlyRuntime();
        if (!setupOnly && isLocalProvider(target.provider)) {
            const validation = await validateProviderConnection(target.provider, target.apiKey || "", target.baseURL || "", target.model);
            if (!validation.ok) {
                await notifySaveResult(false, target.provider, target.model, false, validation.message);
                return false;
            }
        }
        checkProfileActionScope(targetScope);
        if (!await saveConnectionSettings(stored ? { ...target, savedKeyStorageId: targetScope.storageId } : target)) {
            await refreshConsoleAfterProfileAction("API 키 전환에 실패했습니다. 로컬 서버 설정을 저장하지 못했습니다.");
            return false;
        }

        checkProfileActionScope(targetScope);
        await readBackSettings(target, targetScope);
        setActiveKeyMetadata(target);
        localStorage.setItem("haema_api_configured", "true");
        showProfileForm(target);
        await refreshConsoleAfterProfileAction(setupOnly ? savedSettingsMessage(target.provider, target.model, true)
            : `✅ 연결 설정 전환 완료: ${target.provider} / ${target.model}`);
        return true;
    } catch (error) {
        if (await notifyConnectionFailure(error)) return false;
        await refreshConsoleAfterProfileAction(safeFailure(error, "연결 설정 전환에 실패했어요."));
        return false;
    } finally {
        setProfileActionBusy(false);
    }
}

// =========================================================
// 14. 저장된 키 삭제
// =========================================================
// 선택한 키를 목록에서 삭제하고, 현재 사용 중이면 단일 키 필드도 비운다.
async function deleteKey(keyId) {
    if (profileActionBusy) return false;
    setProfileActionBusy(true);
    let serverConfigCleared = false;
    let selectedScope;
    function forgetClearedSettings() {
        if (selectedScope && !sameStorageScope(selectedScope, currentStorageScope())) return;
        if (getCurrentKeyId() && getCurrentKeyId() !== keyId) return;
        clearActiveKeyMetadata();
        if (consoleRef) {
            consoleRef.apiConfigured = false;
            consoleRef.confirmedApiProfile = null;
            resetConnectionForm();
        }
    }
    try {
        const scope = currentStorageScope();
        if (!scope) return false;
        const matches = matchesProfile(keyId, scope);
        const metadata = readProfileMetadata().find(matches);
        const legacyKey = 'haema.console.config.v1';
        const store = profileStore();
        const stored = store?.rows.find(item => item.keyId === keyId);
        const skipLegacy = metadata?.metadataOnly === true || (!metadata && !!stored);
        const raw = skipLegacy ? null : localStorage.getItem(legacyKey);
        const legacy = raw ? await loadEncryptedConfig(raw) : null;
        const plainRaw = skipLegacy ? null : localStorage.getItem('haema_api_keys');
        const plain = readPlainProfiles(plainRaw);
        const plainTarget = plain.find(matches);
        const legacyTarget = legacy?.config.sets.find(matches);
        const target = stored ? { ...stored, scope } : metadata || legacyTarget || plainTarget;
        if (!target) {
            await refreshConsoleAfterProfileAction("삭제할 API 키를 찾을 수 없습니다.");
            return false;
        }
        const activeLegacy = matches(legacy?.config.apiKeySet);
        let nextEncrypted;
        if (legacyTarget || activeLegacy) {
            const next = { ...legacy.config, sets: legacy.config.sets.filter(item => !matches(item)) };
            if (activeLegacy) next.apiKeySet = null;
            nextEncrypted = JSON.stringify(await legacy.cipher.encrypt(next));
        }
        function verifyProfileSnapshot() {
            checkProfileActionScope(scope);
            const current = readProfileMetadata().find(matches);
            if (JSON.stringify(current) !== JSON.stringify(metadata) || (!skipLegacy &&
                (localStorage.getItem(legacyKey) !== raw || localStorage.getItem('haema_api_keys') !== plainRaw))) {
                throw safeError('다른 탭에서 API 프로필이 변경됐어요. 목록을 확인한 뒤 다시 시도해 주세요.');
            }
        }
        verifyProfileSnapshot();
        const currentId = activeId();
        const selected = currentId === keyId || !currentId && activeLegacy;
        selectedScope = target.scope;
        if (selected && selectedScope && (!sameStorageScope(selectedScope, currentStorageScope()) ||
            consoleRef.apiStatusUnconfirmed || (consoleRef.apiConfigured && !confirmedProfile()))) {
            throw safeError("이 프로필을 저장한 쩜통을 연결하고 설정 상태를 확인한 뒤 삭제해 주세요.");
        }
        const deletingActiveKey = selected && (!selectedScope || sameConnection(target, confirmedProfile()));
        if ((stored || deletingActiveKey) && !await clearLocalServerConfig(stored && target)) {
            await refreshConsoleAfterProfileAction("실행기에서 키를 지우지 못해 설정을 유지했어요.");
            return false;
        }
        serverConfigCleared = deletingActiveKey;
        verifyProfileSnapshot();
        if (nextEncrypted) localStorage.setItem(legacyKey, nextEncrypted);
        if (plainTarget) localStorage.setItem('haema_api_keys', JSON.stringify(plain.filter(item => !matches(item))));
        if (metadata) {
            localStorage.setItem(profilesKey, JSON.stringify(readProfileMetadata().filter(item => !matches(item))));
        }
        if (deletingActiveKey) forgetClearedSettings();
        else if (selected && getCurrentKeyId() === keyId) setCurrentKeyId("");

        if (editingKeyId === keyId && consoleRef) {
            editingKeyId = "";
            consoleRef.modalData = {};
        }
        const message = stored || deletingActiveKey ? "API 키 삭제 완료" : "브라우저 프로필 삭제 완료";
        await refreshConsoleAfterProfileAction(`🗑️ ${message}: ${target.provider} / ${target.model}`);
        return true;
    } catch (error) {
        if (serverConfigCleared) forgetClearedSettings();
        if (await notifyConnectionFailure(error)) return false;
        await refreshConsoleAfterProfileAction(safeFailure(error, "API 설정 삭제에 실패했어요."));
        return false;
    } finally {
        setProfileActionBusy(false);
    }
}

// =========================================================
// 15. 저장된 키 편집 시작
// =========================================================
// 저장된 프로필의 값을 모달 입력칸에 불러온다.
// 이후 저장하면 같은 keyId를 유지한 채 업데이트된다.
function showProfileForm(target) {
    editingKeyId = target.keyId;
    const name = target.name || target.keyName || "";
    const baseURL = safeBaseUrl(target.baseURL);
    const legacy = !!target.apiKey && baseURL !== null;
    if (consoleRef && typeof consoleRef.render === "function") {
        boundModalBodies.get(document.getElementById("modalBody"))?.cancelLookup();
        consoleRef.modalMode = "apiKey";
        consoleRef.modalData = {
            keyId: target.keyId,
            requiresKey: target.requiresKey === true || legacy,
            name,
            scope: target.scope,
            legacy,
            ...(legacy && { maskedKey: browserKeyHint(target) }),
            provider: target.provider || "",
            baseURL: baseURL || "",
            model: target.model || ""
        };
        consoleRef.statusText = `✏️ API 키 편집 시작: ${name || target.keyId}`;
        consoleRef.render();
    } else {
        document.getElementById("modalApiKeyName").value = name;
        document.getElementById("modalApiKey").value = "";
        document.getElementById("modalApiProvider").value = target.provider || "";
        document.getElementById("modalApiBaseUrl").value = baseURL || getDefaultBaseUrl(target.provider);
        document.getElementById("modalApiModel").dataset.selectedModel = target.model || "";
        void bindEvents();
    }
}

async function startEditingKey(keyId) {
    if (profileActionBusy) return false;
    const body = document.getElementById("modalBody");
    const form = boundModalBodies.get(body);
    const request = Symbol();
    if (form) form.editRequest = request;
    try {
        const keys = await getSavedKeys();
        if (profileActionBusy || (form && (form.editRequest !== request || !form.isReady() || document.getElementById("modalBody") !== body))) return false;
        const target = keys.find(item => item.keyId === keyId);
        if (!target) {
            await refreshConsoleAfterProfileAction("편집할 API 키를 찾을 수 없습니다.");
            return false;
        }

        if (target.scope && !sameStorageScope(target.scope, currentStorageScope())) {
            await HAEMA_DIALOG.alert("다른 쩜통에 저장한 설정이에요. 그 설정을 저장한 쩜통에서 열어 주세요.", { tone: "warning" });
            return false;
        }
        showProfileForm(target);
        return true;
    } catch (error) {
        if (await notifyConnectionFailure(error)) return false;
        await refreshConsoleAfterProfileAction(safeFailure(error, "API 설정 편집을 시작하지 못했어요."));
        return false;
    }
}

// =========================================================
// 16. 모달 이벤트 바인딩
// =========================================================
// 제공자 선택이 바뀌면 모델 드롭다운을 다시 그린다.
// 저장된 키 목록의 사용/편집/삭제 버튼도 여기서 처리한다.
const boundModalBodies = new WeakMap();
const listUpdates = new WeakMap();
const listSignatures = new WeakMap();

function syncOpenForm() {
    boundModalBodies.get(document.getElementById("modalBody"))?.sync();
}

function verifiedActiveId() {
    if (profileStore()?.activeId) return profileStore().activeId;
    try {
        const row = readProfileMetadata().find(matchesProfile(getCurrentKeyId(), currentStorageScope()));
        if (savedProfileState(row) === "active") return row.keyId;
    } catch { /* The active setting may be available without a browser row. */ }
    return "";
}

function keyReference(provider, baseUrl) {
    const store = profileStore();
    const draft = consoleRef?.modalData;
    if (editingKeyId && draft?.keyId === editingKeyId) {
        if (storedProfile(draft) && sameEndpoint(draft, provider, baseUrl)) {
            return { savedKeyStorageId: store.scope.storageId, profileId: editingKeyId };
        }
        if (draft.legacy || !savedProfileState(draft)) return null;
    } else if (editingKeyId && editingKeyId !== verifiedActiveId()) {
        return null;
    }
    const profile = confirmedProfile();
    if (!profile?.maskedKey || !sameEndpoint(profile, provider, baseUrl)) return null;
    return { savedKeyStorageId: profile.scope.storageId, ...(profile.profileId && { profileId: profile.profileId }) };
}

function hasLegacyKey(provider, baseUrl) {
    const draft = consoleRef?.modalData;
    return !!draft?.legacy && draft.keyId === editingKeyId && sameEndpoint(draft, provider, baseUrl) &&
        sameStorageScope(draft.scope, currentStorageScope());
}

// Only older profiles may already have credentials in this browser. Never copy the
// store's masked value into a provider request or reuse a profile across stores.
async function existingBrowserKey(provider, baseUrl, scope) {
    if (!sameStorageScope(scope, currentStorageScope())) return "";
    try {
        if (hasLegacyKey(provider, baseUrl)) {
            const key = (await getLegacyKeys(scope)).get(editingKeyId);
            return sameEndpoint(key, provider, baseUrl) &&
                sameStorageScope(scope, currentStorageScope()) ? key.apiKey || "" : "";
        }
        if (!keyReference(provider, baseUrl)) return "";
        const id = getCurrentKeyId();
        if (!id || editingKeyId && id !== editingKeyId) return "";
        const row = readProfileMetadata().find(matchesProfile(id, scope));
        if (!savedProfileState(row)) return "";
        const key = (await getLegacyKeys(scope)).get(id);
        const profile = confirmedProfile();
        if (!sameStorageScope(scope, profile?.scope) || !key?.apiKey || !keyReference(provider, baseUrl) ||
            key.provider !== provider || (key.baseURL || getDefaultBaseUrl(provider)) !== (baseUrl || getDefaultBaseUrl(provider)) ||
            !matchesKeyReceipt(key.apiKey, profile.maskedKey)) return "";
        return key.apiKey;
    } catch { return ""; }
}

function refreshKeyHint() {
    const provider = document.getElementById("modalApiProvider")?.value;
    const hint = document.getElementById("modalApiKeyHint");
    if (!hint) return;
    const local = isLocalProvider(provider);
    const label = document.getElementById("modalApiKeyLabel");
    if (label) label.textContent = local ? "API 키 (선택사항)" : "API 키";
    const profile = confirmedProfile();
    const endpoint = document.getElementById("modalApiBaseUrl")?.value.trim();
    let message = local ? "인증을 설정한 로컬 서버에서만 키를 입력하세요." : "키는 연결된 내 컴퓨터의 실행 프로그램에 저장해요.";
    const input = document.getElementById("modalApiKey");
    const reference = keyReference(provider, endpoint);
    const stored = !!reference || hasLegacyKey(provider, endpoint);
    const receipt = !reference ? consoleRef?.modalData?.maskedKey :
        reference.profileId && reference.profileId !== profile?.profileId
            ? storedProfile(consoleRef?.modalData)?.maskedKey : profile?.maskedKey;
    if (input) input.placeholder = stored ? keyHint(receipt) : "API 키 입력";
    if (stored) message = input?.value.trim()
        ? "입력을 지우면 저장된 키를 다시 사용해요."
        : "저장된 키를 사용해요. 바꾸려면 새 키를 입력하세요.";
    else if (editingKeyId && !input?.value && !local) message = "이 설정에 쓸 수 있는 키가 없어요. 키를 입력한 뒤 저장해 주세요.";
    if (hint.textContent !== message) hint.textContent = message;
    const list = document.getElementById("savedKeysList");
    if (list && listUpdates.has(list)) {
        const signature = JSON.stringify([currentStorageScope(), profile, profileStore(), getCurrentKeyId()]);
        if (listSignatures.get(list) !== signature) {
            listSignatures.set(list, signature);
            void updateSavedList(list);
        }
    }
}

async function updateSavedList(list) {
    const request = Symbol();
    const scope = currentStorageScope();
    listUpdates.set(list, request);
    list.textContent = "";
    if (!scope) return;
    const current = () => listUpdates.get(list) === request && document.getElementById("savedKeysList") === list &&
        sameStorageScope(scope, currentStorageScope());
    try {
        const html = await renderSavedKeysList();
        if (current()) {
            list.innerHTML = html;
            syncOpenForm();
        }
    } catch {
        if (current()) list.textContent = "기존 설정 목록을 읽지 못했어요.";
    }
}

async function bindEvents() {
    const modalBody = document.getElementById("modalBody");
    if (!modalBody || boundModalBodies.has(modalBody)) return;

    const providerSelect = document.getElementById("modalApiProvider");
    const modelControl = document.getElementById("modalModelControl");
    let modelSelect = document.getElementById("modalApiModel");
    const apiKeyInput = document.getElementById("modalApiKey");
    const baseUrlInput = document.getElementById("modalApiBaseUrl");
    const connectionStatus = document.getElementById("modalApiConnectionStatus");
    if (!providerSelect || !modelControl || !modelSelect || !apiKeyInput || !baseUrlInput) {
        return;
    }
    // Saving is explicit. Native form submission must never carry credentials.
    apiKeyInput.form?.addEventListener("submit", event => event.preventDefault());
    let manualModel = modelSelect.tagName === "INPUT";
    const scope = currentStorageScope();
    function confirmedMode() {
        const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
        if (state?.connection !== "connected" || state.connectionOnly) return null;
        return ["setup-only", "full"].includes(state.runtimeMode) ? state.runtimeMode : null;
    }
    const isReady = () => !consoleRef || !!confirmedMode() && sameStorageScope(scope, currentStorageScope());
    let awaitingScope = false;
    const modelGroup = document.getElementById("modalModelGroup");
    setProfileActionBusy(profileActionBusy);

    const savedKeysList = document.getElementById("savedKeysList");
    let savedListUpdate = Promise.resolve();
    if (savedKeysList) {
        savedKeysList.addEventListener("click", async (event) => {
            if (!isReady() || profileActionBusy || unconfirmedWrite) return;
            if (event.target?.closest("#apiDisconnect")) {
                await disconnectApi();
                return;
            }
            const useBtn = event.target?.closest(".use-key-btn");
            if (useBtn) {
                const keyId = useBtn.getAttribute("data-key-id");
                if (keyId) await switchToKey(keyId);
                return;
            }

            const editBtn = event.target?.closest(".edit-key-btn");
            if (editBtn) {
                const keyId = editBtn.getAttribute("data-key-id");
                if (keyId) await startEditingKey(keyId);
                return;
            }

            const deleteBtn = event.target?.closest(".delete-key-btn");
            if (deleteBtn) {
                const keyId = deleteBtn.getAttribute("data-key-id");
                if (keyId && await HAEMA_DIALOG.confirm("이 연결 설정을 삭제하시겠습니까?", { title: '연결 설정을 삭제할까요?', confirmText: '삭제하기', cancelText: '취소' })
                    && isReady() && document.getElementById("modalBody") === modalBody) {
                    await deleteKey(keyId);
                }
            }
        });

        listSignatures.set(savedKeysList, JSON.stringify([scope, confirmedProfile(), profileStore(), getCurrentKeyId()]));
        savedListUpdate = updateSavedList(savedKeysList);
    }

    let previousBaseUrl = baseUrlInput.value.trim();
    let modelRequestVersion = 0;
    let modelRefreshTimer = null;
    let typedLookup = null;

    function clearConnectionSelection() {
        apiKeyInput.value = "";
        modelSelect.dataset.selectedModel = "";
        if (manualModel) modelSelect.value = "";
        else modelSelect.innerHTML = '<option value="">모델을 선택하세요</option>';
    }

    function connectionSnapshot() {
        const provider = providerSelect.value, baseUrl = baseUrlInput.value.trim();
        const reference = keyReference(provider, baseUrl);
        return { provider, apiKey: apiKeyInput.value.trim(), baseUrl, reference,
            savedKey: !!reference || hasLegacyKey(provider, baseUrl) };
    }

    let modelController = null;
    let modelState = "idle";
    const listedModels = new Set();
    let unconfirmedWrite = false;
    const active = () => document.getElementById("modalBody") === modalBody &&
        (!consoleRef || consoleRef.modalMode === "apiKey" && consoleRef.modalData === draft);
    const draft = consoleRef?.modalData;

    function cancelLookup() {
        ++modelRequestVersion;
        typedLookup = null;
        clearTimeout(modelRefreshTimer);
        modelRefreshTimer = null;
        modelController?.abort();
        modelController = null;
        modelState = "idle";
        listedModels.clear();
    }

    function canDiscover(snapshot) {
        return !!snapshot.provider && !/^\*+$/.test(snapshot.apiKey) && !displayMaskedKey(snapshot.apiKey) &&
            (isLocalProvider(snapshot.provider) || !!snapshot.apiKey || snapshot.savedKey);
    }

    function canSave() {
        if (!active() || !isReady() || profileActionBusy || unconfirmedWrite) return false;
        const snapshot = connectionSnapshot();
        if (!canDiscover(snapshot) || safeBaseUrl(snapshot.baseUrl) === null) return false;
        if (manualModel && snapshot.reference && !snapshot.apiKey && !profileStore()) return false;
        if (!snapshot.apiKey && isLocalProvider(snapshot.provider) &&
            (draft?.requiresKey && draft.provider === snapshot.provider ||
            confirmedProfile()?.provider === snapshot.provider && confirmedProfile()?.maskedKey) && !snapshot.savedKey) return false;
        const value = modelSelect.value.trim();
        if (!value || modelGroup.hidden) return false;
        return manualModel || (modelState === "ready" && listedModels.has(value));
    }

    function syncControls() {
        if (!active()) return;
        const save = document.getElementById("modalSave");
        if (save) save.disabled = !canSave();
        const busy = modelState === "loading";
        modelControl.setAttribute("aria-busy", String(busy));
        modelSelect.disabled = profileActionBusy || !isReady() || (!manualModel && modelState !== "ready");
        const refresh = modelControl.querySelector("#modalRefreshModels");
        if (refresh) {
            refresh.disabled = busy || profileActionBusy || !isReady() || !canDiscover(connectionSnapshot()) ||
                safeBaseUrl(baseUrlInput.value.trim()) === null;
            refresh.textContent = busy ? "모델 조회 중…" : "모델 다시 조회";
        }
    }

    function resetOptions() {
        if (manualModel) return;
        const selected = modelSelect.value || modelSelect.dataset.selectedModel || "";
        modelSelect.dataset.selectedModel = selected;
        modelSelect.replaceChildren(new Option("모델을 선택하세요", ""));
        if (selected) modelSelect.append(new Option(selected, selected, false, true));
        modelSelect.hidden = !selected;
    }

    function selectionHint() {
        if (manualModel) {
            const snapshot = connectionSnapshot();
            if (snapshot.reference && !snapshot.apiKey && !profileStore()) return "기존 설정은 ‘다음’으로 계속할 수 있어요. 설정을 바꾸려면 실행기를 업데이트해 주세요.";
            return modelSelect.value.trim() ? "" : "저장할 모델 ID를 입력해 주세요.";
        }
        if (!modelSelect.value) return listedModels.size + "개 모델을 찾았어요. 사용할 모델을 선택해 주세요.";
        return supportsCatalogue(providerSelect.value) ? "이 키로 조회한 모델이에요. AI 대화 지원 여부는 모델마다 달라요." :
            "실행기가 제공하는 모델 목록이에요.";
    }

    async function refreshModelOptions(version, snapshot) {
        const current = () => version === modelRequestVersion && active() && isReady();
        if (!current()) return;
        const controller = new AbortController();
        modelController = controller;
        modelState = "loading";
        connectionStatus.textContent = "모델 목록을 조회하고 있어요. 최대 15초 걸려요.";
        syncControls();
        try {
            const models = await withDeadline(controller, async signal => {
                const { provider, baseUrl } = snapshot;
                let { apiKey } = snapshot;
                const catalogue = supportsCatalogue(provider);
                const reference = (catalogue || profileStore()) && snapshot.reference;
                if (!apiKey && snapshot.savedKey && !reference) {
                    apiKey = await existingBrowserKey(provider, baseUrl, scope);
                    if (!apiKey) throw safeError("저장된 설정은 ‘다음’으로 계속할 수 있어요. 다른 모델을 조회하려면 키를 입력해 주세요.");
                }
                if (signal.aborted || !current()) return [];
                return readModels({
                    provider, baseUrl, ...(apiKey && { apiKey }),
                    ...(catalogue && { catalogue: true }),
                    ...(!apiKey && reference)
                }, signal);
            });
            if (!current()) return;
            const options = document.createDocumentFragment();
            for (const model of models) {
                const id = typeof model?.id === "string" ? model.id.trim() : "";
                if (!id || listedModels.has(id)) continue;
                listedModels.add(id);
                options.append(new Option(typeof model.name === "string" && model.name.trim() || id, id));
            }
            if (!listedModels.size) throw safeError("사용 가능한 모델이 없어요. 제공자와 키의 모델 권한을 확인한 뒤 다시 조회해 주세요.");
            const selected = modelSelect.dataset.selectedModel;
            modelSelect.replaceChildren(new Option("모델을 선택하세요", ""), options);
            if (selected && !listedModels.has(selected)) {
                const missing = new Option(selected, selected);
                missing.disabled = true;
                modelSelect.append(missing);
            }
            modelSelect.value = selected;
            modelSelect.hidden = false;
            modelState = "ready";
            connectionStatus.textContent = selected && !listedModels.has(selected)
                ? "저장된 모델을 현재 목록에서 찾지 못했어요. 다른 모델을 선택해 주세요." : selectionHint();
        } catch (error) {
            if (!current()) return;
            modelState = "failed";
            connectionStatus.textContent = connectionFailure(error) || safeFailure(error, "모델 목록을 확인하지 못했어요. 다시 조회해 주세요.");
        } finally {
            if (version === modelRequestVersion) {
                modelController = null;
                syncControls();
            }
        }
    }

    function scheduleModelRefresh(intent = "auto") {
        const snapshot = connectionSnapshot();
        // Autofill and blur can repeat the input event. Do not clear a pending or
        // completed list for the same value. Manual refresh always takes priority.
        if (intent === "auto" && typedLookup && snapshot.apiKey === typedLookup.apiKey &&
            snapshot.provider === typedLookup.provider && snapshot.baseUrl === typedLookup.baseUrl) return;
        cancelLookup();
        const discover = canDiscover(snapshot);
        modelGroup.hidden = !isReady() || (!discover && !modelSelect.dataset.selectedModel && !modelSelect.value);
        resetOptions();
        if (!isReady()) {
            syncControls();
            return;
        }
        if (!snapshot.provider) connectionStatus.textContent = "API 제공자를 선택해 주세요.";
        else if (safeBaseUrl(snapshot.baseUrl) === null) connectionStatus.textContent = baseUrlNotice;
        else if (!discover) connectionStatus.textContent = "API 키를 입력하면 모델을 고를 수 있어요.";
        else if (manualModel) connectionStatus.textContent = selectionHint();
        else {
            const version = modelRequestVersion;
            if (snapshot.apiKey) typedLookup = snapshot;
            if (intent === "now") return void refreshModelOptions(version, snapshot);
            connectionStatus.textContent = "모델 조회를 준비하고 있어요.";
            modelRefreshTimer = setTimeout(() => refreshModelOptions(version, snapshot), snapshot.apiKey ? 600 : 300);
        }
        syncControls();
    }

    providerSelect.addEventListener("change", () => {
        clearConnectionSelection();
        baseUrlInput.value = getDefaultBaseUrl(providerSelect.value);
        previousBaseUrl = baseUrlInput.value.trim();
        sync();
        refreshKeyHint();
        scheduleModelRefresh();
    });
    apiKeyInput.addEventListener("input", event => {
        if (event.isComposing) { cancelLookup(); syncControls(); return; }
        scheduleModelRefresh();
        refreshKeyHint();
    });
    apiKeyInput.addEventListener("compositionend", () => scheduleModelRefresh());
    apiKeyInput.addEventListener("change", () => scheduleModelRefresh());
    baseUrlInput.addEventListener("input", () => {
        if (baseUrlInput.value.trim() !== previousBaseUrl) clearConnectionSelection();
        previousBaseUrl = baseUrlInput.value.trim();
        sync();
        refreshKeyHint();
        scheduleModelRefresh();
    });
    function recordModelSelection(event) {
        if (event.target !== modelSelect) return;
        modelSelect.dataset.selectedModel = modelSelect.value || "";
        if (isReady() && safeBaseUrl(baseUrlInput.value.trim()) !== null) connectionStatus.textContent = selectionHint();
        syncControls();
        refreshKeyHint();
    }
    modelControl.addEventListener("input", recordModelSelection);
    modelControl.addEventListener("change", recordModelSelection);
    modelControl.addEventListener("keydown", event => {
        if (event.key === "Escape" && !manualModel && globalThis.CSS?.supports?.("selector(select:open)") && modelSelect.matches(":open")) {
            event.stopPropagation();
        }
    });
    modelControl.addEventListener("click", event => {
        if (!profileActionBusy && modelState !== "loading" && event.target.closest("#modalRefreshModels")) scheduleModelRefresh("now");
    });

    const next = document.getElementById("apiOnboardingNext");
    const currentSettings = document.getElementById("currentApiSettings");
    let formEdited = !!editingKeyId;
    let hydratedProfile = null;
    let unsavedEdits = false;
    const markEdited = () => { formEdited = true; unsavedEdits = true; next.hidden = true; };
    modalBody.addEventListener("input", markEdited);
    modalBody.addEventListener("change", markEdited);
    next.addEventListener("click", () => {
        if (!unconfirmedWrite && !unsavedEdits && !profileActionBusy && isReady() && confirmedProfile()) consoleRef.openIntroduction(true);
    });

    function sync() {
        const mode = confirmedMode();
        const available = isReady();
        const profile = available ? confirmedProfile() : null;
        let summary = !available || consoleRef?.apiStatusUnconfirmed
            ? "현재 쩜통의 저장된 설정을 확인하지 못했어요." : "이 쩜통에 저장된 API 설정이 없어요.";
        if (profile) {
            const mask = profile.maskedKey;
            const keyLabel = mask ? "키 " + keyHint(mask) : mask === "" ? "키 없음" : "키 표시 정보 없음";
            const verified = isCurrentAiConnection(verifiedAiConnection);
            summary = ["설정 저장됨", profile.name, profile.provider, profile.model, keyLabel,
                verified ? "AI 연결 확인됨" : "AI 응답 확인 전"].filter(Boolean).join(" · ");
            if (!formEdited && (!sameConnection(profile, hydratedProfile) || profile.maskedKey !== hydratedProfile?.maskedKey ||
                profile.profileId !== hydratedProfile?.profileId || profile.name !== hydratedProfile?.name)) {
                hydratedProfile = profile;
                document.getElementById("modalApiKeyName").value = profile.name || "";
                providerSelect.value = profile.provider;
                baseUrlInput.value = profile.baseURL || getDefaultBaseUrl(profile.provider);
                previousBaseUrl = baseUrlInput.value;
                modelSelect.value = profile.model;
                modelSelect.dataset.selectedModel = profile.model;
                scheduleModelRefresh();
            }
        }
        if (unconfirmedWrite) summary = writeTimeout;
        if (currentSettings.textContent !== summary) currentSettings.textContent = summary;
        next.hidden = !profile || unsavedEdits || unconfirmedWrite || !!editingKeyId && !savedProfileState(draft);
        next.disabled = !profile || profileActionBusy;
        const disconnect = savedKeysList?.querySelector("#apiDisconnect");
        if (disconnect) disconnect.hidden = !profile;
        for (const button of modalBody.querySelectorAll("#savedKeysList button")) {
            button.disabled = profileActionBusy || !available || unconfirmedWrite;
        }
        if (!available) {
            modelGroup.hidden = true;
            if (!awaitingScope) cancelLookup();
            syncControls();
            awaitingScope = true;
            const currentScope = currentStorageScope();
            if (!scope) {
                connectionStatus.textContent = "이 창을 열 때 쩜통을 확인하지 못했어요. 쩜통 연결을 확인한 뒤 창을 닫고 API 연결 설정을 다시 열어 주세요.";
            } else if (currentScope && !sameStorageScope(scope, currentScope)) {
                connectionStatus.textContent = "이 초안은 다른 쩜통의 설정이에요. 원래 쩜통에 다시 연결하거나 창을 닫고 현재 쩜통의 설정을 열어 주세요.";
            } else {
                connectionStatus.textContent = "쩜통 연결을 확인하고 있어요. 입력한 설정은 그대로 유지됩니다.";
            }
            return;
        }
        const resumed = awaitingScope;
        awaitingScope = false;
        if (!mode) return;
        const manual = mode === "setup-only" && !supportsCatalogue(providerSelect.value);
        if (manual === manualModel) {
            syncControls();
            if (resumed) {
                connectionStatus.textContent = "";
                scheduleModelRefresh();
            }
            return;
        }
        const model = modelSelect.value || modelSelect.dataset.selectedModel || "";
        const restoreFocus = modelControl.contains(document.activeElement);
        manualModel = manual;
        modelControl.innerHTML = renderModelControl(manual, model);
        modelSelect = modelControl.querySelector("#modalApiModel");
        connectionStatus.textContent = "";
        scheduleModelRefresh();
        if (restoreFocus) modelSelect.focus({ preventScroll: true });
    }
    function rejectSelection(message) {
        if (!active() || !isReady() || manualModel) return;
        cancelLookup();
        resetOptions();
        modelState = "failed";
        connectionStatus.textContent = message;
        syncControls();
    }
    function requireRecheck() {
        if (!active()) return;
        unconfirmedWrite = true;
        sync();
    }
    boundModalBodies.set(modalBody, { scope, isReady, active, canSave, sync, cancelLookup, rejectSelection, requireRecheck, markSaved() {
        if (!active()) return;
        unsavedEdits = false;
        formEdited = false;
        apiKeyInput.value = "";
        sync();
    } });
    sync();

    document.getElementById("modalApiKeyName")?.addEventListener("input", refreshKeyHint);
    refreshKeyHint();
    scheduleModelRefresh();
    await savedListUpdate;
}

// =========================================================
// 17. 공개 API
// =========================================================
return {
    setConsole,
    safeBaseUrl,
    displayMaskedKey,
    readSettings,
    readProfileStore,
    confirmedProfile,
    captureAiConnection,
    checkActiveModel,
    beginReplyCheck() {
        invalidateAiConnection();
        syncOpenForm();
    },
    hasVerifiedReply: () => isCurrentAiConnection(verifiedAiConnection),
    confirmAiConnection,
    invalidateAiConnection,
    resetConnectionForm,
    disconnectApi,
    savedProfileState,
    renderApiKeyModalContent,
    refreshKeyHint,
    syncOpenForm,
    cancelLookup() { boundModalBodies.get(document.getElementById("modalBody"))?.cancelLookup(); },
    saveApiKeyModal,
    switchToKey,
    deleteKey,
    getSavedKeys,
    bindEvents,
    startEditingKey
};
})();

// =========================================================
// 초기화 보조
// =========================================================
// DOM이 준비된 뒤 모달 이벤트가 필요한 경우 사용한다.
// 현재는 haema-console.js와 함께 동작하므로, 콘솔 초기화 흐름에서
// 필요한 시점에 bindEvents()를 호출해도 된다.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        HAEMA_API_KEY_MODAL.bindEvents();
    });
} else {
    HAEMA_API_KEY_MODAL.bindEvents();
}
