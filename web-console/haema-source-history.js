// @editedBy SherrySherry 2026-11-30
window.HAEMA_SOURCE_HISTORY = (() => {
    const opaqueFile = /^[a-f0-9]{64}\\[a-f0-9]{64}\.json$/;
    const actions = new Map([
        ['create', '쩜 생성'], ['update', '쩜 수정'], ['correct', '쩜 정정'], ['correction', '쩜 정정'],
        ['merge', '쩜 병합'], ['status_change', '쩜 상태 변경'], ['status_changed', '쩜 상태 변경'],
        ['resolve', '쩜태그 해결'], ['laya_review_invalidated', '라야 재검토 필요'],
        ['conversation_create', '대화에서 쩜 생성'], ['conversation_update', '대화로 쩜 수정'],
        ['conversation_relation_update', '대화로 쩜선 수정'], ['laya_review_requested', '라야 재검토 요청'],
        ['user_introduction_created', '자기소개로 쩜 생성'], ['user_introduction_updated', '자기소개 수정'],
        ['user_display_name_changed', '사용자 호칭 수정'], ['introduction_create', '자기소개에서 쩜 생성'],
        ['introduction_update', '자기소개로 쩜 수정'], ['introduction_superseded', '새 자기소개 반영'],
        ['introduction_projection_updated', '자기소개에서 사실 정리'],
    ]);
    const actors = new Map([['user', '사용자'], ['ai', 'AI'], ['batch', '일괄 처리']]);
    const dates = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'medium' });
    let current;
    const bound = new WeakSet();

    function timeLabel(at) {
        const time = (typeof at === 'number' || typeof at === 'string') ? new Date(at) : null;
        return time && Number.isFinite(time.getTime()) ? dates.format(time) : '';
    }

    function render(jjum) {
        if (!Array.isArray(jjum.editHistory) || !jjum.editHistory.length) {
            return '<section class="detail-section"><h3 class="detail-label">editHistory</h3><p class="detail-text">기록된 이력이 없어요.</p></section>';
        }
        const rows = jjum.editHistory.map((entry, index) => {
            if (!entry || typeof entry !== 'object') return '';
            const when = timeLabel(entry.date);
            const label = actions.get(entry.action) || (typeof entry.action === 'string' && entry.action) || '작업 미기록';
            const action = element('strong', label).outerHTML;
            const actor = actors.get(entry.by) || '작업자 미기록';
            const ref = entry.sourceFile;
            const source = typeof ref === 'string' && opaqueFile.test(ref)
                ? '<button type="button" class="jjum-source-file" data-source-index="' + index + '">' + ref + '</button>'
                : '<span class="jjum-source-unlinked">연결된 원문 없음</span>';
            return '<li>' + action + ' · ' + actor + ' <time>' + when + '</time>' + source + '</li>';
        }).reverse().join('');
        return rows ? '<section class="detail-section"><h3 class="detail-label">editHistory</h3><ol class="jjum-source-history">' + rows + '</ol></section>' : '';
    }

    function isCurrent(view) {
        const scope = view.app.getConversationScope();
        return current === view && view.app.isStorageReady() && scope?.storageId === view.scope.storageId &&
            scope.ownerId === view.scope.ownerId && scope.storageRoot === view.scope.storageRoot &&
            view.app.conversationScopeEpoch === view.epoch && view.app.selectedTestHost === view.host &&
            view.app.allJJums?.find(jjum => jjum.jjumId === view.id)?.editHistory?.[view.index]?.sourceFile === view.ref;
    }

    function close(view, restoreFocus = false) {
        if (!view || view !== current) return;
        current = null;
        view.controller.abort();
        if (view.dialog.open) view.dialog.close();
        view.dialog.remove();
        if (restoreFocus) {
            const entry = document.querySelector('[data-jjum-id="' + CSS.escape(view.id) + '"]');
            entry?.querySelector('[data-source-index="' + view.index + '"]')?.focus({ preventScroll: true });
        }
    }

    function sync() {
        if (current && !isCurrent(current)) close(current);
    }

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== null) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function showSource(view, source) {
        if (!source || source.fileRef !== view.ref) throw new Error();
        const { app, body, title } = view;
        if (source.kind === 'introduction') {
            if (source.hostId !== null || !Number.isSafeInteger(source.revision) || source.revision < 1) throw new Error();
            const text = source.text ?? source.turns?.[0]?.text;
            if (typeof text !== 'string') throw new Error();
            title.textContent = '자기소개 원문';
            body.replaceChildren(element('p', '저장된 자기소개 · ' + source.revision + '번째', 'jjum-source-byline'),
                element('time', timeLabel(source.at)),
                element('p', text, 'jjum-source-text'));
            return;
        }
        if (source.kind !== 'conversation' || typeof source.conversationId !== 'string' || !source.conversationId ||
            !Array.isArray(source.turns) || !Array.isArray(source.utteranceIds)) throw new Error();
        const hosts = globalThis.HAEMA_TEST_HOST.hosts;
        const solo = source.hostId === 'haema-only';
        const target = solo ? '' : hosts.find(host => host.id === source.hostId)?.id;
        if (typeof target !== 'string') throw new Error();
        const nameFor = id => hosts.find(host => host.id === id)?.name || '해마.ai만 사용';
        const previous = view.host;
        const matches = new Set(source.utteranceIds);
        const speakers = { user: '사용자', assistant: nameFor(target), system: '시스템' };
        const list = element('ol', null, 'jjum-source-turns');
        let firstMatch;
        for (const turn of source.turns) {
            if (!turn || typeof turn.text !== 'string' || typeof turn.utteranceId !== 'string' || !Object.hasOwn(speakers, turn.role)) throw new Error();
            const row = element('li', null);
            const when = timeLabel(turn.at);
            row.append(element('strong', speakers[turn.role]), element('time', when), element('p', turn.text, 'jjum-source-text'));
            if (matches.has(turn.utteranceId)) {
                row.className = 'jjum-source-evidence';
                row.prepend(element('span', '근거 발화', 'jjum-source-badge'));
                firstMatch ??= row;
            }
            list.append(row);
        }
        if (!firstMatch) throw new Error();
        view.host = target;
        if (target !== previous) app.switchChatHost(target);
        if (!isCurrent(view)) return;
        title.textContent = '대화 원문';
        const transition = target !== previous ? nameFor(previous) + ' → ' + nameFor(target) : nameFor(target);
        const note = element('p', transition, 'jjum-source-byline' + (target !== previous ? ' is-switched' : ''));
        note.setAttribute('role', 'status');
        body.replaceChildren(note, list);
        requestAnimationFrame(() => {
            if (isCurrent(view)) firstMatch.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        });
    }

    async function open(app, button) {
        if (app.isComposing || !app.isStorageReady()) return;
        const scope = app.getConversationScope();
        const id = button.closest('[data-jjum-id]')?.dataset.jjumId;
        const index = Number(button.dataset.sourceIndex);
        const ref = app.allJJums?.find(jjum => jjum.jjumId === id)?.editHistory?.[index]?.sourceFile;
        if (!id || !scope?.storageId || !Number.isSafeInteger(index) || index < 0 || typeof ref !== 'string' || !opaqueFile.test(ref)) return;
        close(current);
        const dialog = element('dialog', null, 'jjum-source-dialog');
        const title = element('h2', '원문 불러오는 중…');
        title.id = 'jjumSourceTitle';
        dialog.setAttribute('aria-labelledby', title.id);
        const dismiss = element('button', '닫기', 'jjum-source-dismiss');
        dismiss.type = 'button';
        const header = element('header', null);
        header.append(title, dismiss);
        const body = element('div', null, 'jjum-source-body');
        dialog.append(header, body);
        const view = { app, scope: { ...scope }, id, index, ref, dialog, body, title, epoch: app.conversationScopeEpoch,
            host: app.selectedTestHost, controller: new AbortController() };
        current = view;
        dismiss.addEventListener('click', () => close(view, true));
        dialog.addEventListener('cancel', event => { event.preventDefault(); close(view, true); });
        document.body.append(dialog);
        dialog.showModal();
        try {
            const response = await app.requestJJumSource({ ownerId: scope.ownerId, storageId: scope.storageId, jjumId: id, historyIndex: index }, view.controller.signal);
            if (!response.ok) throw new Error();
            const data = await response.json();
            if (!isCurrent(view)) { close(view); return; }
            if (data.success !== true) throw new Error();
            showSource(view, data.source);
        } catch {
            if (!isCurrent(view)) { close(view); return; }
            title.textContent = '원문을 열 수 없어요';
            body.replaceChildren(element('p', '선택한 쩜통의 연결과 원문 파일을 확인한 뒤 다시 열어 주세요.'));
        }
    }

    function bind(app) {
        sync();
        const root = document.getElementById('app');
        if (!root || bound.has(root)) return;
        bound.add(root);
        root.addEventListener('click', event => {
            const button = event.target.closest?.('button[data-source-index]');
            if (button && root.contains(button)) void open(app, button);
        });
    }

    window.addEventListener('pagehide', () => close(current));
    return { render, bind };
})();
