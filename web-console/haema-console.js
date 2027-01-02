// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy YAONG1230 2026-12-27
// @editedBy YAONG1230 2026-12-23
// @editedBy SherrySherry 2026-12-24
// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-14
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30: schedule host calendar pilot.
// @editedBy YAONG1230 2026-11-30: numbered API setup and introduction completion.
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-24
// @editedBy YAONG1230 2026-11-23: guide first use from storage through API settings.
// @editedBy YAONG1230 2026-11-23: refresh launcher controls during composition.
// @editedBy YAONG1230 2026-11-22: preserve host draft revisions and native clicks that commit an IME composition.
// @editedBy YAONG1230 2026-11-21: paint thin connections above thick ones while keeping their original lanes.
// @editedBy YAONG1230 2026-11-20: reconcile the open API form when the runtime mode changes.
// @editedBy YAONG1230 2026-11-19: header launcher and storage before API in the toolbar
// @editedBy SherrySherry 2026-11-18
// @editedBy YAONG1230 2026-11-10: separate toolbar states and calendar status presentation
// @editedBy SherrySherry 2026-11-09: shared connection rendering; stored values preserved
// @editedBy SherrySherry 2026-11-06: six server hosts, scoped drafts/history, Calendar connection controls
// @editedBy YAONG1230 2026-11-06: 선택한 테스트 호스트와 왼쪽 대화창에서 대화
// @editedBy SherrySherry 2026-11-05: separate introduction usage and conversation token details
// @editedBy YAONG1230 2026-11-05: 표시 허용된 쩜 이름·별칭 보존; 파일명/개인정보 보호와 분리
// @editedBy YAONG1230 2026-10-26: Figma toolbar artwork; existing connection actions preserved
// @editedBy YAONG1230 2026-10-28: 저장소 중첩 모달 DOM 보존
// @editedBy YAONG1230 2026-10-28: 회상 제목 프레임과 패널 아래 응답 가이드
// @editedBy YAONG1230 2026-10-28: 대화 이력의 회상 결과 선택과 패널 내부 뷰포트
// @editedBy SherrySherry 2026-10-05
// @editedBy SherrySherry 2026-09-24
// @editedBy YAONG1230 2026-10-03
// @editedBy YAONG1230 2026-10-04
// @editedBy YAONG1230 2026-10-05
// @editedBy YAONG1230 2026-10-07
// @editedBy YAONG1230 2026-10-08
// @editedBy YAONG1230 2026-10-10
// @editedBy YAONG1230 2026-10-14
// @editedBy YAONG1230 2026-10-16: 로컬 AI 연결 안내와 모델 선택 보존
// @editedBy YAONG1230 2026-10-16: 발화별 토큰 계량 표시와 프론트 수신 경계
// @editedBy YAONG1230 2026-10-17: 토큰 v2 응답과 서버 누적 복원 연결
// @editedBy YAONG1230 2026-10-18: 연결된 저장소 식별자와 최초 사용량 응답 대조
// @editedBy YAONG1230 2026-10-20: 자기소개 입력과 저장 호칭 버튼
// @editedBy YAONG1230 2026-10-21: 모달 편집 선택 방향 보존
// @editedBy YAONG1230 2026-10-22: 연속 제출·변경 스냅샷·접수와 처리 상태 분리
// @editedBy SherrySherry 2026-11-05: 비동기 갱신 중 입력·조합·실행 취소 보존
// HAEMA_CONSOLE - 해마.AI 콘솔 애플리케이션
HAEMA_CONSOLE = {
    status: 'resting',
    statusText: '해마 쉬는 중...',
    recallResults: [],
    answerGuide: null,
    latestResult: null,
    selectedHistoryResult: null,
    selectedResultAnchor: null,
    resultSelectionKeys: new WeakMap(),
    nextResultSelectionKey: 0,
    previewGuideState: null,
    previewUsageDetailsOpen: false,
    recallShapeHistory: new Map(),
    previewState: 'idle',
    allJJums: [],
    memoryListStatus: 'unread',
    memoryListReadId: 0,
    upgradeOffer: null,
    upgradeState: null,
    cardShapeHistory: new Map(),
    streamingJJums: new Set(),
    selectedJJumId: null,
    inputSetupPromptOpen: false,
    storageConnected: false,
    storageIdentity: null,
    apiConfigured: false,
    apiModelCatalogue: false,
    storageStatusUnconfirmed: false,
    apiStatusUnconfirmed: false,
    sending: false,
    sendPressed: false,
    sendPressTimer: null,
    modalMode: null,
    modalData: null,
    throttleTimer: null,  // 실시간 타이핑 쓰로틀 타이머 (0.5초 간격)
    backgroundStreamTimer: null,  // 백그라운드 스트리밍 타이머
    lastInputValue: '',
    typingStartTime: 0,
    lastKeystrokeTime: 0,
    hesitationDetected: false,
    emotionContext: null,  // 감지된 감정 컨텍스트
    conversationHistory: [],
    conversationOwnerId: 'demo',
    conversationSession: null,
    tokenUsage: null,
    tokenUsageError: null,
    tokenUsageRestoreKey: null,
    introductionTokenUsage: null,
    introductionTokenUsageError: null,
    introductionUsageRestoreKey: null,
    conversationScopeEpoch: 0,
    conversationSessionError: '',
    conversationSessionNotice: '',
    conversationPersistenceBlocked: false,
    activeConversationScope: null,
    draftVersion: 0,
    activeMobilePanel: 'chat',
    selectedTestHost: '',
    hostPickerOpen: false,
    hostPickerActiveId: null,
    boundHostPickers: new WeakSet(),
    typingTimer: null,
    isComposing: false,
    boundInputElements: new WeakSet(),
    apiKeyName: '',

    // 쩜 데이터는 외부에서 주입하거나 모달로 추가한다.
    // 초기 샘플 데이터는 넣지 않는다.

};

// ===== 렌더링 함수 =====
HAEMA_CONSOLE.replaceViewPreservingInput = function(app, html, input, liveModal = null) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const nextInput = template.content.querySelector('#userInput');
    const pathTo = (element, root) => {
        const path = [];
        while (element && element !== root) { path.unshift(element); element = element.parentNode; }
        return element === root ? path : [];
    };
    const previousPath = pathTo(input, app);
    const nextPath = pathTo(nextInput, template.content);
    if (!previousPath.length || input?.dataset?.editor !== nextInput?.dataset?.editor || previousPath.length !== nextPath.length ||
        previousPath.some((element, index) => element.tagName !== nextPath[index].tagName || element.id !== nextPath[index].id)) {
        if (liveModal) {
            for (const child of [...app.childNodes]) if (child !== liveModal) child.remove();
            app.insertBefore(template.content, liveModal);
        } else {
            app.replaceChildren(template.content);
        }
        return;
    }
    // Keep the entire editor ancestry connected. Moving even the same textarea
    // through a fragment cancels native editing/IME state and its undo history.
    let parent = app;
    for (let index = 0; index < previousPath.length; index += 1) {
        const kept = previousPath[index];
        const next = nextPath[index];
        const before = document.createDocumentFragment();
        const after = document.createDocumentFragment();
        let passed = false;
        for (const sibling of [...next.parentNode.childNodes]) {
            if (sibling === next) { passed = true; continue; }
            (passed ? after : before).appendChild(sibling);
        }
        for (const sibling of [...parent.childNodes]) if (sibling !== kept && sibling !== liveModal) sibling.remove();
        parent.insertBefore(before, kept);
        parent.insertBefore(after, parent === app ? liveModal : null);
        // Keep the editor's availability stable while preserving its native history.
        const managed = name => kept === input && ['disabled', 'readonly', 'title'].includes(name);
        for (const attribute of [...kept.attributes]) {
            if (!managed(attribute.name) && !next.hasAttribute(attribute.name)) kept.removeAttribute(attribute.name);
        }
        for (const attribute of next.attributes) {
            if (!managed(attribute.name) && kept.getAttribute(attribute.name) !== attribute.value) kept.setAttribute(attribute.name, attribute.value);
        }
        parent = kept;
    }
};

HAEMA_CONSOLE.holdCompositionClick = function(event) {
    const app = HAEMA_CONSOLE;
    if (!app.isComposing || app.compositionPointer || !event.isPrimary || event.button !== 0 ||
        !event.target.closest?.('#app :is(button:enabled, a[href], [role="option"]):not([aria-disabled="true"])')) return;

    // Blurring the editor commits the IME before Chrome dispatches click. Keep the pressed control mounted.
    const gesture = new AbortController();
    app.compositionPointer = gesture;
    const release = () => {
        if (gesture.signal.aborted) return;
        gesture.abort();
        app.compositionPointer = null;
        setTimeout(() => { if (app.deferredCompositionRender) app.render(); }, 0);
    };
    const afterPointer = end => { if (end.pointerId === event.pointerId) setTimeout(release, 0); };
    const options = { capture: true, signal: gesture.signal };
    window.addEventListener('click', release, options);
    window.addEventListener('pointerup', afterPointer, options);
    window.addEventListener('pointercancel', afterPointer, options);
    window.addEventListener('keydown', release, options);
    window.addEventListener('blur', release, { signal: gesture.signal });
};

HAEMA_CONSOLE.render = function() {
    if (globalThis.HAEMA_CONNECTION_PANEL?.show(document.getElementById('app'), HAEMA_LOCAL_CONNECTION.status())) {
        this.conversationScroll?.observer?.disconnect();
        this.conversationScroll = null;
        this.closeTopicSession();
        return;
    }
    // Launcher targets must also change in preserved modals and while IME input defers rendering.
    globalThis.HAEMA_STORAGE_MODAL?.refreshLauncherControls?.();
    if (this.isComposing || this.compositionPointer) {
        this.deferredCompositionRender = true;
        this.updateInputAvailability();
        return;
    }
    this.deferredCompositionRender = false;
    const app = document.getElementById("app");
    // allJJums가 초기화되지 않았으면 빈 배열로 초기화
    if (!this.allJJums) {
        this.allJJums = [];
    }
    // 입력창의 현재 값 보존 (렌더링 시 입력값 초기화 방지)
    const userInput = document.getElementById("userInput");
    const preservedValue = userInput ? userInput.value : "";
    const preservedFocus = userInput ? document.activeElement === userInput : false;
    const activeElementId = document.activeElement?.id || "";
    const activeFocus = this.getFocusReference(document.activeElement);
    const selection = userInput ? [userInput.selectionStart, userInput.selectionEnd, userInput.selectionDirection] : null;
    this.conversationScroll?.save();
    const scrollPositions = [...document.querySelectorAll('[data-scroll-key]:not(.conversation-history)')].map(node => [node.dataset.scrollKey, node.scrollTop, node.scrollLeft]);
    const previewGuide = document.getElementById('previewGuideContent');
    if (previewGuide && !previewGuide.hidden && this.previewGuideState) this.previewGuideState.scrollTop = previewGuide.scrollTop;
    const previewUsageDetails = document.getElementById('previewUsageDetails');
    if (previewUsageDetails) this.previewUsageDetailsOpen = previewUsageDetails.open;
    const storageOverlays = ['storageModalOverlay', 'existingStorageModalOverlay']
        .map(id => document.getElementById(id)).filter(Boolean);
    const sameModal = this.renderedModalMode === this.modalMode && this.renderedModalData === this.modalData;
    // Removing even the same select from the document closes its native picker.
    const liveModal = sameModal && this.modalMode === 'apiKey' ? app.querySelector(':scope > #modalOverlay') : null;
    const modalDrafts = (sameModal && !liveModal ? [...document.querySelectorAll('.modal-overlay.active input, .modal-overlay.active textarea, .modal-overlay.active select')] : [])
        .filter(node => node.id).map(node => [node.id,
            node.id === 'modalApiModel' ? node.value || node.dataset.selectedModel || '' : node.value,
            node.selectionStart, node.selectionEnd, node.selectionDirection]);

    this.replaceViewPreservingInput(app, this.renderHeader() + this.renderMainContainer() + (liveModal ? '' : this.renderModal()), userInput, liveModal);
    this.paintJJumProgress();
    if (typeof HAEMA_TOKEN_METER !== 'undefined' && typeof HAEMA_TOKEN_METER.animate === 'function') {
        const scope = this.getConversationScope();
        HAEMA_TOKEN_METER.animate(app, scope ? JSON.stringify([scope.ownerId, scope.storageRoot, scope.storageId ?? null, this.selectedTestHost || 'haema-only']) : '');
    }
    this.renderedModalMode = this.modalMode;
    this.renderedModalData = this.modalData;
    storageOverlays.forEach(overlay => app.appendChild(overlay));
    const storageRuntime = document.getElementById('storageRuntimeState');
    if (storageRuntime) {
        const label = this.runtimeReadinessLabel();
        if (storageRuntime.textContent !== label) storageRuntime.textContent = label;
    }

    // 입력창 값 복원
    const restoredInput = document.getElementById("userInput");
    if (restoredInput && userInput) {
        const pendingRestore = this.incrementalDraftRestore;
        const draftRestore = pendingRestore?.draftVersion === this.draftVersion ? pendingRestore : null;
        if (draftRestore) this.lastInputValue = draftRestore.text;
        const sameEditor = userInput.dataset.editor === restoredInput.dataset.editor;
        const normalValue = draftRestore ? draftRestore.text : sameEditor ? preservedValue : this.readMemoryDraft();
        if (!this.selectedTestHost && !sameEditor) this.lastInputValue = normalValue;
        const restoredValue = this.selectedTestHost ? globalThis.HAEMA_TEST_HOST.state.draft : normalValue;
        if (restoredInput.value !== restoredValue) restoredInput.value = restoredValue;
        this.incrementalDraftRestore = null;
        if (preservedFocus && restoredInput !== userInput) {
            restoredInput.focus();
            if (selection && !draftRestore) restoredInput.setSelectionRange(selection[0], selection[1], selection[2]);
        }
    }
    scrollPositions.forEach(([key, top, left]) => {
        const node = [...document.querySelectorAll('[data-scroll-key]')].find(item => item.dataset.scrollKey === key);
        if (node) { node.scrollTop = top; node.scrollLeft = left; }
    });
    const restoredGuide = document.getElementById('previewGuideContent');
    if (restoredGuide && !restoredGuide.hidden && this.previewGuideState) restoredGuide.scrollTop = this.previewGuideState.scrollTop;
    modalDrafts.forEach(([id, value, start, end, direction]) => {
        const node = document.getElementById(id);
        if (node) {
            node.value = value;
            if (id === 'modalApiModel') node.dataset.selectedModel = value;
            if (typeof start === 'number' && node.setSelectionRange) node.setSelectionRange(start, end, direction || 'none');
            if (id === activeElementId) node.focus();
        }
    });

    this.syncTopicSession();
    this.paintTopics();
    this.paintDraftJJums();
    this.attachEventListeners(liveModal);
    this.bindConversationScroll();
    this.observeSeonLayout();
    if (liveModal && typeof HAEMA_API_KEY_MODAL !== 'undefined') {
        HAEMA_API_KEY_MODAL.syncOpenForm?.();
        HAEMA_API_KEY_MODAL.refreshKeyHint?.();
    }
    if (this.modalMode && this.modalData && !liveModal) {
        const overlay = document.getElementById("modalOverlay");
        if (overlay) { overlay.classList.add("active"); overlay.style.display = "flex"; }
        if (this.modalMode === "apiKey" && typeof HAEMA_API_KEY_MODAL !== "undefined") {
            HAEMA_API_KEY_MODAL.bindEvents();
        }
        if (this.modalMode === 'create' || this.modalMode === 'edit') {
            const body = document.getElementById("modalBody");
            body.addEventListener("input", () => this.syncMemoryForm());
            body.addEventListener("change", () => this.syncMemoryForm());
            this.syncMemoryForm();
        }
        this.bindFormModalKeyboard(overlay);
        if (this.modalMode === 'introduction' && typeof HAEMA_INTRODUCTION_MODAL !== 'undefined') {
            HAEMA_INTRODUCTION_MODAL.bind(this);
        }
    }
    // 재렌더 후에도 카드 버튼과 열린 폼 안의 키보드 위치를 유지한다.
    if (!liveModal && !document.querySelector('dialog[open]')) {
        const focusTarget = this.findFocusTarget(activeFocus);
        const overlay = document.getElementById('modalOverlay');
        if (this.modalMode && overlay) {
            if (focusTarget && overlay.contains(focusTarget)) focusTarget.focus({ preventScroll: true });
            else this.focusFormModal(overlay);
        } else if (focusTarget) {
            focusTarget.focus({ preventScroll: true });
        }
    }
    this.syncFriendGreeting();
};

HAEMA_CONSOLE.syncFriendGreeting = function() {
    clearTimeout(this.greetingTimer);
    if (this.selectedTestHost !== 'friend' || this.mounting || !this.isConversationReady()) return;
    const host = globalThis.HAEMA_TEST_HOST.state;
    if (host.refreshing || host.greetingBusy || (!host.refreshWhenReady && (!host.needsGreeting || host.greetingError))) return;
    // Setup dialogs can close without redrawing the chat. Let the next setup step open first.
    const blocked = () => this.modalMode || this.isComposing || document.querySelector('dialog[open], .modal-overlay.active');
    this.greetingTimer = setTimeout(() => {
        if (host !== globalThis.HAEMA_TEST_HOST.state || this.selectedTestHost !== 'friend' || !this.isConversationReady()) return;
        if (blocked()) return this.syncFriendGreeting();
        if (host.refreshWhenReady) void globalThis.HAEMA_TEST_HOST.refresh();
        else void globalThis.HAEMA_TEST_HOST.greet();
    }, blocked() ? 250 : 0);
};

HAEMA_CONSOLE.bindConversationScroll = function() {
    const history = document.querySelector('.conversation-history');
    const button = document.getElementById('conversationLatest');
    const previous = this.conversationScroll;
    previous?.observer?.disconnect();
    if (!history || !button) return;

    // A reply can arrive in multiple bubbles under the same turn ID.
    const editor = this.chatEditorKey();
    const turns = this.selectedTestHost ? globalThis.HAEMA_TEST_HOST.state.turns : [];
    const index = turns.findLastIndex(turn => turn.role === 'assistant');
    const reply = turns[index];
    const newReply = reply && (index !== previous?.index || reply.turnId !== previous?.turnId || reply.content !== previous?.content);
    const follow = this.pendingConversationScroll || editor !== previous?.editor || newReply;
    const state = this.conversationScroll = {
        editor, index, turnId: reply?.turnId, content: reply?.content, top: follow ? null : previous.top
    };
    this.pendingConversationScroll = false;

    // A null position follows the bottom. Keep the last visible position while the mobile tab is hidden.
    state.save = () => {
        if (!history.clientHeight) return;
        const atBottom = history.scrollHeight - history.clientHeight - history.scrollTop <= 1;
        state.top = atBottom ? null : history.scrollTop;
        button.hidden = atBottom;
    };
    let width, height;
    const layout = () => {
        if (history.clientHeight !== height || history.clientWidth !== width) {
            height = history.clientHeight;
            width = history.clientWidth;
            if (height) history.scrollTop = state.top ?? history.scrollHeight;
        }
        state.save();
    };
    history.addEventListener('scroll', state.save, { passive: true });
    history.addEventListener('toggle', state.save, true);
    button.addEventListener('pointerdown', event => {
        if (event.button === 0 && document.activeElement?.id === 'userInput') event.preventDefault();
    });
    button.addEventListener('click', () => {
        const input = document.getElementById('userInput');
        if (document.activeElement === button && input && !input.readOnly) input.focus({ preventScroll: true });
        history.scrollTop = history.scrollHeight;
        state.save();
    });
    layout();
    if (typeof ResizeObserver !== 'undefined') {
        state.observer = new ResizeObserver(layout);
        state.observer.observe(history);
    }
};

HAEMA_CONSOLE.getStatusEmojis = function() {
    return this.status === "working" ? "💛💚💛" : this.status === "error" ? "💔💔💔" :
        this.statusText === "대화를 보냈어요" ? "🩷❤️🩷" : "💚💚💚";
};

HAEMA_CONSOLE.renderHeader = function() {
    const statusClass = "status-" + this.status;
    const emojis = this.getStatusEmojis();
    const idleLabel = this.status === 'resting' && this.statusText === '해마 쉬는 중...' ? this.runtimeReadinessLabel() : '';

    // API 키 설정 상태 확인
    const apiProvider = localStorage.getItem("haema_api_provider") || "";
    const apiModel = localStorage.getItem("haema_api_model") || "";
    const hasApiKey = this.apiConfigured;

    let apiBtnHtml = "";
    if (hasApiKey && apiProvider) {
        const providerEmoji = apiProvider === "openai" ? "🟢" :
                              apiProvider === "anthropic" ? "🟣" :
                              apiProvider === "google" ? "🔵" :
                              apiProvider === "grok" ? "⚡" :
                              apiProvider === "deepseek" ? "🔶" : "🔑";
        apiBtnHtml = '<button class="btn btn-icon btn-api-status" id="apiKeyBtn" title="API 키 설정">' +
            providerEmoji + ' ' + this.escapeHtml(apiProvider) +
            (apiModel ? ' · ' + this.escapeHtml(apiModel) : '') +
            ' 🔑</button>';
    } else if (apiProvider) {
        apiBtnHtml = '<button class="btn btn-icon btn-api-status" id="apiKeyBtn" title="API 키 설정">' +
            '🔑 ' + this.escapeHtml(apiProvider) + ' (키 미설정)</button>';
    } else {
        apiBtnHtml = '<button class="btn btn-icon" id="apiKeyBtn" title="API 키 설정">🔑: 없음</button>';
    }

    const storagePath = localStorage.getItem("haema_storage_path") || "";
    const storageBtnHtml = '<button class="btn btn-icon" id="storageBtn" title="저장 폴더 연결">🪣 : ' + (this.isStorageReady() && this.storageIdentity?.bucketPath ? "연결✅" : "경로 확인 필요") + '</button>';

    return [
        '<header class="header ' + statusClass + '">',
        '<div class="header-left haema-brand">',
        '<div class="haema-brand-logo-wrap"><img class="haema-brand-logo" src="Resources/haema-design/haema-header-logo.svg" width="177" height="174" alt=""></div>',
        '<div class="haema-brand-copy"><h1 class="haema-brand-title">해마.ai</h1><p class="haema-brand-tagline">     당신의 기억을 보존하고,&#10;    필요한 순간 다시 연결합니다.&#10;&#10;   인공지능의 인공 해마.&#10;당신을 기억하게 하세요.</p></div>',
        '</div>',
        '<div class="header-right">',
        globalThis.HAEMA_STORAGE_MODAL?.renderHeaderLauncher?.() || '',
        '<a class="repo-link" href="https://github.com/SherrySherry-1230/HaemaAI_SherrySherry" target="_blank" rel="noreferrer">GitHub 저장소</a>',
        '<div class="status-bar"><img class="status-art" src="Resources/haema-design/button-raster-4x/17-haema-status-pill.png" width="161.83" height="26" alt=""><span class="status-emojis">' + emojis + '</span><span class="status-text">' + this.escapeHtml(idleLabel || this.statusText) + '</span></div>',
        '</div>',
        '</header>',
    ].join("");
};

HAEMA_CONSOLE.renderMainContainer = function() {
    return '<main class="main-container"><nav class="mobile-tabs" aria-label="콘솔 화면 선택">' +
        '<button class="mobile-tab" type="button" data-mobile-panel="chat" aria-selected="' + (this.activeMobilePanel === 'chat') + '">대화</button>' +
        '<button class="mobile-tab" type="button" data-mobile-panel="haema" aria-selected="' + (this.activeMobilePanel === 'haema') + '">해마</button></nav>' +
        '<div class="console-panels" data-mobile-panel="' + this.activeMobilePanel + '">' + this.renderLeftPanel() + this.renderRightPanel() + '</div></main>';
};

HAEMA_CONSOLE.renderRightPanel = function() {
    const host = this.selectedTestHost && globalThis.HAEMA_TEST_HOST.state;
    const knownCount = this.memoryListStatus === 'ready' || this.allJJums.length > 0;
    const count = knownCount ? this.allJJums.length : '확인 전';
    const refreshing = this.memoryListStatus === 'loading' || host?.memoryRefreshing;
    const lastRead = this.storageStatusUnconfirmed || this.memoryListStatus !== 'ready' || host?.memoryNotice;
    let listStatus = '';
    if (knownCount && refreshing) listStatus = ' · 갱신 중';
    else if (knownCount && lastRead) listStatus = ' · 마지막 조회';
    return '<section class="panel panel-right" aria-label="해마 기억 목록"><div class="right-panel-art" aria-hidden="true"><span class="panel-art-slices"></span></div>' + this.renderTransmissionStatus() + '<div class="panel-heading">' +
        '<div><h1 class="panel-title">해마의 기억</h1><div class="panel-caption">저장된 쩜과 연결을 확인해요</div></div>' +
        '<div class="jjum-list-tools"><span class="jjum-list-count" title="최근 저장순">쩜통 전체 ' + count + (knownCount ? '개' : '') + listStatus + '</span><div class="create-btn-wrapper"><button class="btn btn-create" id="createJJumBtn">+ 새 쩜(JJum) 만들기</button></div></div>' +
        '</div><div class="panel-viewport haema-panel-viewport"><div class="haema-panel-scroll" data-scroll-key="haema-panel">' +
        this.renderMemoryUpgrade() +
        '<div id="jjumLiveProgress" class="jjum-write-progress" role="status" aria-live="polite" aria-atomic="true" hidden></div>' +
        '<div class="haema-scroll" data-scroll-key="haema">' + this.renderHostPreview() + this.renderJJumListSection() + '</div></div></div></section>';
};

HAEMA_CONSOLE.getHostPickerChoices = function() {
    return [{ id: '', name: '해마.ai만 사용' }, ...globalThis.HAEMA_TEST_HOST.hosts];
};

HAEMA_CONSOLE.canPickHost = function(id) {
    return id === '' || id === 'friend';
};

HAEMA_CONSOLE.renderHostSelector = function() {
    const choices = this.getHostPickerChoices();
    const selected = choices.find(choice => choice.id === this.selectedTestHost) || choices[0];
    if (!this.canPickHost(this.hostPickerActiveId)) {
        this.hostPickerActiveId = this.canPickHost(selected.id) ? selected.id : '';
    }
    const activeIndex = choices.findIndex(choice => choice.id === this.hostPickerActiveId);
    return '<div class="host-picker" id="hostPicker" data-open="' + this.hostPickerOpen + '">' +
        '<select class="host-picker-native" id="testHostSelect" aria-label="호스트 선택" tabindex="-1" hidden>' +
        choices.map(choice => '<option value="' + this.escapeHtml(choice.id) + '"' +
            (this.canPickHost(choice.id) ? '' : ' disabled') + (selected.id === choice.id ? ' selected' : '') + '>' + this.escapeHtml(choice.name) + '</option>').join('') + '</select>' +
        '<button class="host-picker-trigger" id="hostPickerTrigger" type="button" aria-haspopup="listbox" aria-controls="hostPickerOptions" aria-expanded="' +
        this.hostPickerOpen + '" aria-label="호스트 선택: ' + this.escapeHtml(selected.name) + '"><span class="host-picker-trigger-label">' + this.escapeHtml(selected.name) + '</span></button>' +
        '<div class="host-picker-popup" id="hostPickerPopup"' + (this.hostPickerOpen ? '' : ' hidden') + '>' +
        '<div class="host-picker-popup-heading"><button class="host-picker-close" id="hostPickerClose" type="button" aria-label="호스트 선택 닫기"><span class="host-picker-close-arrow" aria-hidden="true"></span></button></div>' +
        '<div class="host-picker-options" id="hostPickerOptions" role="listbox" tabindex="-1" aria-label="호스트 선택" aria-activedescendant="hostPickerOption-' + activeIndex + '" data-scroll-key="host-picker-options">' +
        choices.map((choice, index) => '<div class="host-picker-option' + (choice.id === this.hostPickerActiveId ? ' is-active' : '') +
            '" id="hostPickerOption-' + index + '" role="option" aria-disabled="' + !this.canPickHost(choice.id) + '" aria-selected="' + (choice.id === selected.id) +
            '" data-host-id="' + this.escapeHtml(choice.id) + '"><span>' + this.escapeHtml(choice.name) + '</span></div>').join('') +
        '</div></div></div>';
};

HAEMA_CONSOLE.positionHostPicker = function() {
    if (!this.hostPickerOpen) return;
    const picker = document.getElementById('hostPicker');
    const popup = document.getElementById('hostPickerPopup');
    if (!picker || !popup) return;
    const bounds = picker.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const bottom = top + (viewport?.height || window.innerHeight);
    const below = bottom - bounds.bottom;
    const above = bounds.top - top;
    const opensAbove = below < 212 && above > below;
    picker.dataset.placement = opensAbove ? 'above' : 'below';
    popup.style.maxHeight = Math.max(0, (opensAbove ? above : below) - 8) + 'px';
    popup.style.transform = '';
    const popupBounds = popup.getBoundingClientRect();
    const left = (viewport?.offsetLeft || 0) + 8;
    const right = (viewport?.offsetLeft || 0) + (viewport?.width || window.innerWidth) - 8;
    const shift = popupBounds.left < left ? left - popupBounds.left :
        popupBounds.right > right ? right - popupBounds.right : 0;
    popup.style.transform = shift ? 'translateX(' + shift + 'px)' : '';
};

HAEMA_CONSOLE.updateHostPickerView = function(scrollActive = false) {
    const picker = document.getElementById('hostPicker');
    const popup = document.getElementById('hostPickerPopup');
    const trigger = document.getElementById('hostPickerTrigger');
    const list = document.getElementById('hostPickerOptions');
    if (!picker || !popup || !trigger || !list) return;
    picker.dataset.open = String(this.hostPickerOpen);
    popup.hidden = !this.hostPickerOpen;
    trigger.setAttribute('aria-expanded', String(this.hostPickerOpen));
    let active;
    picker.querySelectorAll('[data-host-id]').forEach(option => {
        const isActive = option.dataset.hostId === this.hostPickerActiveId;
        option.classList.toggle('is-active', isActive);
        option.setAttribute('aria-selected', String(option.dataset.hostId === this.selectedTestHost));
        if (isActive) active = option;
    });
    if (active) list.setAttribute('aria-activedescendant', active.id);
    this.positionHostPicker();
    if (this.hostPickerOpen && scrollActive && active) {
        const itemBounds = active.getBoundingClientRect();
        const listBounds = list.getBoundingClientRect();
        if (itemBounds.top < listBounds.top) list.scrollTop -= listBounds.top - itemBounds.top;
        else if (itemBounds.bottom > listBounds.bottom) list.scrollTop += itemBounds.bottom - listBounds.bottom;
    }
};

