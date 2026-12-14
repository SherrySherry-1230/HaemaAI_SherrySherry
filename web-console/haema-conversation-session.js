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

export function conversationRows(rows, ownerId, hostId) {
    if (!validKey(ownerId) || (hostId !== '' && !validKey(hostId))) return [];
    const unique = new Map();
    for (const row of rows) {
        if (row?.ownerId !== ownerId || !validKey(row.jjumId)) continue;
        // A duplicate, including a hidden v5 copy, cannot grant access through an older copy.
        if (unique.has(row.jjumId)) { unique.set(row.jjumId, null); continue; }
        unique.set(row.jjumId, row);
    }
    return [...unique.values()].filter(row => {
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

export function conversationHints(text, rows, scope, options = {}) {
    if (options.enabled !== true) return [];
    const allowed = conversationRows(rows, scope.ownerId, scope.hostId);
    const strings = values => Array.isArray(values) ? values.filter(value => typeof value === 'string') : [];
    const records = allowed.filter(row => typeof row.jjumName === 'string').map(row => ({
        jjumId: row.jjumId, jjumName: row.jjumName, aliases: strings(row.aliases), jjtags: strings(row.jjtags),
    }));
    return findKoreanCandidates(text, records, { phase: options.phase });
}

const word = /[\p{L}\p{M}\p{N}_]/u;
const incomplete = /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\ud7b0-\ud7ff]/u;
// A bounded suffix grammar; arbitrary Korean word endings are not particles.
const suffix = /^(?:(?:에게서|한테서|께서|으로부터|로부터|에서부터|에서|에게|한테|께|으로|로|부터|까지|처럼|보다|하고|이랑|랑|이나|나|이|가|은|는|을|를|와|과|의|도|만|에)(?:는|은|도|만|라도)?|에겐|한텐|께선|이라고|라고|이라는|라는|입니다|이에요|예요|이야|야|아)(?![\p{L}\p{M}\p{N}_])/u;
const normalize = (value) => value.normalize('NFC').toLowerCase();
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const previous = (value, at) => [...value.slice(Math.max(0, at - 2), at)].at(-1) ?? '';
const following = (value) => value ? String.fromCodePoint(value.codePointAt(0)) : '';

function rightBoundary(text, end) {
  const after = text.slice(end);
  return !word.test(following(after)) || suffix.test(after);
}

/**
 * Call with records already restricted to the current owner's and host's access.
 * Search copies use NFC and case folding. Stored names, aliases and text are untouched.
 * Longer explicit names suppress contained shorter matches, without merging IDs.
 */
export function findKoreanCandidates(text, records, options = {}) {
  const search = normalize(text);
  if (!search.trim()) return [];
  const hits = [];
  for (const record of records) {
    const labels = [
      ...[record.jjumName, ...(record.aliases ?? [])].map(label => ({ label, matchedBy: 'name' })),
      ...(record.jjtags ?? []).map(label => ({ label, matchedBy: 'tag' })),
    ];
    for (const { label, matchedBy } of labels) {
      const term = normalize(label.trim());
      if (!term || incomplete.test(term)) continue;
      // Only Hangul-only labels allow intra-name whitespace changes.
      const flexible = /^[가-힣\s]+$/u.test(term) && term.replace(/\s/gu, '').length > 1;
      const pattern = flexible
        ? [...term.replace(/\s/gu, '')].map(escape).join('\\s*')
        : term.split(/\s+/u).map(escape).join('\\s+');
      const expression = new RegExp(pattern, 'gu');
      for (let match = expression.exec(search); match; match = expression.exec(search)) {
        const start = match.index;
        const end = start + match[0].length;
        if (word.test(previous(search, start)) || !rightBoundary(search, end)) continue;
        hits.push({ jjumId: record.jjumId, matchedBy, label,
          kind: match[0] === term ? 'literal' : 'spacing', start, end });
      }
      if (options.phase !== 'typing' || matchedBy !== 'name') continue;
      const fragment = search.match(/(?:^|[^\p{L}\p{M}\p{N}_])([가-힣]{2,})$/u);
      const prefix = fragment?.[1];
      if (prefix && term.startsWith(prefix) && prefix.length < term.length) {
        hits.push({ jjumId: record.jjumId, matchedBy, label, kind: 'prefix',
          start: search.length - prefix.length, end: search.length });
      }
    }
  }
  // Equal spans remain ambiguous: identical names may belong to different IDs.
  let coveringEnd = -1;
  let coveringStart = -1;
  const longest = hits.sort((a, b) => a.start - b.start || b.end - a.end).filter(hit => {
    const contained = coveringEnd > hit.end || (coveringEnd === hit.end && coveringStart < hit.start);
    if (hit.matchedBy === 'name' && hit.kind !== 'prefix' && hit.end > coveringEnd) {
      coveringEnd = hit.end;
      coveringStart = hit.start;
    }
    return !contained;
  });
  const selected = new Map();
  for (const hit of longest.sort((a, b) =>
    Number(a.kind === 'prefix') - Number(b.kind === 'prefix')
    || Number(a.matchedBy === 'tag') - Number(b.matchedBy === 'tag')
    || a.start - b.start || b.end - a.end)) {
    const { jjumId, ...labelMatch } = hit;
    const existing = selected.get(jjumId);
    if (!existing) selected.set(jjumId, { ...hit, matches: [labelMatch] });
    else if (!existing.matches.some(match => match.matchedBy === hit.matchedBy
      && normalize(match.label.trim()) === normalize(hit.label.trim()))) existing.matches.push(labelMatch);
  }
  return [...selected.values()];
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

export const conversationSession = Object.freeze({ ...session, conversationRows, conversationStage, conversationHints, prompts, scheduleTopics, notifyTopic });

// An explicit, disconnected walkthrough. This path never starts the launcher or an AI request.
export function previewConversation(root, edition) {
    const scope = { ownerId: 'trial', hostId: 'friend' };
    const samples = ['핑크', '우리 아빠', '친구 아빠', '지수', '지수'];
    const data = Array.from({ length: 101 }, (_, index) => ({
        jjumId: 'sample-' + (index + 1), jjumName: samples[index] || '예시' + (index + 1),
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
        '<label><input type="checkbox"> 한국어 후보 탐색 실험</label>' +
        '<input type="text" value="핑크한테 전화했어" aria-label="후보를 찾아볼 문장" maxlength="320">' +
        '<small>핑크색 · 우리 아빠 · 친구 아빠 · 지수</small><p class="lab-hits" role="status"></p>' +
        '<a href="./">웹콘솔 열기 ↗</a></section>';
    const get = selector => root.querySelector(selector);
    const input = get('input[type=text]');
    const enabled = get('input[type=checkbox]');
    const next = get('.lab-next');
    let index = 0;
    let rows;
    const search = () => {
        const hits = conversationHints(input.value, rows, scope, { enabled: enabled.checked, phase: 'typing' });
        get('.lab-hits').textContent = !enabled.checked ? '탐색이 꺼져 있어요.' :
            hits.map(item => item.label + ' (' + item.jjumId + ')').join(' · ') || '후보 없음';
    };
    const buttons = [...root.querySelectorAll('[data-count]')];
    const choose = button => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(button === item));
        rows = data.slice(0, Number(button.dataset.count));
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
        search();
    };
    buttons.forEach(button => { button.onclick = () => choose(button); });
    next.onclick = () => { get('.lab-question').textContent = prompts[index++ % prompts.length]; };
    enabled.onchange = input.oninput = search;
    choose(buttons[0]);
}
