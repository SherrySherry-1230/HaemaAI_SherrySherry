// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30: schedule host calendar pilot.
// @editedBy SherrySherry 2026-11-24
// @editedBy YAONG1230 2026-11-23: verify the active API profile only on a new model reply.
// @editedBy YAONG1230 2026-11-22
// @editedBy SherrySherry 2026-11-19
// @editedBy YAONG1230 2026-11-16
window.HAEMA_TEST_HOST = (() => {
    'use strict';
    const hosts = [
        { id: 'friend', name: '친구친구이야기해,마' }, { id: 'schedule', name: '일정기억해,마' },
        { id: 'mindfulness', name: '마음챙김해,마' }, { id: 'diet', name: '다이어트해,마' },
        { id: 'creative', name: '창작해,마' }, { id: 'pet', name: '키워달라해마해,마' }
    ];
    const sessions = new Map();
    const apiModal = () => typeof HAEMA_API_KEY_MODAL === 'undefined' ? null : HAEMA_API_KEY_MODAL;
    const sentWithProfile = new WeakMap();
    const unconnectedDrafts = new Map();
    const unconnectedNotice = '연결 전 초안을 이 탭에 보관하고 있어요. 저장소를 연결해도 자동으로 옮기거나 보내지 않아요.';
    const empty = () => ({ turns: [], draft: '', status: '', loading: false, sending: false, ready: false, uncertain: false,
        historyReady: false, hostReady: false, readinessNotice: '', calendar: null,
        calendarLoading: false, calendarError: '', calendarNotice: '', calendarBusy: false });
    const idle = empty();
    let active = null, notify = null, catalogReady = false, catalogNotice = '', catalogRequest = null;
    let finishing = null;
    const isFinishing = session => !!session && session === finishing;
    const canFinish = session => session === active || isFinishing(session);
    const httpStatus = Symbol('httpStatus');
    const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
    const valid = value => typeof value === 'string' && value.trim() === value && !!value && value.length <= 512;
    const changed = session => { if (session === active) notify?.(); };
    const scopeFields = ['storageId', 'ownerId', 'hostId', 'conversationId'];
    const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
    const errors = {
        LOCAL_QUEUE_LIMIT: '이 컴퓨터에서 처리 대기 중인 요청이 너무 많아요. (429)',
        RATE_LIMITED: '해마.ai 서버의 요청 제한에 걸렸어요. (429)',
        UPSTREAM_RATE_LIMITED: '연결한 AI 서비스의 요청 제한에 걸렸어요. (429)',
        UPSTREAM_QUOTA_EXCEEDED: '연결한 AI 서비스의 사용 가능량을 소진했어요. (429)',
        LIMIT_UNCLASSIFIED: '요청이 제한됐어요. 어느 서비스에서 제한했는지는 미확인이에요. (429)',
        LIMIT: '요청이 제한됐어요. 제한 위치는 미확인이에요. (429)',
        TIMEOUT: '서버 응답 대기 시간이 끝났어요.',
        TOO_LARGE: '요청 크기가 처리 한도를 넘었어요.',
        PREVIOUS_ATTEMPT: '이전 요청의 처리 여부가 불확실해 중복 요청을 막았어요.',
        STORAGE: '쩜통에 저장하는 중 문제가 생겼어요.',
        EVIDENCE: '쩜의 근거나 연결 관계를 확인하지 못했어요.',
        INVALID_RESULT: 'AI가 반환한 쩜의 형식을 확인하지 못했어요.',
        CONNECTION: '이 컴퓨터와의 연결을 확인해 주세요.',
        MODEL_KEY: 'AI 서비스의 인증을 확인하지 못했어요.',
        SERVICE: '서버에서 요청을 처리하지 못했어요.',
        REJECTED: '서버가 요청을 거절했어요.',
        UNCONFIRMED: '실패 원인을 확인하지 못했어요.',
        HOST_RESPONSE_INVALID: '호스트 응답 형식을 확인하지 못했어요. 대화 상태 확인으로 다시 확인해 주세요.',
        HOST_HTTP_NOT_FOUND: '호스트 연결 기능을 찾지 못했어요. 실행 프로그램을 확인한 뒤 대화 상태 확인을 눌러 주세요.',
        SESSION_UNAVAILABLE: '실행기에서 현재 세션을 확인하지 못했어요. 대화 상태 확인을 눌러 주세요.',
        SESSION_CONFLICT: '대화나 연결 상태가 바뀌었어요. 대화 상태를 다시 확인해 주세요.',
        SERVICE_UNAVAILABLE: '지금은 서비스를 이용할 수 없어요. 잠시 후 다시 시도해 주세요.',
        ACCESS_DENIED: '요청 권한을 확인하지 못했어요. 쩜통 연결과 API 설정을 확인해 주세요.',
        MODEL_KEY_REQUIRED: '연결된 AI의 API 키를 확인하지 못했어요. API 설정을 확인해 주세요.',
        AI_PAUSED: 'AI가 일시 정지되어 있어요. AI를 시작한 뒤 다시 시도해 주세요.',
        INVALID_INPUT: '실행기가 요청 형식을 확인하지 못했어요.',
        CONNECTION_UNAVAILABLE: '실행기와 연결하지 못했어요. 쩜통 연결을 확인해 주세요.',
        CONNECTION_EXPIRED: '실행기와의 연결이 만료됐어요. 쩜통을 다시 연결해 주세요.',
        CONNECTION_CLOSED: '실행기와의 연결이 끊겼어요. 쩜통을 다시 연결해 주세요.',
        CONNECTION_ABORTED: '실행기 응답을 기다리던 중 요청이 중단됐어요.',
        LOCAL_WEB_ACCESS_UNAVAILABLE: '로컬 실행기 연결을 확인해 주세요.',
        UNAVAILABLE: '호스트 대화 준비를 확인하지 못했어요. 연결 상태를 다시 확인해 주세요.',
        SERVICE_PREPARATION_UNAVAILABLE: ['windows', 'macos'].includes(globalThis.HAEMA_STORAGE_DOWNLOADS?.detectPlatform?.())
            ? '대화 서비스에 연결하지 못했어요. 상단의 🤖AI🤖시작하기▶️ 버튼을 누르고 실행기에서 쩜통을 확인한 뒤 다시 시도해 주세요.'
            : '대화 서비스에 연결하지 못했어요. 이 컴퓨터의 해마.ai 실행 프로그램에서 대화 모드를 확인한 뒤 다시 시도해 주세요.',
        INTRODUCTION_ANALYSIS_FAILED: '저장된 자기소개를 반영하지 못했어요.',
        INTRODUCTION_CONFLICT: '자기소개나 쩜통이 바뀌었어요. 저장된 소개를 다시 확인해 주세요.',
        INTRODUCTION_STORAGE: '쩜통에서 자기소개를 처리하지 못했어요. 쩜통 연결과 저장 공간을 확인해 주세요.',
        INTRODUCTION_TOO_LONG: '저장된 자기소개가 길어 분석하지 못했어요. ③ 자기소개에서 내용을 줄여 주세요.',
        INTRODUCTION_USER_JJUM_PENDING: '자기소개가 사용자 쩜에 반영되기를 기다리고 있어요. ③ 자기소개에서 저장 상태를 확인해 주세요.',
        HOST_MEMORY_PROCESSING_FAILED: '이 메시지의 기억 처리를 완료하지 못했어요. 대화 기록은 쩜통에 남아 있어요.',
        HOST_MEMORY_CANCELLED: '쩜 처리 시간이 초과됐어요. 메시지는 쩜통에 남아 있어요.',
        HOST_MEMORY_UNAVAILABLE: '쩜 처리 서비스의 응답을 받지 못했어요. 메시지는 보관했어요.',
        HOST_MEMORY_REJECTED: '쩜 처리 요청을 완료하지 못했어요. 메시지는 보관했어요.',
        HOST_STORAGE_FAILED: '기기의 쩜 저장을 완료하지 못했어요. 쩜통 연결과 저장 공간을 확인해 주세요.',
        MEMORY_RESPONSE_INVALID: '기억 추출 결과의 형식이 맞지 않아 답변을 만들지 못했어요. 메시지는 쩜통에 남아 있어요.',
        MODEL_ACCESS_DENIED: '모델 요청 권한을 확인하지 못했어요. API 키의 모델 사용 권한과 실행 프로그램의 서비스 연결을 확인해 주세요.',
        MODEL_REQUEST_REJECTED: '모델이 대화 요청을 거절했어요. API 설정에서 대화에 사용할 수 있는 모델을 선택해 주세요.',
        MODEL_LIMIT_REACHED: '모델 요청 한도에 도달했어요. 서비스의 사용 가능량을 확인해 주세요.',
        MODEL_UNAVAILABLE: '모델 서비스의 응답을 받지 못했어요. 네트워크와 서비스 상태를 확인해 주세요.',
        HOST_MODEL_FAILED: '호스트가 이 메시지에 대한 답변을 만들지 못했어요. 모델 설정을 확인해 주세요.',
        HOST_MODEL_EMPTY_RESPONSE: '모델이 빈 답변을 반환했어요. 메시지는 쩜통에 남아 있어요.',
        HOST_MODEL_INCOMPLETE_RESPONSE: '모델 답변이 끝나기 전에 출력이 중단됐어요. 메시지는 쩜통에 남아 있어요.',
        HOST_MODEL_CANCELLED: '모델 응답 대기가 끝났어요. 메시지는 쩜통에 남아 있어요.',
        AI_NOT_CONFIGURED: 'API 설정을 확인한 뒤 다시 보내 주세요.',
        CONNECTION_REQUIRED: '이 컴퓨터의 실행 프로그램을 연결해 주세요. 작성한 내용은 보존했어요.',
        HOST_INTRODUCTION_CHANGED: '자기소개가 변경됐어요. 새 메시지를 보내면 최신 소개를 참고해요.',
        HOST_STORAGE_CHANGED: '저장소가 바뀌었어요. 원래 저장소를 다시 연결해 주세요.',
        HOST_CONVERSATION_BUSY: '이 호스트의 이전 메시지를 처리하고 있어요. 상태를 확인해 주세요.',
        HOST_TURN_INTERRUPTED: '이전 실행이 중단됐어요. 기록은 유지하며 자동으로 다시 보내지 않아요.',
        HOST_INPUT_TOO_LONG: '메시지가 너무 길어요. 나눠서 보내 주세요.',
        HOST_CONTEXT_LIMIT: '이 대화의 처리 한도에 도달했어요. 기록을 보존하고 서버 설정을 확인해 주세요.',
        CALENDAR_NOT_CONFIGURED: 'Google Calendar 연결 설정이 아직 준비되지 않았어요.',
        CALENDAR_REAUTH_REQUIRED: 'Google 계정을 다시 연결해 주세요.'
    };
    // Only constant labels may reach diagnostics. Never log a payload, exception or identifier.
    const knownCode = code => typeof code === 'string' && (code === 'AI_SETUP_REQUIRED' || Object.hasOwn(errors, code)) ? code : 'UNKNOWN';
    const message = code => code === 'AI_SETUP_REQUIRED'
        ? globalThis.HAEMA_CONSOLE.setupModeNotice()
        : errors[knownCode(code)] || '처리 상태를 확인하지 못했어요. 기록을 보존했으니 상태를 다시 확인해 주세요.';
    function preparationFailure(code, status) {
        if (knownCode(code) !== 'UNKNOWN') return message(code);
        if (status === 429) return message('LIMIT_UNCLASSIFIED');
        if (status === 408 || status === 504) return message('TIMEOUT');
        const http = Number.isInteger(status) && status >= 400 && status <= 599 ? ' (HTTP ' + status + ')' : '';
        return '실행기에서 원인을 확인하지 못했어요.' + http;
    }
    function deliveryInfo(session, turnId, journalCode) {
        const send = session.delivery?.turnId === turnId ? session.delivery : null;
        const parts = [];
        if (send) {
            parts.push('host.conversation.send', send.status ? 'HTTP ' + send.status : 'HTTP 응답 미확인');
            if (send.code) parts.push(send.code);
        }
        if (journalCode !== undefined) parts.push('기록 ' + knownCode(journalCode));
        return parts.join(' · ');
    }
    function restoreUnconfirmed(session) {
        if (session.pending && !session.draft && session.draftRevision === session.pending.draftRevision) {
            session.draft = session.pending.text;
            persist(session);
        }
    }
    function updateReady(session) {
        if (!session.scope) { session.ready = false; return; }
        const available = catalogReady && session.hostReady && session.historyReady && !session.persistenceFailed;
        session.needsGreeting = available && session.friendGreeting && !session.greeting &&
            !session.records.length && !session.pending && !session.queue.length;
        session.ready = available && !session.needsGreeting && !session.greetingBusy;
        if (!session.ready) session.status = catalogNotice || session.readinessNotice || session.status;
    }
    function persist(session) {
        if (session.unconnected && session.savedDraftUnreadable) throw new Error('saved draft unavailable');
        sessionStorage.setItem(session.key, JSON.stringify({ draft: session.draft, draftRevision: session.draftRevision,
            pending: session.pending || null, queue: session.queue || [], groups: session.groups ? [...session.groups] : [] }));
    }
    async function request(operation, input = {}, allowAccepted = false, signal) {
        let status = null;
        const fail = code => Object.assign(new Error('request failed'), { code: knownCode(code), status });
        const connection = globalThis.HAEMA_LOCAL_CONNECTION;
        if (typeof connection?.request !== 'function') throw fail('CONNECTION_REQUIRED');
        const response = await connection.request(operation, input, { signal: signal ?? AbortSignal.timeout(operation === 'host.conversation.send' ? 120000 : 30000) });
        if (Number.isInteger(response.status) && response.status >= 100 && response.status <= 599) status = response.status;
        const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
        if (contentType !== 'application/json' && !/^application\/[a-z0-9.+-]+\+json$/.test(contentType || '')) {
            throw fail(response.status === 404 ? 'HOST_HTTP_NOT_FOUND' : 'HOST_RESPONSE_INVALID');
        }
        let result;
        try { result = await response.json(); } catch { throw fail('HOST_RESPONSE_INVALID'); }
        if (!object(result)) throw fail('HOST_RESPONSE_INVALID');
        if (!response.ok || result.success !== true) throw fail(response.status === 404 ? 'HOST_HTTP_NOT_FOUND' :
            response.status === 429 && knownCode(result.error?.code || result.code) === 'UNKNOWN' ? 'LIMIT_UNCLASSIFIED' :
            result.error?.code || result.code);
        if (response.status !== 200 && !(allowAccepted && response.status === 202)) throw fail('HOST_RESPONSE_INVALID');
        Object.defineProperty(result, httpStatus, { value: response.status });
        return result;
    }
    function getUnconnectedDraft(hostId) {
        if (!hosts.some(host => host.id === hostId)) return null;
        if (unconnectedDrafts.has(hostId)) return unconnectedDrafts.get(hostId);
        const key = 'haema_host_unconnected_v1:' + hostId;
        const session = { ...empty(), key, scope: null, unconnected: true, draftRevision: 0,
            pending: null, records: [], persistenceFailed: false, status: unconnectedNotice };
        try {
            const saved = JSON.parse(sessionStorage.getItem(key) || '{"draft":"","draftRevision":0}');
            if (!object(saved) || typeof saved.draft !== 'string' || !Number.isSafeInteger(saved.draftRevision) || saved.draftRevision < 0) {
                throw new Error('invalid saved draft');
            }
            session.draft = saved.draft;
            session.draftRevision = saved.draftRevision;
        } catch {
            session.savedDraftUnreadable = true;
            session.persistenceFailed = true;
            session.status = '기존 초안을 읽지 못했어요. 기존 보관 내용은 유지하고 새 입력은 열린 화면에서만 보관해요.';
        }
        unconnectedDrafts.set(hostId, session);
        return session;
    }
    function getSession(scope, hostId) {
        if (!scope || !valid(scope.storageId) || !valid(scope.ownerId) || !hosts.some(host => host.id === hostId)) return null;
        const baseKey = 'haema_host_v1:' + JSON.stringify([scope.storageId, scope.ownerId, hostId]);
        const idKey = baseKey + ':conversation';
        let conversationId = localStorage.getItem(idKey);
        if (conversationId === null) {
            conversationId = crypto.randomUUID();
            localStorage.setItem(idKey, conversationId);
        }
        if (!valid(conversationId)) throw new Error('invalid saved conversation');
        const key = baseKey + ':draft:' + conversationId;
        if (sessions.has(key)) return sessions.get(key);
        const saved = JSON.parse(sessionStorage.getItem(key) || sessionStorage.getItem(baseKey) || '{"draft":"","pending":null}');
        if (!object(saved) || typeof saved.draft !== 'string' || (saved.pending && (!valid(saved.pending.turnId) || typeof saved.pending.text !== 'string' ||
            (hostId === 'schedule' && !valid(saved.pending.timeZone))))) throw new Error('invalid saved draft');
        const queue = saved.queue ?? [];
        if (!Array.isArray(queue) || queue.some(item => !object(item) || !valid(item.turnId) ||
            typeof item.text !== 'string' || !item.text.trim() || !Number.isSafeInteger(item.draftRevision) ||
            (hostId === 'schedule' ? !valid(item.timeZone) : item.timeZone !== undefined) || item.turnId === saved.pending?.turnId) ||
            new Set(queue.map(item => item.turnId)).size !== queue.length) throw new Error('invalid saved queue');
        const session = { ...empty(), key, queue, queuePaused: queue.length > 0, scope: { storageId: scope.storageId, ownerId: scope.ownerId, hostId, conversationId },
            groups: new Map(Array.isArray(saved.groups) ? saved.groups.filter(pair => Array.isArray(pair) &&
                valid(pair[0]) && Array.isArray(pair[1]) && pair[1].every(n => Number.isSafeInteger(n) && n > 0)) : []),
            storageScope: { ...scope }, draft: saved.draft, draftRevision: Number.isSafeInteger(saved.draftRevision) ? saved.draftRevision : 0,
            pending: saved.pending || null, records: [], pollCount: 0, persistenceFailed: false };
        if (globalThis.HAEMA_TOKEN_USAGE) session.usage = globalThis.HAEMA_TOKEN_USAGE.create({ key: key + ':usage' });
        sessions.set(key, session);
        return session;
    }
    // The turn journal is authoritative for writes. A changed list size cannot
    // distinguish new memories from updates, retries, or other open sessions.
    const count = value => Number.isSafeInteger(value) && value >= 0;
    function readV5Outcome(value) {
        if (!object(value) || !count(value.savedCount) || !count(value.pendingCount)) return null;
        const expected = value.pendingCount > 0
            ? (value.savedCount > 0 ? 'partial' : 'needs_information')
            : (value.savedCount > 0 ? 'saved' : 'no_candidates');
        if (value.status !== expected) return null;
        return { status: value.status, savedCount: value.savedCount, pendingCount: value.pendingCount };
    }
    function memoryResultText(memory) {
        const outcome = readV5Outcome(memory?.v5);
        if (!outcome) return '';
        const label = { saved: '저장 완료', partial: '일부 처리 미완료', needs_information: '추가 정보 필요', no_candidates: '후보 없음' }[outcome.status];
        return `v5 쩜 · ${label} · 저장 ${outcome.savedCount}개 · 정보 보완 대기 ${outcome.pendingCount}개`;
    }
    function readTiming(value) {
        if (!object(value)) return {};
        return Object.fromEntries(['memoryMs', 'replyMs', 'totalMs']
            .filter(key => Number.isSafeInteger(value[key]) && value[key] >= 0)
            .map(key => [key, value[key]]));
    }
    function readMemoryOutcome(memory) {
        if (!object(memory)) return null;
        if (memory.status === 'failed' && memory.success === false && memory.storedCount === 0) return { status: 'failed', storedCount: 0,
            ...(['INVALID_RESULT', 'EVIDENCE'].includes(memory.reason) ? { reason: message(memory.reason) } : {}) };
        const result = {};
        const v5 = readV5Outcome(memory.v5);
        if (v5) result.v5 = v5;
        const intro = memory.introduction;
        if (object(intro) && ['ready', 'partial', 'failed', 'pending'].includes(intro.status) &&
            Number.isSafeInteger(intro.revision) && intro.revision > 0) {
            result.introduction = { status: intro.status,
                ...(intro.code === 'INTRODUCTION_TOO_LONG' ? { tooLong: true } : {}),
                ...(count(intro.storedCount) ? { storedCount: intro.storedCount } : {}) };
        }
        if (!['saved', 'partial', 'none', 'deferred'].includes(memory.status) || !count(memory.storedCount)) return result.introduction || v5 ? result : null;
        Object.assign(result, { status: memory.status, storedCount: memory.storedCount });
        for (const field of ['draftCount', 'failedSummaries', 'pending']) if (count(memory[field])) result[field] = memory[field];
        if (result.pending > 0 && object(memory.pendingReasons)) {
            result.pendingReasons = Object.fromEntries(['draft', 'review', 'evidence', 'content']
                .filter(key => count(memory.pendingReasons[key]) && memory.pendingReasons[key] > 0)
                .map(key => [key, memory.pendingReasons[key]]));
        }
        if (count(memory.rejectedDraftCount) && memory.rejectedDraftCount <= result.draftCount) result.rejectedDraftCount = memory.rejectedDraftCount;
        if (count(memory.createdCount) && count(memory.updatedCount) && memory.createdCount + memory.updatedCount === memory.storedCount) {
            result.createdCount = memory.createdCount;
            result.updatedCount = memory.updatedCount;
        }
        return result;
    }
    function failureMessage(session, turn) {
        const sendCode = session.delivery?.turnId === turn.turnId ? session.delivery.code : null;
        const journalCode = knownCode(turn.error?.code);
        const generic = code => !code || code === 'UNKNOWN' || code === 'UNAVAILABLE';
        const code = generic(journalCode) ? sendCode : journalCode;
        if (generic(code) && session.scope.hostId === 'friend' && !session.friendTurns) {
            return '메시지는 쩜통에 남아 있어요. 이 실행기에서는 답변이 멈춘 단계를 확인할 수 없어요. 새 실행기로 연결해 주세요.';
        }
        const stage = Number.isSafeInteger(turn.timing.replyMs) ? '답변 생성' :
            Number.isSafeInteger(turn.timing.memoryMs) ? '쩜 처리' : '';
        return '메시지 접수 완료 · AI 답변 없음. ' + (stage ? stage + ' 단계 · ' : '') + (generic(code)
            ? '메시지는 쩜통에 남아 있어요. 대화 상태 확인을 누르면 다시 보내지 않고 연결과 기록을 확인해요.' : message(code));
    }
    function accept(session, result) {
        if (!scopeFields.every(key => result[key] === session.scope[key]) || !Array.isArray(result.turns) ||
            !result.turns.every(turn => object(turn) && valid(turn.turnId) && typeof turn.text === 'string' && (['pending', 'complete', 'failed'].includes(turn.state) || (session.scope.hostId === 'friend' && turn.state === 'listened')) &&
                (turn.state !== 'complete' || typeof turn.reply?.text === 'string')) ||
            new Set(result.turns.map(turn => turn.turnId)).size !== result.turns.length) throw Object.assign(new Error('invalid host response'), { code: 'HOST_RESPONSE_INVALID' });
        const pendingTurn = session.pending && result.turns.find(turn => turn.turnId === session.pending.turnId);
        if (pendingTurn && (pendingTurn.text !== session.pending.text ||
            (session.pending.timeZone !== undefined && pendingTurn.timeZone !== undefined && pendingTurn.timeZone !== session.pending.timeZone))) throw new Error('turn conflict');
        if (result[httpStatus] === 202 && (!pendingTurn || pendingTurn.state !== 'pending')) throw Object.assign(new Error('invalid accepted response'), { code: 'HOST_RESPONSE_INVALID' });
        if (session.queue.some(item => result.turns.some(turn => turn.turnId === item.turnId))) {
            throw Object.assign(new Error('queue conflict'), { code: 'HOST_RESPONSE_INVALID' });
        }
        if (session.scope.hostId === 'friend') {
            if (result.greeting != null) {
                const { text, at } = result.greeting;
                if (typeof text !== 'string' || !text.trim() || !Number.isSafeInteger(at) || at < 0) {
                    throw Object.assign(new Error('invalid greeting'), { code: 'HOST_RESPONSE_INVALID' });
                }
                session.greeting = { text, at };
            }
            if (session.greeting || result.turns.length) {
                session.greetingError = '';
                session.profileAnalysisFailed = false;
            }
            for (const turn of result.turns) {
                if (Array.isArray(turn.fragments) && turn.fragments.length <= 24 && turn.fragments.every(x => typeof x?.text === 'string') &&
                    turn.fragments.map(x => x.text).join('\n') === turn.text) {
                    session.groups.set(turn.turnId, turn.fragments.map(x => x.text.length));
                }
            }
        }
        session.memoryProgress = Array.isArray(result.memoryProgress) ? result.memoryProgress : null;
        session.records = result.turns.map(turn => ({ turnId: turn.turnId, text: turn.text, state: turn.state,
            memory: readMemoryOutcome(turn.memory), timing: readTiming(turn.timing),
            ...(turn.timeZone === undefined ? {} : { timeZone: turn.timeZone }),
            ...(turn.state === 'complete' ? { reply: { text: turn.reply.text, usage: turn.reply.usage,
                ...(Array.isArray(turn.reply.parts) && turn.reply.parts.every(validPart => typeof validPart === 'string') &&
                    turn.reply.parts.join('\n\n') === turn.reply.text ? { parts: turn.reply.parts } : {}) } } : {}),
            ...(turn.error ? { error: { code: knownCode(turn.error.code) } } : {}), ...(turn.calendar ? { calendar: turn.calendar } : {}) }));
        session.turns = session.records.flatMap(turn => [{ role: 'user', content: turn.text, turnId: turn.turnId },
            ...(turn.state === 'complete' && turn.reply.text ? (turn.reply.parts || [turn.reply.text]).map((content, i, pieces) => ({
                role: 'assistant', content, turnId: turn.turnId, continued: i < pieces.length - 1
            })) : []),
            ...(turn.state === 'failed' ? [{ role: 'status', turnId: turn.turnId,
                content: failureMessage(session, turn), diagnostic: deliveryInfo(session, turn.turnId, turn.error?.code ?? 'UNKNOWN') }] : [])]);
        if (session.greeting) session.turns.unshift({ role: 'assistant', content: session.greeting.text });
        for (const turn of result.turns) {
            const envelope = turn.tokenUsage ?? turn.memory;
            if (!envelope?.tokenUsage || !session.usage) continue;
            if (!valid(result.memoryConversationId)) {
                session.usageWarning = '해마 사용량의 대화 범위를 확인하지 못했어요. 확인되지 않은 값은 합산하지 않아요.';
                continue;
            }
            const usageRequest = { ownerId: session.scope.ownerId, conversationId: result.memoryConversationId,
                turns: envelope.tokenUsage.utteranceIds?.map(utteranceId => ({ utteranceId })) || [] };
            const outcome = session.usage.record(session.storageScope, usageRequest, envelope.tokenUsage, {
                conversationUsage: envelope.conversationUsage,
                ...(envelope.persistence === undefined ? {} : { usagePersistence: { status: envelope.persistence } })
            });
            if (outcome.ok) session.usage.focus(session.storageScope, usageRequest);
            else session.usageWarning = '이 호스트의 해마 사용량을 확인하지 못했어요. 호스트 답변 토큰은 합산하지 않아요.';
        }
        if (session.pending) {
            const found = result.turns.find(turn => turn.turnId === session.pending.turnId);
            if (found && found.text !== session.pending.text) throw new Error('turn conflict');
            if (found) {
                if (session.draft === session.pending.text && session.draftRevision === session.pending.draftRevision) {
                    session.draft = ''; session.draftRevision += 1;
                }
                if (found.state === 'complete' && found.reply?.text && found.reply.usage?.scope === 'host' &&
                    [found.reply.usage.inputTokens, found.reply.usage.outputTokens, found.reply.usage.totalTokens]
                        .some(count => Number.isSafeInteger(count) && count > 0) && sentWithProfile.has(session.pending)) {
                    HAEMA_API_KEY_MODAL.confirmAiConnection(sentWithProfile.get(session.pending));
                }
                if (found.state === 'failed') {
                    pauseQueue(session);
                    console.warn('[해마.ai] 답변 실패', deliveryInfo(session, found.turnId, found.error?.code ?? 'UNKNOWN'));
                }
                if (found.state !== 'pending') session.pending = null;
                session.uncertain = false;
                persist(session);
            } else {
                session.uncertain = true;
                restoreUnconfirmed(session);
            }
        }
        session.sending = result.turns.some(turn => turn.state === 'pending') || !!session.pending;
        if (session === active && pendingTurn?.state === 'complete' && pendingTurn.memory?.introduction?.status === 'ready') {
            void globalThis.HAEMA_INTRODUCTION_MODAL?.refreshSavedName?.(globalThis.HAEMA_CONSOLE);
        }
        const pendingCalendar = result.turns.find(turn => turn.state === 'pending' && calendarState(session, turn));
        const calendarMessage = pendingCalendar && ({
            pending: 'Google 처리 결과를 확인하고 있어요. 확인될 때까지 같은 일정을 새로 등록하지 않아요.',
            not_connected: '이 일정 요청은 아직 처리되지 않았어요.',
            reauth_required: 'Google 계정을 다시 연결해야 해요. 재연결 후 대화 상태를 확인해 주세요.',
            conflict: '일정이 달라져 확인이 필요해요. 변경을 완료하지 않았어요.',
            failed: 'Google 일정을 처리하지 못했어요. 등록·변경 완료가 아니에요.'
        }[pendingCalendar.calendar.state]);
        session.status = session.uncertain ? '전송 여부를 확인 중이에요. 상태 확인 후 같은 요청으로 다시 시도할 수 있어요.' :
            calendarMessage || (session.sending ? '호스트가 답변을 작성하고 있어요.' : '');
        session.historyReady = true;
        updateReady(session);
        if (isFinishing(session) && !session.sending) {
            void globalThis.HAEMA_CONSOLE?.refreshHostMemoryList?.(session);
        }
        const needsAccount = calendarRequest(session);
        if (session === active && needsAccount && session.calendarCheckedTurn !== needsAccount.turnId) {
            session.calendarCheckedTurn = needsAccount.turnId;
            void calendarStatus(session);
        }
    }
    function schedulePoll(session) {
        clearTimeout(session.timer);
        if (!canFinish(session)) return;
        if (!session.records.some(turn => turn.state === 'pending')) return;
        if (session.records.some(turn => turn.state === 'pending' &&
            ['not_connected', 'reauth_required'].includes(calendarState(session, turn)))) return;
        if (++session.pollCount > 180) { session.status = '처리가 계속되고 있어요. 잠시 뒤 상태를 다시 확인해 주세요.'; return; }
        session.timer = setTimeout(() => refresh(session, false), 1000);
    }
    async function checkHostReady(session) {
        session.hostReady = false;
        const awaitingSetup = session.scope.hostId === 'friend' && globalThis.HAEMA_CONSOLE?.isConversationReady?.() === false;
        session.refreshWhenReady = awaitingSetup;
        session.readinessNotice = '호스트 대화 준비를 확인하고 있어요.';
        try {
            const { storageId, ownerId, hostId } = session.scope;
            const scope = { storageId, ownerId, hostId };
            const result = await request('host.status', scope);
            if (!Object.entries(scope).every(([key, value]) => result[key] === value) || result.ready !== true) {
                throw Object.assign(new Error('invalid readiness'), { code: 'HOST_RESPONSE_INVALID' });
            }
            session.inputSnapshots = result.inputSnapshots === true;
            session.friendTurns = hostId === 'friend' && result.friendTurns === true;
            session.friendGreeting = hostId === 'friend' && result.friendGreeting === true;
            session.friendDialogue = hostId === 'friend' && result.friendDialogue === true;
            session.collectTurns = hostId === 'friend' && (session.friendTurns || session.inputSnapshots);
            session.hostReady = true;
            session.readinessNotice = '';
            return true;
        } catch (error) {
            session.readinessNotice = message(error.code);
            if (error.code !== 'AI_SETUP_REQUIRED') session.readinessNotice += ' 대화 상태 확인을 눌러 다시 확인해 주세요.';
            return false;
        } finally { updateReady(session); }
    }
    async function greet(retry = false) {
        const session = active;
        const app = globalThis.HAEMA_CONSOLE;
        const epoch = app?.conversationScopeEpoch;
        const current = () => active === session && app.selectedTestHost === 'friend' &&
            epoch === app.conversationScopeEpoch && app.isConversationReady() &&
            globalThis.HAEMA_CONVERSATION_SESSION.sameScope(session.storageScope, app.getConversationScope());
        if (!session?.needsGreeting || session.greetingBusy || session.refreshing || !current()) return;
        if (session.greetingError) {
            // The reply may already be in the journal. Keep the error until a deliberate retry confirms it is absent.
            if (!retry || !await refresh(session) || !current() || !session.needsGreeting || session.greetingBusy ||
                app.modalMode || document.querySelector('dialog[open], .modal-overlay.active')) return;
            session.greetingError = '';
        }
        session.greetingBusy = true;
        const controller = new AbortController();
        let dialog, timeout, scopeCheck;
        try {
            dialog = globalThis.HAEMA_INTRODUCTION_MODAL.preparationDialog();
            document.body.append(dialog);
            dialog.showModal();
            changed(session);
            const interrupted = new Promise((_, reject) => {
                timeout = setTimeout(() => reject({ code: 'TIMEOUT' }), 120000);
                scopeCheck = setInterval(() => {
                    if (!current()) reject({ code: 'HOST_STORAGE_CHANGED' });
                }, 250);
            });
            const review = app.selfReviewRequest;
            const failedReview = review?.state === 'failed' && !review.tooLong &&
                globalThis.HAEMA_CONVERSATION_SESSION.sameScope(session.storageScope, review.scope);
            const input = retry && (session.profileAnalysisFailed || failedReview)
                ? { ...session.scope, retryProfile: true } : session.scope;
            const result = await Promise.race([
                request('host.conversation.greet', input, false, controller.signal), interrupted
            ]);
            if (!current()) throw { code: 'HOST_STORAGE_CHANGED' };
            if (!result.greeting && !result.turns?.length) throw { code: 'HOST_RESPONSE_INVALID' };
            accept(session, result);
            schedulePoll(session);
            void globalThis.HAEMA_INTRODUCTION_MODAL.refreshSavedName?.(app);
        } catch (error) {
            // A disconnect can race the request. Re-entering this session may read history but must not resubmit.
            session.profileAnalysisFailed = error?.code === 'INTRODUCTION_ANALYSIS_FAILED';
            session.greetingError = '첫 인사를 준비하지 못했어요. ' + preparationFailure(error?.code, error?.status);
        } finally {
            clearTimeout(timeout);
            clearInterval(scopeCheck);
            controller.abort();
            if (dialog?.open) dialog.close();
            dialog?.remove();
            session.greetingBusy = false;
            updateReady(session);
            changed(session);
        }
    }
    async function refresh(session = active, checkReadiness = true) {
        if (!session?.scope || session.refreshing || session.submitting || session.greetingBusy) return false;
        session.refreshing = true; session.loading = !session.ready; changed(session);
        try {
            if (checkReadiness) {
                session.ready = false; session.loading = true;
                await Promise.all([loadHosts(), checkHostReady(session)]);
            }
            accept(session, await request('host.conversation.get', session.scope));
            schedulePoll(session);
            return true;
        } catch (error) {
            session.historyReady = false; session.ready = false; session.status = message(error.code);
            if (session.pending) {
                session.uncertain = true;
                try { restoreUnconfirmed(session); } catch { session.persistenceFailed = true; }
            }
            return false;
        }
        finally {
            session.refreshing = false; session.loading = false; updateReady(session);
            if (session.queue?.length && (!session.ready || session.uncertain)) pauseQueue(session);
            changed(session);
            if (session.queue?.length) void drain(session);
        }
    }
    function activate(scope, hostId, onChange) {
        notify = onChange;
        try {
            const next = getSession(scope, hostId) || getUnconnectedDraft(hostId);
            if (finishing && finishing !== next) stopFinishing();
            if (finishing === next) finishing = null;
            if (next !== active) { pauseQueue(active); finishObservation(active, 'closed'); }
            active = next;
        }
        catch { finishObservation(active, 'closed'); active = null; idle.status = '대화 식별자 또는 임시 입력을 읽지 못했어요. 기존 기록을 보존하고 전송을 멈췄어요.'; changed(null); return; }
        if (!active) { idle.status = '저장소를 연결하면 호스트와 대화할 수 있어요.'; return; }
        const session = active;
        if (session.unconnected) { changed(session); return; }
        refresh(session);
    }
    function stopFinishing() {
        if (!finishing) return;
        pauseQueue(finishing);
        clearTimeout(finishing.timer);
        finishing = null;
    }
    function leaveForSolo(scope) {
        const session = active;
        if (session?.scope?.hostId !== 'friend' || !scope ||
            !globalThis.HAEMA_CONVERSATION_SESSION.sameScope(session.storageScope, scope)) return reset();
        cancelNext(session);
        finishObservation(session, 'closed');
        active = null;
        notify = null;
        // Only an explicit send can populate this queue. The separate draft stays in this tab.
        finishing = session;
        clearTimeout(session.friendTimer);
        if (session.queue.length && !session.queuePaused) void drain(session);
    }
    function reset() {
        stopFinishing();
        pauseQueue(active);
        finishObservation(active, 'closed');
        active = null; notify = null;
        for (const session of sessions.values()) clearTimeout(session.timer);
    }
    window.addEventListener?.('pagehide', () => { stopFinishing(); pauseQueue(active); finishObservation(active, 'closed'); });
    async function loadHosts() {
        if (!active?.scope) return catalogReady;
        if (catalogRequest) return catalogRequest;
        catalogRequest = (async () => {
            try {
                const result = await request('host.list');
                if (result.defaultMode !== 'haema-only' || !Array.isArray(result.modes) || result.modes.length !== 2 ||
                    !['haema-only', 'host'].every(id => result.modes.filter(item => object(item) && item.id === id &&
                        typeof item.name === 'string' && item.name.trim() && item.hostReply === (id === 'host')).length === 1) ||
                    !Array.isArray(result.hosts) || result.hosts.length !== hosts.length ||
                    !hosts.every(host => result.hosts.filter(item => object(item) && item.id === host.id && typeof item.name === 'string' && item.name.trim() && item.name.length <= 80).length === 1)) {
                    throw Object.assign(new Error('invalid host catalog'), { code: 'HOST_RESPONSE_INVALID' });
                }
                catalogReady = true; catalogNotice = '';
                return true;
            } catch (error) { catalogReady = false; catalogNotice = message(error.code); return false; }
            finally {
                idle.status = catalogNotice;
                for (const session of sessions.values()) updateReady(session);
                changed(active);
            }
        })();
        try { return await catalogRequest; } finally { catalogRequest = null; }
    }
    // At most one delivery per editor is in flight. Local sampling and sending a turn never await it.
    function deliverSnapshot(session, observer) {
        const sample = observer.pending;
        if (!sample || observer.inFlight) return;
        observer.pending = null;
        const app = globalThis.HAEMA_CONSOLE;
        const current = app?.getConversationScope?.();
        const connection = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
        // Clearing the editor already cleared its local preview. An empty search has no candidates.
        if (!sample.text.trim() || sample.text.length > 8192) return;
        if (!session.inputSnapshots || !session.hostReady || !app?.isStorageReady?.() ||
            connection?.connection !== 'connected' || !connection.aiReady || !session.scope ||
            current?.storageId !== session.scope.storageId || current?.ownerId !== session.scope.ownerId) return;
        const sent = session.friendDialogue && sample.state === 'submitted' ? session.queue.at(-1) : null;
        observer.inFlight = true;
        request('host.input.snapshot', { ...session.scope, ...sample })
            .then(result => {
                if (sent && session === active && session.queue.at(-1) === sent && sent.text === sample.text &&
                    result.inputId === sample.inputId && result.revision === sample.revision &&
                    scopeFields.every(key => result[key] === session.scope[key]) &&
                    ['wait', 'ready', 'uncertain', 'listen'].includes(result.pace)) {
                    session.pace = { last: sent, value: result.pace };
                    // A late hint must not restart a timer or dispatch an older group.
                    if (!session.sending && !session.refreshing && !session.queuePaused) void drain(session);
                }
                if (session !== active || session.observer !== observer || observer.inputId !== sample.inputId ||
                    observer.text !== sample.text || result.inputId !== sample.inputId || result.revision !== sample.revision ||
                    result.storageId !== session.scope.storageId || result.ownerId !== session.scope.ownerId ||
                    result.hostId !== session.scope.hostId || result.conversationId !== session.scope.conversationId ||
                    !['editing', 'composing', 'paused', 'inactive'].includes(observer.state) ||
                    observer.revision !== sample.revision ||
                    !Array.isArray(result.tentativeScores) || !result.tentativeScores.every(it =>
                        typeof it?.jjumId === 'string' && Number.isFinite(it.score) && it.score >= 0 && it.score <= 1)) return;
                // Local matches have IDs even when no numeric score has been computed.
                if (Array.isArray(result.tentativeCandidates)) {
                    observer.matchIds = result.tentativeCandidates.map(item => item?.jjumId)
                        .filter(id => typeof id === 'string' && id.length > 0);
                }
                session.draftRecall = {inputId: sample.inputId, text: sample.text, values: result.tentativeScores};
                app.updateHostDraftScores?.(session);
            })
            .catch(() => {}) // A snapshot failure cannot invalidate a draft or retry a turn.
            .finally(() => { observer.inFlight = false; deliverSnapshot(session, observer); });
    }
    function capture(session, observer) {
        const { inputId, revision, text, state, at } = observer;
        const sample = { inputId, revision, text, state, at };
        // Older runners also observe changes in this tab; only capable runners receive them.
        session.inputSnapshot = sample;
        observer.pending = sample;
        deliverSnapshot(session, observer);
    }
    function observe(text, state) {
        if (!active || typeof text !== 'string') return;
        const session = active;
        let observer = session.observer;
        if (!observer) {
            observer = { inputId: crypto.randomUUID(), revision: 0, sampleTimer: null, lastSampleAt: null };
            session.observer = observer;
        }
        if (observer.text === text && observer.state === state) return;
        if (observer.text !== text) {
            observer.matchIds = undefined;
            session.draftRecall = null;
            globalThis.HAEMA_CONSOLE?.updateHostDraftScores?.(session);
        }
        const editedAt = Date.now();
        Object.assign(observer, { text, state, at: editedAt, composing: state === 'composing', revision: observer.revision + 1 });
        if (session.collectTurns && session.queue.length && !session.queuePaused) {
            session.lastEdit = editedAt;
            scheduleFriend(session);
        }
        const editRevision = observer.revision;
        clearTimeout(observer.idleTimer);
        // Keep the sampling deadline while the user is still editing.
        if (observer.sampleTimer === null) {
            const sinceSample = observer.lastSampleAt === null ? 500 : editedAt - observer.lastSampleAt;
            const delay = sinceSample >= 500 || sinceSample < 0 ? 500 : 500 - sinceSample;
            observer.sampleTimer = setTimeout(() => {
                observer.sampleTimer = null;
                if (session !== active || session.observer !== observer) return;
                observer.lastSampleAt = Date.now();
                capture(session, observer);
            }, delay);
        }
        if (state === 'cleared') return;
        // The two one-shot deadlines are measured from the last edit, independently of the 500ms samples.
        observer.idleTimer = setTimeout(() => {
            if (session !== active || session.observer !== observer || observer.revision !== editRevision) return;
            clearTimeout(observer.sampleTimer);
            observer.sampleTimer = null;
            Object.assign(observer, { state: 'paused', at: Date.now(), revision: editRevision + 1 });
            capture(session, observer);
            observer.idleTimer = setTimeout(() => {
                if (session !== active || session.observer !== observer || observer.revision !== editRevision + 1) return;
                Object.assign(observer, { state: 'inactive', at: Date.now(), revision: editRevision + 2 });
                capture(session, observer);
            }, Math.max(0, editedAt + 5000 - Date.now()));
        }, 1000);
    }
    function finishObservation(session, state, text) {
        const observer = session?.observer;
        if (!observer) return;
        clearTimeout(observer.sampleTimer);
        clearTimeout(observer.idleTimer);
        Object.assign(observer, { text: text ?? observer.text, state, at: Date.now(), revision: observer.revision + 1 });
        capture(session, observer);
        observer.matchIds = undefined;
        session.draftRecall = null;
        globalThis.HAEMA_CONSOLE?.updateHostDraftScores?.(session);
        session.inputSnapshot = null;
        session.observer = null;
    }
    function setDraft(text) {
        if (!active || typeof text !== 'string') return;
        // IME can emit a final input with the same text as compositionend.
        if (text !== active.draft || active.observer?.composing) observe(text, text ? 'editing' : 'cleared');
        if (text === active.draft && !active.persistenceFailed) return;
        active.draft = text; active.draftRevision += 1;
        try {
            persist(active); active.persistenceFailed = false;
            if (active.unconnected) active.status = unconnectedNotice;
            updateReady(active);
        } catch {
            active.persistenceFailed = true; active.ready = false;
            active.status = active.unconnected ? '임시 입력을 저장하지 못했어요. 새로고침 전까지 열린 화면에서만 보관해요.' : '임시 입력을 보관하지 못해 전송을 멈췄어요.';
        }
    }
    function canSend(session) {
        const status = globalThis.HAEMA_LOCAL_CONNECTION?.status?.();
        const app = globalThis.HAEMA_CONSOLE;
        if (status?.connection === 'connected' && typeof app?.getConversationScope === 'function') {
            const current = app.getConversationScope();
            if (!app.isStorageReady() || current?.storageId !== session.scope.storageId || current.ownerId !== session.scope.ownerId) {
                session.status = '이 대화를 저장한 쩜통의 연결을 확인해 주세요. 작성한 내용은 보존했어요.';
                changed(session);
                return false;
            }
        }
        if (status?.connection === 'connected' && status.aiReady === true) return true;
        session.status = message(status?.connection !== 'connected' ? 'CONNECTION_REQUIRED' :
            status.runtimeMode === 'setup-only' ? 'AI_SETUP_REQUIRED' : 'AI_NOT_CONFIGURED');
        changed(session);
        return false;
    }
    async function deliver(session) {
        if (session.submitting || !session.pending || !canSend(session)) return false;
        let readBack = false;
        const delivery = session.delivery = { turnId: session.pending.turnId, status: null, code: null };
        session.submitting = true; session.sending = true; session.status = '메시지를 보내고 있어요.'; changed(session);
        try {
            const { turnId, text, timeZone } = session.pending;
            const { fragments, listenOnly } = session.pending;
            const payload = { ...session.scope, turnId, text, ...(timeZone === undefined ? {} : { timeZone }),
                ...(session.friendDialogue && fragments ? { fragments, ...(listenOnly ? { listenOnly: true } : {}) } : {}) };
            const result = await request('host.conversation.send', payload, true);
            delivery.status = result[httpStatus];
            accept(session, result);
            scheduleNext(session, result.continuation);
            schedulePoll(session);
            return true;
        } catch (error) {
            if (Number.isInteger(error?.status) && error.status >= 100 && error.status <= 599) delivery.status = error.status;
            delivery.code = knownCode(error?.code);
            console.warn('[해마.ai] 전송 확인 필요', deliveryInfo(session, delivery.turnId));
            session.uncertain = true; session.status = message(delivery.code);
            readBack = true;
            return false;
        } finally {
            session.submitting = false;
            if (readBack && canFinish(session)) await refresh(session, false);
            if (session.uncertain) pauseQueue(session);
            changed(session);
            void drain(session);
        }
    }
    function pauseQueue(session) {
        if (!session) return;
        cancelNext(session);
        clearTimeout(session.friendTimer);
        if (session.queue?.length) session.queuePaused = true;
    }
    // Keep the Enter boundaries for display. Only submitted text goes into a reply.
    function fragments(turnId, text) {
        const lengths = active?.groups?.get(turnId);
        if (!lengths?.length) return [text];
        let start = 0;
        const parts = lengths.map(n => {
            const part = text.slice(start, start + n);
            start += n + 1;
            return part;
        });
        return parts.join('\n') === text ? parts : [text];
    }
    // These limits govern local presentation. Draft snapshots never trigger a reply.
    function cancelNext(session) {
        clearTimeout(session.nextTimer);
        session.nextPart = null;
    }
    function scheduleNext(session, cursor) {
        cancelNext(session);
        if (!cursor || !session.friendDialogue || session !== active || session.queue.length ||
            !valid(cursor.cursor) || cursor.turnId !== session.records.at(-1)?.turnId) return;
        const parts = session.records.at(-1)?.reply;
        const shown = parts?.parts?.at(-1) || parts?.text || '';
        session.nextPart = cursor;
        const wait = Math.min(3200, 850 + Array.from(shown).length * 38);
        const show = async () => {
            if (session.nextPart !== cursor || session !== active || session.queue.length || session.pending ||
                session.queuePaused || !session.ready || session.records.at(-1)?.turnId !== cursor.turnId ||
                !canSend(session)) return cancelNext(session);
            if (session.observer?.composing || (session.draft && Date.now() - session.observer?.at < 3500) || session.refreshing) {
                session.nextTimer = setTimeout(show, 400);
                return;
            }
            session.continuing = true;
            try {
                const result = await request('host.conversation.continue', {
                    ...session.scope, turnId: cursor.turnId, cursor: cursor.cursor
                });
                // A new submission may already be queued while the device confirms this piece.
                if (session === active && session.records.at(-1)?.turnId === cursor.turnId) {
                    accept(session, result);
                    if (session.nextPart === cursor) scheduleNext(session, result.continuation);
                }
            } catch {
                cancelNext(session);
                if (session === active && !session.queue.length) await refresh(session, false);
            } finally {
                session.continuing = false;
                changed(session);
                void drain(session);
            }
        };
        session.nextTimer = setTimeout(show, wait);
    }
    function pauseRequested(text) {
        return /(?:^|[\s,.!])(?:잠깐만|기다려\s*줘|아직\s*말\s*안\s*끝났어|(?:아직\s*)?(?:대답|답장|말)\s*하지\s*마(?:세요|요)?|일단\s*듣기만\s*해(?:줘)?)[.!,~ㅋㅎ\s]*$/u.test(text);
    }
    function scheduleFriend(session) {
        clearTimeout(session.friendTimer);
        if (session !== active || session.queuePaused || !session.queue.length) return false;
        const tail = session.queue.at(-1);
        const text = tail.text.trim();
        const finish = /[?？!！。.]$|(?:어때|알아|할까|맞아|맞지|뭐야|어디야|언제야|할래|인가요|세요|해줘|해죠|겠어|됐어|었어|했어|이야|이예요|이에요|할게|끝)[ㅋㅎㅠㅜ~]*$/u.test(text);
        const open = /(?:그래서|그리고|그런데|근데|왜냐면|있잖아|있자나|하지만|는데|다가|려고|면서|하면|니까|아서|어서|거든|더니|느라|이라서|편인데|말인데|중에|\.\.\.|…|[,，:])$/u.test(text) ||
            /(?:^|\s)[가-힣]{1,12}(?:은|는|을|를|한테|에서|에게|하고|이랑|까지)$/u.test(text) ||
            (text.match(/[“‘「(]/gu)?.length || 0) > (text.match(/[”’」)]/gu)?.length || 0);
        const editing = session.observer?.composing || !!session.observer?.text.trim();
        const since = session.cadence || 1080;
        const hint = session.pace?.last === tail ? session.pace.value : null;
        const gap = hint === 'listen' || pauseRequested(text) ? 540 :
            hint === 'wait' || (open && hint !== 'ready') ? Math.min(6800, 2450 + 1.65 * since) :
            hint === 'ready' || finish ? Math.max(460, Math.min(1250, since * 0.65)) : Math.min(2650, 560 + since);
        const editGrace = Math.min(8200, Math.max(2600, 2.5 * since + 700));
        const until = Math.max((tail.sentAt || 0) + gap,
            (session.lastEdit || 0) + (editing ? editGrace : 0));
        const remaining = until - Date.now();
        if (remaining <= 0 && !session.observer?.composing) return false;
        // Composition end or a fresh input will resume collection without polling the editor.
        if (remaining <= 0) return true;
        session.friendTimer = setTimeout(() => drain(session), Math.max(80, Math.min(remaining, 6800)));
        return true;
    }
    function takeTurn(session) {
        const items = [session.queue.shift()];
        let text = items[0].text;
        session.pace = null;
        if (session.collectTurns) {
            while (session.queue.length && items.length < 24) {
                const next = session.queue[0];
                if (text.length + next.text.length + 1 > 8192 || next.sentAt - items.at(-1).sentAt > 10000) break;
                text += '\n' + next.text;
                items.push(session.queue.shift());
            }
        }
        const pending = { ...items[0], text, draftRevision: items.at(-1).draftRevision };
        if (session.friendDialogue) {
            pending.fragments = items.map(item => ({turnId: item.turnId, text: item.text, sentAt: item.sentAt || Date.now()}));
            pending.listenOnly = pauseRequested(items.at(-1).text);
        }
        if (items.length > 1) session.groups.set(pending.turnId, items.map(item => item.text.length));
        session.pending = pending;
        try { persist(session); }
        catch {
            session.groups.delete(pending.turnId);
            session.queue.unshift(...items);
            session.pending = null;
            pauseQueue(session);
            session.status = '대기 메시지를 보관하지 못해 전송을 멈췄어요.';
            changed(session);
            return false;
        }
        return true;
    }
    function submittingProof(session) {
        const modal = apiModal();
        modal?.beginReplyCheck?.();
        const proof = modal?.captureAiConnection?.();
        if (proof) sentWithProfile.set(session.pending, proof);
        session.queueProof = proof;
    }
    function drain(session, resume = false) {
        if (!canFinish(session) || !session.queue?.length || session.pending || session.sending || session.continuing ||
            session.refreshing || session.submitting || session.loading || session.uncertain ||
            !session.ready || (session.queuePaused && !resume)) return false;
        const modal = apiModal();
        const current = modal?.captureAiConnection?.();
        const previous = session.queueProof;
        const sameProfile = current && previous && previous.revision === current.revision &&
            ['profileId', 'model', 'provider', 'baseURL', 'maskedKey'].every(key => previous.profile?.[key] === current.profile?.[key]);
        const confirmedChange = resume && session.queuePaused;
        if (!canSend(session) || (modal?.captureAiConnection && (!current || (!confirmedChange && !sameProfile)))) {
            pauseQueue(session);
            changed(session);
            return false;
        }
        if (session === active && session.collectTurns && !resume && scheduleFriend(session)) return false;
        clearTimeout(session.friendTimer);
        if (!takeTurn(session)) return false;
        session.queuePaused = false;
        session.pollCount = 0;
        submittingProof(session);
        return deliver(session);
    }
    function send(text) {
        const session = active;
        if (!session || !session.ready || session.uncertain || session.loading || typeof text !== 'string' || !text.trim()) return Promise.resolve(false);
        if (!canSend(session)) return Promise.resolve(false);
        if (text.length > 8192) {
            session.status = '메시지가 너무 길어요. 입력한 글을 보존했으니 나눠서 보내 주세요.';
            changed(session);
            return Promise.resolve(false);
        }
        let zone;
        if (session.scope.hostId === 'schedule') {
            try { zone = timeZone(); if (!valid(zone)) throw new Error('invalid time zone'); }
            catch { session.status = '사용 중인 시간대를 확인하지 못했어요. 시간대를 확인한 뒤 다시 보내 주세요.'; changed(session); return Promise.resolve(false); }
        }
        const entry = { turnId: crypto.randomUUID(), text, ...(zone === undefined ? {} : { timeZone: zone }), draftRevision: session.draftRevision };
        if (session.collectTurns) entry.sentAt = Date.now();
        const queued = session.collectTurns || session.sending || session.submitting || session.refreshing || session.pending || session.queue.length > 0;
        if (queued) {
            if (!session.queue.length) session.queueProof = apiModal()?.captureAiConnection?.();
            session.queue.push(entry);
        } else {
            session.pending = entry;
            session.pollCount = 0;
        }
        const previousDraft = session.draft;
        session.draft = '';
        try { persist(session); }
        catch {
            session.draft = previousDraft || text;
            if (queued) session.queue.pop(); else session.pending = null;
            pauseQueue(session);
            session.persistenceFailed = true; session.ready = false;
            session.status = '전송 식별자를 보관하지 못해 메시지를 보내지 않았어요.';
            changed(session);
            return Promise.resolve(false);
        }
        if (session.collectTurns) {
            const gap = entry.sentAt - session.lastSubmission;
            if (gap > 0 && gap < 9000) session.cadence = Math.max(650, Math.min(2700, 0.45 * gap + 0.55 * (session.cadence || 1080)));
            session.lastSubmission = entry.sentAt;
            cancelNext(session);
            const current = session.pending;
            if (session.friendDialogue && current?.fragments && current.turnId !== session.interrupting) {
                session.interrupting = current.turnId;
                // Control only. New text belongs to the independently persisted queue.
                void request('host.conversation.interrupt', { ...session.scope, turnId: current.turnId }).catch(() => {
                    if (session.interrupting === current.turnId) session.interrupting = null;
                });
            }
        }
        if (!session.observer) observe(text, 'editing');
        finishObservation(session, 'submitted', text);
        if (queued) {
            changed(session);
            void drain(session);
            return Promise.resolve(true);
        }
        submittingProof(session);
        return deliver(session);
    }
    async function retry() {
        const session = active;
        if (!session || !await refresh(session)) return false;
        // Only a confirmed missing turn can be sent again, with its original ID and body.
        if (session.ready && session.uncertain && session.pending && !session.records.some(turn => turn.turnId === session.pending.turnId)) return deliver(session);
        return true;
    }
    function calendarState(session, turn) {
        return session?.scope?.hostId === 'schedule' && ['create', 'update', 'list'].includes(turn?.calendar?.action)
            ? turn.calendar.state : null;
    }
    function calendarRequest(session = active) {
        const turn = session?.records?.at(-1);
        return ['not_connected', 'reauth_required'].includes(calendarState(session, turn)) ? turn : null;
    }
    function toggleCalendarSettings() {
        const session = active;
        if (session?.scope?.hostId !== 'schedule') return;
        session.calendarSettingsOpen = !session.calendarSettingsOpen;
        changed(session);
        if (session.calendarSettingsOpen) void calendarStatus(session);
    }
    function restoreCalendarRequest() {
        const turn = calendarRequest();
        if (!turn || turn.state === 'pending' || active.sending || active.calendar?.state !== 'connected' ||
            active.calendarLoading || active.calendarError || (active.draft && active.draft !== turn.text)) return false;
        setDraft(turn.text);
        changed(active);
        return true;
    }
    function calendarScope(session) { const { storageId, ownerId } = session.scope; return { storageId, ownerId, hostId: 'schedule' }; }
    async function calendarStatus(session = active) {
        if (!session?.scope || session.scope.hostId !== 'schedule') return;
        if (session.calendarLoading) return;
        session.calendarLoading = true; session.calendarError = ''; changed(session);
        try {
            const result = await request('calendar.status', calendarScope(session));
            if (!Object.entries(calendarScope(session)).every(([key, value]) => result[key] === value) ||
                !['not_configured', 'disconnected', 'connected', 'reauth_required', 'calendar_pending'].includes(result.state) ||
                result.configured !== (result.state !== 'not_configured') || result.connected !== (result.state === 'connected')) throw new Error('calendar response');
            session.calendar = { state: result.state, connected: result.connected, configured: result.configured,
                ...(typeof result.timeZone === 'string' ? { timeZone: result.timeZone } : {}) };
            if (!session.calendarAuthorizing || result.connected) session.calendarNotice = '';
            if (session === active && result.connected && session.records.some(turn => turn.state === 'pending' && calendarState(session, turn))) refresh(session, false);
            return true;
        } catch { session.calendarError = '캘린더 연결 상태를 확인하지 못했어요. 연결 상태 확인을 눌러 다시 확인해 주세요.'; return false; }
        finally { session.calendarLoading = false; changed(session); }
    }
    function watchCalendarConnection(session, popup) {
        const deadline = Date.now() + 180000;
        session.calendarAuthorizing = true;
        let checking = false;
        const check = async () => {
            if (checking) return;
            checking = true;
            try {
                if (active === session) await calendarStatus(session);
            } finally {
                checking = false;
                if (session !== active || session.calendar?.connected || popup.closed || Date.now() >= deadline) {
                    clearInterval(timer);
                    window.removeEventListener('focus', check);
                    session.calendarAuthorizing = false;
                    if (!session.calendar?.connected) session.calendarNotice = '연결을 마쳤다면 연결 상태를 다시 확인해 주세요.';
                    changed(session);
                }
            }
        };
        const timer = setInterval(check, 2500);
        window.addEventListener('focus', check);
    }
    async function connectCalendar() {
        const session = active;
        if (!session?.scope || session.scope.hostId !== 'schedule' || session.calendarBusy || session.calendarAuthorizing || session.calendarLoading) return;
        if (session.calendar?.state === 'calendar_pending') {
            session.calendarNotice = '전용 달력 확인 중이에요. 새 연결을 만들지 않고 연결 상태를 다시 확인해 주세요.'; changed(session); return;
        }
        const popup = window.open('about:blank', '_blank', 'popup,width=560,height=760');
        if (!popup) { session.calendarNotice = '팝업을 허용한 뒤 Google 계정을 연결해 주세요.'; changed(session); return; }
        session.calendarBusy = true; changed(session);
        try {
            const result = await request('calendar.connect', { ...calendarScope(session), timeZone: timeZone() });
            if (session !== active) { popup.close(); return; }
            if (!globalThis.HAEMA_LOCAL_CONNECTION?.acceptsLocalNavigation?.(result.authorizationUrl)) throw new Error('invalid authorization URL');
            popup.opener = null;
            popup.location.href = result.authorizationUrl;
            watchCalendarConnection(session, popup);
            session.calendarNotice = 'Google 창에서 전용 달력 접근을 허용하면 이 대화에서 연결을 확인해요.';
        } catch (error) { popup.close(); session.calendarNotice = message(error.code); }
        finally { session.calendarBusy = false; changed(session); }
    }
    async function disconnectCalendar() {
        const session = active;
        if (!session?.scope || session.scope.hostId !== 'schedule' || session.calendarBusy) return;
        session.calendarBusy = true; changed(session);
        try { await request('calendar.disconnect', calendarScope(session)); await calendarStatus(session); }
        catch (error) { session.calendarNotice = message(error.code); }
        finally { session.calendarBusy = false; changed(session); }
    }
    return { hosts, get state() { return active || idle; }, loadHosts, activate, greet, reset, leaveForSolo, isFinishing, send, retry, fragments, resumeQueue: () => active && drain(active, true), refresh, setDraft, observeComposition: text => observe(text, 'composing'), memoryResultText,
        preparationFailure, pendingDiagnostic: () => active?.uncertain && active.pending ? deliveryInfo(active, active.pending.turnId) : '',
        calendarRequest, toggleCalendarSettings, restoreCalendarRequest, calendarStatus, connectCalendar, disconnectCalendar };
})();