HAEMA_CONSOLE.setHostPickerOpen = function(open, focus = true) {
    this.hostPickerOpen = !!open;
    if (this.hostPickerOpen) this.hostPickerActiveId = this.canPickHost(this.selectedTestHost) ? this.selectedTestHost : '';
    this.updateHostPickerView(this.hostPickerOpen);
    if (focus) document.getElementById(this.hostPickerOpen ? 'hostPickerOptions' : 'hostPickerTrigger')?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.chooseHostPickerOption = function(value) {
    if (!this.canPickHost(value)) return;
    const select = document.getElementById('testHostSelect');
    if (!select) return;
    const unchanged = value === this.selectedTestHost;
    this.setHostPickerOpen(false, false);
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (unchanged && !this.isComposing) document.getElementById('hostPickerTrigger')?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.handleHostPickerKeydown = function(event) {
    if (event.isComposing || event.keyCode === 229) return;
    const choices = this.getHostPickerChoices().filter(choice => this.canPickHost(choice.id));
    if (event.key === 'Escape' && this.hostPickerOpen) {
        event.preventDefault(); event.stopPropagation(); this.setHostPickerOpen(false); return;
    }
    if (event.key === 'Tab') {
        if (this.hostPickerOpen) this.setHostPickerOpen(false, false);
        return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (event.currentTarget.id === 'hostPickerTrigger') this.setHostPickerOpen(!this.hostPickerOpen);
        else this.chooseHostPickerOption(this.hostPickerActiveId);
        return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const wasOpen = this.hostPickerOpen;
    if (!wasOpen) this.setHostPickerOpen(true);
    let index = choices.findIndex(choice => choice.id === this.hostPickerActiveId);
    if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = choices.length - 1;
    else if (wasOpen) index = (index + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
    this.hostPickerActiveId = choices[Math.max(0, index)].id;
    this.updateHostPickerView(true);
};

HAEMA_CONSOLE.bindHostPicker = function() {
    const picker = document.getElementById('hostPicker');
    if (!picker) return;
    if (!this.boundHostPickers.has(picker)) {
        this.boundHostPickers.add(picker);
        document.getElementById('hostPickerTrigger')?.addEventListener('click', () => this.setHostPickerOpen(!this.hostPickerOpen));
        document.getElementById('hostPickerTrigger')?.addEventListener('keydown', event => this.handleHostPickerKeydown(event));
        document.getElementById('hostPickerClose')?.addEventListener('click', () => this.setHostPickerOpen(false));
        document.getElementById('hostPickerClose')?.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.preventDefault(); this.setHostPickerOpen(false); }
        });
        const list = document.getElementById('hostPickerOptions');
        list?.addEventListener('keydown', event => this.handleHostPickerKeydown(event));
        list?.addEventListener('click', event => {
            const option = event.target.closest('[data-host-id]');
            if (option && list.contains(option)) this.chooseHostPickerOption(option.dataset.hostId);
        });
        list?.addEventListener('pointermove', event => {
            if (event.pointerType === 'touch') return;
            const option = event.target.closest('[data-host-id]');
            if (option && list.contains(option) && this.canPickHost(option.dataset.hostId) && this.hostPickerActiveId !== option.dataset.hostId) {
                this.hostPickerActiveId = option.dataset.hostId;
                this.updateHostPickerView();
            }
        });
    }
    if (!this.hostPickerDocumentListeners) {
        this.hostPickerDocumentListeners = true;
        const closeOutside = event => {
            const current = document.getElementById('hostPicker');
            if (this.hostPickerOpen && current && !current.contains(event.target)) this.setHostPickerOpen(false, false);
        };
        document.addEventListener('pointerdown', closeOutside, true);
        document.addEventListener('focusin', closeOutside);
        window.addEventListener('resize', () => this.positionHostPicker());
        window.visualViewport?.addEventListener('resize', () => this.positionHostPicker());
    }
    this.updateHostPickerView();
};

HAEMA_CONSOLE.refreshHostMemoryList = async function(host, retry = false) {
    const current = () => this.isStorageReady() &&
        HAEMA_CONVERSATION_SESSION.sameScope(host.storageScope, this.getConversationScope()) &&
        (globalThis.HAEMA_TEST_HOST.state === host && this.selectedTestHost === host.scope?.hostId ||
            !this.selectedTestHost && globalThis.HAEMA_TEST_HOST.isFinishing?.(host));
    const terminal = host.records?.findLast(turn => turn.state !== 'pending')?.turnId;
    // The first friend history read can create a memory before any turn. Turn IDs are always strings.
    const refreshId = terminal ?? host.greeting?.at ?? (host.scope?.hostId === 'friend' && host.historyReady === true);
    if (host.needsGreeting && !host.greetingError) return;
    if (!current() || !refreshId || host.memoryRefreshing || (host.memoryRefreshId === refreshId && !retry)) return;
    host.memoryRefreshing = true;
    host.memoryRefreshId = refreshId;
    try {
        await this.loadLocalServerData();
        host.memoryNotice = '';
    } catch {
        host.memoryNotice = '기억 목록을 갱신하지 못해 마지막으로 읽은 목록을 표시해요. 대화 상태 확인을 누르면 다시 읽어요.';
    } finally {
        host.memoryRefreshing = false;
        if (current()) {
            // A later turn may have finished before the previous list read returned.
            void this.refreshHostMemoryList(host);
            this.render();
        }
    }
};

HAEMA_CONSOLE.activateTestHost = function() {
    if (!this.selectedTestHost) return;
    globalThis.HAEMA_TEST_HOST.activate(this.getConversationScope(), this.selectedTestHost, () => {
        if (!this.selectedTestHost) return;
        const active = globalThis.HAEMA_TEST_HOST.state;
        this.observeJJumWrites(active.memoryProgress, new Map((active.records || []).map(turn => [turn.turnId, turn.state])));
        void this.refreshHostMemoryList(globalThis.HAEMA_TEST_HOST.state);
        this.render();
    });
};

HAEMA_CONSOLE.chatEditorKey = function() {
    return this.selectedTestHost ? 'host-' + this.conversationScopeEpoch + '-' + this.selectedTestHost : 'haema-' + this.conversationScopeEpoch;
};

HAEMA_CONSOLE.hostPreferenceKey = function() {
    const scope = this.getConversationScope();
    return this.storageConnected && this.hasStorageId(scope) ? 'haema_selected_host:' + JSON.stringify([scope.storageId, scope.ownerId]) : null;
};

HAEMA_CONSOLE.restoreHostPreference = function(previousPath) {
    const key = this.hostPreferenceKey();
    if (!key || this.hostPreferenceScope === key) return;
    try {
        const valid = value => value === '' || globalThis.HAEMA_TEST_HOST.hosts.some(host => host.id === value);
        const tab = sessionStorage.getItem(key);
        // Older versions kept a single tab preference. Migrate it once, only for its matching folder.
        const legacy = !this.hostPreferenceScope && (this.hostChosenBeforeConnect || previousPath === this.storageIdentity.storageRoot)
            ? sessionStorage.getItem('haema_test_host') : null;
        const choice = [tab, legacy, localStorage.getItem(key)].find(valid) ?? '';
        this.selectedTestHost = choice;
        sessionStorage.setItem(key, choice);
        if (valid(legacy) && !valid(tab)) localStorage.setItem(key, choice);
    } catch { /* Without browser storage the current tab can still select a host. */ }
    this.hostChosenBeforeConnect = false;
    this.hostPreferenceScope = key;
};

HAEMA_CONSOLE.switchChatHost = function(value) {
    if (value === this.selectedTestHost) return;
    this.clearJJumProgress();
    this.showTyping('');
    const input = document.getElementById('userInput');
    const scope = this.getConversationScope();
    const memoryKey = this.memoryDraftKey();
    let memoryDraft = this.haemaModeDraftScope === memoryKey ? this.lastInputValue : '';
    if (!this.selectedTestHost) {
        this.lastInputValue = input?.value || '';
        this.haemaModeDraftScope = memoryKey;
        if (memoryKey) try { sessionStorage.setItem(memoryKey, this.lastInputValue); } catch {}
    } else if (input && input.value !== globalThis.HAEMA_TEST_HOST.state.draft) {
        globalThis.HAEMA_TEST_HOST.setDraft(input.value);
    }
    if (memoryKey) try { memoryDraft = sessionStorage.getItem(memoryKey) ?? memoryDraft; } catch {}
    this.selectedTestHost = globalThis.HAEMA_TEST_HOST.hosts.some(host => host.id === value) ? value : '';
    try {
        const key = this.hostPreferenceKey();
        if (key) {
            sessionStorage.setItem(key, this.selectedTestHost);
            localStorage.setItem(key, this.selectedTestHost);
        } else {
            this.hostChosenBeforeConnect = true;
            sessionStorage.setItem('haema_test_host', this.selectedTestHost);
        }
    } catch {}
    if (!this.selectedTestHost) {
        globalThis.HAEMA_TEST_HOST.leaveForSolo(scope);
        this.incrementalController?.setVisible(true);
    } else {
        this.incrementalController?.setVisible(false);
        clearTimeout(this.incrementalUsageTimer);
        this.incrementalUsageTimer = null;
    }
    this.activeMobilePanel = 'chat';
    // A changed scope activates the host after render has reset the previous session.
    if (this.selectedTestHost && JSON.stringify(scope) === JSON.stringify(this.activeConversationScope)) this.activateTestHost();
    this.render();
    if (!this.selectedTestHost) {
        // Returning from a host preserves text typed before the memory session handshake.
        this.draftVersion += 1;
        this.lastInputValue = memoryDraft;
        this.haemaModeDraftScope = memoryKey;
        const editor = document.getElementById('userInput');
        if (editor) editor.value = memoryDraft;
        this.incrementalController?.sample(memoryDraft);
        if (memoryKey) try { sessionStorage.setItem(memoryKey, memoryDraft); } catch {}
    }
    document.getElementById(this.isConversationReady() ? 'userInput' : 'hostPickerTrigger')?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.sendTestHostMessage = async function() {
    const input = document.getElementById('userInput');
    const host = globalThis.HAEMA_TEST_HOST;
    if (!input || this.isComposing || !this.isConversationReady() ||
        host.state.loading || host.state.uncertain || !host.state.ready || !input.value.trim()) return;
    host.setDraft(input.value);
    this.showTyping('');
    if (this.liveJJumProgress?.finished) this.clearJJumProgress();
    this.pendingConversationScroll = true;
    this.clearTopicPrompt();
    const result = host.send(input.value);
    const editor = document.getElementById('userInput');
    if (editor && editor.dataset.editor === this.chatEditorKey()) editor.focus({ preventScroll: true });
    await result;
};

HAEMA_CONSOLE.aiReplyLabel = function() {
    if (this.apiStatusUnconfirmed) return 'API 설정 확인 필요';
    if (!this.apiConfigured) return 'API 미설정';
    if (!this.isStorageReady() || !this.isApiKeyReady()) return '설정 저장됨 · AI 준비 필요';
    if (HAEMA_API_KEY_MODAL.hasVerifiedReply?.()) return 'AI 답변 확인됨';
    return 'API 설정 준비됨 · AI 응답 미확인';
};

HAEMA_CONSOLE.renderMountNotice = function() {
    const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
    const preparation = state?.rolePreparation;
    if (preparation === 'failed' && this.isStorageReady() && state.apiConfigured && !state.aiPaused) {
        const reason = new Map([
            ['authentication', '인증을 확인할 수 없어요.'],
            ['permission', '요청 권한을 확인할 수 없어요.'],
            ['timeout', '응답 대기 시간이 지났어요.'],
            ['busy', '요청 한도에 도달했어요.'],
            ['invalid', '준비 완료 응답을 확인할 수 없어요.'],
            ['local', '저장 폴더에서 기억 규칙을 확인하지 못했어요.'],
            ['unavailable', '지침을 불러오지 못했어요.']
        ]).get(state.preparationIssue) || '준비 상태를 확인할 수 없어요.';
        return '<div class="haema-mount" id="haemaMount" role="status" aria-atomic="true">' +
            '<span>지침 준비 실패 · ' + reason + '</span>' +
            '<button type="button" class="conversation-retry" id="recheckPreparation">지침 다시 확인</button></div>';
    }
    if (!this.isConversationReady()) return '';
    const detail = preparation === 'ready' ? '🤖해마.ai 기밀학습 완료🤖 · 기억 규칙 13개 확인' :
        preparation === 'pending' ? '지침 준비 중' : '지침 준비 미확인 · 실행기에서 확인 결과를 받지 못했어요.';
    return '<div class="haema-mount" id="haemaMount" role="status" aria-atomic="true">' +
        '<strong>🪸해마 장착완료🪸</strong><span>' + detail + '</span></div>';
};

HAEMA_CONSOLE.renderTestHostControls = function() {
    const host = globalThis.HAEMA_TEST_HOST.state;
    const name = globalThis.HAEMA_TEST_HOST.hosts.find(item => item.id === this.selectedTestHost)?.name || '';
    const checking = this.modelRead?.host === host && this.modelRead.pending;
    const canCheck = this.apiModelCatalogue && !!this.confirmedApiProfile?.maskedKey && this.isConversationReady();
    const action = canCheck ? '대화·API 상태 확인' : '대화 상태 확인';
    let controls = '<button type="button" class="conversation-retry" id="testHostReload"' +
        (checking || host.refreshing || host.submitting ? ' disabled' : '') + '>' + action + '</button>';
    if ((host.queuePaused || host.collectTurns) && host.queue?.length && !host.sending && !host.uncertain) {
        const action = host.collectTurns ? (host.queuePaused ? '대기 메시지 이어 보내기' : '지금 답변 받기') : '대기 메시지 보내기';
        controls += '<button type="button" class="conversation-retry" id="testHostResume"' +
            (!host.ready || host.refreshing ? ' disabled' : '') + '>' + action + ' (' + host.queue.length + ')</button>';
    }
    if (host.needsGreeting && host.greetingError) {
        controls += '<button type="button" class="conversation-retry" id="retryGreeting"' +
            (host.refreshing ? ' disabled' : '') + '>첫 인사 다시 시도</button>' +
            '<button type="button" class="conversation-retry" id="exitGreeting">해마.ai만 사용</button>';
    }
    if (host.uncertain) controls += '<button type="button" class="conversation-retry" id="testHostRetry">같은 요청 다시 확인·전송</button>';
    if (this.selectedTestHost === 'schedule' && host.scope && !globalThis.HAEMA_TEST_HOST.calendarRequest()) {
        controls += '<button type="button" class="conversation-retry" id="calendarSettings" aria-expanded="' +
            Boolean(host.calendarSettingsOpen) + '">캘린더 설정</button>';
    }
    const read = this.modelRead;
    const result = canCheck && read?.host === host && read.profile === this.confirmedApiProfile ?
        (read.pending ? '모델 목록 확인 중' : ({
            listed: 'API 모델 목록 확인됨', missing: '목록에 선택한 모델이 없어요', unavailable: '모델 목록 조회 실패'
        })[read.outcome]) : '';
    return '<div class="test-host-controls"><strong>' + this.escapeHtml(name) + '</strong>' + controls +
        (result ? '<span class="message-meta" role="status" id="modelCheckStatus">' + result + '</span>' : '') +
        '<span class="message-meta" id="aiReplyStatus">' + this.aiReplyLabel() + '</span></div>';
};

HAEMA_CONSOLE.renderScheduleCalendar = function(host) {
    if (this.selectedTestHost !== 'schedule' || !host.scope) return '';
    const turn = globalThis.HAEMA_TEST_HOST.calendarRequest();
    if (!turn && !host.calendarSettingsOpen) return '';
    const state = host.calendarLoading ? 'loading' : host.calendarError ? 'error' : host.calendar?.state || 'unknown';
    const labels = {
        loading: 'Google 캘린더 연결을 확인하고 있어요.',
        unknown: 'Google 캘린더 연결 상태를 확인해 주세요.',
        not_configured: '이 실행기에 Google 캘린더 연결 설정이 필요해요. 설정을 마치면 연결 상태를 다시 확인해 주세요.',
        disconnected: '일정기억해,마가 일정을 관리할 전용 달력을 Google 계정에 연결해 주세요.',
        reauth_required: '이 일정에 접근하려면 Google 계정을 다시 연결해 주세요.',
        calendar_pending: 'Google에서 전용 달력을 준비하고 있어요.',
        connected: turn?.state === 'pending' ? 'Google 계정이 연결됐어요. 원래 요청의 결과를 확인하고 있어요.' :
            turn ? '연결됐어요. 이전 요청을 입력칸에서 확인하고 다시 보낼 수 있어요.' : 'Google 캘린더가 연결돼 있어요.'
    };
    const button = (id, label, disabled = false) => '<button type="button" class="conversation-retry" id="' + id + '"' +
        (disabled ? ' disabled' : '') + '>' + label + '</button>';
    let actions = '';
    if (state === 'disconnected' || state === 'reauth_required') {
        actions += button('calendarConnect', state === 'reauth_required' ? 'Google 계정 다시 연결' : 'Google 캘린더 연결', host.calendarBusy || host.calendarAuthorizing);
    }
    if (state === 'connected' && turn && turn.state !== 'pending') {
        actions += button('calendarRestoreRequest', '이 일정 요청 불러오기', host.sending || Boolean(host.draft && host.draft !== turn.text));
    }
    actions += button('calendarStatus', '연결 상태 확인', host.calendarLoading || host.calendarBusy);
    if (state === 'connected' && !turn) actions += button('calendarDisconnect', '연결 해제', host.calendarBusy);
    const notice = host.calendarNotice ? '<p role="status">' + this.escapeHtml(host.calendarNotice) + '</p>' : '';
    const keepDraft = state === 'connected' && turn && turn.state !== 'pending' && host.draft && host.draft !== turn.text
        ? '<p>입력 중인 초안이 있어요. 입력칸을 비우면 이전 요청을 불러올 수 있어요.</p>' : '';
    return '<section class="message-row test-host-reply" aria-label="일정기억해,마 Google 캘린더">' +
        '<div class="message-stack"><div class="message-bubble" data-calendar-state="' + this.escapeHtml(state) + '">' +
        '<p>' + this.escapeHtml(host.calendarError || labels[state]) + '</p>' + actions + keepDraft + notice + '</div></div></section>';
};

HAEMA_CONSOLE.processingTimes = function(timing) {
    const stages = { assessmentMs: '입력 확인', memoryMs: '쩜 처리', replyMs: '답변 생성', totalMs: '전체' };
    return Object.keys(stages).filter(key => Number.isSafeInteger(timing?.[key]) && timing[key] >= 0)
        .map(key => stages[key] + ' ' + (timing[key] / 1000).toFixed(2) + '초').join(' · ');
};

HAEMA_CONSOLE.hostMemorySummary = function(memory) {
    if (!memory) return '';
    if (memory.status === 'failed') return '이번 메시지의 쩜을 저장하지 못했어요.' + (memory.reason ? ' ' + memory.reason : '');
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const parts = [];
    if (count(memory.createdCount) && count(memory.updatedCount) &&
        (memory.storedCount === undefined || memory.createdCount + memory.updatedCount === memory.storedCount)) {
        parts.push(`이번 발화 · 새 쩜 ${memory.createdCount}개 · 기존 쩜 갱신 ${memory.updatedCount}개`);
    } else if (count(memory.storedCount)) {
        parts.push(`이번 발화 · 저장된 쩜 ${memory.storedCount}개`);
    }
    const v5 = globalThis.HAEMA_TEST_HOST?.memoryResultText?.(memory);
    if (v5) parts.push(v5);
    else if (memory.v5 !== undefined) parts.push('v5 저장 결과 미확인');
    if (!parts.length) parts.push('이번 메시지의 쩜 저장 결과 미확인');
    if (memory.draftCount === 0) parts.push('추출된 후보 0개');
    if (count(memory.rejectedDraftCount) && memory.rejectedDraftCount > 0) parts.push(`저장하지 못한 후보 ${memory.rejectedDraftCount}개`);
    if (count(memory.failedSummaries) && memory.failedSummaries > 0) parts.push(`요약 실패 ${memory.failedSummaries}건`);
    if (count(memory.pending) && memory.pending > 0) {
        const labels = { draft: '후보 확인', review: '검토 대기', evidence: '발화 근거 확인', content: '내용 보완' };
        const reasons = Object.entries(labels).flatMap(([key, label]) => {
            const total = memory.pendingReasons?.[key];
            return count(total) && total > 0 ? [label + ' ' + total + '건'] : [];
        });
        parts.push('저장 보류 ' + memory.pending + '건' + (reasons.length ? ' (' + reasons.join(', ') + ')' : ''));
    }
    if (memory.status === 'partial' && !memory.pending && !memory.failedSummaries && !memory.rejectedDraftCount) parts.push('일부 처리 미완료');
    const intro = memory.introduction;
    if (intro) {
        if (count(intro.storedCount)) parts.push(`자기소개에서 반영한 쩜 ${intro.storedCount}개`);
        if (intro.status === 'pending') parts.push('자기소개 속 기억 처리 대기');
        if (intro.tooLong) {
            parts.push('자기소개 원문은 저장됐어요. 소개가 길어 기억 추출을 마치지 못했어요. 기억에 반영할 내용을 짧게 정리해 다시 저장해 주세요.');
        } else if (intro.status === 'partial' || intro.status === 'failed') {
            parts.push('자기소개 기억 반영이 끝나지 않았어요. 자기소개를 다시 저장하면 다음 대화에서 재시도해요.');
        }
    }
    return parts.join(' · ');
};

HAEMA_CONSOLE.renderTestHostHistory = function() {
    const host = globalThis.HAEMA_TEST_HOST.state;
    const byId = new Map((host.records || []).map(turn => [turn.turnId, turn]));
    const lastTerminal = host.records?.findLast(turn => turn.state !== 'pending');
    const delivered = host.pending && !host.records?.some(turn => turn.turnId === host.pending.turnId)
        ? [...host.turns, { role: 'user', content: host.pending.text, turnId: host.pending.turnId }] : host.turns;
    const turns = delivered.flatMap(turn => {
        if (turn.role !== 'user' || !host.collectTurns) return [turn];
        const parts = globalThis.HAEMA_TEST_HOST.fragments(turn.turnId, turn.content);
        return parts.map((content, index) => ({ ...turn, content, continued: index < parts.length - 1 }));
    }).concat((host.queue || []).map(item => ({
        role: 'user', content: item.text, turnId: item.turnId, queued: true
    })));
    const diagnostic = text => text ? '<details class="message-meta host-diagnostic"><summary>처리 진단</summary><code>' +
        this.escapeHtml(text) + '</code></details>' : '';
    return turns.map(turn => {
        const target = byId.get(turn.turnId);
        const record = turn.continued || (turn.role === 'user' && target?.state !== 'listened') ? null : target;
        let outcome = this.hostMemorySummary(record?.memory);
        if (!outcome && record && record === lastTerminal && record.state === 'complete') {
            outcome = '이 답변의 쩜 저장 결과를 실행 프로그램에서 받지 못했어요.';
        }
        const memory = outcome ? '<p class="message-meta">' + this.escapeHtml(outcome) + '</p>' : '';
        if (turn.role === 'status') {
            return '<p class="message-meta" role="status">' + this.escapeHtml(turn.content) + '</p>' +
                (memory || '<p class="message-meta">이번 메시지의 쩜 저장 결과 미확인</p>') +
                diagnostic([turn.diagnostic, this.processingTimes(record?.timing)].filter(Boolean).join(' · '));
        }
        const user = turn.role === 'user';
        const waiting = turn.queued ? '<p class="message-meta">' + (host.queuePaused ? '전송 보류' :
            host.collectTurns && !host.sending ? '이어 쓰기 대기' : '전송 대기') + '</p>' : '';
        return '<div class="message-row ' + (user ? 'user' : 'test-host-reply') + '" role="group" aria-label="' +
            (user ? '사용자' : '호스트') + '" data-test-host-role="' + (user ? 'user' : 'assistant') +
            '"><div class="message-stack"><div class="message-bubble">' + this.escapeHtml(turn.content) + (user && !turn.continued ? this.submittedRecall(turn.turnId) : '') + '</div>' + waiting + memory +
            diagnostic(this.processingTimes(record?.timing)) + '</div></div>';
    }).join('') + diagnostic(globalThis.HAEMA_TEST_HOST.pendingDiagnostic?.()) + this.renderScheduleCalendar(host) +
        (host.needsGreeting && host.greetingError ? '<p class="message-meta" role="alert">' + this.escapeHtml(host.greetingError) + '</p>' : '') +
        (host.status ? '<p class="message-meta" role="status">' + this.escapeHtml(host.status) + '</p>' : '') +
        (host.memoryNotice ? '<p class="message-meta" role="status">' + this.escapeHtml(host.memoryNotice) + '</p>' : '');
};

HAEMA_CONSOLE.renderTransmissionStatus = function() {
    let label = this.statusText;
    let status = this.status;
    let detail;
    let emojis = this.getStatusEmojis();
    if (this.selectedTestHost) {
        const host = globalThis.HAEMA_TEST_HOST.state;
        const failed = host.records?.at(-1)?.state === 'failed';
        const collecting = host.collectTurns && host.queue.length && !host.queuePaused;
        const busy = host.loading || host.refreshing || host.greetingBusy || host.sending || collecting;
        const checking = host.loading || host.refreshing;
        const blocked = !this.isConversationReady() || !host.ready;
        status = host.uncertain ? 'error' : busy ? 'working' :
            blocked || failed || !!host.status ? 'error' : 'resting';
        label = host.uncertain ? '전송 확인 필요' : checking ? '상태 확인 중' : host.sending ? '응답 확인 중' :
            host.greetingBusy ? '첫 인사 준비 중' : host.needsGreeting && host.greetingError ? '첫 인사 확인 필요' :
            blocked ? (this.isConversationReady() ? '호스트 준비 필요' : this.runtimeReadinessLabel()) :
            collecting ? '이어 쓰기 대기' :
            failed ? '직전 답변 실패' : status === 'error' ? '연결 확인 필요' : '호스트 연결';
        detail = host.status || (failed && !blocked && !busy && !host.uncertain
            ? '직전 메시지는 접수됐지만 AI 답변을 받지 못했어요. 대화 상태 확인으로 기록을 확인할 수 있어요.' : label);
        emojis = status === 'error' ? '💔💔💔' : status === 'working' ? '💛💚💛' : '💚💚💚';
    }
    if (status === 'resting' && ['해마 쉬는 중...', '호스트 연결', '연결 준비 필요'].includes(label)) {
        const runtimeLabel = this.runtimeReadinessLabel();
        if (runtimeLabel) detail = label = runtimeLabel;
    }
    if (label === '대화를 보내고 있어요') label = '전송 중';
    else if (label === '대화를 보냈어요') label = '전송 완료';
    else if (label === '대화는 보냈지만 결과를 표시하지 못했어요. 기억 목록을 다시 확인해 주세요.') label = '전송 완료 · 확인 필요';
    detail = detail || (label === this.statusText ? label : label + ' · ' + this.statusText);
    return '<div class="top-state-area" data-figma-frame="top_State_Area">' + this.renderHostSelector() +
        '<div class="haema-status-pill status-' + status + '" role="status" aria-live="polite" aria-atomic="true" aria-label="' + this.escapeHtml(detail) + '" title="' + this.escapeHtml(detail) + '">' +
        '<span class="status-emojis" aria-hidden="true">' + emojis + '</span><span class="status-text">' + this.escapeHtml(label) + '</span></div></div>';
};

HAEMA_CONSOLE.getTopicName = function(topic) {
    if (typeof topic === 'string') return topic;
    return topic?.jjum?.jjumName || topic?.jjumName || topic?.name || topic?.topic || '';
};

HAEMA_CONSOLE.getResultSelectionKey = function(result) {
    if (!this.resultSelectionKeys.has(result)) this.resultSelectionKeys.set(result, 'result-' + (++this.nextResultSelectionKey));
    return this.resultSelectionKeys.get(result);
};

HAEMA_CONSOLE.getResultTone = function(result) {
    return result ? (Number(this.getResultSelectionKey(result).slice(7)) - 1) % 4 : 0;
};

HAEMA_CONSOLE.getResultTime = function(result) {
    const at = result?.at;
    const date = at == null || at === '' ? null : new Date(at);
    return date && Number.isFinite(date.getTime()) ? {
        text: date.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }),
        iso: date.toISOString()
    } : { text: '시각 미제공', iso: '' };
};

HAEMA_CONSOLE.getLatestHistoryResult = function() {
    const latest = this.latestResult;
    const scope = this.getConversationScope();
    if (!latest || (latest.scope && !HAEMA_CONVERSATION_SESSION.sameScope(latest.scope, scope))) return null;
    const history = this.conversationHistory.filter(item => item.type === 'result' &&
        (!item.scope || HAEMA_CONVERSATION_SESSION.sameScope(item.scope, scope)));
    if (history.includes(latest)) return latest;
    const hasIdentity = [latest.conversationId, latest.utteranceId].every(value => typeof value === 'string' && value.trim().length > 0);
    if (!hasIdentity) return latest;
    return history.reverse().find(item =>
        item.conversationId === latest.conversationId && item.utteranceId === latest.utteranceId && item.at === latest.at) || latest;
};

HAEMA_CONSOLE.getPreviewResult = function() {
    const selected = this.selectedHistoryResult;
    if (selected) {
        const sameScope = !selected.scope || HAEMA_CONVERSATION_SESSION.sameScope(selected.scope, this.getConversationScope());
        const newerResult = this.latestResult && this.latestResult !== this.selectedResultAnchor;
        if (sameScope && !newerResult && this.conversationHistory.includes(selected)) return selected;
        this.selectedHistoryResult = null;
        this.selectedResultAnchor = null;
    }
    return this.previewState === 'success' ? this.getLatestHistoryResult() : null;
};

