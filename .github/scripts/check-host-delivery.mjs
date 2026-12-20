// @editedBy SherrySherry 2026-12-20
// Synthetic data only. The caller blocks all traffic except static site files.
import assert from 'node:assert/strict';

export async function checkHostDelivery(page) {
  const warnings = [];
  page.on('console', line => {
    if (line.type() === 'warning' && line.text().startsWith('[해마.ai]')) warnings.push(line.text());
  });
  await page.waitForFunction(() => globalThis.HAEMA_CONSOLE?.switchChatHost && !!document.querySelector('#userInput'));
  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    const scope = { ownerId: 'demo', storageRoot: '/fixture', storageId: 'sample' };
    const state = () => ({ connection: 'connected', runtimeMode: mock.setup ? 'setup-only' : 'full', aiReady: !mock.setup,
      rolePreparation: mock.preparation, settingsUpdating: !!mock.updating });
    const mock = globalThis.hostFixture = { turns: [], sends: 0, lists: 0 };
    const ok = data => Response.json({ success: true, ...data });
    globalThis.HAEMA_LOCAL_CONNECTION = {
      status: state, subscribe: () => () => {}, describeFailure: () => null,
      async request(operation, input) {
        switch (operation) {
          case 'settings.status':
            mock.settingsReads = (mock.settingsReads || 0) + 1;
            return ok({ mode: 'full', providerConfigured: true, configured: true, provider: 'openai',
              model: 'fixture', maskedKey: '****', modelCatalogue: true, aiReady: true, introductionAvailable: !!mock.self });
          case 'models.list':
            mock.checks = (mock.checks || 0) + 1;
            if (JSON.stringify(Object.keys(input).sort()) !== JSON.stringify(['baseUrl', 'catalogue', 'provider', 'savedKeyStorageId']) ||
              input.provider !== 'openai' || input.catalogue !== true || input.savedKeyStorageId !== scope.storageId ||
              input.baseUrl !== '') throw Error('Unexpected catalogue request');
            if (mock.failList) return Response.json({ error: { code: 'hidden_fixture_code' } }, { status: 503 });
            return ok({ models: [{ id: mock.missing ? 'another' : 'fixture' }] });
          case 'storage.status': return ok({ connected: true, ...scope, jjums: [] });
          case 'memory.list': mock.lists++; return ok({ jjums: mock.self ? [{
            jjumId: 'synthetic-user', jjumName: '사용자', type: '사용자 자아쩜',
            editHistory: [{ introductionRevision: mock.source === 'stale' ? 1 : 2 }],
            facts: mock.source ? [{ source: mock.source === 'other' ? 'conversation' : 'introduction',
              text: mock.source === 'blank' ? '   ' : '스키를 좋아한다.' }] : []
          }] : [] });
          case 'introduction.get': return ok({ ...scope,
            introduction: { text: '소개 원문 예시', displayName: mock.name || '여울', revision: 2, updatedAt: '2026-12-01T03:00:00.000Z' },
            userSelfJJum: { jjumId: 'synthetic-user', status: mock.synced ? 'synced' : 'pending',
              syncedRevision: mock.synced ? 2 : 0, contentSynced: !!mock.synced } });
          case 'introduction.save': mock.unsolicited = true; throw Error('Unexpected write');
          case 'conversation.usage': return ok({ conversationUsage: null });
          case 'host.list': return ok({ defaultMode: 'haema-only', hosts: globalThis.HAEMA_TEST_HOST.hosts,
            modes: [{ id: 'haema-only', name: 'standalone', hostReply: false }, { id: 'host', name: 'host', hostReply: true }] });
          case 'host.status': return ok({ ...input, ready: true, inputSnapshots: false });
          case 'host.conversation.get': return ok({ ...input, turns: mock.turns });
          case 'host.conversation.send': {
            const n = ++mock.sends;
            const turn = { turnId: input.turnId, text: input.text };
            if (n === 1) await new Promise(resolve => { mock.release = resolve; });
            if (n === 4) {
              mock.turns.push({ ...turn, state: 'failed', error: { code: 'UNAVAILABLE' } });
              return ok({ ...input, turns: mock.turns });
            }
            if (n === 2) {
              mock.turns.push({ ...turn, state: 'complete', reply: {
                text: '모의 답변', usage: { scope: 'host', inputTokens: 3, outputTokens: 2, totalTokens: 5 } },
                memory: { status: 'saved', createdCount: 0, updatedCount: 1, storedCount: 1 } });
              return ok({ ...input, turns: mock.turns });
            }
            mock.turns.push({ ...turn, state: 'failed', error: { code: n === 1 ? 'UNAVAILABLE' : 'hidden_fixture_journal' } });
            return Response.json({ success: false, error: { code: n === 1 ? 'MODEL_UNAVAILABLE' : 'hidden_fixture_raw',
              message: 'hidden_fixture_body' } }, { status: 503 });
          }
          default: throw Error('Unexpected fixture operation');
        }
      }
    };
    Object.assign(app, { storageIdentity: scope, conversationOwnerId: scope.ownerId, storageConnected: true,
      storageStatusUnconfirmed: false, localConnectionState: state(), apiConfigured: true, apiStatusUnconfirmed: false,
      confirmedApiProfile: { scope, provider: 'openai', model: 'fixture', baseURL: '', maskedKey: 'hidden_fixture_profile' } });
    app.switchChatHost('friend');
  });
  const ready = () => page.waitForFunction(() => {
    const s = globalThis.HAEMA_TEST_HOST.state;
    return s.ready && !s.loading && !s.refreshing && !s.sending && !s.memoryRefreshing;
  });
  await ready();
  const input = page.locator('#userInput');
  const checked = () => page.locator('#apiKeyBtn').evaluate(node => node.classList.contains('is-connected'));
  assert.equal(await checked(), true);
  assert.match(await page.locator('#aiReplyStatus').innerText(), /AI 응답 미확인/);
  assert.equal(await page.locator('#topicSearch').count(), 0);
  assert.equal(await page.evaluate(() => 'conversationHints' in globalThis.HAEMA_CONVERSATION_SESSION), false);
  const apiMarker = () => page.locator('#apiKeyBtn .tool-button-status').textContent();
  const mode = setup => page.evaluate(value => {
    globalThis.hostFixture.setup = value;
    const app = globalThis.HAEMA_CONSOLE;
    app.localConnectionState = globalThis.HAEMA_LOCAL_CONNECTION.status();
    app.render();
  }, setup);
  assert.equal(await apiMarker(), '✅');
  const mount = page.locator('#haemaMount');
  assert.equal(await mount.count(), 1);
  assert.match(await mount.innerText(), /🪸해마 장착완료🪸/);
  assert.doesNotMatch(await mount.innerText(), /기밀학습 완료/);
  const preparation = (phase, updating = false) => page.evaluate(([phase, updating]) => {
    Object.assign(globalThis.hostFixture, { preparation: phase, updating });
    const app = globalThis.HAEMA_CONSOLE;
    app.localConnectionState = globalThis.HAEMA_LOCAL_CONNECTION.status();
    app.render();
  }, [phase, updating]);
  await preparation('pending');
  assert.match(await mount.innerText(), /지침 준비 중/);
  await preparation('ready');
  assert.match(await mount.innerText(), /🤖해마.ai 기밀학습 완료🤖/);
  await preparation('ready', true);
  assert.equal(await mount.count(), 0);
  await preparation('failed');
  assert.doesNotMatch(await mount.innerText(), /기밀학습 완료/);
  await preparation('hidden_fixture');
  assert.doesNotMatch(await mount.innerText(), /hidden_fixture/);
  await preparation('ready');
  await mode(true);
  assert.equal(await mount.count(), 0);
  assert.equal(await checked(), false);
  assert.equal(await apiMarker(), '💾');
  await mode(false);
  assert.equal(await checked(), true);
  assert.equal(await apiMarker(), '✅');
  await input.fill('hidden_fixture_text');
  await input.press('Enter');
  await page.waitForFunction(() => !!globalThis.hostFixture.release);
  assert.equal(await input.inputValue(), '');
  await input.fill('다음 문장');
  assert.equal(await page.locator('#topicSearch').count(), 0);
  assert.equal(await page.locator('#conversationTopics').isVisible(), false);
  assert.doesNotMatch(await page.locator('.panel-left').innerText(), /경청 중/);
  await page.evaluate(() => globalThis.hostFixture.release());
  await ready();
  assert.equal(await input.inputValue(), '다음 문장');
  const first = page.locator('.host-diagnostic').first();
  await first.locator('summary').click();
  assert.match(await first.innerText(), /host\.conversation\.send · HTTP 503 · MODEL_UNAVAILABLE · 기록 UNAVAILABLE/);
  assert.match(await page.locator('.conversation-history').innerText(), /쩜 저장 결과 미확인/);
  assert.equal(await checked(), true);
  assert.match(await page.locator('#aiReplyStatus').innerText(), /AI 응답 미확인/);
  assert.equal(await page.locator('[data-test-host-role="assistant"]').count(), 0);
  await input.press('Enter');
  await ready();
  assert.equal(await input.inputValue(), '');
  assert.equal(await checked(), true);
  assert.match(await page.locator('#aiReplyStatus').innerText(), /AI 답변 확인됨/);
  assert.equal(await page.locator('[data-test-host-role="assistant"]').count(), 1);
  assert.match(await page.locator('.conversation-history').innerText(), /기존 쩜 갱신 1개/);
  await input.fill('세 번째 문장');
  await input.press('Enter');
  await ready();
  assert.equal(await input.inputValue(), '');
  assert.equal(await checked(), true);
  assert.match(await page.locator('#aiReplyStatus').innerText(), /AI 응답 미확인/);
  assert.match(await page.locator('.host-diagnostic').last().textContent(), /HTTP 503 · UNKNOWN · 기록 UNKNOWN/);
  assert.equal(await page.evaluate(() => globalThis.hostFixture.sends), 3);
  await input.fill('네 번째 문장');
  await input.press('Enter');
  await ready();
  assert.match(await page.locator('.host-diagnostic').last().textContent(), /HTTP 200 · 기록 UNAVAILABLE/);
  assert.match(await page.locator('.haema-status-pill').innerText(), /직전 답변 실패/);
  assert.equal(await mount.count(), 1);
  assert.equal(await page.locator('.conversation-history #haemaMount').count(), 0);
  assert.equal(await page.evaluate(() => globalThis.hostFixture.checks || 0), 0);
  for (const [i, label] of ['API 모델 목록 확인됨', '목록에 선택한 모델이 없어요', '모델 목록 조회 실패'].entries()) {
    await page.evaluate(i => Object.assign(globalThis.hostFixture, { missing: i === 1, failList: i === 2 }), i);
    await page.locator('#testHostReload').click();
    await page.waitForFunction(label => document.getElementById('modelCheckStatus')?.textContent === label, label);
    await ready();
    assert.equal(await page.evaluate(() => globalThis.hostFixture.checks), i + 1);
    assert.equal(await page.evaluate(() => globalThis.hostFixture.sends), 4);
    assert.match(await page.locator('#aiReplyStatus').innerText(), /AI 응답 미확인/);
    assert.doesNotMatch(await page.locator('.test-host-controls').innerText(), /hidden_fixture/);
  }
  assert.equal(await page.evaluate(() => globalThis.hostFixture.turns[1].text), '다음 문장');
  assert.ok(await page.evaluate(() => globalThis.hostFixture.lists >= 3));
  assert.ok(warnings.some(line => line.includes('HTTP 503 · MODEL_UNAVAILABLE')));
  assert.ok(!warnings.join(' ').includes('hidden_fixture'));
  assert.ok(!(await page.locator('.host-diagnostic').allTextContents()).join(' ').includes('hidden_fixture'));

  await page.evaluate(async () => {
    const app = globalThis.HAEMA_CONSOLE;
    globalThis.hostFixture.self = true;
    app.introductionAvailable = true;
    await app.loadLocalServerData();
    app.openIntroduction();
  });
  await page.waitForFunction(() => document.getElementById('introductionStatus')?.textContent.includes('아직 완료되지'));
  const introChecked = () => page.locator('#introductionBtn').evaluate(node => node.classList.contains('is-connected'));
  assert.equal(await introChecked(), false);
  const introName = page.locator('#introductionBtn .tool-button-label');
  assert.equal(await introName.textContent(), '③ 여울');
  const reloadFacts = async source => {
    await page.evaluate(value => Object.assign(globalThis.hostFixture, { synced: true, source: value }), source);
    await page.locator('#introductionReload').click();
    await page.waitForFunction(() => !document.getElementById('introductionReload')?.disabled);
  };
  for (const source of ['', 'blank', 'other', 'stale']) {
    await reloadFacts(source);
    assert.equal(await introChecked(), false);
    assert.equal(await page.locator('#introductionBtn .tool-button-status').textContent(), '💾');
    assert.match(await page.locator('#introductionStatus').innerText(),
      !source || source === 'blank' ? /저장된 사실이 없어요/ : /사실을 확인하지 못했어요/);
  }
  await reloadFacts('introduction');
  assert.match(await page.locator('#introductionStatus').innerText(), /자기소개에서 나온 사실 1개 확인/);
  assert.equal(await introChecked(), true);
  assert.equal(await introName.textContent(), '③ 여울');
  assert.equal(await page.locator('#introductionBtn .tool-button-status').textContent(), '✅');
  await page.evaluate(() => { globalThis.hostFixture.name = '새봄'; });
  await reloadFacts('introduction');
  assert.equal(await introName.textContent(), '③ 새봄');
  await page.locator('#modalIntroduction').fill('수정 중인 소개');
  await page.locator('#introductionReload').click();
  await page.waitForFunction(() => !document.getElementById('introductionReload')?.disabled);
  assert.equal(await page.locator('#modalIntroduction').inputValue(), '수정 중인 소개');
  assert.equal(await page.evaluate(() => !!globalThis.hostFixture.unsolicited), false);
  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    app.closeModal();
    app.toggleJJum('synthetic-user');
  });
  const detail = page.locator('[data-jjum-id="synthetic-user"]');
  assert.match(await detail.innerText(), /스키를 좋아한다/);
  assert.equal(await detail.locator('[data-action="introduction"]').count(), 1);
  assert.ok(!(await detail.innerText()).includes('소개 원문 예시'));
  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    app.selectedTestHost = '';
    app.render();
  });
  assert.equal(await mount.count(), 1);
  assert.match(await mount.innerText(), /🪸해마 장착완료🪸/);
}
