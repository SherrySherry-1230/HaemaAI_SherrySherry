// @editedBy SherrySherry 2026-12-03
export function createConnectionPanel(connection) {
    let panel, label, folder, retry, disconnect;
    let activeRequest = 0, reading = false, checked = false, disconnectAttempt = null, endMessage = '';

    function reset() {
        activeRequest++;
        reading = checked = false;
        panel?.remove();
        panel = null;
        disconnectAttempt = null;
        endMessage = '';
    }

    async function readFolder() {
        if (reading || !panel || connection.status().connection !== 'connected') return;
        reading = true;
        retry.disabled = true;
        const request = ++activeRequest;
        const stillCurrent = () => request === activeRequest && connection.status().connectionOnly &&
            connection.status().connection === 'connected' && !connection.status().recovering;
        folder.textContent = '폴더를 확인하고 있어요.';
        try {
            const response = await connection.request('storage.status');
            const data = await response.json();
            if (!stillCurrent()) return;
            if (!response.ok || data?.connectionOnly !== true || data.connected !== true ||
                typeof data.storageRoot !== 'string' || !data.storageRoot.trim() ||
                typeof data.storageId !== 'string' || !/^[a-f0-9]{64}$/.test(data.storageId)) {
                throw new Error();
            }
            folder.textContent = data.storageRoot;
        } catch {
            if (stillCurrent()) folder.textContent = '선택한 폴더를 확인하지 못했어요. 폴더 위치를 확인해 주세요.';
        } finally {
            if (request === activeRequest) {
                reading = false;
                checked = true;
                retry.disabled = false;
            }
        }
    }

    function show(app, state) {
        if (!state.connectionOnly) {
            if (panel) reset();
            return false;
        }
        if (!panel) {
            app.innerHTML = '<main class="storage-connection-panel"><h1>쩜통 연결</h1>' +
                '<p class="storage-connection-description">연결 전용 실행기예요. 이 브라우저와 선택한 쩜통 폴더의 연결 상태를 확인할 수 있어요.</p>' +
                '<p data-connection-state role="status"></p><h2>선택한 쩜통 폴더</h2><p data-connection-folder aria-live="polite"></p>' +
                '<div><button class="btn" type="button" data-connection-retry>폴더 다시 확인</button> ' +
                '<button class="btn" type="button" data-connection-end>브라우저 연결 해제</button></div></main>';
            panel = app.firstElementChild;
            label = panel.querySelector('[data-connection-state]');
            folder = panel.querySelector('[data-connection-folder]');
            retry = panel.querySelector('[data-connection-retry]');
            disconnect = panel.querySelector('[data-connection-end]');
            retry.addEventListener('click', readFolder);
            disconnect.addEventListener('click', async () => {
                if (disconnectAttempt) return;
                const attempt = {};
                disconnectAttempt = attempt;
                disconnect.disabled = true;
                let message;
                try {
                    const result = await connection.disconnect();
                    message = result.confirmed ? '브라우저 연결을 해제했어요.' : '브라우저 연결을 닫았어요. 실행기에서 해제됐는지는 확인하지 못했어요.';
                } catch {
                    message = '연결 해제 결과를 확인하지 못했어요.';
                }
                if (disconnectAttempt === attempt) {
                    disconnectAttempt = null;
                    endMessage = message;
                    show(app, connection.status());
                }
            });
        }
        const online = state.connection === 'connected' && !state.recovering;
        if (online) { endMessage = ''; disconnectAttempt = null; }
        label.textContent = online ? '브라우저와 실행기가 연결됐어요.' :
            (endMessage || (state.recovering || state.connection === 'connecting' ? '실행기와 연결하고 있어요.' : '브라우저와 실행기의 연결을 확인할 수 없어요.'));
        disconnect.hidden = !online;
        disconnect.disabled = !online;
        retry.hidden = !online;
        if (!online) {
            activeRequest++;
            reading = checked = false;
            folder.textContent = '실행기에서 웹콘솔을 다시 열면 폴더를 확인할 수 있어요.';
        } else if (!checked && !reading) {
            void readFolder();
        }
        return true;
    }
    return Object.freeze({ show });
}