HAEMA_CONSOLE.selectHistoryResult = function(key) {
    const scope = this.getConversationScope();
    const result = this.conversationHistory.find(item => item.type === 'result' && this.getResultSelectionKey(item) === key &&
        (!item.scope || HAEMA_CONVERSATION_SESSION.sameScope(item.scope, scope)));
    if (!result) return;
    this.selectedHistoryResult = result;
    this.selectedResultAnchor = this.latestResult;
    this.activeMobilePanel = 'haema';
    this.render();
    const scroll = document.querySelector('.haema-scroll');
    if (scroll) scroll.scrollTop = 0;
    if (window.matchMedia('(max-width: 820px)').matches) document.getElementById('haemaPreviewHeading')?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.renderPreviewUsage = function(meter) {
    if (!meter) return '';
    // Reposition the existing meter's rendered content without recalculating usage.
    const template = document.createElement('template');
    template.innerHTML = meter;
    const section = template.content.querySelector('.token-meter');
    if (!section) return meter;
    const details = document.createElement('details');
    details.className = 'haema-preview-usage-details';
    details.id = 'previewUsageDetails';
    details.open = this.previewUsageDetailsOpen;
    const summary = document.createElement('summary');
    summary.setAttribute('aria-label', '토큰 사용량 상세');
    summary.title = '토큰 사용량 상세';
    summary.textContent = 'ⓘ';
    const content = document.createElement('div');
    content.className = 'haema-preview-usage-details-content';
    content.tabIndex = 0;
    content.setAttribute('role', 'region');
    content.setAttribute('aria-label', '토큰 사용량 상세 내역');
    content.dataset.scrollKey = 'preview-usage-details';
    for (const child of [...section.childNodes]) {
        if (child.nodeType === 1 && (child.classList.contains('token-meter-heading') || child.classList.contains('token-meter-track'))) continue;
        content.appendChild(child);
    }
    details.append(summary, content);
    section.appendChild(details);
    return '<div class="haema-preview-live-usage">' + section.outerHTML + '</div>';
};

HAEMA_CONSOLE.currentInputRecall = function() {
    const local = this.incrementalState;
    const session = local?.session;
    const target = [local?.draft, session?.draft, local?.entries?.at(-1)?.input, session?.submissions?.at(-1)]
        .filter(Boolean).sort((a, b) => b.sequence - a.sequence || b.revision - a.revision)[0];
    const scores = session?.recallScores;
    const matches = !!target && !!scores && scores.inputId === target.inputId &&
        scores.revision === target.revision && scores.generation === session.analysisGeneration;
    return { target, matches, status: matches ? scores.status : 'uncomputed',
        values: matches && scores.status === 'ready' ? scores.values : [] };
};

HAEMA_CONSOLE.renderSoloGuide = function() {
    return '<span class="haema-guide-placeholder">자리표시자 (가이드 전달용)</span>';
};

HAEMA_CONSOLE.renderTopicGuide = function(host) {
    const loading = this.memoryListStatus === 'loading' || host?.memoryRefreshing;
    const scope = this.getConversationScope();
    let label = loading ? '쩜 수 확인 중' : '쩜 수 확인 전';
    if (this.memoryListStatus === 'unavailable' || host?.memoryNotice) label = '쩜 수 확인 필요';
    else if (!loading && this.memoryListStatus === 'ready' && scope?.ownerId && this.isStorageReady()) {
        const api = HAEMA_CONVERSATION_SESSION;
        const count = this.allJJums.length;
        label = api.conversationStage(count).canSuggest
            ? '쩜 ' + count + '개 · 먼저 꺼내는 회상 가능'
            : '쩜 ' + count + '/37개 · 먼저 꺼내는 회상은 대기 중';
    }
    return '<div class="haema-topic-guide" id="topicGuide" tabindex="0" aria-describedby="topicGuideHelp">' +
        '<span id="topicGuideLabel" role="status">' + label + '</span><span data-draft-jjum-status></span>' +
        '<span id="topicGuideHelp" role="tooltip">쩜통 전체에 쩜이 37개 이상 쌓이면 먼저 화제를 꺼낼 수 있어요. 이 대화에 허용된 쩜만 사용해요. 그전에도 입력 중 관련 쩜을 찾고 전송 후 기존 쩜을 갱신해요.</span></div>';
};

HAEMA_CONSOLE.soloFailure = function(processing) {
    if (processing?.status !== 'failed') return '';
    if (processing.result?.code === 'AI_NOT_CONFIGURED') return 'AI 연결을 확인한 뒤 기억 처리를 다시 시도해 주세요.';
    const reasons = {
        PREVIOUS_ATTEMPT: '이전 AI 요청의 처리 여부가 불확실해 중복 요청을 막았어요.',
        STORAGE: '쩜통에 저장하는 중 문제가 생겼어요.',
        EVIDENCE: '쩜의 근거나 연결 관계를 확인할 수 없어요.',
        INVALID_RESULT: 'AI가 보낸 쩜 데이터의 형식을 확인할 수 없어요.',
        CONNECTION: '내 컴퓨터와의 연결을 다시 확인해 주세요.',
        MODEL_KEY: 'AI 서비스 인증을 확인해 주세요.',
        LOCAL_QUEUE_LIMIT: '이 컴퓨터에서 처리 대기 중인 요청이 너무 많아요. (429)',
        RATE_LIMITED: '해마.ai 서버의 요청 제한에 걸렸어요. (429)',
        UPSTREAM_RATE_LIMITED: '연결한 AI 서비스의 요청 제한에 걸렸어요. (429)',
        UPSTREAM_QUOTA_EXCEEDED: '연결한 AI 서비스의 사용 가능량을 소진했어요. (429)',
        LIMIT_UNCLASSIFIED: '요청이 제한됐어요. 어느 서비스에서 제한했는지는 미확인이에요. (429)',
        LIMIT: '요청이 제한됐어요. 제한 위치는 미확인이에요. (429)',
        TIMEOUT: '서버 응답 대기 시간이 끝났어요.',
        TOO_LARGE: '요청 크기가 처리 한도를 넘었어요.',
        SERVICE: '서버에서 요청을 처리하지 못했어요.',
        REJECTED: '서버가 요청을 거절했어요.',
        UNCONFIRMED: '실패 원인을 확인하지 못했어요.'
    };
    return Object.hasOwn(reasons, processing.reason) ? '접수됨 · 기억 처리 실패 · ' + reasons[processing.reason] : '';
};

HAEMA_CONSOLE.soloResult = function(message, entry) {
    const { result } = entry.processing;
    const preview = result?.hostPreview;
    const verified = preview?.mode === 'example' && preview.inputId === message.inputId;
    const receipts = Array.isArray(result?.receipts) ? result.receipts : [];
    const savedIds = receipts.filter(item => ['applied', 'already-applied'].includes(item?.status) &&
        typeof item.jjumId === 'string').map(item => item.jjumId);
    const storage = result?.extraction || result;
    const measured = Number.isSafeInteger(storage?.storedCount) || Number.isSafeInteger(storage?.createdCount);
    let outcome = measured ? this.hostMemorySummary(storage) :
        Array.isArray(result?.receipts) ? this.hostMemorySummary({ ...result, storedCount: new Set(savedIds).size }) :
        '저장 수 미확인' + (Number.isSafeInteger(result?.failedSummaries) && result.failedSummaries > 0 ? ' · 요약 실패 ' + result.failedSummaries + '건' : '');
    if (Number.isSafeInteger(result?.heldNames) && result.heldNames > 0) {
        outcome += ' · 이름 확인이 필요한 쩜 ' + result.heldNames + '개 보류';
    }
    const recallIds = verified && Array.isArray(preview.candidates)
        ? preview.candidates.map(row => row?.jjumId).filter(id => typeof id === 'string') : entry.recallIds || [];
    return { type: 'result', solo: true, scope: message.scope, conversationId: message.conversationId,
        utteranceId: message.inputId, at: message.at, candidates: [], recallIds, savedIds, storageOutcome: outcome,
        guide: verified ? preview.guide || null : null };
};

// Count only read-only search results for the current editor. No score is inferred from a name match.
HAEMA_CONSOLE.paintDraftJJums = function() {
    const field = document.querySelector('[data-draft-jjum-status]');
    if (!field) return;
    const editor = document.getElementById('userInput');
    const current = this.getConversationScope();
    const host = this.selectedTestHost && globalThis.HAEMA_TEST_HOST?.state;
    const local = this.incrementalState;
    const scope = host ? host.scope : local?.scope;
    let ids;
    if (editor?.value.trim() && current?.storageId && current.storageId === scope?.storageId &&
        current.ownerId === scope.ownerId && this.isConversationReady()) {
        if (this.selectedTestHost) {
            const observer = host?.observer;
            if (scope.hostId === this.selectedTestHost && observer?.text === editor.value) ids = observer.matchIds;
        } else {
            const draft = local?.draft, session = local?.session;
            if (draft?.text === editor.value && session?.draft?.text === editor.value &&
                draft.inputId === session.draft.inputId && draft.revision === session.draft.revision &&
                this.currentInputRecall().status === 'ready') ids = session.retrievedIds;
        }
    }
    const label = Array.isArray(ids) ? ' · 입력 중 관련 쩜 ' + new Set(ids).size + '개' : '';
    if (field.textContent !== label) field.textContent = label;
};

HAEMA_CONSOLE.hostDraftScoreText = function(host) {
    const result = host?.draftRecall;
    if (!result || host.observer?.inputId !== result.inputId || host.observer.text !== result.text) return '';
    if (!result.values.length) return '';
    const names = new Map((this.allJJums || []).map(j => [j.jjumId, j.jjumName || j.name]));
    const values = result.values.map(item => (names.get(item.jjumId) || '목록 밖의 쩜') + ' ' + item.score);
    return '입력 중 잠정 탐색 점수 · ' + values.join(' · ');
};

HAEMA_CONSOLE.updateHostDraftScores = function(host) {
    if (this.selectedTestHost !== host.scope?.hostId) return;
    this.paintDraftJJums();
    const field = document.querySelector('[data-host-draft-scores]');
    if (field) field.textContent = this.hostDraftScoreText(host);
};

HAEMA_CONSOLE.renderHostPreview = function() {
    const host = this.selectedTestHost ? globalThis.HAEMA_TEST_HOST.state : null;
    const preview = host ? null : this.getPreviewResult();
    const result = preview?.solo ? null : preview;
    const selected = this.selectedHistoryResult === result && !!result;
    const state = host ? 'host' : result ? 'success' : this.previewState;
    const resultKey = result ? [result.conversationId || '', result.utteranceId || '', result.at ?? ''].join(':') : '';
    if (!this.previewGuideState || this.previewGuideState.result !== result || this.previewGuideState.key !== resultKey) {
        this.previewGuideState = { result, key: resultKey, scrollTop: 0 };
    }
    const activeRecallKeys = new Set();
    let body = '';
    if (host) {
        const latest = host.records?.at(-1);
        const text = host.status || (host.collectTurns && host.queue?.length && !host.queuePaused ?
            '연달아 보낸 메시지를 한 번에 읽어요.' : '') || this.hostMemorySummary(latest?.memory) || (latest?.memory?.status === 'partial' ? '대화의 기억 처리 중 일부를 확인해야 해요.' :
            latest?.state === 'complete' ? '호스트 답변을 받았어요. 아래에서 저장된 기억을 확인할 수 있어요.' :
            '선택한 호스트와 대화하면 기억 처리 상태를 확인할 수 있어요.');
        body = '<p class="haema-preview-summary">' + this.escapeHtml(text) + '</p>' +
            '<div class="haema-preview-topics" data-host-draft-scores>' + this.escapeHtml(this.hostDraftScoreText(host)) + '</div>';
    } else if (result) {
        const candidates = result.candidates || [];
        const topics = (result.topics || []).map(topic => this.getTopicName(topic)).filter(Boolean);
        const newCount = (result.newJJums || []).length;
        body = '<p class="haema-preview-summary">' + (candidates.length ? '회상된 쩜 ' + candidates.length + '개' : '이번 대화에서 회상된 쩜이 없어요.') + (newCount ? ' · 새 쩜 ' + newCount + '개' : '') + '</p>';
        if (candidates.length) {
            const shapes = ['01', '02', '04', '10', '12', '23', '32'];
            body += '<div class="haema-preview-chips" id="previewRecallTitles" tabindex="0" aria-label="회상된 쩜 제목" data-scroll-key="preview-titles:' + this.escapeHtml(resultKey) + '">' + candidates.map((candidate, index) => {
                const name = candidate.name || candidate.jjumName || '이름 없는 쩜';
                const key = candidate.jjumId ? 'id:' + candidate.jjumId : 'fallback:' + index + ':' + name;
                activeRecallKeys.add(key);
                const previous = this.recallShapeHistory.get(key);
                const available = shapes.filter(shape => shape !== previous);
                const shape = available[Math.floor(Math.random() * available.length)];
                this.recallShapeHistory.set(key, shape);
                const label = name + (Number.isFinite(candidate.score) ? ' · 후보 점수 ' + candidate.score : '');
                return '<span class="haema-preview-chip" data-recall-shape="' + shape + '" title="' + this.escapeHtml(label) + '" style="--recall-shape:url(Resources/haema-design/irregular/shape-' + shape + '.svg)"><span class="haema-preview-chip-label">' + this.escapeHtml(label) + '</span></span>';
            }).join('') + '</div>';
        }
        if (topics.length) {
            body += '<p class="haema-preview-topics">주제 · ' + topics.slice(0, 2).map(topic => this.escapeHtml(topic)).join(' · ') + (topics.length > 2 ? ' 외 ' + (topics.length - 2) + '개' : '') + '</p>';
        }
    }
    for (const key of this.recallShapeHistory.keys()) {
        if (!activeRecallKeys.has(key)) this.recallShapeHistory.delete(key);
    }
    const meter = typeof HAEMA_TOKEN_METER !== 'undefined' ? HAEMA_TOKEN_METER.render(this.readTokenUsage(), host ? host.sending : this.previewState === 'loading', this.readIntroductionTokenUsage()) : '';
    const liveUsage = this.renderPreviewUsage(meter);
    const time = this.getResultTime(result);
    const selectionHtml = result ? '<div class="haema-preview-selection"><span class="haema-preview-selection-label">' + (selected ? '선택한 회상 결과' : '최근 회상 결과') + '</span>' +
        '<time class="haema-preview-time"' + (time.iso ? ' datetime="' + this.escapeHtml(time.iso) + '"' : '') + '>' + this.escapeHtml(time.text) + '</time>' +
        (selected ? '<button class="haema-preview-latest" id="previewLatestBtn" type="button">최신 상태로 돌아가기</button>' : '') + '</div>' : '';
    const guide = result?.guide;
    const hasGuide = typeof guide === 'string' ? !!guide.trim() : Array.isArray(guide) ? guide.some(item => typeof item === 'string' && item.trim()) : !!guide && typeof guide === 'object';
    let guideHtml = '';
    if (hasGuide) {
        guideHtml = '<section class="haema-preview-guide"><h2 class="haema-preview-guide-title">호스트 응답 가이드</h2><div class="response-guide-content">' + this.renderResponseGuide(guide) + '</div></section>';
    } else if (host || result) {
        const notice = host ? '기억 사용은 선택한 호스트의 권한을 따릅니다.' : '이번 결과에는 응답 가이드가 없어요.';
        guideHtml = '<p class="haema-preview-guide-empty">' + notice + '</p>';
    }
    const content = host || result ?
        '<div class="haema-preview-heading"><strong class="haema-preview-title" id="haemaPreviewHeading" tabindex="-1">' +
        (host ? '호스트에게 전달할 기억' : '해마.ai 가이드') + '</strong></div>' +
        '<div class="haema-preview-guide-content" id="previewGuideContent" role="region" aria-label="선택한 쩜과 호스트 응답 가이드" tabindex="0" data-scroll-key="preview-guide:' + this.escapeHtml(resultKey) + '">' + selectionHtml + '<div class="haema-preview-body">' + body + guideHtml + '</div></div>' :
        '<div class="haema-preview-guide-content" id="previewGuideContent">' + this.renderSoloGuide() + '</div>';
    return '<div class="haema-preview-group' + (result ? ' is-selected' : '') + (selected ? ' is-history-selected' : '') + '" data-result-tone="' + this.getResultTone(result) + '"><div class="haema-preview' + (meter ? ' has-token-meter' : '') + '" data-preview-state="' + state + '" data-live-preview-state="' + this.previewState + '"><span class="haema-preview-background" aria-hidden="true"></span>' +
        '<span class="haema-preview-avatar" aria-hidden="true"><img src="Resources/haema-design/haema-preview-character.png" width="244" height="441" alt=""></span>' +
        '<div class="haema-preview-content">' + content + this.renderTopicGuide(host) +
        '<div class="haema-preview-controls">' + liveUsage + '</div></div></div></div>';
};

HAEMA_CONSOLE.openLatestResult = function() {
    this.selectedHistoryResult = null;
    this.selectedResultAnchor = null;
    this.activeMobilePanel = 'haema';
    this.render();
    const scroll = document.querySelector('.haema-scroll');
    if (scroll) scroll.scrollTop = 0;
    document.getElementById('haemaPreviewHeading')?.focus({ preventScroll: true });
};

// @editedBy YAONG1230 2026-10-16: Figma 52:547 / 25:46 / 49:526, 내부 스크롤
// Display only: preserve the stored raw value and distinguish missing values from zero.
HAEMA_CONSOLE.seonDisplay = function(weight) {
    if (!Number.isFinite(weight)) return { weight: null, label: '두께 확인 전' };
    return { weight, label: '두께 ' + weight };
};

HAEMA_CONSOLE.displayRelations = function(jjum, fallback = []) {
    const relations = jjum.seons ?? fallback;
    if (jjum.schemaVersion !== 5) return Array.isArray(relations) ? relations : [];
    const saved = Array.isArray(jjum.archivedSeons) ? jjum.archivedSeons.filter(row => row && typeof row.targetId === 'string') : [];
    if (!jjum.seons) return saved.length ? saved : Array.isArray(fallback) ? fallback : [];
    return ['general', 'parentChild', 'upperLower'].flatMap(kind => {
        const entries = relations[kind];
        return Array.isArray(entries) ? entries.filter(item => item && typeof item.targetId === 'string').map(item => ({
            targetId: item.targetId, label: item.label, kind,
            weight: kind === 'upperLower' ? item.receivedWeight : item.weight
        })) : [];
    }).concat(saved);
};

HAEMA_CONSOLE.canEditRecord = function(record) {
    if (!record) return false;
    if (record.schemaVersion === 5) return record.canEditV5 === true;
    return record.canEditV5 !== false;
};

HAEMA_CONSOLE.recordEditBlocked = function(existing) {
    if (!existing) return false;
    const current = this.allJJums.find(row => row.jjumId === existing.jjumId);
    return !this.canEditRecord(existing) || !this.canEditRecord(current) || existing.schemaVersion !== current.schemaVersion;
};

HAEMA_CONSOLE.jjumDisplaySummary = function(jjum) {
    // Older summaries sometimes include this status as a separate sentence or leading clause.
    // Only omit that explicit annotation from the card; keep the stored text available for editing.
    return String(jjum.summary || '').replace(/(^|[.!?。]\s+)(?:이|해당) 쩜은 (?:현재 )?(?:라야 )?검토 대기 (?:중이며,\s*|중입니다\.\s*)/gu, '$1').trim();
};

// Older releases stored generated status messages in Korean. Only translate known templates.
const legacyReviewReasons = new Map([
    ["새로 생성된 쩜의 검토를 기다립니다.", "Waiting for the first review of this memory."],
    ["내용이 수정되어 다시 검토해야 합니다.", "The memory has changed and needs another review."],
    ["검토 결과를 확인하지 못했습니다. 새 근거에 따른 수정 후 다시 검토합니다.", "The review result could not be verified. The memory will be reviewed again after an update with new evidence."],
    ["필수 정보 검사를 마치고 내용 검토를 기다립니다.", "Required fields have been checked. The content is awaiting review."],
    ["내용 검토가 완료되지 않아 재검토가 필요합니다.", "The content review did not finish. Another review is needed."],
    ["새 관계 근거 또는 정정된 쩜선을 검토해야 합니다.", "New relationship evidence or a corrected link needs review."],
    ["내용 또는 검토 근거가 갱신되어 검토를 기다립니다.", "The content or its supporting evidence has changed and is awaiting review."],
    ["새로 생성되거나 수정된 쩜의 검토를 기다립니다.", "The new or updated memory is awaiting review."],
    ["새 대화 근거에 따른 재검토를 기다립니다.", "New conversation evidence is awaiting review."],
    ["대화 근거로 연결 정보가 바뀌어 검토를 기다립니다.", "Links updated from conversation evidence are awaiting review."],
    ["원문 발화나 인증된 수정 내역의 직접 근거가 제공되지 않았습니다.", "No direct evidence was provided from the original conversation or a verified edit."],
    ["저장 전 형식 검사를 통과했으며 내용 검토를 기다립니다.", "The format passed validation. The content is awaiting review."],
    ["기억 내용이 제공된 근거와 일치합니다.", "The memory matches the provided evidence."],
    ["내용 차이가 명시된 시간 변화나 정정으로 설명됩니다.", "An explicit change over time or correction explains the difference."],
    ["같은 대상과 시점에 관한 내용 충돌이 의심됩니다.", "The evidence may conflict about the same subject at the same time."],
    ["대상이나 발화자, 관계를 잘못 연결한 기록이 의심됩니다.", "The memory may attribute information to the wrong subject, speaker, or relationship."],
    ["내용을 확인할 직접 근거가 부족합니다.", "There is not enough direct evidence to verify the memory."],
    ["대상이나 시점이 불명확하여 판단 근거가 부족합니다.", "The subject or timing is unclear, leaving too little evidence to decide."],
]);
const legacyReviewEvidence = new Map([['요약', 'description'], ['사실', 'fact'], ['관계', 'relationship'], ['대화', 'turn'], ['수정 원문', 'edit']]);

function displayLayaReason(reason) {
    if (typeof reason !== 'string') return '';
    if (legacyReviewReasons.has(reason)) return legacyReviewReasons.get(reason);
    const prior = /^(.+?\.) (?:직접 근거 구절을 특정하지 못했습니다\.|근거: (요약|사실|관계|대화|수정 원문)((?: [1-9]\d*)?(?: \((?:user|assistant|system)\))?) (“[\s\S]*”))$/u.exec(reason);
    if (!prior || !legacyReviewReasons.has(prior[1])) return reason;
    const explanation = legacyReviewReasons.get(prior[1]);
    return prior[2] ? explanation + ' Evidence: ' + legacyReviewEvidence.get(prior[2]) + prior[3] + ' ' + prior[4]
        : explanation + ' No supporting passage could be identified.';
}

// Only the owner's expanded memory view presents access. Host previews receive their own projection.
function memoryAccessFields(jjum, ownerId) {
    if (!ownerId || ownerId !== jjum.ownerId) return [];
    const field = value => [['memoryAccess', value]];
    const legacy = jjum.schemaVersion === 4 ? jjum.context?.hostAccess : undefined;
    const oldAccess = jjum.schemaVersion === 5 ? jjum.visibility : legacy?.visibility;
    const declarations = [jjum.memoryAccess, oldAccess].filter(value => value !== undefined);
    if (declarations.length === 0) return field('미기록');

    const hosts = globalThis.HAEMA_TEST_HOST?.hosts || [];
    const normalise = access => {
        if (!access || typeof access !== 'object' || Array.isArray(access)) return null;
        if ((access.scope === 'public' || access.scope === 'private') && Object.keys(access).length === 1) return access.scope;
        if (access.scope !== 'restricted' || Object.keys(access).length !== 2 || !Array.isArray(access.hostIds) || !access.hostIds.length ||
            !access.hostIds.every(id => hosts.some(host => host.id === id)) || new Set(access.hostIds).size !== access.hostIds.length) return null;
        return [...access.hostIds].sort().join(',');
    };
    const permissions = declarations.map(normalise);
    if ((legacy !== undefined && legacy?.version !== 1) || !permissions[0] ||
        !permissions.every(value => value === permissions[0])) return field('확인 필요');
    if (permissions[0] === 'private') return field('사용자 전용');
    if (jjum.sourceService === 'haema-console-host:schedule' && jjum.context?.scheduleHostTopic !== 'ordinary') {
        const allowsSchedule = permissions[0] === 'public' || permissions[0].split(',').includes('schedule');
        return field(allowsSchedule ? '일정기억해,마 전용' : '사용자 전용');
    }
    if (permissions[0] === 'public') return field('공용');
    const allowed = permissions[0].split(',');
    return field(hosts.filter(host => allowed.includes(host.id)).map(host => host.name).join(' · ') + ' 전용');
}

function layaReviewFields(tag) {
    const verdictNames = { '정상': 'normal', '이상함': 'suspicious', '정보 부족': 'insufficient information' };
    const review = ['pending', 'reviewed', 'failed'].includes(tag?.state) ? tag.state : 'unavailable';
    const verdict = Object.hasOwn(verdictNames, tag?.verdict) ? verdictNames[tag.verdict] : tag?.verdict;
    return [
        ['layaTag.state', review],
        ['layaTag.verdict', review === 'reviewed' ? verdict : null],
        ['layaTag.reason', displayLayaReason(tag?.reason)]
    ];
}

HAEMA_CONSOLE.renderJJumDetails = function(jjum) {
    const escape = value => this.escapeHtml(String(value));
    const power = Number.isFinite(jjum.jjumPower) ? jjum.jjumPower : null;
    const tag = jjum.layaTag;
    const reviewedAt = tag?.timestamp ? new Date(tag.timestamp) : null;
    const reviewTime = reviewedAt && Number.isFinite(reviewedAt.getTime())
        ? reviewedAt.toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }) : null;
    const statusLabels = { active: '활성', resting: '휴면', archived: '보관', merged: '병합' };
    const selfStatus = globalThis.HAEMA_INTRODUCTION_MODAL?.statusForJJum?.(this, jjum.jjumId);
    const details = [
        ['introduction', selfStatus],
        ['jjumPower', power ?? '미계산'],
        ...memoryAccessFields(jjum, this.getConversationScope()?.ownerId),
        ...layaReviewFields(tag),
        ['layaTag.timestamp', reviewTime],
        ['status', Object.hasOwn(statusLabels, jjum.status) ? statusLabels[jjum.status] : null],
        ['mentionCount', jjum.mentionCount], ['recallCount', jjum.recallCount],
        ['mentionSuitability', jjum.mentionSuitability],
        ['lastMentioned', jjum.lastMentioned && this.formatDate(jjum.lastMentioned)],
        ['lastRecalled', jjum.lastRecalled && this.formatDate(jjum.lastRecalled)]
    ];
    const typeFields = jjum.typeDetails && typeof jjum.typeDetails === 'object' && !Array.isArray(jjum.typeDetails)
        ? Object.entries(jjum.typeDetails) : [];
    const typeDetails = typeFields.length
        ? '<section class="detail-section"><h3 class="detail-label">typeDetails</h3><dl class="jjum-detail-fields">' +
            typeFields.map(([label, value]) => '<dt>' + escape(label) + '</dt><dd>' +
                escape(typeof value === 'object' ? JSON.stringify(value) : value) + '</dd>').join('') + '</dl></section>'
        : '';
    return '<dl class="jjum-detail-fields">' + details.filter(([, value]) => value != null && value !== '')
        .map(([label, value]) => '<dt>' + label + '</dt><dd' + (label === 'jjumPower' && power !== null ? ' title="' + power + '"' : '') + '>' + escape(value) + '</dd>').join('') + '</dl>' + (selfStatus
            ? '<button type="button" class="conversation-retry" data-action="introduction">저장된 자기소개 확인</button>'
            : '') + typeDetails;
};

// Display only the progress of submitted turns in the selected storage, host and conversation.
HAEMA_CONSOLE.currentJJumWriteScope = function() {
    const current = this.getConversationScope();
    const host = this.selectedTestHost;
    const session = host ? globalThis.HAEMA_TEST_HOST.state : this.incrementalState;
    const scope = session?.scope;
    const conversationId = host ? scope?.conversationId : session?.session?.conversationId;
    if (!current?.storageId || !conversationId || scope?.storageId !== current.storageId ||
        scope.ownerId !== current.ownerId || (host && scope.hostId !== host)) return null;
    return JSON.stringify([this.conversationScopeEpoch, current.storageId, current.ownerId, host || '', conversationId]);
};

HAEMA_CONSOLE.clearJJumProgress = function() {
    clearTimeout(this.liveJJumProgress?.refresh);
    this.liveJJumProgress = null;
    const box = document.getElementById('jjumLiveProgress');
    if (box) { box.hidden = true; box.textContent = ''; }
};

HAEMA_CONSOLE.paintJJumProgress = function() {
    const view = this.liveJJumProgress;
    if (!view) return;
    if (view.key !== this.currentJJumWriteScope() || !this.isStorageReady()) return this.clearJJumProgress();
    const box = document.getElementById('jjumLiveProgress');
    if (!box) return;
    if (box.textContent !== view.text) box.textContent = view.text;
    box.hidden = false;
};

HAEMA_CONSOLE.receiveJJumProgress = function(event, timestamp) {
    if (event.hostId !== (this.selectedTestHost || 'haema-only') || !this.isStorageReady()) return;
    const key = this.currentJJumWriteScope();
    if (!key) return;
    const { runId, stage, names, saved = [], held = [] } = event;
    const labels = { extracting: '쩜 후보 찾는 중', checking: '쩜 근거 확인 중', saving: '쩜 저장 중',
        complete: '쩜 처리 완료', failed: '쩜 처리 미확인' };
    const previous = this.liveJJumProgress;
    const sameRun = previous?.key === key && previous.runId === runId;
    if (previous?.key === key && timestamp < previous.timestamp) return;
    if (!sameRun && stage !== 'extracting') return;
    if (sameRun && (previous.finished || Object.keys(labels).indexOf(stage) < Object.keys(labels).indexOf(previous.stage))) return;

    const finished = stage === 'complete' || stage === 'failed';
    const lines = [labels[stage]];
    if (stage === 'complete') {
        if (saved.length) lines.push('확정 · ' + saved.join(' · '));
        if (held.length) lines.push('보류 · ' + held.join(' · '));
    } else if (names.length) lines.push('후보 · ' + names.join(' · '));
    const readId = sameRun ? previous.readId : this.memoryListReadId;
    clearTimeout(previous?.refresh);
    const view = this.liveJJumProgress = { key, runId, stage, timestamp, finished, readId, text: lines.join('\n') };
    this.paintJJumProgress();
    if (stage === 'complete' && saved.length) {
        // The regular conversation result normally reloads the list first.
        view.refresh = setTimeout(() => {
            if (this.liveJJumProgress !== view || key !== this.currentJJumWriteScope() ||
                !this.isStorageReady() || this.memoryListReadId !== readId) return;
            void this.loadLocalServerData({ background: true }).catch(() => {});
        }, 800);
    }
};

