// @editedBy SherrySherry 2026-12-14
// Public-only smoke test. No connected device, secrets or real notifications.
import assert from 'node:assert/strict';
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
    const toggle = lab.getByRole('checkbox');
    assert.equal(await toggle.isChecked(), false);
    await toggle.check();
    for (const [word, ids] of [['핑크한테',['sample-1']], ['핑크색',[]], ['우리 아빠',['sample-2']],
      ['친구 아빠',['sample-3']], ['지수',['sample-4','sample-5']]]) {
      await lab.getByRole('textbox').fill(word);
      const hits = await lab.locator('.lab-hits').innerText();
      assert.deepEqual(hits.match(/sample-\d+/g) || [], ids);
    }
    assert.deepEqual(calls, []);
    assert.deepEqual(errors, []);
    console.log(name, 'preview passed, no API requests');

    await lab.getByRole('link').click();
    await page.waitForFunction(() => !!globalThis.HAEMA_CONSOLE?.syncTopicSession &&
      !!globalThis.HAEMA_CONVERSATION_SESSION?.scheduleTopics && !!document.getElementById('storageBtn'));
    assert.equal(page.url(), site + route);
    assert.deepEqual(errors, []);
    console.log(name, 'console booted');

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
      }
      count(36);
      const quiet = !next && !node.querySelector('#topicAlerts');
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
  }
} finally {
  await browser.close();
}
