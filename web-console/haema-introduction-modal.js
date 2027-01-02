// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-11-30
// @editedBy YAONG1230 2026-11-30: finish optional introduction during onboarding.
// @editedBy SherrySherry 2026-11-19
// @editedBy YAONG1230 2026-10-31: distinguish saved introductions from pending self-JJum updates
// @editedBy YAONG1230 2026-10-28: original SVG nine-slice artwork; server label and dialog behavior preserved
// @editedBy YAONG1230 2026-10-26: independent introduction button artwork; server label preserved
// @editedBy YAONG1230 2026-10-21
// The confirmed HTTP contract is documented in docs/INTRODUCTION_API.md.
(function(global) {
    'use strict';
    const records = new Map();
    const DRAFT_KEY = 'haema_introduction_drafts_v1';
    const placeholder = '챗봇에게 당신에 대해 알려주세요! 어떻게 불러드릴까요?';
    const scopeKey = scope => JSON.stringify([scope?.ownerId || '', scope?.storageRoot || '', scope?.storageId || '']);
    const sameScope = (a, b) => !!a && !!b && a.ownerId === b.ownerId && a.storageRoot === b.storageRoot && a.storageId === b.storageId;
    const client = () => global.HAEMA_INTRODUCTION.create();

    function drafts() {
        const raw = global.sessionStorage.getItem(DRAFT_KEY);
        const data = raw === null ? { version: 1, entries: [] } : JSON.parse(raw);
        if (data?.version !== 1 || !Array.isArray(data.entries) || data.entries.some(item =>
            !item || typeof item.key !== 'string' || typeof item.text !== 'string') ||
            new Set(data.entries.map(item => item.key)).size !== data.entries.length) throw Error('draft');
        return data;
    }
    function preserveDraft(record, remove = false) {
        try {
            const data = drafts();
            data.entries = data.entries.filter(item => item.key !== record.key);
            if (!remove) data.entries.push({ key: record.key, text: record.text });
            global.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(data));
            record.draftWarning = '';
        } catch {
            record.draftWarning = '초안을 이 탭에 보관하지 못했어요. 새로고침 전에 내용을 복사해 주세요.';
        }
    }
    function recordFor(scope) {
        const key = scopeKey(scope);
        if (!records.has(key)) {
            const record = { key, scope: scope ? { ...scope } : null, text: '', serverText: '', displayName: '사용자',
                revision: null, loaded: false, loading: false, attempted: false, saving: false, dirty: false,
                error: '', notice: '', draftWarning: '', pendingRetry: null, listNeedsRefresh: false };
            try {
                const saved = drafts().entries.find(item => item.key === key);
                if (saved) { record.text = saved.text; record.dirty = true; }
            } catch {
                record.draftWarning = '기존 초안을 확인하지 못했어요. 보관된 기록은 그대로 두었습니다.';
            }
            records.set(key, record);
        }
        return records.get(key);
    }
    const currentRecord = consoleApp => recordFor(consoleApp.getConversationScope());
    const identified = (consoleApp, record) => consoleApp.hasStorageId(record.scope);
    const isCurrent = (consoleApp, record) => sameScope(record.scope, consoleApp.getConversationScope());
    const isOpen = (consoleApp, record) => consoleApp.modalMode === 'introduction' && consoleApp.modalData === record;
    function notify(consoleApp, record) {
        if (isOpen(consoleApp, record)) refresh(consoleApp, record);
        if (isCurrent(consoleApp, record)) consoleApp.render();
    }
    function selfStatus(consoleApp, record) {
        if (!record.loaded || !isCurrent(consoleApp, record) || !record.serverText.trim()) return null;
        const bound = record.binding;
        const listed = consoleApp.memoryListStatus === 'ready' && bound?.jjumId &&
            consoleApp.allJJums?.find(item => item.jjumId === bound.jjumId);
        const facts = Array.isArray(listed?.facts)
            ? listed.facts.filter(item => typeof item?.text === 'string' && item.text.trim()) : null;
        const fromIntro = facts?.filter(item => item.source === 'introduction').length || 0;
        const synced = !!listed && bound.status === 'synced' && bound.contentSynced === true &&
            bound.syncedRevision === record.revision && !record.pendingRetry;
        const latest = Array.isArray(listed?.editHistory) &&
            listed.editHistory.filter(item => Number.isSafeInteger(item?.introductionRevision))
                .at(-1)?.introductionRevision === record.revision;
        const review = consoleApp.selfReviewRequest;
        const reviewed = review?.key === record.key && review.reviewedRevision === record.revision && review.jjumId === bound?.jjumId;
        const confirmed = synced && (latest || reviewed) && fromIntro > 0;
        const label = record.pendingRetry ? '사용자 쩜 반영 대기' :
            confirmed ? '자기소개에서 나온 사실 ' + fromIntro + '개 확인' :
            bound?.jjumId && !listed ? '목록에서 사용자 쩜 확인 필요' :
            facts?.length === 0 ? '사용자 쩜에 저장된 사실이 없어요' :
            '이번 자기소개에서 나온 사실을 확인하지 못했어요';
        return { confirmed, savedOnly: !!facts && !confirmed && !record.pendingRetry, label,
            detail: '자기소개 저장됨 · ' + label + (facts ? ' · facts ' + facts.length + '개' : '') };
    }
    function statusForJJum(consoleApp, id) {
        const record = currentRecord(consoleApp);
        return id && record.binding?.jjumId === id ? selfStatus(consoleApp, record)?.label : null;
    }
    function reviewNotice(review) {
        if (review?.tooLong) return '글이 길어 쩜 반영을 완료하지 못했어요. 내용을 줄여 다시 저장해 주세요.';
        if (review?.state === 'failed') return '자아쩜 추가 검토는 완료하지 못했어요.' +
            (review.detail ? ' ' + review.detail : '');
        if (review?.waitingForSetup) return '자아쩜 추가 검토를 위해 AI 설정을 확인해 주세요.';
        return review?.state === 'pending' ? '자아쩜 추가 검토가 아직 끝나지 않았어요.' : '';
    }
    function message(consoleApp, record) {
        if (!record.scope || !identified(consoleApp, record)) return '저장소를 연결한 뒤 자기소개를 저장할 수 있어요. 입력은 이 탭에 보관해요.';
        if (!isCurrent(consoleApp, record)) return '연결된 저장소가 바뀌었어요. 입력은 이전 저장소의 초안으로 보관해요.';
        if (!consoleApp.canUseIntroduction()) return consoleApp.introductionOnboarding && consoleApp.isStorageReady() && consoleApp.apiConfigured
            ? (record.dirty ? '입력한 소개는 이 탭에 보관했어요. 쩜통 연결을 확인한 뒤 완료를 눌러 저장해 주세요.' : '자기소개는 나중에 입력해도 돼요. 완료를 눌러 설정을 마치세요.')
            : '저장소와 AI 설정을 확인해 주세요. 작성 중인 소개는 이 탭에 보관해요.';
        if (record.saving) return '자기소개를 저장하고 있어요.';
        if (record.loading) return '저장된 자기소개를 확인하고 있어요. 먼저 작성하셔도 괜찮아요.';
        const detail = record.error || record.notice;
        if (record.pendingRetry) return '자기소개와 호칭은 저장됐지만 자아쩜 반영은 아직 완료되지 않았어요. ' +
            (detail || '저장된 내용으로 다시 반영할 수 있어요.');
        if (!record.error && !record.dirty) {
            const state = selfStatus(consoleApp, record);
            if (state) {
                const name = record.displayName === '사용자' ? '호칭 미확인' : '저장된 호칭 · ' + record.displayName;
                const review = consoleApp.selfReviewRequest;
                const notice = !state.confirmed && review?.key === record.key ? reviewNotice(review) : '';
                return [name, state.detail, detail, notice].filter(Boolean).join(' · ');
            }
        }
        return detail || (consoleApp.introductionOnboarding ? '자기소개는 선택 사항이에요. 비워 두고 완료해도 돼요.'
            : '이름이나 원하는 호칭, 기억해 줬으면 하는 내용을 자유롭게 적어주세요.');
    }
    function refresh(consoleApp, record) {
        if (!isOpen(consoleApp, record)) return;
        const text = document.getElementById('modalIntroduction');
        const save = document.getElementById('modalSave');
        const reload = document.getElementById('introductionReload');
        const retry = document.getElementById('introductionRetry');
        const status = document.getElementById('introductionStatus');
        const warning = document.getElementById('introductionDraftWarning');
        if (text) text.disabled = record.saving;
        if (save) {
            save.disabled = !isCurrent(consoleApp, record) || record.saving || !canFinishWithoutSave(consoleApp, record) &&
                (!consoleApp.canUseIntroduction() || record.loading || !record.loaded || !record.text.trim());
            save.textContent = record.saving ? '저장 중…' :
                record.pendingRetry && record.text === record.pendingRetry.text ? '자아쩜 반영 다시 시도' :
                consoleApp.introductionOnboarding ? '완료' : '저장';
        }
        if (reload) reload.disabled = record.loading || record.saving || !identified(consoleApp, record) || !isCurrent(consoleApp, record);
        if (retry) {
            retry.style.display = record.pendingRetry && record.text !== record.pendingRetry.text ? '' : 'none';
            retry.disabled = !consoleApp.canUseIntroduction() || record.loading || record.saving || !record.loaded || !isCurrent(consoleApp, record);
        }
        if (status) status.textContent = message(consoleApp, record);
        if (warning) warning.textContent = record.draftWarning;
    }
    function acceptSaved(record, result) {
        const saved = result.introduction;
        record.serverText = saved.text;
        record.displayName = saved.displayName;
        record.revision = saved.revision;
        record.binding = result.userSelfJJum || null;
        record.loaded = true;
        // Each new introduction increases revision by one. A pending GET can
        // therefore restore the original request after a reload without storing
        // another local copy of the introduction or inventing a new nickname.
        record.pendingRetry = result.userSelfJJum?.status === 'pending'
            ? { text: saved.text, revision: saved.revision - 1 } : null;
    }
    async function refreshSavedJJum(consoleApp, record) {
        if (!record.listNeedsRefresh || !isCurrent(consoleApp, record)) return;
        try {
            await consoleApp.loadLocalServerData();
            record.listNeedsRefresh = false;
        } catch {
            record.notice += ' 쩜 목록을 불러오지 못했어요. 저장된 소개 다시 확인을 눌러 목록을 다시 불러올 수 있어요.';
        }
    }
    async function load(consoleApp, record, reloadList = false) {
        if (record.loading || record.saving || !identified(consoleApp, record)) return;
        record.loading = true;
        record.attempted = true;
        record.error = '';
        refresh(consoleApp, record);
        try {
            await consoleApp.verifyConversationScope(record.scope);
            const result = await client().load(record.scope);
            if (!result.ok) throw result;
            await consoleApp.verifyConversationScope(record.scope);
            const saved = result.introduction;
            const wasPending = !!record.pendingRetry;
            acceptSaved(record, result);
            if (!record.dirty) {
                record.text = saved.text;
                if (isOpen(consoleApp, record)) {
                    const input = document.getElementById('modalIntroduction');
                    if (input) input.value = saved.text;
                }
            } else if (record.text === saved.text) {
                record.dirty = false;
                preserveDraft(record, true);
            }
            record.notice = record.dirty ? '저장된 소개를 확인했어요. 작성 중인 입력은 유지했으며, 저장하면 이 내용으로 갱신돼요.' : '';
            if (reloadList || (wasPending && result.userSelfJJum?.status === 'synced')) record.listNeedsRefresh = true;
            await refreshSavedJJum(consoleApp, record);
        } catch (error) {
            record.loaded = false;
            record.error = error.code === 'INTRODUCTION_NOT_READY'
                ? '자기소개 저장 기능을 준비 중이에요. 작성한 내용은 이 탭에 보관해요.'
                : error.error || error.message || '저장된 소개를 불러오지 못했어요. 입력은 유지했어요.';
        } finally {
            record.loading = false;
            notify(consoleApp, record);
        }
    }
    function button(consoleApp) {
        const record = currentRecord(consoleApp);
        if (consoleApp.canUseIntroduction() && identified(consoleApp, record) && !record.attempted && !record.loading) {
            record.attempted = true;
            Promise.resolve().then(() => load(consoleApp, record));
        }
        const hasIntroduction = record.serverText.trim().length > 0;
        const state = selfStatus(consoleApp, record);
        const confirmed = !!state?.confirmed && consoleApp.canUseIntroduction();
        const unconfirmed = !confirmed && (hasIntroduction || consoleApp.storageStatusUnconfirmed || consoleApp.apiStatusUnconfirmed ||
            (consoleApp.canUseIntroduction() && !record.loaded));
        // The server owns the name. Its confirmation is independent of the self-memory list.
        const hasName = !!(record.loaded && record.revision > 0 && hasIntroduction && isCurrent(consoleApp, record) &&
            consoleApp.isStorageReady() && record.displayName && record.displayName !== '사용자');
        const label = hasName ? '👤: ' + record.displayName : '👤: 자기소개';
        const title = (hasName ? record.displayName + ' · ' : '') + (state?.detail || '자기소개');
        return '<button class="tool-button introduction-button' + (confirmed ? ' is-connected' : '') + '" id="introductionBtn" type="button" data-has-name="' + hasName + '" data-unconfirmed="' + Boolean(unconfirmed) + '" data-saved-only="' + Boolean(state?.savedOnly && consoleApp.canUseIntroduction()) + '" aria-haspopup="dialog" title="' + consoleApp.escapeHtml(title) + '"><span class="tool-button-art is-default" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/introduction-default.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover has-glow" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/introduction-hover-glow.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/introduction-hover.png);border-image-source:var(--button-art)"></span><span class="tool-button-art is-connected-hover" aria-hidden="true" style="--button-art:url(Resources/haema-design/button-raster-4x/introduction-connected-glow.png);border-image-source:var(--button-art)"></span><span class="tool-button-label">' + consoleApp.escapeHtml(label) + '</span></button>';
    }
    function open(consoleApp, onboarding = false) {
        const record = currentRecord(consoleApp);
        if (record.saving) return;
        consoleApp.introductionOnboarding = onboarding ? {} : null;
        consoleApp.modalReturnFocus = consoleApp.getFocusReference(onboarding ? document.getElementById('introductionBtn') : document.activeElement);
        consoleApp.modalMode = 'introduction';
        consoleApp.modalData = record;
        consoleApp.render();
        if (!record.loaded && !record.loading) load(consoleApp, record);
    }
    function render(consoleApp) {
        const record = consoleApp.modalData;
        return '<div class="form-group"><label class="form-label" for="modalIntroduction">나를 소개하는 글</label>' +
            '<textarea class="form-textarea introduction-textarea" id="modalIntroduction" rows="8" placeholder="' + placeholder + '" aria-describedby="introductionStatus introductionDraftWarning">' + consoleApp.escapeHtml(record.text) + '</textarea></div>' +
            '<p class="introduction-status" id="introductionStatus" role="status" aria-live="polite">' + consoleApp.escapeHtml(message(consoleApp, record)) + '</p>' +
            '<p class="introduction-status" id="introductionDraftWarning" role="status">' + consoleApp.escapeHtml(record.draftWarning) + '</p>' +
            '<button class="btn btn-secondary" id="introductionReload" type="button">저장된 소개 다시 확인</button> ' +
            '<button class="btn btn-secondary" id="introductionRetry" type="button" style="display:none">저장된 소개 다시 반영</button>';
    }
    function bind(consoleApp) {
        const record = consoleApp.modalData;
        const input = document.getElementById('modalIntroduction');
        // HTML parsing drops the first LF immediately after <textarea>. Restore
        // via the value property without resetting an already-correct selection.
        if (input && input.value !== record.text.replace(/\r\n?/g, '\n')) input.value = record.text;
        input?.addEventListener('compositionstart', () => { consoleApp.isComposing = true; });
        input?.addEventListener('compositionend', () => {
            consoleApp.isComposing = false;
            record.text = input.value;
            record.dirty = record.text !== record.serverText;
            preserveDraft(record, !record.dirty);
            if (consoleApp.deferredCompositionRender) consoleApp.render();
            else refresh(consoleApp, record);
        });
        input?.addEventListener('input', () => {
            record.text = input.value;
            record.dirty = record.text !== record.serverText;
            if (record.loaded) record.error = '';
            record.notice = '';
            preserveDraft(record, !record.dirty);
            refresh(consoleApp, record);
        });
        document.getElementById('introductionReload')?.addEventListener('click', () => load(consoleApp, record, true));
        document.getElementById('introductionRetry')?.addEventListener('click', () => {
            if (record.pendingRetry) save(consoleApp, true);
        });
        refresh(consoleApp, record);
    }
    function canFinishWithoutSave(consoleApp, record) {
        return !!consoleApp.introductionOnboarding && !record.dirty && !record.draftWarning && !record.pendingRetry;
    }
    function preparationDialog() {
        // The console replaces #app while the list loads. Keep the modal in the browser's top layer.
        const dialog = document.createElement('dialog');
        dialog.className = 'haema-dialog introduction-preparation';
        const emblem = document.createElement('span');
        emblem.className = 'preparation-emblem';
        emblem.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = '해마 준비 중💧💧';
        dialog.append(emblem, label);
        dialog.setAttribute('aria-label', dialog.textContent);
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('closedby', 'none');
        dialog.addEventListener('cancel', event => event.preventDefault());
        dialog.addEventListener('keydown', event => {
            if (['Escape', 'Enter', ' ', 'Tab'].includes(event.key)) event.preventDefault();
        });
        return dialog;
    }
    async function save(consoleApp, retrySaved = false) {
        const record = consoleApp.modalData;
        const onboarding = consoleApp.introductionOnboarding;
        if (!record || !isOpen(consoleApp, record) || !isCurrent(consoleApp, record) || record.saving) return;
        if (canFinishWithoutSave(consoleApp, record) && !retrySaved) {
            consoleApp.closeModal();
            return;
        }
        if (!consoleApp.canUseIntroduction() || record.loading || !record.loaded) return;
        const pending = record.pendingRetry;
        if (retrySaved && !pending) return;
        const retry = pending && (retrySaved || record.text === pending.text);
        const text = retry ? pending.text : record.text;
        const revision = retry ? pending.revision : record.revision;
        if (!text.trim()) return;
        const dialog = preparationDialog();
        const returnFocus = consoleApp.modalReturnFocus;
        const epoch = consoleApp.conversationScopeEpoch;
        const current = () => epoch === consoleApp.conversationScopeEpoch && isCurrent(consoleApp, record);
        let timeout, scopeCheck, finishForeground, saved = false;
        const interrupted = new Promise((_, reject) => {
            timeout = setTimeout(() => reject({ code: 'INTRODUCTION_TIMEOUT' }), 120000);
            scopeCheck = setInterval(() => {
                if (!current()) reject({ code: 'INTRODUCTION_STALE' });
            }, 250);
        });
        // Race each step separately so a late response cannot start the next step or overwrite a retry.
        const wait = async operation => {
            const result = await Promise.race([operation, interrupted]);
            if (!current()) throw { code: 'INTRODUCTION_STALE' };
            return result;
        };
        record.saving = true;
        record.error = record.notice = '';
        preserveDraft(record);
        try {
            consoleApp.closeModal();
            document.body.append(dialog);
            dialog.showModal();
            await wait(consoleApp.verifyConversationScope(record.scope));
            const result = await wait(client().save(record.scope, text, revision));
            await wait(consoleApp.verifyConversationScope(record.scope));
            if (result.introductionUsage !== undefined) consoleApp.receiveIntroductionUsage?.(record.scope, result.introductionUsage);
            if (!result.ok && !result.introductionSaved) throw result;
            acceptSaved(record, result);
            saved = true;
            record.dirty = record.text !== record.serverText;
            if (record.dirty) record.notice = '작성 중인 입력은 유지했어요.';
            if (record.pendingRetry) return;
            if (record.binding?.status !== 'synced') {
                record.error = '자기소개를 저장했어요. 자아쩜 반영 상태는 확인하지 못했어요.';
                return;
            }
            record.listNeedsRefresh = true;
            const foregroundDone = new Promise(resolve => { finishForeground = resolve; });
            const review = await wait(consoleApp.refreshSelfReview?.(record.scope, true, foregroundDone));
            if (review === 'stale') throw { code: 'INTRODUCTION_STALE' };
            await wait(consoleApp.loadLocalServerData());
            record.listNeedsRefresh = consoleApp.memoryListStatus !== 'ready' ||
                !consoleApp.allJJums?.some(item => item.jjumId === record.binding.jjumId);
            if (record.listNeedsRefresh) {
                record.error = '자기소개를 저장했어요. 목록에서 자아쩜을 찾지 못했어요. 저장된 소개를 다시 확인해 주세요.';
            } else if (review === 'reviewed' && record.binding.contentSynced !== true) {
                // A save may only have confirmed the binding. Read back the reviewed revision without replaying the save.
                const latest = await wait(client().load(record.scope));
                if (latest.ok && latest.introduction.revision === record.revision && latest.introduction.text === record.serverText &&
                    latest.userSelfJJum?.jjumId === record.binding.jjumId) {
                    acceptSaved(record, latest);
                } else {
                    record.error = '자기소개를 저장했어요. 최신 반영 상태는 저장된 소개 다시 확인을 눌러 확인해 주세요.';
                }
            } else if (review === 'failed') {
                record.error = '자기소개 원문을 저장했어요. ' + reviewNotice(consoleApp.selfReviewRequest);
            } else if (review === 'pending') {
                consoleApp.statusText = consoleApp.selfReviewRequest?.waitingForSetup
                    ? '자기소개 검토 · AI 설정 확인 필요' : '자기소개 검토 대기';
            }
        } catch (error) {
            if (!current() || error.code === 'INTRODUCTION_STALE') {
                record.loaded = false;
                record.error = '연결이 바뀌었어요. 저장된 소개를 다시 확인해 주세요.';
            } else if (saved) {
                record.error = '자기소개를 저장했어요. 쩜 목록 반영은 확인하지 못했어요. 저장된 소개를 다시 확인해 주세요.';
            } else if (error.code === 'INTRODUCTION_TIMEOUT') {
                record.loaded = false;
                record.error = '응답이 늦어 저장 여부를 확인하지 못했어요. 입력은 유지했으니 저장된 소개를 다시 확인해 주세요.';
            } else {
                record.error = error.code === 'INTRODUCTION_CONFLICT'
                    ? '저장된 소개가 바뀌었어요. 입력은 유지했으니 저장된 소개를 다시 확인한 뒤 저장해 주세요.'
                    : error.code === 'INTRODUCTION_NOT_READY'
                        ? '자기소개 저장 기능을 준비 중이에요. 입력은 이 탭에 보관해요.'
                        : error.error || error.message || '저장 완료를 확인하지 못했어요. 입력은 유지했어요.';
                if (error.code === 'INTRODUCTION_CONFLICT' || error.code === 'INTRODUCTION_NOT_READY') record.loaded = false;
            }
        } finally {
            finishForeground?.();
            clearTimeout(timeout);
            clearInterval(scopeCheck);
            if (dialog.open) dialog.close();
            dialog.remove();
            record.saving = false;
            if (!current()) return;
            if (saved && !record.dirty) preserveDraft(record, true);
            const restore = onboarding === consoleApp.introductionOnboarding && !consoleApp.modalMode && !document.querySelector('dialog[open], .modal-overlay.active');
            if (restore && (record.error || record.pendingRetry || record.dirty || record.draftWarning)) {
                consoleApp.modalReturnFocus = returnFocus;
                consoleApp.modalMode = 'introduction';
                consoleApp.modalData = record;
            }
            consoleApp.render();
            if (restore && !consoleApp.modalMode) consoleApp.findFocusTarget(returnFocus)?.focus({ preventScroll: true });
        }
    }
    function hasSaved(consoleApp) {
        const record = currentRecord(consoleApp);
        return identified(consoleApp, record) && record.loaded && record.revision > 0 && !!record.serverText.trim();
    }
    // Read back a name selected after the introduction was saved. Never replay a save.
    async function refreshSavedName(consoleApp) {
        const record = currentRecord(consoleApp);
        if (!record.loaded || !record.serverText.trim() || record.dirty || record.loading || record.saving ||
            record.pendingRetry || !consoleApp.canUseIntroduction() || !isCurrent(consoleApp, record)) return;
        await load(consoleApp, record);
    }
    function retryLoad(consoleApp) {
        const record = currentRecord(consoleApp);
        if (consoleApp.canUseIntroduction() && record.attempted && !record.loaded && !record.loading) {
            void load(consoleApp, record);
        }
    }
    global.HAEMA_INTRODUCTION_MODAL = { button, open, render, bind, save, hasSaved, retryLoad, refreshSavedName, statusForJJum, preparationDialog };
})(window);
