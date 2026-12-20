// @editedBy SherrySherry 2026-12-20
// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-14
// Public-only smoke test. No connected device, secrets or real notifications.
import assert from 'node:assert/strict';
import { checkHostDelivery } from './check-host-delivery.mjs';
import { checkConsoleForms } from './check-console-forms.mjs';
import { chromium } from '@playwright/test';

const site = 'https://sherrysherry-1230.github.io/HaemaAI_SherrySherry/';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const route of ['', 'thunder_test1230/']) {
    const name = route ? '썬더톡' : '메인';
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(20000);
    const errors = [], calls = [];
    page.on('pageerror', error => errors.push(error.name));
    await page.route('**/*', async request => {
      const url = request.request().url();
      if (['fetch', 'xhr'].includes(request.request().resourceType())) calls.push(request.request().method());
      if (!url.startsWith(site) || request.request().method() !== 'GET') return request.abort();
      return request.continue();
    });
    const result = await page.goto(site + route + '?preview=conversation', { waitUntil: 'domcontentloaded' });
    assert.equal(result.status(), 200);
    const lab = page.locator('.topic-lab');
    await lab.waitFor();
    assert.ok((await lab.locator('header').innerText()).includes(name));
    for (const n of [36, 37, 100, 101, 36]) {
      await lab.locator('[data-count="' + n + '"]').click();
      assert.equal(await lab.locator('.lab-next').isEnabled(), n >= 37);
      assert.equal((await lab.locator('.lab-stage').innerText()).includes('보류'), n >= 101);
      if (n >= 37) {
        await lab.locator('.lab-next').click();
        assert.ok((await lab.locator('.lab-question').innerText()).length > 0);
      } else assert.equal(await lab.locator('.lab-question').innerText(), '');
    }
    assert.equal(await lab.locator('input, .lab-hits').count(), 0);
    assert.doesNotMatch(await lab.innerText(), /한국어 (후보 )?탐색/);
    assert.deepEqual(calls, []);
    assert.deepEqual(errors, []);
    console.log(name, 'preview passed, no API requests');

    await lab.getByRole('link').click();
    await page.waitForFunction(() => !!globalThis.HAEMA_CONSOLE?.syncTopicSession &&
      !!globalThis.HAEMA_CONVERSATION_SESSION?.scheduleTopics && !!document.getElementById('storageBtn'));
    assert.equal(page.url(), site + route);
    assert.equal(await page.locator('#apiKeyBtn.is-connected, #introductionBtn.is-connected').count(), 0);
    assert.notEqual(await page.locator('#apiKeyBtn .tool-button-status').textContent(), '✅');
    assert.equal(await page.locator('#haemaMount').count(), 0);
    assert.deepEqual(errors, []);
    console.log(name, 'console booted');

    // This fresh browser has neither an active launcher nor a saved pairing.
    const bar = page.locator('#storageSignalBar');
    const notice = page.locator('#storageSignalNotice');
    const action = bar.locator('#storageSignalAction');
    await bar.locator('strong').filter({ hasText: '쩜통 연결 전' }).waitFor();
    await action.click();
    await page.locator('#storageInstalledOptions summary').click();
    await page.locator('#storageUseInstalled').click();
    await notice.locator('strong').filter({ hasText: '이 탭에 연결 정보가 없어요' }).waitFor();
    assert.equal(await notice.getAttribute('data-tone'), 'error');
    const guidance = await notice.locator('[role="status"]').textContent();
    assert.match(guidance, /실행기가 연 탭/);
    await page.locator('#storageModalClose').click();
    await page.locator('#storageModalOverlay').waitFor({ state: 'detached' });
    assert.equal(await bar.getAttribute('data-tone'), 'error');
    assert.equal(await bar.locator('[role="status"]').textContent(), guidance);
    assert.equal(await action.innerText(), '연결 방법');
    await action.click();
    await notice.waitFor();
    assert.equal(await notice.locator('[role="status"]').textContent(), guidance);
    await page.locator('#storageModalClose').click();
    await page.locator('#storageModalOverlay').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    console.log(name, 'connection guidance survived close and reopen');

    // Exercise the actual console view with an isolated, synthetic scope and a virtual clock.
    const outcomes = await page.evaluate(async () => {
      const app = globalThis.HAEMA_CONSOLE;
      const session = globalThis.HAEMA_CONVERSATION_SESSION;
      const node = document.createElement('div');
      node.id = 'conversationTopics';
      document.body.replaceChildren(node);
      let next, elapsed = 0, maySpeak = true, busy = false;
      const clock = { setTimeout(fn, ms) { next = fn; elapsed = ms; return 1; }, clearTimeout() { next = null; } };
      globalThis.HAEMA_CONVERSATION_SESSION = { ...session,
        scheduleTopics: (check, show) => session.scheduleTopics(check, show, clock) };
      const model = Object.create(app);
      Object.assign(model, {
        topicView: null, selectedTestHost: 'friend', memoryListStatus: 'ready', allJJums: [],
        topicScope: () => maySpeak ? 'local-fixture' : null, topicBusy: () => busy,
        getConversationScope: () => ({ ownerId: 'demo' }), loadLocalServerData: async () => model.syncTopicSession(),
      });
      function count(n) {
        model.allJJums = Array.from({ length: n }, (_, i) => ({ ownerId: 'demo', schemaVersion: 4,
          jjumId: 'id' + i, status: 'active', memoryAccess: { scope: 'public' } }));
        model.syncTopicSession();
        model.paintTopics();
        if (node.querySelector('#topicSearch') || 'conversationHints' in session || 'searchTopicInput' in model) {
          throw Error('Unexpected interactive search controls');
        }
      }
      count(36);
      const quiet = !next && node.hidden && !node.textContent.trim() && !node.querySelector('#topicAlerts');
      count(37);
      const off = node.querySelector('#topicAlerts')?.getAttribute('aria-pressed') === 'false';
      busy = true;
      await next();
      const deferred = model.topicView.message === '';
      busy = false;
      await next();
      const prompt = !!model.topicView.message;
      count(101);
      const priority = model.topicView.stage.preferUpdates;
      maySpeak = false;
      model.syncTopicSession();
      return [quiet, off, elapsed, deferred, prompt, priority, !next && !model.topicView];
    });
    assert.deepEqual(outcomes, [true, true, 3660000, true, true, true, true]);
    console.log(name, 'session simulation passed');
    await page.close();

    for (const check of [checkConsoleForms, checkHostDelivery]) {
      const forms = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
      forms.on('pageerror', error => errors.push(error.name));
      await forms.route('**/*', route => {
        const request = route.request();
        return request.method() === 'GET' && request.url().startsWith(site) ? route.continue() : route.abort();
      });
      await forms.goto(site + route, { waitUntil: 'domcontentloaded' });
      await check(forms);
      assert.deepEqual(errors, []);
      console.log(name, check.name, 'passed');
      await forms.close();
    }
  }
} finally {
  await browser.close();
}