HAEMA_CONSOLE.observeJJumWrites = function(progress, turns) {
    const key = this.currentJJumWriteScope();
    if (!key || !Array.isArray(progress)) { this.jjumWriteView = null; return; }
    if (this.jjumWriteView?.key !== key) {
        this.jjumWriteView = { key, turns: new Map(), reload: false, reading: false, notice: '' };
    }
    const view = this.jjumWriteView;
    const previous = view.turns;
    const next = new Map();
    for (const record of progress) {
        if (!record || !turns.has(record.turnId) || !Number.isSafeInteger(record.revision) ||
            !['processing', 'complete', 'failed'].includes(record.phase) || !Array.isArray(record.items) ||
            !record.items.every(item => typeof item?.jjumId === 'string' && item.jjumId && typeof item.jjumName === 'string' &&
                ['create', 'update'].includes(item.change) && ['candidate', 'committed', 'failed'].includes(item.state))) continue;
        const before = previous.get(record.turnId);
        if (before && record.revision <= before.revision) { next.set(record.turnId, before); continue; }
        next.set(record.turnId, record);
        const alreadySaved = new Set(before?.items.filter(item => item.state === 'committed').map(item => item.jjumId));
        if (record.items.some(item => item.state === 'committed' && !alreadySaved.has(item.jjumId))) view.reload = true;
    }
    view.turns = next;
    const latest = [...turns.keys()].at(-1);
    view.latestTurnId = latest;
    view.visible = [...turns.keys()].flatMap(id => {
        const record = next.get(id);
        if (record && (id === latest || record.phase === 'processing')) return [record];
        if (!record && turns.get(id) === 'pending') return [{ turnId: id, phase: 'processing', items: [] }];
        return [];
    });
    if (view.reload && !view.reading) void this.refreshJJumWrites(view);
};

HAEMA_CONSOLE.refreshJJumWrites = async function(view) {
    view.reading = true;
    try {
        while (view.reload && this.jjumWriteView === view && view.key === this.currentJJumWriteScope()) {
            view.reload = false;
            await this.loadLocalServerData();
            view.notice = '';
        }
    } catch {
        view.notice = '확정된 쩜의 최신 내용을 불러오지 못했어요. 쩜통 연결을 다시 확인해 주세요.';
    } finally {
        view.reading = false;
        if (this.jjumWriteView === view && view.key === this.currentJJumWriteScope()) this.render();
    }
};

HAEMA_CONSOLE.latestRecallByJJum = function() {
    const view = this.jjumWriteView;
    const items = view && view.key === this.currentJJumWriteScope() ? view.turns.get(view.latestTurnId)?.items : [];
    return new Map((items || []).filter(item => item.state === 'committed' && Number.isFinite(item.R))
        .map(item => [item.jjumId, item.R]));
};

HAEMA_CONSOLE.submittedRecall = function(turnId) {
    const view = this.jjumWriteView;
    if (!view || view.key !== this.currentJJumWriteScope() || !turnId || turnId !== view.latestTurnId) return '';
    const progress = view.turns.get(turnId);
    if (!progress || progress.phase === 'processing' && !progress.items.some(item => item.state === 'committed')) return '';
    const values = progress.items.filter(item => item.state === 'committed' && Number.isFinite(item.R))
        .map(item => this.escapeHtml(item.jjumName) + ' ' + item.R.toFixed(1));
    return '<span class="message-meta">이 발화의 회상 점수(R) · ' + (values.join(' · ') || '미계산') + '</span>';
};

HAEMA_CONSOLE.jjumWriteDisplay = function(storedIds) {
    const view = this.jjumWriteView;
    const badges = new Map();
    if (!view || view.key !== this.currentJJumWriteScope()) return { html: '', badges };
    const labels = { candidate: { create: '새 쩜 후보 · 저장 전', update: '쩜 갱신 후보 · 저장 전' },
        committed: { create: '새 쩜 확정 · 저장 완료', update: '쩜 갱신 확정 · 저장 완료' },
        failed: { create: '새 쩜 저장 실패', update: '쩜 갱신 실패' } };
    const notes = new Set();
    const items = new Map();
    for (const turn of view.visible || []) {
        if (turn.phase === 'processing') notes.add('기억 처리 중');
        if (turn.phase === 'failed') notes.add('기억 처리를 완료하지 못했어요.');
        if (Number.isSafeInteger(turn.needsInformationCount) && turn.needsInformationCount > 0)
            notes.add('저장에 필요한 정보 대기 · ' + turn.needsInformationCount + '개');
        else if (turn.phase === 'complete' && !turn.items.length) notes.add('이번 발화로 새로 저장하거나 갱신한 쩜이 없어요.');
        for (const item of turn.items) items.set(item.jjumId, item);
    }
    const itemNotes = [];
    for (const [id, item] of items) {
        const label = labels[item.state][item.change];
        if (storedIds.has(id)) badges.set(id, label);
        else itemNotes.push((item.jjumName || '이름 없는 쩜') + ' · ' + label);
    }
    if (view.notice) notes.add(view.notice);
    const html = notes.size || itemNotes.length ? '<div class="jjum-write-progress" role="status" aria-live="polite">' +
        [...notes, ...itemNotes].map(note => '<div>' + this.escapeHtml(note) + '</div>').join('') + '</div>' : '';
    return { html, badges };
};

HAEMA_CONSOLE.requestJJumSource = function(input, signal) {
    return HAEMA_LOCAL_CONNECTION.request('memory.source.get', input, { signal });
};

HAEMA_CONSOLE.renderJJumListSection = function() {
    const jjums = this.allJJums || [];
    const selectedResult = !this.selectedTestHost && this.getPreviewResult();
    const scores = selectedResult ? selectedResult.candidates :
        !this.selectedTestHost && this.previewState === 'incremental' ? this.currentInputRecall().values : [];
    const scoreById = new Map((scores || []).filter(item => Number.isFinite(item?.score)).map(item => [item.jjumId, item.score]));
    const visibleIds = new Set(jjums.map(jjum => jjum.jjumId));
    const writes = this.jjumWriteDisplay(visibleIds);
    const submittedScores = this.latestRecallByJJum();
    for (const id of this.cardShapeHistory.keys()) {
        if (!visibleIds.has(id)) this.cardShapeHistory.delete(id);
    }
    const workingOrder = { new: 0, strong: 1, related: 2, candidate: 3 };
    const sortedJJums = jjums.slice().sort((a, b) => {
        if (this.status === 'working') {
            const aOrder = workingOrder[String(a.displayStatus || a.visualStatus || '').toLowerCase()] ?? 4;
            const bOrder = workingOrder[String(b.displayStatus || b.visualStatus || '').toLowerCase()] ?? 4;
            if (aOrder !== bOrder) return aOrder - bOrder;
        }
        return new Date(b.firstSeen) - new Date(a.firstSeen);
    });
    if (!sortedJJums.length) {
        if (writes.html) return '<div class="jjum-list-section">' + writes.html + '</div>';
        const label = { ready: '쩜이 없어요', loading: '쩜을 불러오는 중이에요', unavailable: '쩜을 불러오지 못했어요' }[this.memoryListStatus]
            || '쩜통을 연결하면 쩜을 볼 수 있어요';
        return '<div class="jjum-list-section"><div class="empty-state"><img class="empty-haema" src="Resources/haema-design/crying-haema.png" alt="우는 해마"><div class="empty-text" role="status">' + label + '</div></div></div>';
    }
    const escape = value => this.escapeHtml(String(value ?? ''));
    const states = {
        new: '새 쩜', candidate: '후보', related: '관련', strong: '강추천',
        'sent-strong': '강추천 전송 완료', 'sent-related': '관련 전송 완료', 'sent-candidate': '후보 전송 완료'
    };
    const accordionHtml = sortedJJums.map((jjum, index) => {
        const id = String(jjum.jjumId);
        const isExpanded = String(this.selectedJJumId || '') === id;
        const displayState = String(jjum.displayStatus || jjum.visualStatus || '').toLowerCase();
        const state = Object.hasOwn(states, displayState) ? displayState : 'general';
        const lightParts = state === 'strong' || state === 'related';
        const parts = lightParts
            ? ['05-score-circle.svg', '03-jjum-name-pill.svg', '06-alias-pill.svg', '02-card-ellipsis.svg', '07-card-summary-background.svg']
            : ['26-score-circle-alt.svg', '27-jjum-name-pill-alt.svg', '28-alias-pill-alt.svg', '29-card-ellipsis-alt.svg', '30-card-summary-a.svg'];
        // 접힘·펼침 각각 8종. 상태가 바뀌어도 바로 직전 윤곽 번호는 반복하지 않는다.
        const previous = this.cardShapeHistory.get(jjum.jjumId);
        const choices = Array.from({ length: 8 }, (_, i) => i + 1).filter(shape => shape !== previous);
        const shape = choices[Math.floor(Math.random() * choices.length)];
        this.cardShapeHistory.set(jjum.jjumId, shape);
        const shapeAsset = (isExpanded ? 'expanded-' : 'collapsed-') + String(shape).padStart(2, '0') + '.svg';
        // 이름은 서버가 표시를 허용해 반환한 값 그대로 사용한다. 파일명을 대신 쓰거나 가려진 원문을 추측하지 않는다.
        const name = String(jjum.jjumName || jjum.name || '이름 없는 쩜');
        const aliases = Array.isArray(jjum.aliases) ? jjum.aliases : [];
        const tags = Array.isArray(jjum.jjtags) ? jjum.jjtags : Array.isArray(jjum.tags) ? jjum.tags : [];
        const types = Array.isArray(jjum.type) ? jjum.type : jjum.type ? [jjum.type] : [];
        const metadata = [
            ...aliases.map(alias => ({ label: 'aliases', text: alias })),
            ...types.filter(type => typeof type === 'string' && type).map(type => ({ label: 'type', text: type })),
            ...tags.map(tag => ({ label: 'jjtags', text: tag }))
        ];
        const chip = item => '<span class="jjum-chip is-' + ({ aliases: 'alias', type: 'type', jjtags: 'tag' })[item.label] + '" style="--chip-outline:url(\'Resources/haema-design/' + parts[2] + '\')"><span>' + item.label + ' · ' + escape(item.text) + '</span></span>';
        const metadataHtml = metadata.map(chip).join('');
        const nameHtml = '<span class="jjum-name" style="--name-shape:url(\'Resources/haema-design/' + parts[1] + '\')"><span>' + escape(name) + '</span></span>';
        const recall = selectedResult || scoreById.size ? undefined : submittedScores.get(jjum.jjumId);
        const score = recall ?? scoreById.get(jjum.jjumId);
        const scoreLabel = recall !== undefined ? '이 발화의 회상 점수(R) ' + recall.toFixed(1) : score !== undefined ? (selectedResult ? '이 발화의 회상 후보 점수 ' : '현재 입력의 잠정 탐색 점수 ') + score : state === 'new' ? '새 쩜' : '회상 점수 미제공';
        const shortScore = recall?.toFixed(1) ?? score?.toLocaleString('ko-KR', { maximumSignificantDigits: 2 });
        const scoreHtml = '<span class="score-slot"' + (score === undefined ? ' data-score-missing' : '') + ' title="' + scoreLabel + '"><img src="Resources/haema-design/' + parts[0] + '" width="32" height="32" alt=""><span aria-label="' + scoreLabel + '">' + (shortScore ?? (state === 'new' ? '새 쩜' : '미제공')) + '</span></span>';
        const ellipsisHtml = !isExpanded && metadata.length
            ? '<span class="jjum-menu" aria-hidden="true"><img src="Resources/haema-design/' + parts[3] + '" width="38.2605" height="22.9574" alt=""><span>...</span></span>' : '';
        const summary = escape(this.jjumDisplaySummary(jjum) || '한 줄 설명 없음');
        const summaryHtml = '<span class="jjum-summary" style="--summary-outline:url(\'Resources/haema-design/' + parts[4] + '\')"><span>' + summary + '</span></span>';
        const facts = (Array.isArray(jjum.facts) ? jjum.facts : []).map(fact => '<p class="detail-text">' + escape(fact.text) + '</p>').join('');
        const events = (Array.isArray(jjum.events) ? jjum.events : []).map(event => {
            const timestamp = typeof event.date === 'number' ? new Date(event.date) : null;
            const dateLabel = timestamp && Number.isFinite(timestamp.getTime())
                ? timestamp.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : event.date;
            const references = (Array.isArray(event.refJJumIds) ? event.refJJumIds : [])
                .map(targetId => jjums.find(item => item.jjumId === targetId)?.jjumName || '목록 밖의 쩜');
            return '<p class="detail-text">' + (dateLabel != null && dateLabel !== '' ? '<span class="jjum-event-date">' + escape(dateLabel) + '</span> ' : '') + escape(event.summary) +
                (references.length ? '<span class="jjum-event-references">refJJumIds · ' + references.map(escape).join(' · ') + '</span>' : '') + '</p>';
        }).join('');
        const seons = this.displayRelations(jjum).filter(relation => relation && typeof relation === 'object').map(relation => {
            const target = jjums.find(item => item.jjumId === relation.targetId);
            const thickness = this.seonDisplay(relation.weight).label;
            return '<div class="seon-item"><span class="seon-target">' + escape(target?.jjumName || '목록 밖의 쩜') + '</span><span class="seon-label">' + escape([relation.kind, relation.label].filter(Boolean).join(' · ') || '연결') + '</span>' +
                '<span class="seon-strength">' + escape(thickness) + '</span></div>';
        }).join('');
        const regionKey = Array.from(id, char => char.codePointAt(0).toString(16)).join('-');
        const detailsId = 'jjum-content-' + regionKey;
        const actions = !this.canEditRecord(jjum) ? '' :
            '<div class="card-actions"><button class="card-action" type="button" data-action="edit">수정</button><button class="card-action" type="button" data-action="hide">목록에서 숨기기</button></div>';
        const detailsHtml = isExpanded ? '<div class="jjum-card-content"><div class="jjum-content-scroll" id="' + detailsId + '" tabindex="0" role="region" aria-label="' + escape(name) + ' 내용" data-scroll-key="jjum-body:' + escape(id) + '"><h3 class="detail-label">summary</h3><div class="jjum-content-summary">' + summary + '</div>' +
            this.renderJJumDetails(jjum) +
            '<section class="detail-section"><h3 class="detail-label">쩜 정보</h3>' + (facts || '<p class="detail-text">아직 확인된 사실이 없어요.</p>') + '</section>' +
            (globalThis.HAEMA_SOURCE_HISTORY?.render(jjum) || '') +
            (events ? '<section class="detail-section"><h3 class="detail-label">관련 사건</h3>' + events + '</section>' : '') +
            (seons ? '<section class="detail-section"><h3 class="detail-label">seons</h3><div class="seons-list">' + seons + '</div></section>' : '') +
            '<div class="jjum-meta">' + (states[state] ? escape(states[state]) + ' · ' : '') + 'firstSeen · ' + escape(this.formatDate(jjum.firstSeen)) + (jjum.pinned ? ' · pinned · 고정' : '') + '</div>' +
            actions + '</div></div>' : '';
        return '<article class="jjum-card state-' + state + (lightParts ? ' has-light-card-parts' : '') + (isExpanded ? ' is-expanded' : '') + '" data-jjum-id="' + escape(id) + '">' +
            '<span class="jjum-card-art" data-card-shape="' + shapeAsset + '" style="--card-shape:url(\'Resources/haema-design/jjum-display/' + shapeAsset + '\')" aria-hidden="true"></span>' +
            '<div class="jjum-card-scroll"' + (isExpanded ? ' tabindex="0" role="region" aria-label="' + escape(name) + ' 전체 정보" data-scroll-key="jjum:' + escape(id) + '" id="jjum-scroll-' + regionKey + '"' : '') + '>' +
            '<button class="jjum-card-head" type="button" data-action="toggle" aria-expanded="' + isExpanded + '"' + (isExpanded ? ' aria-controls="' + detailsId + '"' : '') + ' aria-label="' + escape(name) + (isExpanded ? ' 접기' : ' 펼치기') + '">' +
                '<span class="jjum-card-row">' + scoreHtml + '<span class="jjum-header-metadata">' + nameHtml + metadataHtml + (writes.badges.has(id) ? '<span class="jjum-write-badge">' + writes.badges.get(id) + '</span>' : '') + '</span>' + ellipsisHtml + '</span>' +
                (isExpanded ? '' : summaryHtml) + '</button>' + detailsHtml + '</div>' +
            '<button class="jjum-expand" type="button" data-action="toggle" aria-expanded="' + isExpanded + '" aria-label="' + escape(name) + (isExpanded ? ' 접기' : ' 펼치기') + '"><img src="Resources/haema-design/card-toggle/' + (isExpanded ? 'collapse-' : 'expand-') + state + '.svg" width="29.3827" height="17.0097" alt=""></button></article>';
    }).join('');
    const connectors = [];
    sortedJJums.forEach(jjum => this.displayRelations(jjum).forEach(relation => {
        if (!relation || typeof relation !== 'object') return;
        if (relation.targetId === jjum.jjumId || !visibleIds.has(relation.targetId)) return;
        const display = this.seonDisplay(relation.weight);
        if (display.weight === 0) return;
        const width = globalThis.HaemaSeon?.styles?.[display.weight]?.width ?? 2;
        connectors.push({ width, html: '<path class="seon-curve" data-lane-order="' + connectors.length +
            '" data-source-id="' + escape(jjum.jjumId) + '" data-target-id="' + escape(relation.targetId) +
            '" data-seon-weight="' + (display.weight ?? '') + '" vector-effect="non-scaling-stroke"></path>' });
    }));
    const connectorsHtml = connectors.sort((a, b) => b.width - a.width).map(connector => connector.html).join('');
    return '<div class="jjum-list-section">' + writes.html + '<div class="jjum-list">' + (connectorsHtml ? '<svg class="seon-connections" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + connectorsHtml + '</svg>' : '') + accordionHtml + '</div></div>';
};

// Use the shared geometry; card expansion changes the middle segment, not the end size.
HAEMA_CONSOLE.updateSeonLayout = function() {
    const list = document.querySelector('.jjum-list');
    const drawing = list?.querySelector('.seon-connections');
    if (!drawing) return;
    const renderer = globalThis.HaemaSeon;
    if (typeof renderer?.paint !== 'function') {
        drawing.querySelectorAll('path').forEach(path => path.removeAttribute('d'));
        return;
    }
    const listRect = list.getBoundingClientRect();
    if (listRect.width <= 0 || listRect.height <= 0) return;
    drawing.setAttribute('viewBox', '0 0 ' + listRect.width + ' ' + listRect.height);
    const cards = new Map([...list.querySelectorAll('.jjum-card')].map(card => [card.dataset.jjumId, card]));
    const order = new Map([...cards.keys()].map((id, index) => [id, index]));
    const listStyle = getComputedStyle(list);
    const collapsedStep = Number.parseFloat(listStyle.getPropertyValue('--seon-card-height'))
        + (Number.parseFloat(listStyle.rowGap) || 0);
    const routes = [];
    drawing.querySelectorAll('path').forEach(path => {
        const source = cards.get(path.dataset.sourceId);
        const target = cards.get(path.dataset.targetId);
        if (!source || !target) { path.removeAttribute('d'); return; }
        const sourceRect = source.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const startX = sourceRect.right - listRect.left - 8;
        const endX = targetRect.right - listRect.left - 8;
        const startY = sourceRect.top - listRect.top + 24;
        const endY = targetRect.top - listRect.top + 24;
        const anchorX = Math.max(startX, endX);
        routes.push({ path, startX, startY, endX, endY,
            distance: Math.abs(order.get(path.dataset.sourceId) - order.get(path.dataset.targetId)),
            room: Math.max(0, listRect.width - anchorX - 4) });
    });
    if (!routes.length) return;
    // Ordinal distance stays fixed when a card opens, unlike its measured height.
    routes.sort((a, b) => a.distance - b.distance || Number(a.path.dataset.laneOrder) - Number(b.path.dataset.laneOrder));
    const groups = [];
    routes.forEach(route => {
        const previous = groups[groups.length - 1];
        if (previous && previous[0].distance === route.distance) previous.push(route);
        else groups.push([route]);
    });
    const maxLane = Math.min(64, ...routes.map(route => route.room));
    const minLane = Math.min(18, maxLane);
    const lastGroup = groups[groups.length - 1];
    const maxRank = groups.length - 1 + (lastGroup.length > 1 ? 0.08 : 0);
    groups.forEach((group, groupIndex) => group.forEach((route, duplicateIndex) => {
        // 짧은 연결부터 안쪽에 놓고, 같은 길이의 연결만 작은 간격으로 나눈다.
        const duplicateOffset = group.length > 1 ? duplicateIndex / (group.length - 1) * 0.08 : 0;
        const desiredLane = groups.length === 1
            ? Math.min(maxLane, minLane + duplicateIndex * 2)
            : minLane + (maxLane - minLane) * (groupIndex + duplicateOffset) / maxRank;
        // Reserve enough height even while both cards are collapsed; never size ends from expanded height.
        const heightBound = Number.isFinite(collapsedStep) && collapsedStep > 0
            ? route.distance * collapsedStep * renderer.sourceWidth / renderer.sourceHeight : desiredLane;
        const lane = Math.min(desiredLane, heightBound);
        const value = route.path.dataset.seonWeight;
        const weight = value ? Number(value) : undefined;
        renderer.paint(route.path, { startX: route.startX, startY: route.startY,
            endX: route.endX, endY: route.endY, lane }, weight);
    }));
};

// 접힘의 한 줄에는 테두리까지 온전히 들어가는 정보만 두고, 나머지는 펼침에서 읽는다.
HAEMA_CONSOLE.updateJJumMetadataLayout = function() {
    document.querySelectorAll('.jjum-card:not(.is-expanded)').forEach(card => {
        card.classList.remove('has-more-metadata');
        const metadata = card.querySelector('.jjum-header-metadata');
        if (!metadata) return;
        const chips = [...metadata.querySelectorAll('.jjum-chip')];
        chips.forEach(chip => { chip.hidden = false; });
        const bottom = metadata.getBoundingClientRect().bottom;
        if (!chips.some(chip => chip.getBoundingClientRect().bottom > bottom + .5)) return;
        card.classList.add('has-more-metadata');
        chips.forEach(chip => { chip.hidden = chip.getBoundingClientRect().bottom > bottom + .5; });
    });
};

HAEMA_CONSOLE.observeSeonLayout = function() {
    this.seonLayoutObserver?.disconnect();
    const list = document.querySelector('.jjum-list');
    if (!list) return;
    this.updateJJumMetadataLayout();
    this.updateSeonLayout();
    if (typeof ResizeObserver === 'undefined') return;
    this.seonLayoutObserver = new ResizeObserver(() => {
        this.updateJJumMetadataLayout();
        this.updateSeonLayout();
    });
    this.seonLayoutObserver.observe(list);
    const scroll = document.querySelector('.haema-scroll');
    if (scroll) this.seonLayoutObserver.observe(scroll);
    list.querySelectorAll('.jjum-card').forEach(card => this.seonLayoutObserver.observe(card));
    document.fonts?.ready.then(() => { this.updateJJumMetadataLayout(); this.updateSeonLayout(); });
};

// ===== 이벤트 리스너 =====
HAEMA_CONSOLE.attachEventListeners = function(liveModal) {
    globalThis.HAEMA_STORAGE_MODAL?.bindHeaderLauncher?.(document.getElementById('headerLauncher'));
    const sendBtn = document.getElementById("sendBtn");
    const clearBtn = document.getElementById("clearBtn");
    const createBtn = document.getElementById("createJJumBtn");
    const modalOverlay = document.getElementById("modalOverlay");
    const modalClose = document.getElementById("modalClose");
    globalThis.HAEMA_SOURCE_HISTORY?.bind(this);
    const modalCancel = document.getElementById("modalCancel");
    const modalSave = document.getElementById("modalSave");
    const userInput = document.getElementById("userInput");
    const inputArea = document.querySelector(".input-area");
    const storageBtn = document.getElementById("storageBtn");
    document.getElementById('testHostSelect')?.addEventListener('change', event => {
        if (!this.canPickHost(event.target.value)) {
            event.target.value = this.selectedTestHost;
            return;
        }
        if (this.isComposing) this.hostAfterComposition = event.target.value;
        else this.switchChatHost(event.target.value);
    });
    this.bindHostPicker();
    document.getElementById('recheckPreparation')?.addEventListener('click', async event => {
        const button = event.currentTarget;
        if (button.disabled || !this.isStorageReady() || globalThis.HAEMA_LOCAL_CONNECTION.status().rolePreparation !== 'failed') return;
        button.disabled = true;
        button.textContent = '지침 확인 중';
        try { await globalThis.HAEMA_LOCAL_CONNECTION.recheck(); }
        finally {
            button.disabled = false;
            button.textContent = '지침 다시 확인';
        }
    });
    document.getElementById('testHostReload')?.addEventListener('click', async () => {
        const host = globalThis.HAEMA_TEST_HOST.state;
        if (host.refreshing || host.submitting || this.apiStatusReadInFlight || (this.modelRead?.pending && this.modelRead.host === host)) return;
        const scope = this.getConversationScope();
        await this.refreshApiStatus();
        const same = () => host === globalThis.HAEMA_TEST_HOST.state && this.selectedTestHost &&
            HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope()) && this.isStorageReady();
        if (!same()) return;
        const read = this.modelRead = { host, profile: this.confirmedApiProfile, pending: true };
        void HAEMA_API_KEY_MODAL.checkActiveModel().then(outcome => {
            read.outcome = outcome;
        }).catch(() => { read.outcome = 'unavailable'; }).finally(() => {
            read.pending = false;
            if (this.modelRead === read && same()) this.render();
        });
        await globalThis.HAEMA_TEST_HOST.refresh();
        if (!same()) return;
        if (host.memoryNotice) await this.refreshHostMemoryList(host, true);
        if (same()) await globalThis.HAEMA_INTRODUCTION_MODAL?.refreshSavedName?.(this);
    });
    document.getElementById('retryGreeting')?.addEventListener('click', () => {
        if (!this.isConversationReady()) return this.handleInputAreaClick();
        void globalThis.HAEMA_TEST_HOST.greet(true);
    });
    document.getElementById('exitGreeting')?.addEventListener('click', () => this.switchChatHost(''));
    document.getElementById('testHostResume')?.addEventListener('click', () => {
        if (!this.isConversationReady()) return this.handleInputAreaClick();
        globalThis.HAEMA_TEST_HOST.resumeQueue();
        document.getElementById('userInput')?.focus({ preventScroll: true });
    });
    document.getElementById('testHostRetry')?.addEventListener('click', () => this.isConversationReady() ? globalThis.HAEMA_TEST_HOST.retry() : this.handleInputAreaClick());
    document.getElementById('calendarSettings')?.addEventListener('click', () => {
        this.pendingConversationScroll = !globalThis.HAEMA_TEST_HOST.state.calendarSettingsOpen;
        globalThis.HAEMA_TEST_HOST.toggleCalendarSettings();
    });
    document.getElementById('calendarRestoreRequest')?.addEventListener('click', () => {
        if (globalThis.HAEMA_TEST_HOST.restoreCalendarRequest()) document.getElementById('userInput')?.focus();
    });
    document.getElementById('calendarConnect')?.addEventListener('click', () => globalThis.HAEMA_TEST_HOST.connectCalendar());
    document.getElementById('calendarStatus')?.addEventListener('click', () => globalThis.HAEMA_TEST_HOST.calendarStatus());
    document.getElementById('calendarDisconnect')?.addEventListener('click', () => globalThis.HAEMA_TEST_HOST.disconnectCalendar());
    document.getElementById('introductionBtn')?.addEventListener('click', () => this.openIntroduction());

    document.querySelectorAll("[data-action]").forEach(element => {
        element.addEventListener("click", event => {
            event.stopPropagation();
            const id = element.closest("[data-jjum-id]")?.dataset.jjumId;
            if (element.dataset.action === "toggle") this.toggleJJum(id);
            if (element.dataset.action === "introduction") this.openIntroduction();
            if (element.dataset.action === "edit") this.openEditModal(id);
            if (element.dataset.action === "hide") this.confirmDelete(id);
        });
    });
    document.querySelectorAll('[data-mobile-panel]').forEach(element => {
        if (element.classList.contains('mobile-tab')) element.addEventListener('click', () => {
            this.activeMobilePanel = element.dataset.mobilePanel;
            this.render();
        });
    });

    // 저장소/API 키 준비 상태에 따라 userInput disabled 처리
    this.updateInputAvailability();

    if (sendBtn) sendBtn.addEventListener("click", () => this.activateSend());
    document.querySelectorAll('[data-retry-utterance]').forEach(button => {
        button.addEventListener('click', () => this.retryConversation(button.dataset.retryUtterance));
    });
    document.querySelectorAll('[data-incremental-retry-delivery]').forEach(button => {
        button.addEventListener('click', () => this.incrementalController?.retryDelivery(button.dataset.incrementalRetryDelivery));
    });
    document.querySelectorAll('[data-incremental-retry-processing]').forEach(button => {
        button.addEventListener('click', () => {
            const result = this.incrementalController?.retry(button.dataset.incrementalRetryProcessing);
            if (result?.ok) this.trackTokenTurn('begin', this.getConversationScope(), this.incrementalUsageRequest(result.input));
        });
    });
    document.getElementById('incrementalRefreshBtn')?.addEventListener('click', () => {
        const controller = this.incrementalController;
        if (!controller) return;
        const scope = this.getConversationScope();
        if (!HAEMA_CONVERSATION_SESSION.sameScope(scope, controller.getState().scope)) { this.render(); return; }
        const text = document.getElementById('userInput')?.value || '';
        controller.stop();
        this.incrementalController = null;
        // A new local controller reads the same saved session ID. A restarted
        // server is never silently assigned the old submissions as fresh work.
        if (!this.selectedTestHost) this.syncIncrementalConversation(scope);
        this.draftVersion += 1;
        this.incrementalDraftRestore = { text, draftVersion: this.draftVersion };
        this.render();
    });
    // The server connection is shared: do not switch this tab's storage during a send.
    const upgrading = this.upgradeState?.busy === true;
    if (storageBtn) storageBtn.disabled = this.sending || upgrading;
    document.getElementById('upgradeJJumsBtn')?.addEventListener('click', () => this.upgradeJJums());
    if (clearBtn) clearBtn.addEventListener("click", () => this.handleClear());
    if (createBtn) createBtn.addEventListener("click", () => this.openCreateModal());
    document.getElementById('previewUsageDetails')?.addEventListener('toggle', event => {
        if (event.target.isConnected) this.previewUsageDetailsOpen = event.target.open;
    });
    document.querySelectorAll('[data-result-key]').forEach(button => button.addEventListener('click', () => this.selectHistoryResult(button.dataset.resultKey)));
    document.getElementById('previewLatestBtn')?.addEventListener('click', () => this.openLatestResult());
    const storageSignal = document.getElementById("storageSignalAction");
    if (storageSignal && upgrading) storageSignal.disabled = true;
    storageSignal?.addEventListener("click", () => HAEMA_STORAGE_MODAL.open());
    if (storageBtn) storageBtn.addEventListener("click", () => {
        if (typeof HAEMA_STORAGE_MODAL !== "undefined" && typeof HAEMA_STORAGE_MODAL.open === "function") {
            HAEMA_STORAGE_MODAL.open();
        }
    });
    const apiKeyBtn = document.getElementById("apiKeyBtn");
    if (apiKeyBtn && upgrading) apiKeyBtn.disabled = true;
    if (apiKeyBtn) apiKeyBtn.addEventListener("click", () => this.openApiKeyModal());
    if (!liveModal) {
        if (modalOverlay) modalOverlay.addEventListener("click", (e) => {
            if (e.target === modalOverlay) this.closeModal();
        });
        if (modalClose) modalClose.addEventListener("click", () => this.closeModal());
        if (modalCancel) modalCancel.addEventListener("click", () => this.closeModal());
        if (modalSave) modalSave.addEventListener("click", () => this.saveModal());
    }

    // Keep the locked editor reachable so keyboard and pointer users can open its setup prompt.
    if (inputArea && !this.boundInputElements.has(inputArea)) {
        this.boundInputElements.add(inputArea);
        inputArea.addEventListener("click", (e) => {
            if (e.target.closest("button")) return;
            this.handleInputAreaClick();
        });
    }

    // 실시간 타이핑 쓰로틀 (Throttle 500ms - 타이핑 중에도 0.5초마다 계속 호출)
    if (userInput && !this.boundInputElements.has(userInput)) {
        this.boundInputElements.add(userInput);
        userInput.addEventListener("focus", () => { if (userInput.readOnly) this.handleInputAreaClick(); });
        userInput.addEventListener("compositionstart", () => {
            if (userInput.readOnly) { this.handleInputAreaClick(); return; }
            this.isComposing = true;
            if (this.selectedTestHost && userInput.dataset.editor === this.chatEditorKey()) {
                globalThis.HAEMA_TEST_HOST.observeComposition(userInput.value);
            }
        });
        for (const eventName of ['beforeinput', 'paste', 'cut']) {
            userInput.addEventListener(eventName, event => {
                if (!userInput.readOnly) return;
                event.preventDefault();
                this.handleInputAreaClick();
            });
        }
        userInput.addEventListener("compositionend", (e) => {
            if (document.getElementById('userInput') !== userInput) return;
            this.isComposing = false;
            if (!userInput.dataset?.editor || userInput.dataset.editor === this.chatEditorKey()) this.handleInput(e.target.value);
            if (this.hostAfterComposition != null) {
                const next = this.hostAfterComposition;
                this.hostAfterComposition = null;
                this.switchChatHost(next);
                return;
            }
            if (this.deferredCompositionRender) this.render();
        });
        userInput.addEventListener("input", (e) => {
            if (document.getElementById('userInput') !== userInput) return;
            if (!this.selectedTestHost) this.draftVersion += 1;
            if (this.isComposing || e.isComposing) {
                if (userInput.dataset?.editor && userInput.dataset.editor !== this.chatEditorKey()) return;
                if (this.selectedTestHost) globalThis.HAEMA_TEST_HOST.observeComposition(e.target.value);
                else if (this.isConversationReady()) {
                    this.incrementalController?.sample(e.target.value);
                    this.paintDraftJJums();
                }
                this.updateInputAvailability();
                this.showTyping(e.target.value);
            } else if (!this.isComposing) this.handleInput(e.target.value);
        });
        userInput.addEventListener("keydown", (e) => {
            const editingKey = e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete' ||
                (e.key.length === 1 && !e.ctrlKey && !e.metaKey) ||
                ((e.ctrlKey || e.metaKey) && ['v', 'x'].includes(e.key.toLowerCase()));
            if (userInput.readOnly && editingKey) {
                e.preventDefault();
                if (!e.repeat) this.handleInputAreaClick();
                return;
            }
            if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !this.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                if (!e.repeat) this.activateSend();
            }
        });
    }
};

