// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-14
// @editedBy YAONG1230 2026-10-18
// @editedBy YAONG1230 2026-10-22: share conversation identity with incremental delivery
// Pending requests live only in this tab. A retry reuses the original request.
const session = (function (global) {
    'use strict';
    const KEY = 'haema_conversation_pending_v1';
    const IDENTITY_KEY = 'haema_conversation_identity_v1';
    const recordError = () => Object.assign(new Error('이 탭에 보관한 전송 기록을 확인할 수 없어 전송을 멈췄어요. 기존 기록은 그대로 두었습니다.'), { code: 'CONVERSATION_SESSION' });
    const validId = value => typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 512;
    const validTime = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
    const samePath = (a, b) => !!a && !!b && a.ownerId === b.ownerId && a.storageRoot === b.storageRoot;
    const sameScope = (a, b) => samePath(a, b) && a.storageId === b.storageId;
    const validScope = scope => scope && validId(scope.ownerId) && typeof scope.storageRoot === 'string' && scope.storageRoot.trim().length > 0 &&
        (scope.storageId === undefined || validId(scope.storageId));
    const scopeKey = scope => JSON.stringify([scope.ownerId, scope.storageRoot, scope.storageId ?? null]);
    const clone = value => JSON.parse(JSON.stringify(value));

    function validRequest(request, session) {
        const turn = request?.turns?.[0];
        return request && request.ownerId === session.scope.ownerId && validId(request.conversationId) && request.conversationId === session.conversationId &&
            Array.isArray(request.turns) && request.turns.length === 1 && turn && validId(turn.utteranceId) &&
            turn.role === 'user' && typeof turn.text === 'string' && turn.text.trim().length > 0 &&
            validTime(turn.at) && validTime(turn.receivedAt) && turn.final === true;
    }

    function create(options = {}) {
        const storage = () => options.storage || global.sessionStorage;
        const uuid = options.uuid || (() => global.crypto.randomUUID());
        const now = options.now || Date.now;
        const preparedConversations = new Map();
        // Only conversation identifiers survive a browser restart. Unsent text
        // stays in this tab; token amounts are restored from the server ledger.
        function identities() {
            try {
                const raw = (options.identityStorage || global.localStorage).getItem(IDENTITY_KEY);
                const data = raw === null ? { version: 1, sessions: [] } : JSON.parse(raw);
                if (data?.version !== 1 || !Array.isArray(data.sessions)) throw recordError();
                const seen = new Set();
                for (const item of data.sessions) {
                    if (!validScope(item?.scope) || !validId(item.conversationId)) throw recordError();
                    const key = scopeKey(item.scope);
                    if (seen.has(key)) throw recordError();
                    seen.add(key);
                }
                return data;
            } catch { throw recordError(); }
        }
        function rememberIdentity(scope, conversationId) {
            try {
                const data = identities();
                const item = data.sessions.find(entry => sameScope(entry.scope, scope));
                if (item?.conversationId === conversationId) return;
                if (item) item.conversationId = conversationId;
                else data.sessions.push({ scope: clone(scope), conversationId });
                (options.identityStorage || global.localStorage).setItem(IDENTITY_KEY, JSON.stringify(data));
            } catch { throw recordError(); }
        }
        function current(scope) {
            if (!validScope(scope)) throw recordError();
            const session = read().sessions.find(item => sameScope(item.scope, scope));
            if (session) {
                rememberIdentity(scope, session.conversationId);
                return session.conversationId;
            }
            const directory = identities().sessions;
            const known = directory.find(item => sameScope(item.scope, scope));
            // A legacy conversation ID can locate its server ledger. Its pending
            // text is never rebound to a newly identified physical store.
            const legacy = scope.storageId === undefined ? null : directory.find(item =>
                item.scope.storageId === undefined && samePath(item.scope, scope));
            return known?.conversationId || legacy?.conversationId || null;
        }
        function read() {
            try {
                const raw = storage().getItem(KEY);
                if (raw === null) return { version: 1, sessions: [] };
                const data = JSON.parse(raw);
                if (data?.version !== 1 || !Array.isArray(data.sessions)) throw recordError();
                const scopes = new Set();
                for (const session of data.sessions) {
                    if (!validScope(session?.scope) || !validId(session.conversationId) || !Array.isArray(session.pending)) throw recordError();
                    const key = scopeKey(session.scope);
                    if (scopes.has(key)) throw recordError();
                    scopes.add(key);
                    const ids = new Set();
                    for (const request of session.pending) {
                        if (!validRequest(request, session) || ids.has(request.turns[0].utteranceId)) throw recordError();
                        ids.add(request.turns[0].utteranceId);
                    }
                }
                return data;
            } catch { throw recordError(); }
        }
        function write(data) {
            try { storage().setItem(KEY, JSON.stringify(data)); }
            catch { throw Object.assign(new Error('전송 기록을 이 탭에 보관하지 못해 전송을 멈췄어요. 입력과 기존 기록을 유지했습니다. 다시 보내기로 재시도해 주세요.'), { code: 'CONVERSATION_SESSION' }); }
        }
        return {
            current,
            ensure(scope) {
                if (!validScope(scope)) throw recordError();
                const conversationId = current(scope) || uuid();
                if (!validId(conversationId)) throw recordError();
                rememberIdentity(scope, conversationId);
                return conversationId;
            },
            prepare(scope, text) {
                if (!validScope(scope) || typeof text !== 'string' || !text.trim()) throw recordError();
                const data = read();
                const session = data.sessions.find(item => sameScope(item.scope, scope));
                const key = scopeKey(scope);
                let conversationId, utteranceId;
                try {
                    conversationId = session?.conversationId || current(scope) || preparedConversations.get(key) || uuid();
                    utteranceId = uuid();
                } catch { throw recordError(); }
                const at = now();
                if (!validId(conversationId) || !validId(utteranceId) || !validTime(at)) throw recordError();
                preparedConversations.set(key, conversationId);
                return { ownerId: scope.ownerId, conversationId, turns: [{ utteranceId, role: 'user', text, at, receivedAt: at, final: true }] };
            },
            savePending(scope, request) {
                const data = read();
                let session = data.sessions.find(item => sameScope(item.scope, scope));
                if (!session) {
                    session = { scope: clone(scope), conversationId: request.conversationId, pending: [] };
                    data.sessions.push(session);
                }
                if (!validScope(scope) || !validRequest(request, session)) throw recordError();
                const previous = session.pending.find(item => item.turns[0].utteranceId === request.turns[0].utteranceId);
                if (previous && JSON.stringify(previous) !== JSON.stringify(request)) throw recordError();
                if (!previous) session.pending.push(clone(request));
                write(data);
                rememberIdentity(scope, session.conversationId);
            },
            pending(scope) {
                return clone(read().sessions.find(item => sameScope(item.scope, scope))?.pending || []);
            },
            unverifiedPendingCount(scope) {
                if (!validScope(scope)) throw recordError();
                if (scope.storageId === undefined) return 0;
                return read().sessions.filter(item => item.scope.storageId === undefined && samePath(item.scope, scope))
                    .reduce((total, item) => total + item.pending.length, 0);
            },
            complete(scope, utteranceId) {
                const data = read();
                const session = data.sessions.find(item => sameScope(item.scope, scope));
                if (!session) throw recordError();
                session.pending = session.pending.filter(item => item.turns[0].utteranceId !== utteranceId);
                write(data);
            },
            validateReceipt(request, receipt) {
                if (receipt === undefined || receipt === null) return;
                const expected = request.turns[0];
                const actual = receipt?.turns?.[0];
                if (receipt.conversationId !== request.conversationId || !Array.isArray(receipt.turns) || receipt.turns.length !== 1 ||
                    !actual || actual.utteranceId !== expected.utteranceId || actual.receivedAt !== expected.receivedAt ||
                    actual.at !== expected.at || actual.final !== expected.final) {
                    throw Object.assign(new Error('보낸 대화와 처리 확인 정보가 맞지 않아 결과를 확인하지 못했어요. 같은 대화를 다시 보내기로 확인해 주세요.'), { code: 'CONVERSATION_RECEIPT' });
                }
            }
        };
    }
    return { create, sameScope, key: KEY, identityKey: IDENTITY_KEY };
})(globalThis);


