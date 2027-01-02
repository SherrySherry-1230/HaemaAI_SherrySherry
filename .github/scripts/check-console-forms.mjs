// @editedBy SherrySherry 2026-12-27
// @editedBy SherrySherry 2026-12-20
// Only run in an isolated browser context with network requests blocked.
import assert from 'node:assert/strict';

export async function checkConsoleForms(page) {
  await page.waitForFunction(() => !!globalThis.HAEMA_CONSOLE?.openApiKeyModal && !!document.getElementById('storageBtn'));
  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    const scope = { ownerId: 'demo', storageRoot: '/fixture', storageId: 'sample' };
    const mock = globalThis.formFixture = {
      mode: 'full', result: 'wait', calls: 0, unexpected: [], aborts: 0, catalogue: true, scope
    };
    const state = () => ({ connection: 'connected', runtimeMode: mock.mode, aiReady: false });
    Object.assign(app, { storageIdentity: scope, conversationOwnerId: scope.ownerId, storageConnected: true,
      storageStatusUnconfirmed: false, localConnectionState: state() });
    const json = data => Response.json(data);
    globalThis.HAEMA_LOCAL_CONNECTION = {
      status: state, subscribe: () => () => {}, describeFailure: () => null,
      async request(operation, input, { signal } = {}) {
        switch (operation) {
          case 'storage.status': return json({ connected: true, ...scope, jjums: [] });
          case 'storage.pick': return json({ cancelled: true });
          case 'settings.save': {
            mock.submissions = (mock.submissions || 0) + 1;
            return new Promise(() => {});
          }
          case 'settings.status': return json({ configured: false, modelCatalogue: mock.catalogue });
          case 'introduction.get': return json({ ...scope, success: true,
            introduction: { text: '', displayName: '사용자', revision: 0, updatedAt: null } });
          case 'models.list': {
            mock.calls++;
            signal?.addEventListener('abort', () => mock.aborts++, { once: true });
            if (mock.result === 'wait') return new Promise(resolve => {
              mock.reply = () => resolve(json({ success: true, models: [{ id: 'late' }] }));
            });
            if (mock.result === 'denied') return new Response('do not display', { status: 403 });
            const models = mock.result === 'empty' ? [] : [{ id: 'one' }, { id: 'two' }, { id: 'one' }];
            return json({ success: true, models });
          }
          case 'conversation.usage': return json({ success: true, conversationUsage: null });
          case 'memory.list': return json({ success: true, jjums: [] });
          default: mock.unexpected.push(operation); throw new Error('Unexpected operation in a synthetic fixture');
        }
      }
    };
    app.openApiKeyModal();
  });

  const save = page.locator('#modalSave');
  const key = page.locator('#modalApiKey');
  const refresh = page.locator('#modalRefreshModels');
  const model = page.locator('#modalApiModel');
  const status = page.locator('#modalApiConnectionStatus');
  const result = value => page.evaluate(v => { globalThis.formFixture.result = v; }, value);
  const close = () => page.locator('#modalClose').click();
  await page.locator('#modalApiProvider').selectOption('openai');
  assert.ok(await save.isDisabled());
  await key.fill('fixture-a');
  await refresh.click();
  assert.ok(await refresh.isDisabled() && await save.isDisabled());
  await key.fill('fixture-b');
  await result('denied');
  await refresh.click();
  await status.filter({ hasText: '403' }).waitFor();
  assert.ok(await save.isDisabled());
  assert.doesNotMatch(await status.innerText(), /do not display|fixture-/);
  await result('empty');
  await refresh.click();
  await status.filter({ hasText: '사용 가능한 모델이 없어요' }).waitFor();
  assert.ok(await save.isDisabled() && await refresh.isEnabled());
  await result('ok');
  await refresh.click();
  await model.waitFor();
  await page.evaluate(() => globalThis.formFixture.reply());
  assert.deepEqual(await model.locator('option').evaluateAll(items => items.map(x => x.value)), ['', 'one', 'two']);
  assert.ok(await save.isDisabled());
  await model.selectOption('two');
  assert.ok(await save.isEnabled());
  await result('wait');
  await refresh.click();
  assert.ok(await save.isDisabled());
  await status.filter({ hasText: '15초 동안' }).waitFor({ timeout: 25000 });
  assert.ok(await refresh.isEnabled() && await save.isDisabled());
  assert.equal(await page.evaluate(() => globalThis.formFixture.aborts), 2);
  await result('ok');
  await refresh.click();
  // The selected value stays visible while the replacement catalogue is pending.
  await page.locator('#modalApiModel:enabled').waitFor({ timeout: 20000 });
  assert.deepEqual(await model.locator('option').evaluateAll(items => items.map(x => x.value)), ['', 'one', 'two']);
  assert.equal(await model.inputValue(), 'two');
  assert.ok(await save.isEnabled());
  await key.fill('');
  assert.ok(await save.isDisabled());
  await close();

  await page.evaluate(() => {
    Object.assign(globalThis.formFixture, { mode: 'setup-only', catalogue: false });
    globalThis.HAEMA_CONSOLE.openApiKeyModal();
  });
  await page.locator('#modalApiProvider').selectOption('openai');
  await key.fill('fixture-c');
  await page.locator('input#modalApiModel').waitFor();
  assert.ok(await save.isDisabled());
  await model.fill('fixture-model');
  assert.ok(await save.isEnabled());
  // Accelerate only the acknowledgement deadline for the deliberately silent mock.
  await page.evaluate(() => {
    const schedule = globalThis.setTimeout;
    globalThis.setTimeout = (fn, ms, ...args) => {
      if (ms === 15000) {
        globalThis.setTimeout = schedule;
        return schedule(fn, 200, ...args);
      }
      return schedule(fn, ms, ...args);
    };
  });
  await save.click();
  await page.locator('[data-dialog-action="confirm"]').click();
  assert.ok(await save.isDisabled());
  await page.locator('#currentApiSettings').filter({ hasText: '저장 결과를 확인하지 못했어요' }).waitFor();
  assert.equal(await page.evaluate(() => globalThis.formFixture.submissions), 1);
  await close();

  await page.evaluate(() => globalThis.HAEMA_CONSOLE.openCreateModal());
  assert.ok(await save.isDisabled());
  await page.locator('#modalJJumName').fill('테스트');
  const separateDetails = await page.locator('label[for="modalFacts"]').innerText();
  if (separateDetails.includes('쩜 정보')) {
    assert.ok(await save.isDisabled());
    await page.locator('#modalSummary').fill('테스트용 인물');
    assert.ok(await save.isDisabled());
    await page.locator('#modalFacts').fill('검증용으로 만든 가상 인물이다.');
  }
  assert.ok(await save.isEnabled());
  await page.locator('#modalSeons').fill('invalid');
  assert.ok(await save.isDisabled());
  await page.locator('#modalSeons').fill('');
  assert.ok(await save.isEnabled());
  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    app.storageIdentity = { ...globalThis.formFixture.scope, storageId: 'other' };
    app.render();
  });
  assert.ok(await save.isDisabled());
  await close();

  await page.evaluate(() => {
    const app = globalThis.HAEMA_CONSOLE;
    Object.assign(app, { storageIdentity: globalThis.formFixture.scope, apiConfigured: true,
      apiStatusUnconfirmed: false, introductionAvailable: true });
    app.openIntroduction();
  });
  await page.waitForFunction(() => globalThis.HAEMA_CONSOLE.modalData?.loaded);
  assert.ok(await save.isDisabled());
  await page.locator('#modalIntroduction').fill('테스트 소개');
  assert.ok(await save.isEnabled());
  await close();

  await page.locator('#storageBtn').click();
  await page.locator('#storageManageOptions').evaluate(node => { node.open = true; });
  const create = page.locator('#storageCreateBtn');
  await page.locator('#storagePathClearBtn').click();
  assert.ok(await create.isDisabled() && await page.locator('#storageFolderSelectBtn').isEnabled());
  await page.locator('#storagePathInput').fill('relative');
  assert.ok(await create.isDisabled());
  await page.locator('#storagePathInput').fill('/fixture');
  assert.ok(await create.isEnabled());
  assert.deepEqual(await page.evaluate(() => globalThis.formFixture.unexpected), []);
}