// ===== 저장소/API 키 준비 상태 체크 =====
HAEMA_CONSOLE.isStorageReady = function() {
    return this.storageConnected === true && !this.storageStatusUnconfirmed && this.hasStorageId(this.getConversationScope()) &&
        globalThis.HAEMA_LOCAL_CONNECTION?.status().connection === 'connected';
};

HAEMA_CONSOLE.isApiKeyReady = function() {
    const state = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
    return !state?.recovering && !state?.settingsUpdating && !state?.aiPaused &&
        !!HAEMA_API_KEY_MODAL.captureAiConnection();
};

HAEMA_CONSOLE.runtimeReadinessLabel = function() {
    const state = this.localConnectionState;
    if (!state) return '';
    if (state.recovering || state.connection === 'connecting') return '연결 확인 중';
    if (state.connection !== 'connected') return '쩜통 연결 필요';
    if (!this.storageIdentity?.bucketPath) return '쩜통 경로 확인 필요';
    if (state.aiPaused) return 'AI 일시 정지 · 쩜통 연결됨';
    if (state.runtimeMode === 'setup-only') return '준비 모드';
    if (state.runtimeMode === 'full' && state.aiReady === true && this.isConversationReady() &&
        (!this.selectedTestHost || globalThis.HAEMA_TEST_HOST?.state.ready)) return '대화 가능';
    return '대화 준비 중';
};

HAEMA_CONSOLE.setupModeNotice = function() {
    const platform = globalThis.HAEMA_STORAGE_DOWNLOADS?.detectPlatform?.();
    if (platform === 'windows' || platform === 'macos') {
        const start = globalThis.HAEMA_STORAGE_MODAL?.canStartAiFromWeb?.()
            ? '대화하려면 상단의 🤖AI🤖시작하기▶️ 버튼을 누르고 실행기에서 쩜통과 모드 전환을 확인해 주세요.'
            : '대화를 시작하려면 실행기에서 대화 모드를 열어 주세요.';
        return '지금은 API 설정과 자기소개를 저장할 수 있는 준비 모드예요. ' + start;
    }
    return '지금은 API 설정을 저장할 수 있는 설정 전용 모드예요. 실제 대화는 이 컴퓨터의 대화용 실행 프로그램에서 웹콘솔을 열어 시작해 주세요.';
};

HAEMA_CONSOLE.canUseIntroduction = function() {
    return this.isStorageReady() && this.apiConfigured && this.introductionAvailable;
};

HAEMA_CONSOLE.isConversationReady = function() {
    return this.isStorageReady() && !this.localConnectionState?.aiPaused && this.isApiKeyReady();
};

HAEMA_CONSOLE.openIntroduction = function(onboarding = false) {
    if (!this.isStorageReady()) return HAEMA_STORAGE_MODAL.open();
    if (!this.apiConfigured || this.apiStatusUnconfirmed) return this.openApiKeyModal();
    return HAEMA_INTRODUCTION_MODAL.open(this, onboarding);
};

// Resume a profile saved in setup mode once the selected runner supports local review.
HAEMA_CONSOLE.refreshSelfReview = async function(scope, force = false, foregroundDone) {
    if (!this.selfReviewSupported || !this.hasStorageId(scope) || !this.isStorageReady()) return 'skipped';
    const key = JSON.stringify([scope.ownerId, scope.storageRoot, scope.storageId]);
    if (this.selfReviewRequest?.key === key && !force) return 'skipped';
    const request = { key, scope, state: 'pending' };
    this.selfReviewRequest = request;
    const epoch = this.conversationScopeEpoch;
    const current = () => this.selfReviewRequest === request && this.selfReviewSupported && epoch === this.conversationScopeEpoch &&
        HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope());
    const failed = (code, status) => {
        request.tooLong = code === 'INTRODUCTION_TOO_LONG';
        request.detail = globalThis.HAEMA_TEST_HOST?.preparationFailure?.(code, status);
        return 'failed';
    };
    let background = !force;
    // Limit the entire review, including follow-up reads after the save dialog has closed.
    const signal = globalThis.AbortSignal?.timeout(120000);
    const expired = new Promise(resolve => signal?.addEventListener('abort', () => resolve('timeout'), { once: true }));
    const poll = async () => {
        while (current() && !signal?.aborted) {
            const response = await HAEMA_LOCAL_CONNECTION.request('introduction.review',
                { ownerId: scope.ownerId, storageId: scope.storageId }, { signal });
            const result = await response.json().catch(() => null);
            if (signal?.aborted) return 'timeout';
            if (!current()) return 'stale';
            if (!response.ok || !result || result.success === false || result.state === 'failed') {
                return failed(result?.reason || result?.error?.code || result?.code, response.status);
            }
            if (!result.inProgress) {
                if (result.state === 'reviewed' && Number.isSafeInteger(result.reviewedRevision)) {
                    request.reviewedRevision = result.reviewedRevision;
                    request.jjumId = result.jjumId;
                }
                request.waitingForSetup = result.state === 'pending';
                return ['reviewed', 'pending'].includes(result.state) ? result.state : 'skipped';
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        return 'stale';
    };
    const review = Promise.race([poll(), expired]).catch(error =>
        failed(signal?.aborted ? 'TIMEOUT' : error?.code, error?.status)).then(async state => {
        if (!current()) return 'stale';
        if (state === 'timeout') state = failed('TIMEOUT');
        request.state = state;
        // The foreground save reloads the list itself. A later review must refresh it separately.
        if (background && (state === 'reviewed' || state === 'failed' || request.waitingForSetup)) {
            // A late review must not supersede the save's list read or its pending notice.
            if (foregroundDone) await foregroundDone;
            if (!current()) return 'stale';
            if (this.statusText === '자기소개 검토 대기') {
                this.statusText = request.tooLong ? '자기소개가 길어 쩜 반영을 완료하지 못했어요.' :
                    state === 'reviewed' ? '자기소개 검토 완료' : request.waitingForSetup ? '자기소개 검토 · AI 설정 확인 필요' :
                    request.detail || '자기소개 검토 확인 필요';
            }
            try { await this.loadLocalServerData(); } catch { return 'failed'; }
            if (state === 'reviewed' && current()) await globalThis.HAEMA_INTRODUCTION_MODAL?.refreshSavedName?.(this);
        }
        return state;
    });
    if (!force) return review;
    let timer;
    const deadline = new Promise(resolve => {
        timer = setTimeout(() => { background = true; resolve('pending'); }, 30000);
    });
    try { return await Promise.race([review, deadline]); }
    finally { clearTimeout(timer); }
};

HAEMA_CONSOLE.refreshApiStatus = async function() {
    const requestId = (this.apiStatusRequest || 0) + 1;
    this.apiStatusRequest = requestId;
    this.apiStatusReadInFlight = requestId;
    const scope = this.getConversationScope();
    const stillCurrent = () => {
        const current = this.getConversationScope();
        return requestId === this.apiStatusRequest && scope?.ownerId === current?.ownerId &&
            scope?.storageId === current?.storageId && scope?.storageRoot === current?.storageRoot;
    };
    try {
        const config = await HAEMA_API_KEY_MODAL.readSettings();
        if (!stillCurrent()) return;
        this.apiStatusUnconfirmed = false;
        this.selfReviewSupported = config.introductionReview === true;
        if (this.selfReviewSupported) this.refreshSelfReview(scope);
        else this.selfReviewRequest = null;
        this.apiModelCatalogue = config.modelCatalogue === true;
        this.apiProfileStore = HAEMA_API_KEY_MODAL.readProfileStore?.(config, scope);
        if (this.apiConfigured && (config.providerConfigured ?? config.configured) === false) {
            HAEMA_API_KEY_MODAL.resetConnectionForm?.();
        }
        this.apiConfigured = (config.providerConfigured ?? config.configured) === true;
        this.confirmedApiProfile = this.apiConfigured && this.isStorageReady() && !this.storageStatusUnconfirmed && this.hasStorageId(scope) &&
            typeof config.provider === 'string' && typeof config.model === 'string'
            ? { scope, provider: config.provider, model: config.model, baseURL: HAEMA_API_KEY_MODAL.safeBaseUrl(config.baseUrl) || '',
                profileId: this.apiProfileStore?.activeId || "", maskedKey: HAEMA_API_KEY_MODAL.displayMaskedKey(config.maskedKey) }
            : null;
        this.introductionAvailable = config.introductionAvailable === undefined
            ? HAEMA_LOCAL_CONNECTION.status().aiReady === true : config.introductionAvailable === true;
        this.apiKeyName = this.apiConfigured ? config.provider || '' : '';
        if (this.apiConfigured) {
            try {
                const profiles = await HAEMA_API_KEY_MODAL.getSavedKeys();
                if (!stillCurrent()) return;
                const active = profiles.find(item => HAEMA_API_KEY_MODAL.savedProfileState?.(item) === 'active');
                const name = active?.name || active?.keyName || '';
                this.apiKeyName = name || config.provider || '';
                if (this.confirmedApiProfile) this.confirmedApiProfile.name = name;
                localStorage.setItem('haema_api_provider', config.provider || '');
                localStorage.setItem('haema_api_model', config.model || '');
                localStorage.setItem('haema_api_base_url', HAEMA_API_KEY_MODAL.safeBaseUrl(config.baseUrl) || '');
            } catch { /* Browser preferences are optional; settings.status is authoritative. */ }
        }
    } catch {
        if (!stillCurrent()) return;
        this.confirmedApiProfile = null;
        this.apiProfileStore = null;
        this.apiKeyName = '';
        this.apiStatusUnconfirmed = true;
        this.apiConfigured = false;
        this.apiModelCatalogue = false;
        this.introductionAvailable = false;
    } finally {
        if (this.apiStatusReadInFlight === requestId) this.apiStatusReadInFlight = null;
    }
    this.render();
    return stillCurrent() ? this.confirmedApiProfile : null;
};

// ===== userInput 사용 가능 여부 업데이트 =====
HAEMA_CONSOLE.updateInputAvailability = function() {
    const userInput = document.getElementById("userInput");
    if (!userInput) return;
    const isReady = this.isConversationReady();
    userInput.disabled = false;
    userInput.readOnly = !isReady;
    userInput.setAttribute('aria-readonly', String(!isReady));
    userInput.title = '';
    if (!!this.selectedTestHost) {
        const host = globalThis.HAEMA_TEST_HOST.state;
        const send = document.getElementById('sendBtn');
        if (send) send.disabled = !isReady || host.loading || host.uncertain || !host.ready || !userInput.value.trim();
        return;
    }
    const sendBtn = document.getElementById("sendBtn");
    if (sendBtn) sendBtn.disabled = !isReady || this.sending;
};

// ===== input-area 클릭 시 처리 =====
HAEMA_CONSOLE.chatSetupStep = function() {
    if (!this.isStorageReady()) return 'storage';
    if (this.isApiKeyReady()) return null;
    if (this.localConnectionState?.aiPaused) return 'paused';
    if (this.localConnectionState?.runtimeMode === 'setup-only' && HAEMA_API_KEY_MODAL.confirmedProfile()) return 'start';
    return 'api';
};

HAEMA_CONSOLE.handleInputAreaClick = async function() {
    if (this.inputSetupPromptOpen || document.querySelector('dialog[open], .modal-overlay.active')) return;
    const step = this.chatSetupStep();
    if (!step) return;
    this.inputSetupPromptOpen = true;
    try {
        if (step === 'paused') {
            const resume = globalThis.HAEMA_STORAGE_MODAL?.canStartAiFromWeb?.()
                ? '🤖AI🤖시작하기▶️를 누르면 AI 대화를 다시 시작해요.'
                : '실행기에서 AI 대화를 다시 시작해 주세요.';
            await HAEMA_DIALOG.alert('쩜통은 연결돼 있어요. ' + resume, { title: 'AI 일시 정지 중' });
            return;
        }
        if (step === 'start') {
            await HAEMA_DIALOG.alert(this.setupModeNotice(), { title: 'AI 대화를 시작해 주세요' });
            return;
        }
        const storage = step === 'storage';
        const confirmed = await HAEMA_DIALOG.confirm(
            storage ? '대화를 시작하려면 쩜통을 먼저 연결해 주세요.' : '대화를 시작하려면 이 쩜통의 API를 연결해 주세요.',
            { title: storage ? '쩜통을 연결할까요?' : 'API를 연결할까요?',
                cancelText: '나중에', confirmText: storage ? '① 쩜통 연결' : '② 🔑API 🔑연결' }
        );
        if (!confirmed || step !== this.chatSetupStep()) return;
        // Returning from setup should focus its toolbar button without opening another prompt.
        document.getElementById(storage ? 'storageBtn' : 'apiKeyBtn')?.focus({ preventScroll: true });
        if (storage) HAEMA_STORAGE_MODAL.open();
        else this.openApiKeyModal();
    } finally {
        this.inputSetupPromptOpen = false;
    }
};

// Enter와 클릭 모두 같은 버튼 눌림 상태를 사용하며 화면 재생성 후에도 유지한다.
HAEMA_CONSOLE.activateSend = function() {
    const button = document.getElementById("sendBtn");
    if (!button || button.disabled || !this.isConversationReady()) return;
    this.sendPressed = true;
    button.classList.add("is-pressed");
    clearTimeout(this.sendPressTimer);
    this.sendPressTimer = setTimeout(() => {
        this.sendPressed = false;
        this.sendPressTimer = null;
        document.getElementById("sendBtn")?.classList.remove("is-pressed");
    }, 180);
    return this.handleSend();
};

HAEMA_CONSOLE.getConversationScope = function() {
    // Each tab follows its own server-confirmed store, including while showing its offline history.
    if (this.hasStorageId(this.storageIdentity)) {
        return { ownerId: this.conversationOwnerId, storageRoot: this.storageIdentity.storageRoot, storageId: this.storageIdentity.storageId };
    }
    if (!this.storageConnected) return null;
    const storageRoot = localStorage.getItem('haema_storage_root') || localStorage.getItem('haema_storage_path');
    return storageRoot ? { ownerId: this.conversationOwnerId, storageRoot } : null;
};

HAEMA_CONSOLE.hasStorageId = function(scope) {
    return typeof scope?.storageId === 'string' && scope.storageId.trim() === scope.storageId &&
        scope.storageId.length > 0 && scope.storageId.length <= 512;
};

HAEMA_CONSOLE.getTokenUsageStore = function() {
    if (!this.tokenUsage && typeof HAEMA_TOKEN_USAGE !== 'undefined') this.tokenUsage = HAEMA_TOKEN_USAGE.create();
    return this.tokenUsage;
};

// Introduction name selection is an independent Haema operation, not a chat turn.
HAEMA_CONSOLE.getIntroductionTokenUsageStore = function() {
    if (!this.introductionTokenUsage && typeof HAEMA_TOKEN_USAGE !== 'undefined') {
        this.introductionTokenUsage = HAEMA_TOKEN_USAGE.create({ key: 'haema_introduction_token_usage_v2' });
    }
    return this.introductionTokenUsage;
};

HAEMA_CONSOLE.readIntroductionTokenUsage = function() {
    const scope = this.getConversationScope();
    if (!this.hasStorageId(scope)) return null;
    const summary = this.getIntroductionTokenUsageStore()?.current(scope);
    const warning = this.introductionTokenUsageError;
    if (warning && HAEMA_CONVERSATION_SESSION.sameScope(scope, warning.scope)) {
        return { ...summary, warning: warning.error };
    }
    return summary?.conversationId || summary?.ok === false ? summary : null;
};

HAEMA_CONSOLE.receiveIntroductionUsage = function(scope, envelope) {
    if (!this.hasStorageId(scope) || !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) return;
    const operationId = envelope?.operationId;
    let outcome;
    if (typeof operationId !== 'string' || !operationId.startsWith('introduction:') || operationId.length > 512 ||
        operationId !== envelope?.tokenUsage?.conversationId ||
        !Array.isArray(envelope?.tokenUsage?.calls) || envelope.tokenUsage.calls.some(call => !call || call.task !== 'selectDisplayName')) {
        outcome = { ok: false, error: '자기소개 사용량의 형식을 확인하지 못했어요. 이전 기록은 유지해요.' };
    } else {
        const store = this.getIntroductionTokenUsageStore();
        const request = { ownerId: scope.ownerId, conversationId: operationId, turns: [{ utteranceId: operationId }] };
        outcome = store?.record(scope, request, envelope.tokenUsage, {
            conversationUsage: envelope.conversationUsage, usagePersistence: envelope.usagePersistence
        });
        if (outcome?.ok) {
            const focused = store.focus(scope, request);
            if (focused?.ok === false) outcome = focused;
        }
    }
    this.introductionTokenUsageError = outcome?.ok ? null : { scope, error: outcome?.error || '자기소개 사용량을 확인하지 못했어요.' };
    return outcome;
};

HAEMA_CONSOLE.restoreIntroductionTokenUsage = async function(scope, epoch = this.conversationScopeEpoch) {
    const store = this.getIntroductionTokenUsageStore();
    const conversationId = store?.current(scope)?.conversationId;
    if (!conversationId) return;
    const current = () => epoch === this.conversationScopeEpoch &&
        HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope()) && store.current(scope)?.conversationId === conversationId;
    try {
        if (!current()) return;
        await this.verifyConversationScope(scope);
        const response = await HAEMA_LOCAL_CONNECTION.request('conversation.usage', { ownerId: scope.ownerId, conversationId });
        const payload = await response.json();
        if (!current()) return;
        await this.verifyConversationScope(scope);
        if (!current()) return;
        if (!response.ok || payload.success !== true) throw Error('서버의 자기소개 사용량을 읽지 못했어요. 마지막 확인값은 유지해요.');
        const outcome = store.restore(scope, conversationId, payload.conversationUsage);
        if (!outcome.ok) throw Error(outcome.error);
        this.introductionTokenUsageError = null;
    } catch (error) {
        if (current()) this.introductionTokenUsageError = { scope, error: error.message || '자기소개 사용량을 확인하지 못했어요.' };
    }
    if (current()) this.render();
};

HAEMA_CONSOLE.readTokenUsage = function() {
    if (this.selectedTestHost) {
        const host = globalThis.HAEMA_TEST_HOST.state;
        const summary = host.usage?.current(host.storageScope) || { ok: true, turnCount: 0, latest: null };
        return host.usageWarning ? { ...summary, warning: host.usageWarning } : summary;
    }
    const scope = this.getConversationScope();
    if (!scope) return { ok: true, turnCount: 0, latest: null };
    if (!this.hasStorageId(scope)) return { ok: false, summary: null, error: '연결된 저장소의 식별 정보를 받지 못해 사용량을 확인할 수 없어요. 저장소를 다시 연결해 주세요.' };
    const summary = this.getTokenUsageStore()?.current(scope) || { ok: true, turnCount: 0, latest: null };
    if (this.tokenUsageError && HAEMA_CONVERSATION_SESSION.sameScope(scope, this.tokenUsageError.scope)) {
        return { ...summary, warning: this.tokenUsageError.error };
    }
    return summary;
};

HAEMA_CONSOLE.trackTokenTurn = function(action, scope, request) {
    if (!this.hasStorageId(scope)) return;
    const outcome = this.getTokenUsageStore()?.[action](scope, request);
    if (outcome?.ok === false) this.tokenUsageError = { scope, error: outcome.error };
    return outcome;
};

// The report is Haema-only. Host generation and recall length estimates never enter this ledger.
HAEMA_CONSOLE.receiveTokenUsage = function(scope, request, measurement, persistence = {}) {
    if (!this.hasStorageId(scope)) return { ok: false, summary: null, error: '사용량의 저장소를 확인하지 못했어요.' };
    const outcome = this.getTokenUsageStore()?.record(scope, request, measurement, persistence);
    if (outcome?.ok === false) this.tokenUsageError = { scope, error: outcome.error };
    else if (outcome?.ok) this.tokenUsageError = null;
    if (HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) this.render();
    return outcome;
};

HAEMA_CONSOLE.restoreTokenUsage = async function(scope, conversationId, epoch = this.conversationScopeEpoch) {
    if (!this.hasStorageId(scope)) return;
    const isCurrent = () => epoch === this.conversationScopeEpoch &&
        HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope()) &&
        this.conversationSession.current(scope) === conversationId;
    try {
        if (!isCurrent()) return;
        await this.verifyConversationScope(scope);
        if (!isCurrent()) return;
        const response = await HAEMA_LOCAL_CONNECTION.request('conversation.usage', { ownerId: scope.ownerId, conversationId });
        const payload = await response.json();
        if (!isCurrent()) return;
        if (!response.ok || payload.success !== true) throw new Error('서버의 누적 사용량을 읽지 못했어요. 확인된 기록은 유지해요.');
        // Pin the opaque ID supplied by storage status/init before the request;
        // both status checks and the response must agree with that original ID.
        await this.verifyConversationScope(scope);
        if (!isCurrent()) return;
        const outcome = this.getTokenUsageStore()?.restore(scope, conversationId, payload.conversationUsage);
        if (outcome?.ok === false) throw new Error(outcome.error);
        this.tokenUsageError = null;
    } catch (error) {
        if (HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope()) && epoch === this.conversationScopeEpoch) {
            this.tokenUsageError = { scope, error: error.message || '서버 사용량을 확인하지 못했어요. 기존 기록은 유지해요.' };
        }
    }
    if (epoch === this.conversationScopeEpoch && HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) this.render();
};

HAEMA_CONSOLE.syncConversationPending = function() {
    try {
        if (!this.conversationSession) this.conversationSession = HAEMA_CONVERSATION_SESSION.create();
        const scope = this.getConversationScope();
        if (!this.selectedTestHost) this.syncIncrementalConversation(scope);
        else if (this.incrementalController && (!this.isConversationReady() ||
            !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.incrementalState?.scope))) {
            this.syncIncrementalConversation(null);
        }
        if (JSON.stringify(scope) !== JSON.stringify(this.activeConversationScope)) {
            this.clearJJumProgress();
            globalThis.HAEMA_TEST_HOST?.reset();
            this.conversationScopeEpoch += 1;
            if (!!this.selectedTestHost) queueMicrotask(() => this.activateTestHost());
            this.tokenUsageRestoreKey = null;
            this.introductionUsageRestoreKey = null;
        }
        if (!scope || (this.activeConversationScope && !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.activeConversationScope))) {
            this.selectedHistoryResult = null;
            this.selectedResultAnchor = null;
            this.latestResult = null;
            this.previewState = 'idle';
            this.recallResults = [];
            this.answerGuide = null;
        }
        this.activeConversationScope = scope;
        this.conversationSessionNotice = '';
        if (!scope) return;
        if (this.hasStorageId(scope)) {
            const key = JSON.stringify([scope.ownerId, scope.storageRoot, scope.storageId]);
            if (key !== this.introductionUsageRestoreKey) {
                this.introductionUsageRestoreKey = key;
                const epoch = this.conversationScopeEpoch;
                Promise.resolve().then(() => this.restoreIntroductionTokenUsage(scope, epoch));
            }
        }
        const unverified = this.conversationSession.unverifiedPendingCount(scope);
        if (unverified) this.conversationSessionNotice = '이전 연결의 미완료 전송 ' + unverified + '건은 이 탭에 보관 중이에요. 저장소가 확인되지 않아 자동으로 다시 보내지 않았어요.';
        const conversationId = this.conversationSession.current(scope);
        if (conversationId) {
            const key = JSON.stringify([scope.ownerId, scope.storageRoot, scope.storageId ?? null, conversationId]);
            if (key !== this.tokenUsageRestoreKey) {
                this.tokenUsageRestoreKey = key;
                const epoch = this.conversationScopeEpoch;
                Promise.resolve().then(() => this.restoreTokenUsage(scope, conversationId, epoch));
            }
        }
        this.conversationSession.pending(scope).forEach(request => {
            const turn = request.turns[0];
            if (this.conversationHistory.some(item => item.request?.turns[0].utteranceId === turn.utteranceId && HAEMA_CONVERSATION_SESSION.sameScope(item.scope, scope))) return;
            this.conversationHistory.push({ type: 'user', text: turn.text, at: turn.at, request, scope, failed: true,
                error: '이전 전송의 완료 여부를 확인하지 못했어요. 다시 보내기로 확인할 수 있어요.' });
        });
    } catch (error) {
        this.conversationSessionError = error.message || '이 탭의 전송 기록을 확인할 수 없어 전송을 멈췄어요.';
        this.conversationPersistenceBlocked = true;
    }
};

HAEMA_CONSOLE.verifyConversationScope = async function(scope) {
    if (!scope || !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) {
        throw new Error('이 대화를 보냈던 저장소를 연결한 뒤 다시 보내 주세요.');
    }
    const response = await HAEMA_LOCAL_CONNECTION.request('storage.status');
    const status = await response.json();
    if (!response.ok || status.connected !== true || status.storageRoot !== scope.storageRoot ||
        !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) {
        throw new Error('저장소 연결이 바뀌었거나 확인되지 않아 전송을 멈췄어요. 저장소를 다시 확인해 주세요.');
    }
    if ((this.hasStorageId(scope) && status.storageId !== scope.storageId) ||
        (!this.hasStorageId(scope) && this.hasStorageId(status))) {
        throw new Error('연결된 저장소의 식별 정보가 바뀌어 처리를 멈췄어요. 저장소를 다시 연결해 주세요.');
    }
};