// A session never uses a global memory count or text from a different host.
const validKey = value => typeof value === 'string' && value.length > 0 && value.length <= 512
    && value.trim() === value && !/[\u0000-\u001f\u007f-\u009f]/u.test(value);

function permits(grant, hostId) {
    if (!grant || typeof grant !== 'object' || Array.isArray(grant)) return false;
    const keys = Object.keys(grant).length;
    if (grant.scope === 'public') return keys === 1;
    return grant.scope === 'restricted' && keys === 2 && Array.isArray(grant.hostIds)
        && grant.hostIds.every(validKey) && new Set(grant.hostIds).size === grant.hostIds.length
        && grant.hostIds.includes(hostId);
}

function uniqueRows(rows, ownerId, hostId) {
    if (!validKey(ownerId) || (hostId !== '' && !validKey(hostId))) return [];
    const unique = new Map();
    for (const row of rows) {
        if (row?.ownerId !== ownerId || !validKey(row.jjumId)) continue;
        // A duplicate, including a hidden v5 copy, cannot grant access through an older copy.
        if (unique.has(row.jjumId)) { unique.set(row.jjumId, null); continue; }
        unique.set(row.jjumId, row);
    }
    return [...unique.values()];
}

export function conversationRows(rows, ownerId, hostId) {
    return uniqueRows(rows, ownerId, hostId).filter(row => {
        if (!row || ![4, 5].includes(row.schemaVersion) || !['active', 'resting'].includes(row.status)) return false;
        if (row.sourceService === 'haema-console-host:schedule' && row.context?.scheduleHostTopic !== 'ordinary'
            && hostId !== 'schedule') return false;
        const legacy = row.schemaVersion === 4 ? row.context?.hostAccess : undefined;
        if (legacy !== undefined && (legacy?.version !== 1 || !legacy.visibility)) return false;
        const grants = [row.memoryAccess, row.schemaVersion === 5 ? row.visibility : legacy?.visibility]
            .filter(access => access !== undefined);
        return grants.length > 0 && grants.every(grant => permits(grant, hostId));
    });
}