HAEMA_CONSOLE.waitForConversationComposition = function() {
    const input = document.getElementById('userInput');
    if (!this.isComposing || !input) return Promise.resolve();
    return new Promise(resolve => input.addEventListener('compositionend', () => { this.isComposing = false; resolve(); }, { once: true }));
};

// A storage switch stops local delivery, never deletes the server's session or
// silently submits old text into another physical store.
HAEMA_CONSOLE.syncIncrementalConversation = function(scope) {
    if (!this.isConversationReady() || !scope || !this.hasStorageId(scope)) {
        if (this.incrementalController) {
            this.incrementalController.stop();
            this.incrementalDraftRestore = null;
        }
        this.incrementalController = null;
        this.incrementalState = null;
        clearTimeout(this.incrementalUsageTimer);
        this.incrementalUsageTimer = null;
        return null;
    }
    if (this.incrementalController && HAEMA_CONVERSATION_SESSION.sameScope(scope, this.incrementalState?.scope)) return this.incrementalController;
    this.incrementalController?.stop();
    this.incrementalController = null;
    this.incrementalState = null;
    clearTimeout(this.incrementalUsageTimer);
    this.incrementalUsageTimer = null;
    this.incrementalListWarning = '';
    const conversationId = this.conversationSession.ensure(scope);
    let controller;
    const current = () => this.incrementalController === controller && HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope());
    controller = HAEMA_INCREMENTAL_CONTROLLER.create({
        client: HAEMA_INCREMENTAL_CLIENT.create({ restoreHistory: true }), scope, conversationId,
        verifyScope: checked => this.verifyConversationScope(checked),
        onHistory: archive => {
            if (!current()) return;
            this.previousSolo = archive;
            if (archive.rows.length) {
                const ids = new Set(archive.rows.map(row => row.inputId));
                this.conversationHistory = this.conversationHistory.filter(item =>
                    item.conversationId !== archive.conversationId || !HAEMA_CONVERSATION_SESSION.sameScope(item.scope, archive.scope) ||
                    !(item.incremental && ids.has(item.inputId) || item.solo && ids.has(item.utteranceId)));
                if (!this.selectedTestHost) this.pendingConversationScroll = true;
            }
        },
        onChange: state => Promise.resolve().then(() => {
            if (current()) this.receiveIncrementalState(controller, state);
        }),
        onResult: event => Promise.resolve().then(() => {
            if (current()) return this.receiveIncrementalResult(controller, event);
        })
    });
    this.incrementalController = controller;
    this.incrementalState = controller.getState();
    this.incrementalDraftRestore = this.incrementalState.draft && !this.lastInputValue ? { text: this.incrementalState.draft.text, draftVersion: this.draftVersion } : null;
    this.incrementalStateSignature = '';
    const startingDraftVersion = this.draftVersion;
    Promise.resolve().then(() => controller.start()).then(() => {
        if (!current() || (!this.selectedTestHost && this.isComposing)) return;
        const input = document.getElementById('userInput');
        if (!input || !controller.getState().session) return;
        const restored = controller.getState().draft;
        if (restored && this.draftVersion === startingDraftVersion && !input.value && !this.lastInputValue) {
            if (!this.selectedTestHost) input.value = restored.text;
            this.lastInputValue = restored.text;
        } else {
            // Typing during the handshake wins over a remotely restored draft,
            // while the controller keeps that draft's identity and revision.
            controller.sample(!!this.selectedTestHost ? this.lastInputValue : input.value);
        }
    }).catch(() => { /* Controller keeps the original queue and reports the error. */ });
    return controller;
};

HAEMA_CONSOLE.incrementalUsageRequest = function(input) {
    return { ownerId: this.incrementalState.scope.ownerId, conversationId: this.incrementalState.conversationId,
        turns: [{ utteranceId: input.inputId }] };
};

HAEMA_CONSOLE.receiveIncrementalState = function(controller, state) {
    if (this.incrementalController !== controller || !HAEMA_CONVERSATION_SESSION.sameScope(state.scope, this.getConversationScope())) return;
    if (this.selectedTestHost) {
        this.incrementalState = state;
        this.incrementalStateSignature = '';
        return;
    }
    const signature = JSON.stringify(state);
    if (signature === this.incrementalStateSignature) return;
    this.incrementalStateSignature = signature;
    this.incrementalState = state;
    // A Korean composition defers the full render, but not the preview beside it.
    if (this.isComposing || this.compositionPointer) this.paintDraftJJums();
    const submissions = state.session?.submissions || [];
    if (!this.selectedTestHost) this.observeJJumWrites(state.session?.memoryProgress,
        new Map(submissions.map(input => [input.inputId, input.processing.status])));
    const inputs = new Map(submissions.map(submission => [submission.inputId, { input: submission, delivery: 'accepted', processing: submission.processing }]));
    state.entries.forEach(entry => inputs.set(entry.input.inputId, entry));
    let latest = null;
    [...inputs.values()].sort((a, b) => a.input.sequence - b.input.sequence).forEach(entry => {
        let message = this.conversationHistory.find(item => item.incremental && item.inputId === entry.input.inputId &&
            item.conversationId === state.conversationId && HAEMA_CONVERSATION_SESSION.sameScope(item.scope, state.scope));
        if (!message) {
            message = { type: 'user', incremental: true, scope: state.scope, conversationId: state.conversationId, inputId: entry.input.inputId };
            this.conversationHistory.push(message);
        }
        Object.assign(message, { text: entry.input.text, at: entry.input.at ?? entry.input.receivedAt ?? Date.now(),
            sequence: entry.input.sequence, delivery: entry.delivery, processing: entry.processing?.status || null,
            retryDelivery: entry.delivery === 'uncertain' || entry.retry?.delivery === 'uncertain',
            retryProcessing: submissions.at(-1)?.inputId === entry.input.inputId && entry.processing?.status === 'failed' &&
                entry.processing.reason !== 'PREVIOUS_ATTEMPT' &&
                !state.entries.some(item => item.delivery !== 'accepted') && (!entry.retry || entry.retry.delivery === 'accepted'),
            timing: this.processingTimes(entry.processing),
            error: entry.error?.message || this.soloFailure(entry.processing), storageOutcome: '',
            acknowledged: entry.delivery === 'accepted', failed: false });
        latest = null;
        if (message.processing === 'completed') {
            const index = this.conversationHistory.indexOf(message) + 1;
            const previous = this.conversationHistory[index];
            if (previous?.solo && previous.utteranceId === message.inputId) latest = previous;
            else {
                latest = this.soloResult(message, entry);
                this.conversationHistory.splice(index, 0, latest);
                this.pendingConversationScroll = true;
            }
            message.storageOutcome = latest.storageOutcome;
        }
    });
    this.latestResult = latest;
    this.recallResults = [];
    this.answerGuide = latest?.guide || null;
    this.previewState = latest && !state.draft?.text.trim() && !state.error ? 'success' : 'incremental';
    const queued = state.entries.filter(entry => entry.delivery !== 'accepted').length;
    const pending = submissions.some(entry => entry.processing.status === 'pending');
    const latestStatus = submissions.at(-1)?.processing.status;
    const uncertain = state.entries.some(entry => entry.delivery === 'uncertain' || entry.retry?.delivery === 'uncertain');
    this.status = state.error || uncertain || latestStatus === 'failed' ? 'error' : queued || pending ? 'working' : 'resting';
    this.statusText = state.error ? '입력 처리 확인 필요' : uncertain ? '접수 확인 필요' : pending || queued ? '쩜 생성 중' :
        latestStatus === 'failed' ? '쩜 처리 실패' : latest ? '쩜 처리 완료' : '해마 쉬는 중...';
    this.scheduleIncrementalUsage(controller);
    this.render();
};

HAEMA_CONSOLE.receiveIncrementalResult = async function(controller, event) {
    const current = () => this.incrementalController === controller && HAEMA_CONVERSATION_SESSION.sameScope(event.scope, this.getConversationScope());
    if (!current()) return;
    const request = this.incrementalUsageRequest(event.input);
    const live = controller.getState();
    const latestSequence = Math.max(0, ...(live.entries || []).map(entry => entry.input.sequence),
        ...(live.session?.submissions || []).map(entry => entry.sequence));
    if (event.isLatest && event.input.sequence === latestSequence &&
        this.getTokenUsageStore()?.current(event.scope)?.latest?.utteranceId !== event.input.inputId) {
        this.trackTokenTurn('focus', event.scope, request);
    }
    this.trackTokenTurn(event.processing.status === 'failed' ? 'fail' : 'accept', event.scope, request);
    if (event.result?.tokenUsage) this.receiveTokenUsage(event.scope, request, event.result.tokenUsage, {
        conversationUsage: event.result.conversationUsage, usagePersistence: event.result.usagePersistence
    });
    // Refresh committed memory independently of the usage ledger.
    const usageRead = this.restoreTokenUsage(event.scope, event.conversationId);
    if (event.processing.status === 'completed') {
        try {
            await this.loadLocalServerData();
            if (current() && this.memoryListStatus === 'ready') this.incrementalListWarning = '';
            const view = this.topicView;
            if (current() && event.isLatest && !this.selectedTestHost && view?.stage && !view.stage.canSuggest &&
                view.key === this.topicScope() && !document.getElementById('userInput')?.value.trim()) {
                view.message = '이야기해 줘서 고마워요. 계속 듣고 있어요.';
            }
        }
        catch {
            if (current() && this.memoryListStatus === 'unavailable') this.incrementalListWarning = '기억 처리는 끝났지만 목록을 새로 읽지 못했어요.';
        }
    }
    await usageRead;
    if (current()) { this.scheduleIncrementalUsage(controller); this.render(); }
};

HAEMA_CONSOLE.scheduleIncrementalUsage = function(controller) {
    if (this.selectedTestHost || this.incrementalUsageTimer || this.incrementalController !== controller) return;
    const state = controller.getState();
    if (!state.session?.submissions.some(entry => entry.processing.status === 'pending') && !this.readTokenUsage().pendingUsageIds?.length) return;
    this.incrementalUsageTimer = setTimeout(async () => {
        this.incrementalUsageTimer = null;
        if (this.incrementalController !== controller) return;
        await this.restoreTokenUsage(state.scope, state.conversationId);
        if (this.incrementalController === controller) this.scheduleIncrementalUsage(controller);
    }, 1000);
};

HAEMA_CONSOLE.handleSend = function() {
    if (!!this.selectedTestHost) return this.sendTestHostMessage();
    if (this.sending || this.isComposing) return;
    if (!this.isConversationReady()) {
        this.handleInputAreaClick();
        return;
    }
    const input = document.getElementById("userInput");
    if (!input) return;
    const text = input.value;
    if (!text.trim()) {
        this.status = "error";
        this.statusText = "⚠️ 입력할 내용을 작성해주세요!";
        this.render();
        return;
    }
    this.syncConversationPending();
    if (this.conversationPersistenceBlocked) {
        this.status = 'error';
        this.statusText = this.conversationSessionError;
        this.render();
        return;
    }
    try {
        const controller = this.incrementalController;
        const outcome = controller?.enqueue(text);
        if (!outcome?.ok) throw new Error(outcome?.message || '연속 입력 연결을 확인하고 있어요. 입력은 그대로 두었습니다.');
        if (this.liveJJumProgress?.finished) this.clearJJumProgress();
        this.clearTopicPrompt();
        this.trackTokenTurn('begin', this.getConversationScope(), this.incrementalUsageRequest(outcome.input));
        input.value = '';
        try { sessionStorage.removeItem(this.memoryDraftKey()); } catch {}
        this.draftVersion += 1;
        this.lastInputValue = '';
        this.showTyping('');
        this.selectedHistoryResult = null;
        this.selectedResultAnchor = null;
        this.pendingConversationScroll = true;
        this.recallResults = [];
        this.answerGuide = null;
        this.latestResult = null;
        this.previewState = 'incremental';
        this.receiveIncrementalState(controller, controller.getState());
        document.getElementById('userInput')?.focus({ preventScroll: true });
    } catch (error) {
        this.status = 'error';
        this.statusText = error.message || '전송을 준비하지 못했어요.';
        if (error.code === 'CONVERSATION_SESSION') {
            this.conversationSessionError = this.statusText;
            this.conversationPersistenceBlocked = true;
        }
        this.render();
    }
};

HAEMA_CONSOLE.retryConversation = async function(utteranceId) {
    if (this.sending || this.isComposing) return;
    const scope = this.getConversationScope();
    const message = this.conversationHistory.find(item => item.failed && !item.acknowledged &&
        item.request?.turns[0].utteranceId === utteranceId && HAEMA_CONVERSATION_SESSION.sameScope(item.scope, scope));
    if (!message) return;
    if (!this.isConversationReady()) { this.handleInputAreaClick(); return; }
    return this.sendConversationRequest(message, true);
};

HAEMA_CONSOLE.sendConversationRequest = async function(message, retry, alreadyVerified = false) {
    if (this.sending && !alreadyVerified) return;
    const request = message.request;
    const text = request.turns[0].text;
    this.pendingConversationScroll = true;
    this.status = "working";
    this.sending = true;
    this.latestResult = null;
    this.previewState = 'loading';
    this.recallResults = [];
    this.answerGuide = null;
    this.stopBackgroundStream();
    this.statusText = "대화를 보내고 있어요";
    this.activeMobilePanel = 'chat';
    this.render();

    let accepted = false;
    let tokenTurnStarted = false;
    let usageReceived = false;
    const usageEpoch = this.conversationScopeEpoch;
    try {
        if (!alreadyVerified) await this.verifyConversationScope(message.scope);
        if (!HAEMA_CONVERSATION_SESSION.sameScope(message.scope, this.getConversationScope())) throw new Error('저장소가 바뀌어 전송을 멈췄어요.');
        this.conversationSession.savePending(message.scope, request);
        this.conversationSessionError = '';
        this.conversationPersistenceBlocked = false;
        this.trackTokenTurn('begin', message.scope, request);
        tokenTurnStarted = true;
        this.render();
        const response = await HAEMA_LOCAL_CONNECTION.request('conversation.process', retry ? { ...request, touch: false } : request);
        const payload = await response.json();
        usageReceived = !!payload.tokenUsage;
        // Failure responses may already have consumed tokens. Preserve their
        // observed usage before receipt/application error handling below.
        if (payload.tokenUsage && this.hasStorageId(message.scope) && usageEpoch === this.conversationScopeEpoch &&
            HAEMA_CONVERSATION_SESSION.sameScope(message.scope, this.getConversationScope())) {
            try {
                await this.verifyConversationScope(message.scope);
                if (usageEpoch === this.conversationScopeEpoch) this.receiveTokenUsage(message.scope, request, payload.tokenUsage, {
                    conversationUsage: payload.conversationUsage,
                    usagePersistence: payload.usagePersistence
                });
            } catch (error) {
                this.tokenUsageError = { scope: message.scope, error: error.message || '사용량의 저장소를 확인하지 못했어요.' };
            }
        }
        if (response.ok && payload.success && !payload.extraction?.receipt) {
            throw Object.assign(new Error('서버에서 대화 처리 확인을 받지 못했어요. 최신 로컬 서버 연결을 확인한 뒤 다시 보내 주세요.'), { code: 'CONVERSATION_RECEIPT' });
        }
        this.conversationSession.validateReceipt(request, payload.extraction?.receipt ?? payload.receipt);
        if (!response.ok || !payload.success) {
            const error = new Error(payload.error || "대화 처리에 실패했습니다.");
            error.code = payload.code || (response.status === 429 ? "USAGE_LIMIT" : "");
            throw error;
        }
        accepted = true;
        message.acknowledged = true;
        message.failed = false;
        message.error = '';
        this.trackTokenTurn('accept', message.scope, request);
        try { this.conversationSession.complete(message.scope, request.turns[0].utteranceId); }
        catch (error) {
            this.conversationSessionError = '대화는 보냈지만 이 탭의 전송 기록을 정리하지 못했어요. 새 전송을 멈추고 기존 기록을 유지했습니다.';
            this.conversationPersistenceBlocked = true;
        }
        await this.waitForConversationComposition();
        if (!HAEMA_CONVERSATION_SESSION.sameScope(message.scope, this.getConversationScope())) {
            this.status = 'resting';
            this.statusText = '대화는 보냈어요. 현재 연결된 저장소를 확인해 주세요.';
            this.sending = false;
            this.render();
            return;
        }

        const hostPreview = payload.hostPreview && typeof payload.hostPreview === 'object' ? payload.hostPreview : {};
        const candidateData = payload.recall?.candidates || hostPreview.candidates || [];
        const candidates = Array.isArray(candidateData) ? candidateData : [];
        this.recallResults = candidates.map(candidate => ({
            ...(candidate.jjum || candidate),
            recallReason: candidate.reasons
        }));
        this.answerGuide = hostPreview.guide || payload.answerGuide || payload.recall?.answerGuide || null;
        const resultSnapshot = {
            scope: message.scope,
            conversationId: request.conversationId,
            utteranceId: request.turns[0].utteranceId,
            candidates: this.recallResults.map((jjum, index) => ({
                jjumId: jjum.jjumId || '',
                name: jjum.jjumName || jjum.name || candidates[index]?.jjumName || candidates[index]?.name || '이름 없는 쩜',
                ...(Number.isFinite(candidates[index]?.score) ? { score: candidates[index].score } : {}),
                summary: jjum.summary || '',
                reasons: candidates[index]?.reasons || jjum.recallReason || [],
                tags: jjum.jjtags || jjum.tags || [],
                relations: this.displayRelations(jjum, candidates[index]?.relations).map(relation => ({
                    targetId: relation.targetId || '',
                    targetName: this.allJJums.find(item => item.jjumId === relation.targetId)?.jjumName || '',
                    label: relation.label || ''
                }))
            })),
            storageOutcome: this.hostMemorySummary(payload.extraction),
            topics: Array.isArray(hostPreview.topics) ? hostPreview.topics : [],
            newJJums: Array.isArray(hostPreview.newJJums) ? hostPreview.newJJums : Array.isArray(hostPreview.newJjums) ? hostPreview.newJjums : Array.isArray(payload.newJJums) ? payload.newJJums : [],
            guide: hostPreview.guide || payload.answerGuide || payload.recall?.answerGuide || null,
            at: Date.now()
        };
        let listRefreshed = true;
        try { await this.loadLocalServerData(); }
        catch { listRefreshed = false; }
        if (usageEpoch !== this.conversationScopeEpoch || !HAEMA_CONVERSATION_SESSION.sameScope(message.scope, this.getConversationScope())) {
            this.sending = false;
            this.render();
            return;
        }
        if (listRefreshed) {
            // Newly created relation targets become available only after refreshing the stored list.
            resultSnapshot.candidates.forEach(candidate => candidate.relations.forEach(relation => {
                relation.targetName = this.allJJums.find(item => item.jjumId === relation.targetId)?.jjumName || relation.targetName;
            }));
        }
        this.status = "resting";
        this.statusText = listRefreshed ? "대화를 보냈어요" : '대화는 보냈지만 기억 목록을 새로고침하지 못했어요.';
        message.notice = listRefreshed ? '' : this.statusText;
        this.selectedHistoryResult = null;
        this.selectedResultAnchor = null;
        this.latestResult = resultSnapshot;
        this.previewState = 'success';
        const historyPanel = document.querySelector('.conversation-history');
        this.pendingConversationScroll = !historyPanel || historyPanel.scrollHeight - historyPanel.scrollTop - historyPanel.clientHeight <= 48;
        this.conversationHistory.push({ type: 'result', ...resultSnapshot, scope: message.scope, count: resultSnapshot.candidates.length });
        const currentInput = document.getElementById("userInput");
        if (!this.selectedTestHost && !retry && !this.isComposing && message.draftVersion === this.draftVersion && currentInput && currentInput.value.trim() === text) currentInput.value = "";
        this.sending = false;
        await this.waitForConversationComposition();
        this.render();
    } catch (error) {
        if (tokenTurnStarted) this.trackTokenTurn('fail', message.scope, request);
        if (tokenTurnStarted && !usageReceived && usageEpoch === this.conversationScopeEpoch &&
            HAEMA_CONVERSATION_SESSION.sameScope(message.scope, this.getConversationScope())) {
            await this.restoreTokenUsage(message.scope, request.conversationId, usageEpoch);
        }
        this.latestResult = null;
        this.previewState = accepted ? 'result-error' : 'error';
        this.recallResults = [];
        this.answerGuide = null;
        const errorText = error.name === 'TypeError' || error.name === 'SyntaxError'
            ? '응답을 확인하지 못했어요. 연결 상태를 확인하고 다시 보내기를 눌러 주세요.'
            : error.message || '대화 처리에 실패했습니다.';
        message.failed = !accepted;
        message.error = accepted ? '' : error.code === 'USAGE_LIMIT' ? '사용량 한도를 확인해 주세요.' : errorText;
        if (error.code === 'CONVERSATION_SESSION') {
            this.conversationSessionError = error.message;
            this.conversationPersistenceBlocked = true;
        }
        this.sending = false;
        this.status = "error";
        this.statusText = accepted ? '대화는 보냈지만 결과를 표시하지 못했어요. 기억 목록을 다시 확인해 주세요.' : error.code === "USAGE_LIMIT"
            ? "⚠️ API 사용량 한도 초과: 사용량·결제 상태를 확인하거나 다른 키/모델로 바꿔주세요."
            : "⚠️ " + errorText;
        if (accepted) message.notice = this.statusText;
        await this.waitForConversationComposition();
        const currentInput = document.getElementById("userInput");
        if (!this.selectedTestHost && accepted && !retry && !this.isComposing && message.draftVersion === this.draftVersion && currentInput && currentInput.value.trim() === text) currentInput.value = "";
        this.render();
    }
};


HAEMA_CONSOLE.handleClear = function() {
    this.clearTopicPrompt();
    const input = document.getElementById("userInput");
    if (input) input.value = "";
    if (this.selectedTestHost) { globalThis.HAEMA_TEST_HOST.setDraft(''); this.showTyping(''); this.render(); return; }
    this.draftVersion += 1;
    this.lastInputValue = '';
    this.incrementalController?.sample('');
    localStorage.removeItem("haema_input");
    try { sessionStorage.removeItem(this.memoryDraftKey()); } catch {}
    this.answerGuide = null;
    this.recallResults = [];
    this.latestResult = null;
    this.selectedHistoryResult = null;
    this.selectedResultAnchor = null;
    this.previewState = 'idle';
    this.status = "resting";
    this.statusText = "해마 쉬는 중...";
    this.render();
};

HAEMA_CONSOLE.handleInput = function(inputValue) {
    if (this.selectedTestHost) {
        globalThis.HAEMA_TEST_HOST.setDraft(inputValue);
        this.updateInputAvailability();
    } else {
        this.lastInputValue = inputValue;
        try { sessionStorage.setItem(this.memoryDraftKey(), inputValue); } catch {}
        if (this.isConversationReady()) this.incrementalController?.sample(inputValue);
        this.paintDraftJJums();
    }
    this.showTyping(inputValue);
    this.clearTopicPrompt();
};

HAEMA_CONSOLE.showTyping = function(inputValue) {
    const indicator = document.getElementById('typingIndicator');
    if (!inputValue || !inputValue.trim()) {
        if (this.typingTimer) clearTimeout(this.typingTimer);
        this.typingEditor = null;
        if (indicator) indicator.classList.remove('is-visible');
        return;
    }
    this.typingEditor = this.chatEditorKey();
    if (indicator) indicator.classList.add('is-visible');
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => {
        const currentIndicator = document.getElementById('typingIndicator');
        if (currentIndicator) currentIndicator.classList.remove('is-visible');
        this.typingTimer = null;
        this.typingEditor = null;
    }, 500);
};

// ===== 백그라운드 스트리밍 (논블로킹 0.5초 간격 스냅샷) =====
HAEMA_CONSOLE.startBackgroundStream = function(inputValue) {
    // 이미 타이머가 실행 중이면 무시
    if (this.backgroundStreamTimer) {
        return;
    }

    // 백그라운드 작업: 현재 입력값으로 회상 시뮬레이션 (논블로킹)
    const streamSnapshot = () => {
        if (!inputValue || !inputValue.trim()) {
            this.stopBackgroundStream();
            return;
        }

        // 가벼운 회상 시뮬레이션 (메인 스레드 블로킹 방지)_ 일단 주석처리
       /* setTimeout(() => {
            this.simulateRecall(inputValue);
        }, 0);*/
    };

    // 즉시 첫 스냅샷
    streamSnapshot();

    // 0.5초 간격으로 백그라운드 스트리밍
    this.backgroundStreamTimer = setInterval(streamSnapshot, 500);
};

// ===== 백그라운드 스트리밍 중지 =====
HAEMA_CONSOLE.stopBackgroundStream = function() {
    if (this.backgroundStreamTimer) {
        clearInterval(this.backgroundStreamTimer);
        this.backgroundStreamTimer = null;
    }
};

// @editedBy YAONG1230 2026-10-10: 폼 모달과 카드의 키보드 초점 유지
HAEMA_CONSOLE.getFocusReference = function(element) {
    if (!element) return null;
    if (element.id) return { id: element.id };
    const card = element.closest('[data-jjum-id]');
    return card && element.dataset.action ? { cardId: card.dataset.jjumId, action: element.dataset.action } : null;
};

HAEMA_CONSOLE.findFocusTarget = function(reference) {
    if (!reference) return null;
    const card = reference.cardId && [...document.querySelectorAll('[data-jjum-id]')]
        .find(element => element.dataset.jjumId === reference.cardId);
    const target = reference.id ? document.getElementById(reference.id) :
        card && [...card.querySelectorAll('[data-action]')].find(element => element.dataset.action === reference.action);
    return target && !target.disabled && target.getClientRects().length ? target : null;
};

HAEMA_CONSOLE.focusFormModal = function(overlay) {
    const target = overlay?.querySelector('.modal-body input:not(:disabled), .modal-body select:not(:disabled), .modal-body textarea:not(:disabled)') ||
        overlay?.querySelector('#modalClose');
    target?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.bindFormModalKeyboard = function(overlay) {
    if (!overlay) return;
    overlay.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return;
        if (event.key === 'Escape') {
            if (event.target?.tagName === 'SELECT' && globalThis.CSS?.supports?.('selector(select:open)') && event.target.matches(':open')) return;
            event.preventDefault();
            this.closeModal();
            return;
        }
        if (event.key !== 'Tab') return;
        const controls = [...overlay.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')]
            .filter(element => element.tabIndex >= 0 && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
        const first = controls[0], last = controls[controls.length - 1];
        if (!first) return;
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });
};

HAEMA_CONSOLE.openCreateModal = function() {
    this.modalReturnFocus = this.getFocusReference(document.activeElement);


    // ===== 백그라운드 공감 스트림 (Background Empathy Stream) =====
    // 타이핑 스냅샷을 백엔드 비동기 파이프라인으로 Fire-and-Forget 전송한다.
    // Event Loop를 점유하지 않으며, UI 렌더링을 최우선 처리한다.
    // 백엔드 연동 시: WebSocket/SSE를 통해 실제 이벤트 수신 가능
    HAEMA_CONSOLE.streamSnapshot = function(inputValue) {
        // 입력 검증: null, undefined, 공백 문자열 방어
        if (inputValue === null || inputValue === undefined) {
            return;
        }

        const trimmed = typeof inputValue === 'string' ? inputValue.trim() : String(inputValue);
        if (!trimmed) {
            return;
        }

        // 비동기 파이프라인: setTimeout 0으로 이벤트 루프에 양보
        setTimeout(() => {
            try {
                // 백엔드 연동 지점: HAEMA_CONSOLE.streamSnapshot(inputValue)
                // 현재는 simulateRecall을 비동기 컨텍스트에서 호출 (백엔드 연동 전)_ 일단 주석처리
                /* if (typeof this.simulateRecall === 'function') {
                    this.simulateRecall(trimmed);
                } */
            } catch (error) {
                this.handleBackendError('snapshot', error);
            }
        }, 0);
    };

    // ===== JJum 데이터 스키마 검증 =====
    // 백엔드에서 수신하는 JJum 데이터의 필수 필드 및 타입 검증
    HAEMA_CONSOLE.validateJJumSchema = function(jjum) {
        if (!jjum || typeof jjum !== 'object') {
            return { valid: false, reason: 'JJum이 객체가 아닙니다.' };
        }

        // 필수 필드 검증
        if (!jjum.jjumId || typeof jjum.jjumId !== 'string') {
            return { valid: false, reason: 'jjumId가 없거나 문자열이 아닙니다.' };
        }

        if (!jjum.jjumName) {
            return { valid: false, reason: 'jjumName이 없습니다.' };
        }

        // 선택적 필드 타입 검증 (있으면 검증)
        if (jjum.jjumName && typeof jjum.jjumName !== 'string') {
            return { valid: false, reason: 'jjumName이 문자열이 아닙니다.' };
        }
        if (jjum.schemaVersion === 5 ? !Array.isArray(jjum.type) || !jjum.type.length || !jjum.type.every(type => typeof type === 'string' && type.trim()) : jjum.type && typeof jjum.type !== 'string') {
            return { valid: false, reason: '쩜 유형을 확인할 수 없습니다.' };
        }
        if (jjum.aliases && !Array.isArray(jjum.aliases)) {
            return { valid: false, reason: 'aliases가 배열이 아닙니다.' };
        }
        if (jjum.tags && !Array.isArray(jjum.tags)) {
            return { valid: false, reason: 'tags가 배열이 아닙니다.' };
        }
        if (jjum.facts && !Array.isArray(jjum.facts)) {
            return { valid: false, reason: 'facts가 배열이 아닙니다.' };
        }
        if (jjum.seons !== undefined && (jjum.schemaVersion === 5
            ? !jjum.seons || typeof jjum.seons !== 'object' || Array.isArray(jjum.seons) ||
                ['general', 'parentChild', 'upperLower'].some(kind => jjum.seons[kind] !== undefined && !Array.isArray(jjum.seons[kind]))
            : !Array.isArray(jjum.seons))) {
            return { valid: false, reason: '쩜선 목록을 확인할 수 없습니다.' };
        }
        if (jjum.mentionCount !== undefined && typeof jjum.mentionCount !== 'number') {
            return { valid: false, reason: 'mentionCount가 숫자가 아닙니다.' };
        }
        if (jjum.firstSeen !== undefined && !Number.isFinite(new Date(jjum.firstSeen).getTime())) {
            return { valid: false, reason: 'firstSeen이 유효한 날짜가 아닙니다.' };
        }

        return { valid: true };
    };

    // ===== 실시간 JJum 스트리밍 업데이트 =====
    // 백엔드에서 스트리밍되어 오는 신규 JJum을 오른쪽 MAP/쩜 지도 패널에 실시간 드로우한다.
    // 네트워크 지연, 빈 데이터, 중복 데이터, 스키마 위반 등 예외 상황을 처리한다.
    HAEMA_CONSOLE.streamJJumUpdate = function(newJJum) {
        try {
            // 1. 기본 존재 검증
            if (!newJJum || typeof newJJum !== 'object') {
                return;
            }

            // 2. 스키마 검증
            const validation = this.validateJJumSchema(newJJum);
            if (!validation.valid) {
                return;
            }

            // 3. ID 추출 (jjumName 또는 jjumName 중 하나 사용)
            const jjumId = newJJum.jjumId;
            const displayName = newJJum.jjumName || '알 수 없음';

            // 4. 중복 체크: 이미 존재하는 JJum이면 스킵
            const existing = this.allJJums.find(j => j.jjumId === jjumId);
            if (existing) {
                return;
            }

            // 5. 신규 JJum 구성 (백엔드 필드명 차이 대응)
            const jjum = newJJum.schemaVersion === 5 ? newJJum : {
                jjumId: jjumId,
                jjumName: newJJum.jjumName || displayName,
                type: newJJum.type || 'unknown',
                tags: Array.isArray(newJJum.tags) ? newJJum.tags : [],
                summary: newJJum.summary || '',
                facts: Array.isArray(newJJum.facts) ? newJJum.facts : [],
                events: Array.isArray(newJJum.events) ? newJJum.events : [],
                seons: Array.isArray(newJJum.seons) ? newJJum.seons : [],
                mentionCount: typeof newJJum.mentionCount === 'number' ? newJJum.mentionCount : 0,
                firstSeen: newJJum.firstSeen || new Date().toISOString(),
                lastMentioned: newJJum.lastMentioned || newJJum.firstSeen || new Date().toISOString(),
                pinned: !!newJJum.pinned,
                status: newJJum.status || 'active',
                mergedFrom: Array.isArray(newJJum.mergedFrom) ? newJJum.mergedFrom : [],
                editHistory: Array.isArray(newJJum.editHistory) ? newJJum.editHistory : [],
                meta: typeof newJJum.meta === 'object' && newJJum.meta ? newJJum.meta : {},
                ownerId: newJJum.ownerId || 'demo',
                sourceService: newJJum.sourceService || 'unknown',
                schemaVersion: newJJum.schemaVersion || 3
            };

            // 6. JJum 추가 및 스트리밍 표시
            this.allJJums.push(jjum);
            this.streamingJJums.add(jjumId);

            // 7. 애니메이션 클래스 적용을 위해 재렌더링
            this.render();

            // 8. 스트리밍 완료 표시 제거 (1.2초 후)
            setTimeout(() => {
                try {
                    this.streamingJJums.delete(jjumId);
                    this.render();
                } catch (cleanupError) {
                }
            }, 1200);

        } catch (error) {
            this.handleBackendError('streamJJumUpdate', error);
        }
    };

    // ===== 백엔드 오류 처리 =====
    // 네트워크 오류, 데이터 파싱 실패 등 백엔드 관련 오류를 통합 처리한다.
    HAEMA_CONSOLE.handleBackendError = function(context, error) {

        // UI에 오류 상태 표시 (선택 사항)
        if (this.status !== 'error') {
            this.status = 'error';
            this.statusText = '백엔드 연결 오류... 🔄';
            // 오류 상태는 잠시만 표시 (3초 후 복원)
            setTimeout(() => {
                if (this.status === 'error') {
                    this.status = 'resting';
                    this.statusText = '해마 쉬는 중...';
                    this.render();
                }
            }, 3000);
        }
    };

    // ===== 백엔드 이벤트 핸들러 설정 =====
    // WebSocket 또는 SSE 연결 시 호출할 이벤트 핸들러 등록
    // 실제 백엔드 연동 시 이 함수를 호출하여 이벤트 리스너를 설정한다.
    HAEMA_CONSOLE.setupBackendHandlers = function(backendClient) {
        if (!backendClient) {
            return;
        }

        // 스트리밍 JJum 수신 핸들러
        if (typeof backendClient.onJJumStream === 'function') {
            backendClient.onJJumStream((newJJum) => {
                this.streamJJumUpdate(newJJum);
            });
        }

        // 스냅샷 응답 핸들러 (백엔드가 처리한 결과 수신)
        if (typeof backendClient.onSnapshotResponse === 'function') {
            backendClient.onSnapshotResponse((response) => {
                if (response && response.recallResults) {
                    this.recallResults = response.recallResults;
                    this.render();
                }
            });
        }

        // 연결 상태 변경 핸들러
        if (typeof backendClient.onConnectionChange === 'function') {
            backendClient.onConnectionChange((connected) => {
                this.backendConnected = connected;
                if (!connected) {
                    this.status = 'resting';
                    this.statusText = '백엔드 연결 대기 중... ⏳';
                    this.render();
                }
            });
        }
    };

    // ===== 타이핑 멈춤 감지 & 감정 상태 업데이트 =====
    // 사용자가 입력을 멈추었을 때 백엔드가 감지한 '망설임/불안' 감정 상태를 해마 상태 바에 업데이트한다.
    HAEMA_CONSOLE.detectTypingStop = function() {
        this.clearTypingStopTimer();

        // 타이핑 멈춤 감지: 망설임/불안 감정 상태 레이블 업데이트
        this.status = "working";
        this.statusText = "해마 생각 중... 💭";
        this.render();
    };

    // ===== 타이핑 멈춤 타이머 해제 =====
    HAEMA_CONSOLE.clearTypingStopTimer = function() {
        if (this.typingStopTimer) {
            clearTimeout(this.typingStopTimer);
            this.typingStopTimer = null;
        }
    };

    this.memoryFormScope = this.getConversationScope();
    this.modalMode = "create";
    this.modalData = {
        jjumName: "",
        aliases: [],
        type: "인물",
        tags: [],
        summary: "",
        facts: [],
        seons: []
    };
    this.render();
    const overlay = document.getElementById("modalOverlay");
    if (overlay) {
        overlay.classList.add("active");
        overlay.style.display = "flex";
    }
};

HAEMA_CONSOLE.openApiKeyModal = function() {
    if (!this.isStorageReady()) return HAEMA_STORAGE_MODAL.open();
    this.modalReturnFocus = this.getFocusReference(document.activeElement);
    this.apiStatusUnconfirmed = true;
    this.modalMode = "apiKey";
    this.modalData = { apiKey: "", provider: "", model: "", baseURL: "" };
    this.render();
    void this.refreshApiStatus();
};

HAEMA_CONSOLE.openEditModal = function(jjumId) {
    const jjum = this.allJJums.find(j => j.jjumId === jjumId);
    if (!this.canEditRecord(jjum)) return;
    this.modalReturnFocus = this.getFocusReference(document.activeElement);
    this.memoryFormScope = this.getConversationScope();
    this.modalMode = "edit";
    this.modalData = JSON.parse(JSON.stringify(jjum));
    this.render();
    const overlay = document.getElementById("modalOverlay");
    if (overlay) {
        overlay.classList.add("active");
        overlay.style.display = "flex";
    }
};

HAEMA_CONSOLE.closeModal = function() {
    if (this.modalMode === "apiKey" && document.getElementById("modalSave")?.getAttribute("aria-busy") === "true") return;
    if (this.modalMode === "apiKey" && typeof HAEMA_API_KEY_MODAL !== "undefined") HAEMA_API_KEY_MODAL.cancelLookup?.();
    const overlay = document.getElementById("modalOverlay");
    if (overlay) {
        overlay.classList.remove("active");
        overlay.style.display = "none";
    }
    this.modalMode = null;
    this.modalData = null;
    const returnFocus = this.findFocusTarget(this.modalReturnFocus);
    this.modalReturnFocus = null;
    returnFocus?.focus({ preventScroll: true });
};

HAEMA_CONSOLE.checkMemoryForm = function(now = Date.now()) {
    const scope = this.memoryFormScope;
    if (this.memorySaving) return { error: "쩜을 저장하고 있어요." };
    if (!scope || !this.isStorageReady() || !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) {
        return { error: "쩜통 연결을 확인한 뒤 같은 쩜통에서 다시 열어 주세요." };
    }
    const existing = this.modalMode === "edit" ? this.modalData : null;
    if (this.recordEditBlocked(existing)) {
        return { error: "이 쩜은 이 창에서 수정할 수 없어요." };
    }
    if (!document.getElementById("modalJJumName")?.value.trim()) return { error: "쩜 이름을 입력해 주세요." };
    if (!existing) {
        const field = id => document.getElementById(id)?.value.trim() || "";
        const label = field("modalJJumName");
        const valid = text => !!text && !/^(?:unknown|undefined|null|미상|없음|미제공|확인 필요|한 줄 설명 없음|정보 없음|n\/a)$/iu.test(text);
        if (!valid(label)) return { error: "쩜 이름을 확인해 주세요." };
        if (!valid(field("modalType"))) return { error: "쩜 유형을 입력해 주세요." };
        if (!valid(field("modalSummary")) || field("modalSummary") === label)
            return { error: "이름과 구분되는 한 줄 요약을 입력해 주세요." };
        const facts = field("modalFacts").split("\n").map(line => line.trim()).filter(Boolean);
        if (!facts.length || facts.some(line => !valid(line) || line === label))
            return { error: "쩜 정보에 확인된 사실을 한 줄씩 입력해 주세요." };
    }
    if (existing?.schemaVersion === 5) {
        if (!document.getElementById("modalType")?.value.trim()) return { error: "쩜 유형을 입력해 주세요." };
        if (!document.getElementById("modalSummary")?.value.trim()) return { error: "한 줄 요약을 입력해 주세요." };
        return { error: "" };
    }
    const originalSeons = (existing?.seons || []).map((seon, index) => ({ seon, line: this.formatSeonForEdit(seon, index), name: this.seonTargetForEdit(seon, index), used: false }));
    const seons = [];
    const seonLines = (document.getElementById("modalSeons")?.value || "").trim().split("\n");
    for (let index = 0; index < seonLines.length; index++) {
        const line = seonLines[index].trim();
        if (!line) continue;
        // 수정하지 않은 쩜선은 화면 밖 대상·생략된 라벨·활성 시점을 포함해 그대로 보존한다.
        const original = originalSeons.find(item => !item.used && item.line === line);
        if (original) {
            original.used = true;
            seons.push(original.seon);
            continue;
        }
        const parts = line.split("|").map(part => part.trim());
        const [name, label, rawWeight] = parts;
        const weight = Number(rawWeight);
        let error = "";
        if (parts.length !== 3 || !name || !rawWeight || !Number.isFinite(weight) || weight < 0) {
            error = "대상이름 | 연결라벨 | 누적 점수 형식으로 입력해주세요.";
        }
        const namedTargets = this.allJJums.filter(jjum => jjum.jjumName === name || (jjum.aliases || []).includes(name));
        const hiddenTarget = originalSeons.find(item => item.name === name && !this.allJJums.some(jjum => jjum.jjumId === item.seon.targetId));
        const targetId = hiddenTarget?.seon.targetId || (namedTargets.length === 1 ? namedTargets[0].jjumId : "");
        if (!error && !targetId) {
            error = namedTargets.length > 1 ? "같은 이름의 쩜이 여러 개입니다. 구분할 수 있는 별칭을 입력해주세요." : "연결할 쩜을 찾을 수 없습니다. 대상이름 또는 별칭을 확인해주세요.";
        }
        if (error) {
            return { error: "쩜선 " + (index + 1) + "번째 줄 · " + error };
        }
        seons.push({ targetId, label: label || "연결", weight, lastActivated: now });
    }
    return { seons, error: "" };
};

HAEMA_CONSOLE.syncMemoryForm = function() {
    if (this.modalMode !== "create" && this.modalMode !== "edit") return;
    const save = document.getElementById("modalSave");
    const hint = document.getElementById("memorySaveHint");
    const { error } = this.checkMemoryForm();
    if (save) save.disabled = !!error;
    if (hint && hint.textContent !== error) hint.textContent = error;
    document.querySelectorAll("#modalBody input, #modalBody textarea, #modalBody select")
        .forEach(field => { field.disabled = !!this.memorySaving; });
};

HAEMA_CONSOLE.saveModal = async function() {
    if (this.modalMode === 'introduction') {
        await HAEMA_INTRODUCTION_MODAL.save(this);
        return;
    }
    if (this.modalMode === "apiKey") {
        await HAEMA_API_KEY_MODAL.saveApiKeyModal();
        return;
    }
    if (this.modalMode !== "create" && this.modalMode !== "edit") return;
    const now = Date.now();
    const { error, seons } = this.checkMemoryForm(now);
    if (error) { this.syncMemoryForm(); return; }
    const draft = this.modalData;
    const scope = this.memoryFormScope;
    const current = () => draft === this.modalData && this.isStorageReady() &&
        HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope());
    const existing = this.modalMode === "edit" ? draft : null;
    const editBlocked = () => this.recordEditBlocked(existing);
    if (editBlocked()) return;
    const rawValue = id => document.getElementById(id)?.value || "";
    const value = id => rawValue(id).trim();
    const jjumName = value("modalJJumName");
    // Preserve untouched structured data, including delimiters and per-fact metadata.
    // Compare the values as the browser displays them in input/textarea controls.
    const singleLineDisplay = values => (values || []).join(", ").replace(/[\r\n]/g, "");
    const originalFactsDisplay = (existing?.facts || []).map(fact => fact.text).join("\n").replace(/\r\n?/g, "\n").replace(/^\n/, "");
    const originalTags = existing?.jjtags || existing?.tags || [];
    const aliases = existing && rawValue("modalAliases") === singleLineDisplay(existing.aliases)
        ? existing.aliases || [] : value("modalAliases").split(",").map(s => s.trim()).filter(Boolean);
    const jjtags = existing && rawValue("modalTags") === singleLineDisplay(originalTags)
        ? originalTags : value("modalTags").split(",").map(s => s.trim()).filter(Boolean);
    const facts = existing && rawValue("modalFacts") === originalFactsDisplay
        ? existing.facts || [] : value("modalFacts").split("\n").filter(line => line.trim()).map(text =>
            existing?.facts?.find(fact => fact.text === text) || { text, addedAt: now, source: "user_edit" });
    const payload = {
        jjumName,
        aliases,
        type: value("modalType") || "unknown",
        jjtags,
        summary: value("modalSummary"), facts, seons,
    };
    if (existing?.schemaVersion === 5) {
        // Only send changed fields. A text box cannot represent grouped relations or their history.
        delete payload.seons;
        if (rawValue("modalFacts") === originalFactsDisplay) delete payload.facts;
        if (rawValue("modalType") === singleLineDisplay(existing.type)) delete payload.type;
        else payload.type = [...new Set(value("modalType").split(",").map(s => s.trim()).filter(Boolean))];
        if (payload.jjumName === existing.jjumName) delete payload.jjumName;
        if (rawValue("modalAliases") === singleLineDisplay(existing.aliases)) delete payload.aliases;
        if (rawValue("modalTags") === singleLineDisplay(originalTags)) delete payload.jjtags;
        if (payload.summary === existing.summary) delete payload.summary;
        if (!Object.keys(payload).length) { this.closeModal(); return; }
    }
    this.memorySaving = true;
    this.syncMemoryForm();
    let saved = false;
    try {
        await this.verifyConversationScope(scope);
        if (!current()) return;
        if (editBlocked()) { this.closeModal(); return; }
        const response = await HAEMA_LOCAL_CONNECTION.request(existing ? 'memory.update' : 'memory.create', {
            ownerId: scope.ownerId, ...(existing ? { jjumId: existing.jjumId } : {}), value: payload
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "쩜 저장에 실패했습니다.");
        saved = true;
        if (current()) this.closeModal();
        if (HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) await this.loadLocalServerData();
    } catch (error) {
        if (saved) {
            await HAEMA_DIALOG.alert('쩜은 저장했지만 기억 목록을 새로고침하지 못했어요. 저장소 연결을 확인하고 목록을 다시 불러와 주세요.', { title: '쩜은 저장했어요', tone: 'warning' });
        } else {
            await HAEMA_DIALOG.alert(error.message || "쩜 저장에 실패했습니다.", { title: '쩜을 저장하지 못했어요', tone: 'error' });
        }
    } finally {
        this.memorySaving = false;
        this.syncMemoryForm();
    }
};

// ===== 시뮬레이션 로직 ===== 일단 주석처리.


// ===== 유틸리티 함수 =====
HAEMA_CONSOLE.escapeHtml = function(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

HAEMA_CONSOLE.formatDate = function(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) {
        return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    } else if (days < 7) {
        return date.toLocaleDateString('ko-KR', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    } else if (days < 30) {
        return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } else {
        return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' });
    }
};

HAEMA_CONSOLE.syntaxHighlight = function(json) {
    if (typeof json !== 'string') {
        json = JSON.stringify(json, null, 2);
    }
    return json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"([^"]+)":/g, '<span class="key">"$1"</span>:')
        .replace(/: "([^"]+)"/g, ': <span class="string">"$1"</span>')
        .replace(/: (\d+\.?\d*)/g, ': <span class="number">$1</span>')
        .replace(/: (true|false)/g, ': <span class="boolean">$1</span>');
};

HAEMA_CONSOLE.safeGuideForDisplay = function(value) {
    if (Array.isArray(value)) return value.map(item => this.safeGuideForDisplay(item));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value)
        .filter(([key]) => !/^(score|simulationScore|preferenceScore)$/i.test(key))
        .map(([key, item]) => [key, this.safeGuideForDisplay(item)]));
};

// 기존 응답 가이드의 사용자용 문구만 표시한다. ID와 내부 JSON을 화면에 덤프하지 않는다.
HAEMA_CONSOLE.renderResponseGuide = function(guide) {
    if (typeof guide === 'string') return '<p>' + this.escapeHtml(guide) + '</p>';
    if (!guide || typeof guide !== 'object') return '';
    const textItems = value => (Array.isArray(value) ? value : [value]).filter(item => typeof item === 'string' && item.trim());
    const sections = Array.isArray(guide) ? [['응답 가이드', textItems(guide)]] : [
        ['대화 방향', textItems(guide.mode)],
        ['답변 방향', textItems(guide.allowed)],
        ['공감할 내용', textItems(guide.comfortCues)],
        ['주의할 내용', textItems(guide.forbidden)],
        ['확인할 내용', textItems((Array.isArray(guide.followUpQuestions) ? guide.followUpQuestions : []).map(question => typeof question === 'string' ? question : question?.prompt))]
    ];
    return sections.filter(([, items]) => items.length).map(([title, items]) =>
        '<div class="response-guide-section"><div class="result-detail-label">' + title + '</div><ul>' + items.map(item => '<li>' + this.escapeHtml(item) + '</li>').join('') + '</ul></div>'
    ).join('') || '<p>응답 가이드가 전달됐어요.</p>';
};

HAEMA_CONSOLE.renderConversationResult = function(item) {
    if (item.solo) return this.renderSoloGuide();
    const key = this.getResultSelectionKey(item);
    const selected = this.getPreviewResult() === item;
    const time = this.getResultTime(item);
    const usageBadge = item.conversationId && item.utteranceId && typeof HAEMA_TOKEN_METER !== 'undefined'
        ? HAEMA_TOKEN_METER.badge(this.getTokenUsageStore()?.turn(item.scope, item.conversationId, item.utteranceId)) : '';
    return '<button class="haema-history-card haema-result-option' + (selected ? ' is-selected' : '') + '" id="history-' + key + '" type="button" data-result-key="' + key + '" data-result-tone="' + this.getResultTone(item) + '" data-result-at="' + this.escapeHtml(String(item.at ?? '')) + '" aria-pressed="' + selected + '">' +
        '<span class="haema-history-header"><span class="haema-history-title">해마 회상 결과' +
        '</span><time class="haema-history-time"' + (time.iso ? ' datetime="' + this.escapeHtml(time.iso) + '"' : '') + '>' + this.escapeHtml(time.text) + '</time></span>' +
        '<span class="haema-history-count">회상된 쩜 ' + (item.candidates || []).length + '개</span>' +
        (item.storageOutcome ? '<span class="message-meta">' + this.escapeHtml(item.storageOutcome) + '</span>' : '') + usageBadge +
        '<span class="haema-result-action">' + (selected ? '선택한 결과' : '오른쪽에서 보기 →') + '</span></button>';
};

HAEMA_CONSOLE.previousMessages = function(scope, visible) {
    const archive = this.previousSolo;
    if (!archive || !scope || !HAEMA_CONVERSATION_SESSION.sameScope(archive.scope, scope) ||
        archive.conversationId !== this.incrementalState?.conversationId) return [];
    const current = new Set(visible.map(item => item.inputId ?? item.request?.turns?.[0]?.utteranceId));
    return archive.rows.filter(row => !current.has(row.inputId)).map(row => ({
        type: 'user', incremental: true, scope, conversationId: archive.conversationId,
        inputId: row.inputId, text: row.text, at: row.at, delivery: 'accepted', processing: 'archived',
        storageOutcome: row.failed ? '기억 처리 실패' : Number.isSafeInteger(row.saved)
            ? '이번 발화 · 저장된 쩜 ' + row.saved + '개' + (row.held ? ' · ' + row.held + '개 보류' : '') : '쩜 처리 결과 미확인'
    }));
};