// The console receives projected storage rows. Count them without granting access to
// names, changing write permissions or treating a count as permission to read a row.
export function topicRowCount(rows, ownerId, hostId) {
    return uniqueRows(rows, ownerId, hostId).filter(row => {
        if (!row || ![4, 5].includes(row.schemaVersion) || row.status !== 'active' ||
            row.type === '사용자 자아쩜' ||
            row.context?.userSelfIntroduction !== undefined) return false;
        if (row.sourceService !== undefined && row.sourceService !== 'haema-console' &&
            !/^haema-console-host:(haema-only|friend|schedule|mindfulness|diet|creative|pet)$/.test(row.sourceService)) return false;
        if (row.sourceService === 'haema-console-host:schedule' && row.context?.scheduleHostTopic !== 'ordinary'
            && hostId !== 'schedule') return false;
        // The local list supplies the effective grant and omits the legacy visibility field.
        const access = row.context?.hostAccess;
        if (access !== undefined && access?.version !== 1) return false;
        const recipient = hostId || 'haema-only';
        const solo = recipient === 'haema-only' && row.sourceService === 'haema-console-host:haema-only';
        const grants = [row.memoryAccess, row.schemaVersion === 5 ? row.visibility : access?.visibility]
            .filter(grant => grant !== undefined);
        return grants.length > 0 && grants.every(grant => permits(grant, recipient) ||
            (solo && grant?.scope === 'private' && Object.keys(grant).length === 1)) && typeof row.jjumName === 'string';
    }).length;
}

export function conversationStage(count) {
    if (!Number.isSafeInteger(count) || count < 0) throw new TypeError('Expected a saved memory count');
    return { canSuggest: count >= 37, preferUpdates: count >= 101 };
}

// A search match cannot authorize a write. The caller must first validate evidence,
// disambiguate the target ID and distinguish optional details from new durable facts.
export function planMemoryActions(rows, scope, proposals, { v5Available = false } = {}) {
    const allowed = conversationRows(rows, scope.ownerId, scope.hostId);
    const targets = new Map(allowed.map(row => [row.jjumId, row.schemaVersion]));
    const stage = conversationStage(allowed.length);
    return proposals.map(proposal => {
        if (proposal?.evidenceConfirmed !== true || ![4, 5].includes(proposal.schemaVersion)) return 'skip';
        const updating = proposal.targetId !== undefined;
        if (updating && targets.get(proposal.targetId) !== proposal.schemaVersion) return 'skip';
        if (proposal.schemaVersion === 5 && v5Available !== true) return 'defer';
        if (updating) return 'update';
        return stage.preferUpdates && proposal.optional === true && proposal.requested !== true ? 'defer' : 'create';
    });
}

// Each open conversation owns its timer. No push subscription or background API calls.
export const topicInterval = 61 * 60 * 1000;
export const prompts = [
    '잠깐 다른 얘기 해볼까요? 요즘 시간을 잊고 하는 일이 있어요?',
    '오늘 가장 기억에 남은 장면이 궁금해요. 어떤 순간이었어요?',
    '이번 주에 나를 위해 한 가지를 한다면 뭘 하고 싶어요?',
    '요즘 자주 듣는 노래가 있어요? 어떤 점이 좋아요?',
];