HAEMA_CONSOLE.renderHaemaHistory = function() {
    const conversationScope = this.getConversationScope();
    const current = this.conversationHistory.filter(item => !item.scope || HAEMA_CONVERSATION_SESSION.sameScope(item.scope, conversationScope));
    const visibleHistory = [...this.previousMessages(conversationScope, current), ...current];
    const messages = visibleHistory.map(item => {
        if (item.type === 'user') {
            const time = this.getResultTime(item);
            const timeText = time.iso ? new Date(time.iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : time.text;
            const timestamp = '<time class="message-time"' + (time.iso ? ' datetime="' + this.escapeHtml(time.iso) + '"' : '') + '>' + this.escapeHtml(timeText) + '</time>';
            if (item.incremental) {
                const labels = { queued: '전송 대기', sending: '접수 확인 중', uncertain: '접수 확인 필요' };
                const processingLabels = { archived: '이전 대화', pending: '쩜 생성 중…', completed: '쩜 처리 완료',
                    failed: '접수됨 · 기억 처리 실패', superseded: '접수됨 · 다음 입력으로 처리 전환' };
                const notice = item.delivery === 'accepted' ? processingLabels[item.processing] || '접수됨' : labels[item.delivery] || '전송 대기';
                const retry = item.retryDelivery ? '<button class="conversation-retry" type="button" data-incremental-retry-delivery="' + this.escapeHtml(item.inputId) + '">같은 입력 다시 확인</button>' : '';
                const retryProcessing = item.retryProcessing ? '<button class="conversation-retry" type="button" data-incremental-retry-processing="' + this.escapeHtml(item.inputId) + '">기억 처리 다시 시도</button>' : '';
                const usage = typeof HAEMA_TOKEN_METER !== 'undefined' ? HAEMA_TOKEN_METER.badge(this.getTokenUsageStore()?.turn(item.scope, item.conversationId, item.inputId)) : '';
                return '<div class="message-row user"><div class="message-stack">' + timestamp + '<div class="message-bubble">' + (usage ? '<span class="message-meta">' + usage + '</span>' : '') +
                    this.escapeHtml(item.text) + '<span class="message-meta">' + this.escapeHtml(item.error || notice) + '</span>' + (item.storageOutcome ? '<span class="message-meta">' + this.escapeHtml(item.storageOutcome) + '</span>' : '') +
                    (item.timing ? '<details class="message-meta host-diagnostic"><summary>처리 진단</summary><code>' + this.escapeHtml(item.timing) + '</code></details>' : '') +
                    this.submittedRecall(item.inputId) + retry + retryProcessing + '</div></div></div>';
            }
            const retry = item.failed && !item.acknowledged && item.request ? '<button class="conversation-retry" type="button" data-retry-utterance="' + this.escapeHtml(item.request.turns[0].utteranceId) + '"' + (this.sending ? ' disabled' : '') + '>다시 보내기</button>' : '';
            return '<div class="message-row user"><div class="message-stack">' + timestamp + '<div class="message-bubble' + (item.failed ? ' message-error' : '') + '">' + this.escapeHtml(item.text) + (item.failed || item.notice ? '<span class="message-meta">' + this.escapeHtml(item.error || item.notice || '') + '</span>' : '') + retry + '</div></div></div>';
        }
        if (item.type === 'result') return this.renderConversationResult(item);
        return '';
    }).join('');
    const empty = visibleHistory.length ? '' : this.storageStatusUnconfirmed ?
        '<div class="conversation-empty" role="status">쩜통에 연결되면 저장된 대화를 다시 불러와요.</div>' : '<div class="conversation-empty"><span class="conversation-empty-mark">~</span><strong>해마와 대화를 시작해 보세요</strong><br>보낸 메시지는 이곳에 차곡차곡 쌓여요.</div>';
    const sessionError = this.conversationSessionError ? '<p class="conversation-session-error" role="alert">' + this.escapeHtml(this.conversationSessionError) + '</p>' : '';
    const sessionNotice = this.conversationSessionNotice ? '<p class="message-meta" role="status">' + this.escapeHtml(this.conversationSessionNotice) + '</p>' : '';
    const incrementalError = this.incrementalState?.error;
    const incrementalNotice = (incrementalError ? '<p class="conversation-session-error" role="alert">' + this.escapeHtml(incrementalError.message) +
        ' <button class="conversation-retry" id="incrementalRefreshBtn" type="button">연결 다시 확인</button></p>' : '') +
        (this.incrementalListWarning ? '<p class="message-meta" role="status">' + this.escapeHtml(this.incrementalListWarning) + '</p>' : '');
    return sessionError + sessionNotice + incrementalNotice + empty + messages;
};

HAEMA_CONSOLE.renderToolbarContent = function(icon, label, connected, isApiLabel = false) {
    return '<span class="tool-button-content">' + (icon ? '<span class="tool-button-icon" aria-hidden="true">' +
        this.escapeHtml(icon) + '</span><span class="tool-button-separator" aria-hidden="true">:</span>' : '') +
        '<span class="tool-button-label' + (isApiLabel ? ' api-key-label' : '') + '">' + this.escapeHtml(label) + '</span>' +
        '<span class="tool-button-status" aria-hidden="true">' + (connected === null ? '⏳' : connected === 'saved' ? '💾' : connected ? '✅' : '🫥') + '</span></span>';
};

HAEMA_CONSOLE.renderIntroductionButton = function() {
    if (typeof HAEMA_INTRODUCTION_MODAL === 'undefined') return '';
    const markup = HAEMA_INTRODUCTION_MODAL.button(this);
    const template = document.createElement('template');
    template.innerHTML = markup;
    const button = template.content.querySelector('#introductionBtn');
    const label = button?.querySelector('.tool-button-label');
    if (!button || !label || button.querySelector('.tool-button-content')) return markup;
    const unconfirmed = button.dataset.unconfirmed === 'true';
    const name = label.textContent.replace(/^👤\s*:\s*/, '');
    const connected = button.classList.contains('is-connected');
    const savedOnly = button.dataset.savedOnly === 'true';
    const hasName = button.dataset.hasName === 'true';
    label.outerHTML = this.renderToolbarContent('👤', hasName ? '③ ' + name : '③ 자기소개',
        savedOnly ? 'saved' : unconfirmed ? null : connected);
    button.setAttribute('aria-label', '③ 자기소개 · ' + (button.title || name) + (unconfirmed ? ', 확인 필요' : connected ? ', 저장됨' : ', 미설정'));
    return template.innerHTML;
};


// Topic suggestions are never part of submitted user messages.
HAEMA_CONSOLE.topicScope = function() {
    if (!this.isConversationReady() || !this.localConnectionState?.aiReady || this.localConnectionState.connectionOnly ||
        this.localConnectionState.recovering || this.apiStatusUnconfirmed) return null;
    if (this.selectedTestHost && !globalThis.HAEMA_TEST_HOST.state.ready) return null;
    return this.currentJJumWriteScope();
};

HAEMA_CONSOLE.topicBusy = function() {
    const host = this.selectedTestHost && globalThis.HAEMA_TEST_HOST.state;
    return this.sending || this.isComposing || this.modalMode || document.querySelector('dialog[open], .modal-overlay.active') ||
        document.getElementById('userInput')?.value.trim() ||
        (host ? host.sending || host.loading || host.pending || host.records?.some(turn => turn.state === 'pending') :
            this.incrementalState?.session?.submissions?.some(turn => turn.processing?.status === 'pending') ||
            this.incrementalState?.entries?.some(entry => entry.delivery !== 'accepted' || entry.processing?.status === 'pending'));
};

HAEMA_CONSOLE.closeTopicSession = function() {
    const view = this.topicView;
    if (!view) return;
    this.topicView = null;
    view.stop?.();
};

HAEMA_CONSOLE.syncTopicSession = function() {
    const api = HAEMA_CONVERSATION_SESSION;
    const key = this.topicScope();
    if (!key || key !== this.topicView?.key) this.closeTopicSession();
    if (!key) return;
    const scope = { ownerId: this.getConversationScope().ownerId, hostId: this.selectedTestHost || '' };
    const view = this.topicView ??= { key, next: 0, message: '', notify: false, notice: '' };
    if (this.memoryListStatus === 'loading') return;
    if (this.memoryListStatus !== 'ready') { this.closeTopicSession(); return; }
    if (view.rows !== this.allJJums || view.read !== this.memoryListReadId || view.count !== this.allJJums.length) {
        view.rows = this.allJJums;
        view.read = this.memoryListReadId;
        // Generic topic prompts follow the storage total. Keep update preference scoped to permitted rows.
        view.count = view.rows.length;
        const eligible = api.topicRowCount(view.rows, scope.ownerId, scope.hostId);
        view.stage = {
            canSuggest: api.conversationStage(view.count).canSuggest,
            preferUpdates: api.conversationStage(eligible).preferUpdates,
        };
    }
    if (!view.stage.canSuggest) {
        view.stop?.();
        view.stop = null;
        view.notify = false;
        view.notice = '';
        view.message = '';
        return;
    }
    if (view.stop) return;
    const active = () => view === this.topicView && view.key === this.topicScope() && view.stage.canSuggest &&
        this.memoryListStatus === 'ready' && !this.topicBusy();
    // Recheck the session and current saved list before each unsolicited suggestion.
    view.stop = api.scheduleTopics(async () => {
        if (!active()) return false;
        await this.loadLocalServerData();
        return active();
    }, async () => {
        if (!active()) return;
        this.showNextTopic(view);
        if (!view.notify) return;
        try {
            if (globalThis.Notification?.permission !== 'granted') throw new Error();
            await api.notifyTopic(() => active() && view.notify);
        } catch {
            if (view !== this.topicView) return;
            view.notify = false;
            view.notice = '알림을 보낼 수 없어요. 브라우저 권한을 확인해 주세요.';
            this.paintTopics();
        }
    });
};

HAEMA_CONSOLE.showNextTopic = function(view) {
    if (view !== this.topicView || !view.stage.canSuggest || view.key !== this.topicScope()) return;
    const prompts = HAEMA_CONVERSATION_SESSION.prompts;
    view.message = prompts[view.next++ % prompts.length];
    this.paintTopics();
};

HAEMA_CONSOLE.paintTopics = function() {
    const target = document.getElementById('conversationTopics');
    const view = this.topicView;
    if (!target) return;
    target.hidden = !view?.stage?.canSuggest || this.memoryListStatus !== 'ready';
    if (target.hidden) { target.replaceChildren(); return; }
    const label = view.stage.preferUpdates ? '기존 쩜 우선' : '새 주제 제안 가능';
    const button = (id, name, pressed) => '<button type="button" id="' + id + '"' +
        (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') + '>' + name + '</button>';
    const notice = view.notice || (view.notify ? '이 대화가 열려 있을 때만 알려드려요.' : '');
    const line = [view.message, notice].filter(Boolean).map(value =>
        '<span>' + this.escapeHtml(value) + '</span>').join('');
    const focus = target.contains(document.activeElement) ? document.activeElement.id : '';
    target.innerHTML = '<div class="topic-tools"><span>' + label + '</span>' +
        button('topicNext', '새 주제') + button('topicAlerts', '61분 알림 ' + (view.notify ? '켬' : '끔'), view.notify) +
        '</div><div class="topic-prompt" role="status">' + line + '</div>';
    if (focus) target.querySelector('#' + focus)?.focus({ preventScroll: true });
    target.querySelector('#topicNext').onclick = () => this.showNextTopic(view);
    target.querySelector('#topicAlerts').onclick = async event => {
        event.currentTarget.disabled = true;
        const attempt = view.permissionAttempt = {};
        let enabled = false;
        if (!view.notify) {
            try {
                const permission = globalThis.Notification?.permission;
                enabled = permission === 'granted' || (permission === 'default' &&
                    await globalThis.Notification.requestPermission() === 'granted');
            } catch { /* Keep the in-page suggestion available. */ }
        }
        if (view !== this.topicView || attempt !== view.permissionAttempt || !view.stage.canSuggest ||
            view.key !== this.topicScope()) return;
        view.notice = !view.notify && !enabled ? '브라우저에서 알림을 허용해 주세요.' : '';
        view.notify = enabled;
        this.paintTopics();
    };
};

HAEMA_CONSOLE.clearTopicPrompt = function() {
    if (!this.topicView?.message) return;
    this.topicView.message = '';
    this.paintTopics();
};

HAEMA_CONSOLE.renderLeftPanel = function() {
    this.syncConversationPending();
    const test = !!this.selectedTestHost;
    const inputValue = test ? globalThis.HAEMA_TEST_HOST.state.draft : this.readMemoryDraft();
    const editor = this.escapeHtml(this.chatEditorKey());
    const placeholder = test ? '선택한 호스트에게 메시지를 입력하세요.' : '챗봇AI와 대화하는 것처럼 입력해주세요.';
    const isInputDisabled = !this.isConversationReady();
    const apiReady = this.isStorageReady() && this.isApiKeyReady();
    const pathVerified = this.isStorageReady() && !!this.storageIdentity?.bucketPath;
    const storageTitle = '① 쩜통 연결 · ' + (pathVerified ? '연결됨' : this.storageConnected || this.storageStatusUnconfirmed ? '경로 확인 필요' : '미연결');
    const apiTitle = '② 🔑API 🔑연결 · ' + this.aiReplyLabel() +
        (this.apiConfigured && this.apiKeyName ? ' · ' + this.apiKeyName : '');
    const storageBtn = '<button class="tool-button' + (pathVerified ? ' is-connected' : '') + '" id="storageBtn" type="button" title="' + this.escapeHtml(storageTitle) + '" aria-label="' + this.escapeHtml(storageTitle) + '"><span class="tool-button-art is-default" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/storage-default.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover has-glow" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/storage-hover-glow.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/storage-hover.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-connected-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/storage-connected-glow.png);border-image-source:var(--button-art)"></span>' + this.renderToolbarContent('🪣', '① 쩜통 연결', this.storageStatusUnconfirmed || (this.storageConnected && !pathVerified) ? null : pathVerified) + '</button>';
    const apiBtn = '<button class="tool-button api-key-button' + (apiReady ? ' is-connected' : '') + '" id="apiKeyBtn" type="button" title="' + this.escapeHtml(apiTitle) + '" aria-label="' + this.escapeHtml(apiTitle) + '"><span class="tool-button-art is-default" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/key-default.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/key-hover.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover tool-button-glow" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/key-hover-glow.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-connected-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/key-connected-glow.png);border-image-source:var(--button-art)"></span>' + this.renderToolbarContent('', '② 🔑API 🔑연결', this.apiStatusUnconfirmed ? null : apiReady || (this.apiConfigured ? 'saved' : false), true) + '</button>';
    const introductionBtn = this.renderIntroductionButton();
    return '<section class="panel panel-left" aria-label="대화"><div class="conversation-toolbar">' + storageBtn + apiBtn + introductionBtn + '</div>' +
        '<div class="chat-panel-art" aria-hidden="true"><span class="panel-art-slices"></span></div>' +
        '<div class="panel-viewport chat-panel-viewport"><div class="chat-panel-layout">' +
        (globalThis.HAEMA_STORAGE_MODAL?.renderConnectionFeedback?.(true) || '') +
        this.renderMountNotice() + (test ? this.renderTestHostControls() : '') +
        '<div class="conversation-history" data-scroll-key="' + (test ? 'host-history-' + this.selectedTestHost : 'history') + '" aria-live="polite">' +
        (test ? this.renderTestHostHistory() : this.renderHaemaHistory()) + '</div>' +
        '<div class="conversation-topics" id="conversationTopics" hidden></div>' +
        '<div class="typing-indicator' + (this.typingEditor === editor ? ' is-visible' : '') + '" id="typingIndicator" aria-live="polite"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>입력 중</span></div>' +
        '<div class="input-area"><button type="button" id="conversationLatest" class="conversation-latest" aria-label="최신 대화로 이동" title="최신 대화로 이동" hidden>⬇️</button>' +
        '<span class="user-avatar-frame" title="테스터"><img class="user-avatar" src="Resources/haema-design/12-user-avatar.png" width="82" height="88" alt="테스터 프로필"></span><img class="user-bubble-art" src="Resources/haema-design/15-user-bubble-shape.svg" width="646" height="47.37" alt="" aria-hidden="true"><textarea class="user-input" id="userInput" rows="1" data-editor="' + editor + '" placeholder="' + placeholder + '" aria-label="메시지 입력"' + (isInputDisabled ? ' readonly' : '') + '>' + this.escapeHtml(inputValue) + '</textarea>' +
        '<button class="send-button' + (this.sendPressed ? ' is-pressed' : '') + '" id="sendBtn" type="button" aria-label="보내기" ' + (isInputDisabled || this.sending ? 'disabled' : '') + '><img src="Resources/haema-design/08-send-button.svg" width="61" height="45" alt=""><span aria-hidden="true">↵</span></button></div></div></div></section>';
};

HAEMA_CONSOLE.renderRecallSection = function() {
    const count = this.allJJums.length;
    return '<div class="jjum-section-heading"><span class="section-title">저장된 모든 쩜</span><span class="recall-count">' + count + '개</span></div>' +
        '<div class="recall-note">선택한 회상과 별도로 저장된 쩜을 모두 보여드려요.</div>';
};

HAEMA_CONSOLE.renderModal = function() {
    const modalContent = this.modalMode && this.modalData ? this.renderModalContent() : '';
    let modeText = '';
    let titlePrefix = '';
    let saveText = '';

    if (this.modalMode === 'introduction') {
        modeText = '③ 👤자기소개👤';
        saveText = this.introductionOnboarding ? '완료' : '저장';
    }

    if (this.modalMode === 'create') {
        modeText = '✨ 새 쩜(JJum) 만들기';
        titlePrefix = '✨ ';
        saveText = '✨ 만들기';
    } else if (this.modalMode === 'edit') {
        modeText = '✏️ 쩜(JJum) 수정';
        titlePrefix = '✏️ ';
        saveText = '💾 저장';
    } else if (this.modalMode === 'apiKey') {
        modeText = '② 🔑API 🔑연결';
        saveText = '💾 저장';
    }

    return '<div class="modal-overlay' + (this.modalMode === 'introduction' ? ' introduction-modal' : '') + '" id="modalOverlay">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
        '<div class="modal-header">' +
        '<div class="modal-title" id="modalTitle">' + titlePrefix + modeText + '</div>' +
        '<button class="modal-close" id="modalClose" type="button" aria-label="닫기">✕</button>' +
        '</div>' +
        '<div class="modal-body" id="modalBody">' + modalContent +
        (this.modalMode === 'create' || this.modalMode === 'edit' ? '<div class="form-hint" id="memorySaveHint" role="status"></div>' : '') + '</div>' +
        '<div class="modal-footer">' +
        '<button class="btn btn-secondary" id="modalCancel">' + (this.modalMode === 'introduction' ? '닫기' : '취소') + '</button>' +
        '<button class="btn btn-primary" id="modalSave" disabled>' + saveText + '</button>' +
        (this.modalMode === 'apiKey' ? '<button class="btn btn-primary" type="button" id="apiOnboardingNext" hidden>다음 · ③ 자기소개</button>' : '') +
        '</div>' +
        '</div>' +
        '</div>';
};

HAEMA_CONSOLE.seonTargetForEdit = function(seon, index) {
    const target = this.allJJums.find(jjum => jjum.jjumId === seon.targetId);
    return target ? target.jjumName : '현재 목록에 없는 연결 ' + (index + 1);
};

HAEMA_CONSOLE.formatSeonForEdit = function(seon, index) {
    return this.seonTargetForEdit(seon, index) + ' | ' + (seon.label || '연결') + ' | ' + seon.weight;
};

HAEMA_CONSOLE.renderModalContent = function() {
    if (this.modalMode === 'introduction') return HAEMA_INTRODUCTION_MODAL.render(this);
    // API 키 설정 모달인 경우, 이제 haema-api-key-modal.js에서 콘텐츠를 생성한다.
    if (this.modalMode === "apiKey") {
        if (typeof HAEMA_API_KEY_MODAL !== "undefined") {
            return HAEMA_API_KEY_MODAL.renderApiKeyModalContent(this.modalData || {});
        }
    }

    // 쩜 생성/수정 모달인 경우 기존 폼 반환
    const data = this.modalData || {};
    const requiredMark = this.modalMode === "create" ? " *" : "";

    const aliasesStr = (data.aliases || []).join(', ');
    const tagsStr = (data.jjtags || data.tags || []).join(', ');
    const factsStr = (data.facts || []).map(f => f.text).join('\n');
    const seonsStr = this.displayRelations(data).map((seon, index) => this.formatSeonForEdit(seon, index)).join('\n');

    return '<div class="form-group">' +
        '<label class="form-label" for="modalJJumName">쩜 이름 *</label>' +
        '<input class="form-input" id="modalJJumName" type="text" value="' + this.escapeHtml(data.jjumName || '') + '" placeholder="예: 홍길동">' +
        '<div class="form-hint">쩜의 대표 이름입니다. 어떤 이름으로 불러도 이 쩜을 찾을 수 있습니다.</div>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalAliases">별칭 (쉼표로 구분)</label>' +
        '<input class="form-input" id="modalAliases" type="text" value="' + this.escapeHtml(aliasesStr) + '" placeholder="예: 지수, 지슈, 그 친구">' +
        '<div class="form-hint">별칭을 입력하면 그 이름으로도 쩜을 찾을 수 있습니다.</div>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalType">유형' + requiredMark + '</label>' +
        '<input class="form-input" id="modalType" type="text" list="modalTypeSuggestions" value="' + this.escapeHtml(Array.isArray(data.type) ? data.type.join(', ') : data.type || '') + '">' +
        '<datalist id="modalTypeSuggestions"><option value="인물"><option value="장소"><option value="조직"><option value="사건"><option value="개념"><option value="사물"><option value="기타"></datalist>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalTags">태그 (Tags) (쉼표로 구분)</label>' +
        '<input class="form-input" id="modalTags" type="text" value="' + this.escapeHtml(tagsStr) + '" placeholder="예: 친구, 동료, 맛집">' +
        '<div class="form-hint">쩜을 분류하는 태그입니다. 여러 개 입력 가능.</div>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalSummary">한 줄 요약' + requiredMark + '</label>' +
        '<input class="form-input" id="modalSummary" type="text" value="' + this.escapeHtml(data.summary || '') + '" placeholder="예: 월 1~2회 만나는 친한 친구">' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalFacts">쩜 정보' + requiredMark + '</label>' +
        '<textarea class="form-textarea" id="modalFacts" rows="3" placeholder="예: 대학교 동창이다&#10;커피를 좋아한다">' + this.escapeHtml(factsStr) + '</textarea>' +
        '<div class="form-hint">쩜에 대한 사실 정보를 한 줄에 하나씩 입력하세요.</div>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="modalSeons">쩜선 (대상 이름 | 관계 | 두께)</label>' +
        '<textarea class="form-textarea" id="modalSeons" rows="3" ' + (data.schemaVersion === 5 ? 'readonly ' : '') + 'placeholder="예: 홍길동 | 친구 | 0.8&#10;김철수 | 동료 | 0.5">' + this.escapeHtml(seonsStr) + '</textarea>' +
        '<div class="form-hint">' + (data.schemaVersion === 5 ? '이 창에서는 쩜선과 변경 이력을 그대로 유지해요.' : '쩜과 다른 쩜을 연결하는 선이에요. 한 줄에 하나씩, 파이프(|)로 구분해 주세요.') + '</div>' +
        '</div>';
};

//HAEMA_CONSOLE.generateHostPreview _삭제

// ===== 쩜 토글 =====
HAEMA_CONSOLE.toggleJJum = function(jjumId) {
    if (this.selectedJJumId === jjumId) {
        this.selectedJJumId = null;
    } else {
        this.selectedJJumId = jjumId;
    }
    this.render();
};

// ===== 쩜 삭제 확인 =====
HAEMA_CONSOLE.confirmDelete = async function(jjumId) {
    const jjum = this.allJJums.find(j => j.jjumId === jjumId);
    if (!this.canEditRecord(jjum)) return;

    if (await HAEMA_DIALOG.confirm('"' + jjum.jjumName + '" 쩜을 현재 목록에서 숨깁니다.\n파일은 보존되며 새로고침하면 다시 보입니다.', { title: '이 쩜을 잠시 숨길까요?', confirmText: '숨기기' })) {
        this.allJJums = this.allJJums.filter(j => j.jjumId !== jjumId || !this.canEditRecord(j));
        if (this.selectedJJumId === jjumId) {
            this.selectedJJumId = null;
        }
        this.render();
    }
};

// ===== 초기화 =====
HAEMA_CONSOLE.init = async function() {
    try { const selected = sessionStorage.getItem('haema_test_host'); if (globalThis.HAEMA_TEST_HOST.hosts.some(host => host.id === selected)) this.selectedTestHost = selected; } catch {}
    this.storageStatusUnconfirmed = this.apiStatusUnconfirmed = !!globalThis.HAEMA_STORAGE_MODAL?.getPath?.();
    this.render();
    if (this.selectedTestHost && !HAEMA_LOCAL_CONNECTION.status().connectionOnly) this.activateTestHost();
};

// 선택한 서버 저장소의 쩜을 읽고, 완료 후 다음 처리를 진행한다.
HAEMA_CONSOLE.upgradeMatchesStorage = function(entry) {
    return !!entry && entry.epoch === this.conversationScopeEpoch && this.isStorageReady() &&
        HAEMA_CONVERSATION_SESSION.sameScope(entry.scope, this.getConversationScope());
};

HAEMA_CONSOLE.renderMemoryUpgrade = function() {
    const offer = this.upgradeMatchesStorage(this.upgradeOffer) && this.upgradeOffer;
    const state = this.upgradeMatchesStorage(this.upgradeState) && this.upgradeState;
    const retryRead = this.memoryListStatus === 'unavailable';
    const label = retryRead ? '목록 다시 확인' : offer && '쩜 ' + offer.count + '개 평가하고 옮기기';
    if (!offer && !state?.message) return '';
    const disabled = this.upgradeState?.busy || (!retryRead && this.memoryListStatus !== 'ready');
    const action = label ? '<button type="button" id="upgradeJJumsBtn"' + (disabled ? ' disabled' : '') + '>' + label + '</button>' : '';
    const message = state?.message || (retryRead ? '목록을 다시 확인해 주세요.' : '이전 버전의 쩜이 있어요.');
    return '<div class="jjum-upgrade"><span role="status" aria-live="polite">' +
        this.escapeHtml(message) + '</span>' + action + '</div>';
};

// Consent applies to one verified store, API connection and list. Never retry a paid request automatically.
HAEMA_CONSOLE.upgradeJJums = async function() {
    if (this.upgradeState?.busy) return;
    const offer = this.upgradeOffer;
    if (this.memoryListStatus === 'unavailable') {
        if (this.upgradeMatchesStorage(offer) || this.upgradeMatchesStorage(this.upgradeState))
            await this.loadLocalServerData().catch(() => {});
        return;
    }
    if (!this.upgradeMatchesStorage(offer) || this.memoryListStatus !== 'ready') return;
    const { scope, count } = offer;
    const state = this.upgradeState = { ...offer, busy: true, message: '이전할 쩜을 확인하고 있어요.' };
    const current = () => this.upgradeMatchesStorage(state);
    const api = HAEMA_API_KEY_MODAL.captureAiConnection();
    let submitted = false;
    this.render();
    try {
        if (!api || !HAEMA_CONVERSATION_SESSION.sameScope(api.profile.scope, scope)) {
            state.message = '② API 연결을 확인한 뒤 다시 시도해 주세요.';
            return;
        }
        const confirmed = await HAEMA_DIALOG.confirm(
            '지금 연결한 쩜통의 API로 쩜 ' + count + '개를 평가하며 비용이 발생해요. ' +
            '쩜 이름, 유형, 요약, 쩜 정보, 사건, 언급 횟수와 연결 횟수를 API로 보내요. ' +
            '원본은 이 컴퓨터에 백업하고 평가를 마친 쩜만 옮겨요.',
            { title: '쩜 ' + count + '개를 평가하고 옮길까요?', cancelText: '취소', confirmText: '평가하고 옮기기' }
        );
        if (!confirmed || !current()) {
            state.message = '';
            return;
        }
        await this.verifyConversationScope(scope);
        const checked = HAEMA_API_KEY_MODAL.captureAiConnection();
        if (!current() || offer !== this.upgradeOffer || this.memoryListStatus !== 'ready' ||
            !checked || api.revision !== checked.revision || api.profile !== checked.profile) {
            state.message = '목록이나 연결이 바뀌어 중단했어요. 다시 확인해 주세요.';
            return;
        }
        state.message = '쩜 ' + count + '개를 평가하고 있어요. 잠시만 기다려 주세요.';
        this.render();
        submitted = true;
        const response = await HAEMA_LOCAL_CONNECTION.request('memory.upgrade', {
            ownerId: scope.ownerId, storageId: scope.storageId, confirmed: true
        });
        const result = await response.json();
        if (response.ok && result?.success === true && Number.isSafeInteger(result.converted) && result.converted >= 0 &&
            Number.isSafeInteger(result.held) && result.held >= 0) {
            state.message = '쩜 ' + result.converted + '개를 옮겼어요.' +
                (result.held ? ' 보류한 ' + result.held + '개는 원본 그대로예요. 다시 시도할 수 있어요.' : '');
        } else {
            const reasons = {
                SETTINGS_REQUIRED: '② API 연결을 확인한 뒤 다시 시도해 주세요.',
                UPGRADE_BUSY: '이미 다른 곳에서 옮기고 있어요. 완료 후 목록을 확인해 주세요.',
                UPGRADE_FAILED: '옮기지 못한 쩜은 원본 그대로예요. 다시 시도해 주세요.',
                STORAGE_CHANGED: '쩜통이 바뀌어 중단했어요. 연결을 다시 확인해 주세요.'
            };
            state.message = Object.hasOwn(reasons, result?.code) ? reasons[result.code] : '이전 결과를 확인하지 못했어요. 목록을 확인해 주세요.';
        }
    } catch {
        state.message = submitted ? '결과를 확인하지 못했어요. 다시 시도하기 전에 목록을 확인해 주세요.' :
            '쩜통 연결을 확인하지 못했어요. 연결 후 다시 시도해 주세요.';
    } finally {
        if (submitted && current()) await this.loadLocalServerData().catch(() => {});
        state.busy = false;
        this.render();
    }
};

HAEMA_CONSOLE.loadLocalServerData = async function({ background = false } = {}) {
    const scope = this.getConversationScope();
    if (!scope) throw new Error('연결된 저장소를 확인해 주세요.');
    const epoch = this.conversationScopeEpoch;
    const readId = ++this.memoryListReadId;
    this.memoryListStatus = 'loading';
    if (!background) this.render();
    try {
        await this.verifyConversationScope(scope);
        const response = await HAEMA_LOCAL_CONNECTION.request('memory.list', { ownerId: scope.ownerId });
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || '저장소를 읽을 수 없습니다.');
        if (!Array.isArray(data?.jjums)) throw new Error('기억 목록을 확인하지 못했어요.');
        await this.verifyConversationScope(scope);
        if (epoch !== this.conversationScopeEpoch || !HAEMA_CONVERSATION_SESSION.sameScope(scope, this.getConversationScope())) throw new Error('저장소가 바뀌어 이전 목록은 적용하지 않았어요.');
        if (readId === this.memoryListReadId) this.updateJJumList(data.jjums, data.upgradeCount);
        return this.allJJums;
    } catch (error) {
        if (readId === this.memoryListReadId) {
            this.memoryListStatus = 'unavailable';
            this.render();
        }
        throw error;
    }
};

// 쩜 목록 업데이트 함수
HAEMA_CONSOLE.updateJJumList = function(jjums, upgradeCount) {
    this.upgradeOffer = Array.isArray(jjums) && Number.isSafeInteger(upgradeCount) && upgradeCount > 0
        ? { scope: this.getConversationScope(), epoch: this.conversationScopeEpoch, count: upgradeCount } : null;
    this.memoryListReadId += 1;
    this.memoryListStatus = Array.isArray(jjums) ? 'ready' : 'unread';
    this.allJJums = jjums ?? [];
    this.render();
};

// ===== 연쇄적 쩜선 확장 ===== 지움



HAEMA_CONSOLE.findMentionedJJums = function(inputValue) {
    const lowerInput = inputValue.toLowerCase();
    const mentioned = [];

    this.allJJums.forEach(jjum => {
        const name = (jjum.jjumName || '').toLowerCase();
        const aliases = (jjum.aliases || []).map(a => a.toLowerCase());

        if (lowerInput.includes(name) || aliases.some(a => lowerInput.includes(a))) {
            mentioned.push(jjum);
        }
    });

    return mentioned;
};


//HAEMA_CONSOLE.inferSeonLabel - 지움.


//HAEMA_CONSOLE.createDerivativeJJums 지움.

// ===== 다정한 대화 가이드 제공 ===== 지움.

//HAEMA_CONSOLE.generateHostPreview = 지움.


HAEMA_CONSOLE.mount = async function() {
    this.mounting = true;
    document.addEventListener('pointerdown', this.holdCompositionClick, true);
    // API 키 모달 분리 파일에 콘솔 참조를 전달한다.
    // 분리 파일에서 저장 완료 후 상태 텍스트 갱신이나 render() 호출 시 사용한다.
    if (typeof HAEMA_API_KEY_MODAL !== "undefined" && typeof HAEMA_API_KEY_MODAL.setConsole === "function") {
        HAEMA_API_KEY_MODAL.setConsole(HAEMA_CONSOLE);
    }

    // 저장소 모달 분리 파일에 콘솔 참조를 전달한다.
    if (typeof HAEMA_STORAGE_MODAL !== "undefined" && typeof HAEMA_STORAGE_MODAL.setConsole === "function") {
        HAEMA_STORAGE_MODAL.setConsole(HAEMA_CONSOLE);
    }

    const subscribeProgress = () => HAEMA_LOCAL_CONNECTION.subscribeMemoryProgress?.((event, at) => this.receiveJJumProgress(event, at));
    let unsubscribeProgress = subscribeProgress();
    window.addEventListener('pagehide', () => {
        unsubscribeProgress?.();
        this.clearJJumProgress();
        this.closeTopicSession();
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            unsubscribeProgress = subscribeProgress();
            this.render();
        }
    });
    await this.init();
    let previous = null;
    const onConnectionState = state => {
        const restored = state.connection === 'connected' && (previous?.connection !== 'connected' || (previous.connectionOnly && !state.connectionOnly));
        const lost = state.connection !== 'connected' && previous?.connection === 'connected';
        const wasReady = previous?.aiReady;
        const settingsChanged = state.connection === 'connected' && previous?.connection === 'connected' &&
            (previous.runtimeMode !== state.runtimeMode || wasReady !== state.aiReady || previous.apiConfigured !== state.apiConfigured);
        previous = state;
        this.localConnectionState = state;
        if (lost || restored || state.connectionOnly || state.recovering || state.events !== 'connected') this.clearJJumProgress();
        if (lost || restored || !state.aiReady || state.settingsUpdating || state.recovering) this.modelRead = null;
        if (lost || restored || state.remembered && state.connection !== 'connected') {
            this.storageStatusUnconfirmed = this.apiStatusUnconfirmed = true;
            this.apiModelCatalogue = false;
        }
        if (this.storageIdentity && (state.connection === 'setup-required' ||
            (state.connection === 'disconnected' && !state.firstFailure &&
                (!state.remembered || state.noticeCode === 'CONNECTION_CLOSED')))) {
            // A forgotten, rejected or replaced binding no longer identifies the visible store.
            HAEMA_API_KEY_MODAL.resetConnectionForm?.();
            this.apiProfileStore = null;
            this.storageIdentity = null;
            this.allJJums = [];
            this.memoryListStatus = 'unread';
            this.selectedJJumId = null;
        }
        if (lost) {
            this.selfReviewSupported = false;
            this.selfReviewRequest = null;
            this.memoryListReadId += 1;
            this.memoryListStatus = 'unread';
            HAEMA_API_KEY_MODAL.invalidateAiConnection();
            this.storageConnected = false;
            this.confirmedApiProfile = null;
            this.apiKeyName = '';
            this.apiProfileStore = null;
            this.apiConfigured = false;
            this.apiModelCatalogue = false;
            this.introductionAvailable = false;
            this.apiStatusRequest = (this.apiStatusRequest || 0) + 1;
            globalThis.HAEMA_STORAGE_MODAL?.invalidateChecks?.();
            this.connectionRestoreTask = null;
        }
        if (state.connection !== 'connected' || !state.aiReady) {
            if (state.aiPaused) this.incrementalController?.pauseDelivery();
            else this.incrementalController?.stop();
            this.incrementalController = null;
        }
        if (state.connectionOnly) {
            this.connectionRestoreTask = null;
            this.render();
            return;
        }
        if (state.aiReady && !wasReady) this.syncConversationPending();
        this.render();
        if (restored) {
            const priorStore = this.storageIdentity;
            // A new authenticated connection owns a fresh check even if the previous one is still pending.
            // Read settings after storage.status has established which store this connection serves.
            const task = Promise.resolve(globalThis.HAEMA_STORAGE_MODAL.autoConnect({ refreshSettings: true })).then(() => {
                if (task !== this.connectionRestoreTask) return;
                if (this.storageConnected && priorStore && priorStore.storageId === this.storageIdentity?.storageId &&
                    priorStore.storageRoot === this.storageIdentity.storageRoot) {
                    globalThis.HAEMA_INTRODUCTION_MODAL?.retryLoad?.(this);
                    if (this.selectedTestHost) void globalThis.HAEMA_TEST_HOST.refresh();
                }
            }).finally(() => {
                if (task !== this.connectionRestoreTask) return;
                this.connectionRestoreTask = null;
                this.updateInputAvailability();
            });
            this.connectionRestoreTask = task;
        } else if (settingsChanged && !this.connectionRestoreTask && !this.apiStatusReadInFlight) {
            // settings.status itself publishes readiness before delivering its response to the caller.
            void this.refreshApiStatus();
        }
    };
    HAEMA_LOCAL_CONNECTION.subscribe(onConnectionState);
    if (!previous) onConnectionState(HAEMA_LOCAL_CONNECTION.status());
    await this.connectionRestoreTask;
    this.mounting = false;
    this.syncFriendGreeting();
};


HAEMA_CONSOLE.memoryDraftKey = function() {
    const scope = this.getConversationScope();
    const conversationId = scope && this.conversationSession ? this.conversationSession.ensure(scope) : null;
    return 'haema_memory_draft:' + JSON.stringify(['haema-only', scope?.storageId ?? null, scope?.ownerId ?? null, conversationId]);
};
HAEMA_CONSOLE.readMemoryDraft = function() {
    try { return sessionStorage.getItem(this.memoryDraftKey()) ?? (!this.getConversationScope() ? localStorage.getItem('haema_input') : '') ?? ''; }
    catch { return this.lastInputValue || ''; }
};