export function scheduleTopics(check, present, clock = globalThis) {
    let stopped = false;
    let timer;
    async function tick() {
        if (stopped) return;
        try {
            if (await check() && !stopped) await present();
        } catch {
            // A disconnected or ambiguous session skips this interval. Never catch up in bursts.
        } finally {
            if (!stopped) timer = clock.setTimeout(tick, topicInterval);
        }
    }
    timer = clock.setTimeout(tick, topicInterval);
    return () => { stopped = true; clock.clearTimeout(timer); };
}

export async function notifyTopic(stillAllowed, browser = globalThis) {
    const { Notification, navigator } = browser;
    if (!Notification || Notification.permission !== 'granted' || !stillAllowed()) return;
    // No memory content, storage paths, owner or host identifiers in OS notifications or keys.
    const key = 'conversation-topic-v1:' + browser.location.pathname.replace(/index\.html$/, '');
    const send = () => {
        if (!stillAllowed() || Notification.permission !== 'granted') return;
        const last = Number(browser.localStorage.getItem(key));
        const now = Date.now();
        if (last > 0 && last <= now && now - last < topicInterval) return;
        const notice = new Notification('해마.ai', { body: '새 대화 주제가 있어요.', tag: key, silent: true });
        browser.localStorage.setItem(key, String(now));
        notice.onclick = () => { browser.focus(); notice.close(); };
    };
    if (navigator?.locks?.request) await navigator.locks.request(key, send);
    else send();
}

export const conversationSession = Object.freeze({ ...session, conversationRows, topicRowCount, conversationStage, prompts, scheduleTopics, notifyTopic });

// An explicit, disconnected walkthrough. This path never starts the launcher or an AI request.
export function previewConversation(root, edition) {
    const scope = { ownerId: 'trial', hostId: 'friend' };
    const data = Array.from({ length: 101 }, (_, index) => ({
        jjumId: 'sample-' + (index + 1), jjumName: '예시' + (index + 1),
        schemaVersion: 4, ownerId: scope.ownerId, status: 'active', memoryAccess: { scope: 'public' },
    }));
    root.innerHTML = '<section class="topic-lab"><header><b>해마.ai</b> · ' +
        (edition === 'test' ? '썬더톡' : '메인') + ' 웹콘솔</header>' +
        '<h1>쩜이 늘어나면 대화는 어떻게 바뀔까요?</h1>' +
        '<p>예시 데이터로만 체험해요. 실제 쩜통·API 연결이나 저장은 없어요.</p>' +
        '<fieldset><legend>저장된 쩜</legend>' +
        [36, 37, 100, 101].map(n => '<button type="button" data-count="' + n + '">' + n + '개</button>').join('') +
        '</fieldset><div class="lab-stage" role="status"></div>' +
        '<button type="button" class="lab-next">61분 뒤 대화 미리보기</button>' +
        '<p class="lab-question" role="status"></p>' +
        '<a href="./">웹콘솔 열기 ↗</a></section>';
    const get = selector => root.querySelector(selector);
    const next = get('.lab-next');
    let index = 0;
    const buttons = [...root.querySelectorAll('[data-count]')];
    const choose = button => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(button === item));
        const rows = data.slice(0, Number(button.dataset.count));
        const stage = conversationStage(conversationRows(rows, scope.ownerId, scope.hostId).length);
        const actions = planMemoryActions(rows, scope, [
            { schemaVersion: 4, evidenceConfirmed: true, optional: true },
            { schemaVersion: 4, evidenceConfirmed: true, targetId: 'sample-1' },
            { schemaVersion: 4, evidenceConfirmed: true, requested: true },
        ]);
        get('.lab-stage').textContent = (!stage.canSuggest ? '경청과 맞장구에 집중해요.' : '해마.ai가 새 주제를 먼저 꺼낼 수 있어요.') +
            (actions[0] === 'defer' ? ' 부수적인 새 쩜은 보류하고 기존 쩜 갱신과 직접 요청한 기억은 유지해요.' : ' 새 쩜을 평소대로 만들어요.');
        next.disabled = !stage.canSuggest;
        get('.lab-question').textContent = '';
    };
    buttons.forEach(button => { button.onclick = () => choose(button); });
    next.onclick = () => { get('.lab-question').textContent = prompts[index++ % prompts.length]; };
    choose(buttons[0]);
}
