// @editedBy SherrySherry 2026-11-30
import assert from 'node:assert/strict';
import childProcess, { execFile } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { appendFileSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { commands } from './windows-korean-smoke.mjs';

// Fixed public classifications only. A native dialog can also contain a local path.
const dialogErrors = ['PUBLIC_SERVICE_UNAVAILABLE','WEB_CONTROL_CHANGED','CONNECTION_SETTINGS_INVALID',
  'WEB_CONTROL_CONFIRMATION_UNAVAILABLE','STORAGE_NOT_REGISTERED','LOCAL_ADDRESS_SAVE_FAILED',
  'RUNTIME_START_FAILED','RUNTIME_STOPPED','RUNTIME_READY_TIMEOUT','RUNNER_LOCKED_OR_PREVIOUS_RUN_UNCONFIRMED'];
export const cmdDialogOutcomes = ['CONSENT_APPROVED','UNEXPECTED_PROMPT','APPLICATION_ERROR',...dialogErrors];

// Preload only in the disposable test's .cmd processes. Keep the real launcher,
// controller and backend, but capture the final Windows desktop open so CI does
// not leave tabs behind. Never persist the URL, pairing fragment or path.
if (process.env.HAEMA_SMOKE_DESKTOP_OPENS) {
  const spawn = childProcess.spawn;
  childProcess.spawn = function (binary, args, ...rest) {
    const syntheticStore = process.env.HAEMA_SMOKE_AI_STORE;
    if (syntheticStore && process.argv[2] === 'haema-ai://ai-start' &&
        binary === join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe') &&
        args.includes('-EncodedCommand') && rest[0]?.stdio?.join(',') === 'pipe,pipe,ignore') {
      // Native confirmation is interactive. For this single synthetic AI-start
      // command, answer only the expected prompt describing the selected store.
      // Keep the launcher's actual JSON input / YES-or-NO output contract.
      const dialog = new EventEmitter();
      const record = process.env.HAEMA_SMOKE_DESKTOP_OPENS + '.decision';
      let input = '';
      dialog.stdout = new PassThrough();
      dialog.stdin = new Writable({
        write(chunk, _, done) { input += chunk.toString(); done(); },
        final(done) {
          const prompt = JSON.parse(input);
          const text = Buffer.from(prompt.text,'base64').toString('utf8');
          const correctMode = text.includes('AI 대화 모드');
          const correctStore = text.split(/\r?\n/).includes(syntheticStore);
          const allowed = prompt.confirm === true && correctMode && correctStore;
          let result = allowed ? 'CONSENT_APPROVED' : 'UNEXPECTED_PROMPT';
          if (prompt.confirm !== true) {
            const reason = text.split(/\r?\n/).at(-1);
            result = dialogErrors.includes(reason) ? reason : 'APPLICATION_ERROR';
          }
          appendFileSync(record,result + '\n');
          dialog.stdout.end(allowed ? 'YES' : 'NO');
          done();
          queueMicrotask(() => dialog.emit('close',0));
        },
      });
      dialog.kill = () => {};
      return dialog;
    }
    if (binary !== 'rundll32.exe') return spawn.call(this, binary, args, ...rest);
    const valid = args?.length === 2 && args[0] === 'url.dll,FileProtocolHandler' &&
      /^https:\/\/sherrysherry-1230\.github\.io\/HaemaAI_SherrySherry\/#local-connection=[A-Za-z0-9_-]+$/.test(args[1]);
    appendFileSync(process.env.HAEMA_SMOKE_DESKTOP_OPENS, valid ? 'opened\n' : 'invalid\n');
    const opener = new EventEmitter();
    opener.unref = () => {};
    return opener;
  };
  if (process.env.HAEMA_SMOKE_REGISTRATION_DIALOG === 'approve') {
    // Answer the Windows prompt in the disposable CI profile. The Registry
    // readback, installation verification and server startup run normally.
    const execute = childProcess.execFile;
    const real = execute[promisify.custom];
    const withConsent = (...args) => execute(...args);
    withConsent[promisify.custom] = (executable, args, options) => {
      if (options?.env?.HAEMA_DIALOG_TEXT && /powershell\.exe$/i.test(executable)) {
        return Promise.resolve({stdout:'YES\n',stderr:''});
      }
      return real(executable, args, options);
    };
    childProcess.execFile = withConsent;
  }
  syncBuiltinESMExports();
}

async function withTimeout(promise, ms) {
  let timer;
  try {
    return await Promise.race([promise,new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('WINDOWS_CMD_TIMEOUT')),ms);
    })]);
  } finally { clearTimeout(timer); }
}

// Exercise the same stale record as a Windows process that exited without cleanup.
export async function recordEndedRunner(root, ownerPid) {
  if (ownerPid === undefined) {
    const exited = childProcess.spawn(process.execPath, ['-e',''], {windowsHide:true, stdio:'ignore'});
    assert.deepEqual(await once(exited,'close'),[0,null]);
    ownerPid = exited.pid;
  }
  const lock = join(root,'.haema','state','run.lock');
  await mkdir(lock);
  const path = join(lock,'owner.json');
  const record = JSON.stringify({
    application:'haema-local-run-lock', version:1, ownerPid, childPid:null,
    nonce:'a'.repeat(43), startedAt:new Date().toISOString(), phase:'preparing',
  });
  await writeFile(path,record,{flag:'wx'});
  return {lock,path,record};
}

export async function verifyWindowsCmdEntryPoints({root, temp, expectedStorage, entry, registration, step, korean = false, download, bundle}) {
  const report = join(temp,'cmd-desktop-opens.txt');
  const system = join(process.env.SystemRoot,'System32');
  const children = new Set();
  const names = korean ? [commands.connect] : ['Connect.cmd','Start.cmd'];
  const stop = korean ? commands.stop : 'Stop.cmd';
  // The download helper intentionally clears inherited Node options. Run the
  // same verified commands from its prepared image for the scripted consent.
  // The downloaded Stop below exercises the outer helper without a dialog.
  const commandDirectory = korean && root === download ? bundle : root;

  function launch(name, cwd = commandDirectory, registrationOutput) {
    // Only constant batch filenames reach cmd. The Unicode store path is its
    // working directory, never command text.
    const args = ['/d','/s','/c','""' + name + '""'];
    const child = childProcess.spawn(join(system,'cmd.exe'), args, {
      cwd, windowsVerbatimArguments:true, windowsHide:true, stdio:registrationOutput ? ['ignore','pipe','ignore'] : 'ignore',
      env:{...process.env, NODE_OPTIONS:'--import=' + import.meta.url, HAEMA_SMOKE_DESKTOP_OPENS:report,
        ...(registrationOutput || korean ? { HAEMA_SMOKE_REGISTRATION_DIALOG:'approve' } : {}),
        ...(korean && name === commands.aiStart ? {HAEMA_SMOKE_AI_STORE:expectedStorage} : {})},
    });
    if (registrationOutput) {
      child.stdout.setEncoding('utf8');
      child.stdout.on('data',registrationOutput);
    }
    children.add(child);
    const exited = new Promise(resolve => {
      child.once('error', () => resolve(null));
      child.once('close', code => { children.delete(child); resolve(code); });
    });
    return {child,exited};
  }

  async function expectOpens(count, owner) {
    const deadline = Date.now() + (korean ? 90000 : 30000);
    do {
      const flags = (await readFile(report,'utf8')).split('\n').filter(Boolean);
      assert.ok(flags.every(flag => flag === 'opened') && flags.length <= count);
      if (flags.length === count) return;
      if (owner.exitCode !== null || owner.signalCode !== null) {
        if (korean) {
          const outcome = (await readFile(report + '.decision','utf8').catch(() => '')).trim().split('\n').at(-1);
          if (cmdDialogOutcomes.includes(outcome)) throw new Error('CMD_' + outcome);
          if (owner.exitCode === 13) throw new Error('WINDOWS_CMD_UNSETTLED_AWAIT');
        }
        throw new Error('WINDOWS_CMD_ENDED');
      }
      await delay(120);
    } while (Date.now() < deadline);
    throw new Error('WINDOWS_CMD_OPEN_TIMEOUT');
  }

  try {
    let previousScope;
    for (const [index, name] of names.entries()) {
      await step(korean ? 'KOREAN_CONNECT_AND_RECONNECT' : index === 0 ? 'CONNECT_CMD_COLD_START_AND_LEGACY_REOPEN' : 'LEGACY_CMD_COLD_START_AND_CONNECT_REOPEN');
      assert.equal((await entry.inspectWebControlTarget(root)).running,null);
      await writeFile(report,'');
      if (index === 0 && !korean) {
        await step('CONNECT_CMD_RECOVERS_ENDED_RUNNER');
        await recordEndedRunner(root);
      }
      const owner = launch(name);
      await expectOpens(1,owner.child);
      const first = await entry.inspectWebControlTarget(root);
      assert.equal(first.storageRoot,expectedStorage);
      assert.equal(first.running.status.mode,'setup');
      assert.equal(first.running.status.ready,true);
      if (previousScope) assert.notEqual(first.running.state.scope,previousScope);
      previousScope = first.running.state.scope;

      const reopen = launch(names[(index + 1) % names.length]);
      assert.equal(await withTimeout(reopen.exited,korean ? 90000 : 20000),0);
      await expectOpens(2,owner.child);
      const resumed = await entry.inspectWebControlTarget(root);
      assert.equal(resumed.running.state.scope,first.running.state.scope);
      assert.equal(resumed.running.status.port,first.running.status.port);
      assert.equal(resumed.storageId,first.storageId);

      assert.equal(await withTimeout(launch(stop).exited,20000),0);
      assert.equal(await withTimeout(owner.exited,20000),0);
      assert.equal((await entry.inspectWebControlTarget(root)).running,null);
      await registration.assertWebControlRegistration(root);
    }

    if (korean) {
      await step('KOREAN_AI_START_AND_STOP');
      await writeFile(report,'');
      const owner = launch(commands.aiStart);
      await expectOpens(1,owner.child);
      const state = await entry.inspectWebControlTarget(root);
      assert.equal(state.storageRoot,expectedStorage);
      assert.equal(state.running.status.mode,'full');
      assert.equal(state.running.status.ready,true);
      // The downloaded package may be separate from the selected store.
      // Stop it through the actual downloaded command without scripting a dialog.
      assert.equal(await withTimeout(launch(stop,download).exited,90000),0);
      assert.equal(await withTimeout(owner.exited,20000),0);
      assert.equal((await entry.inspectWebControlTarget(root)).running,null);
    }
    for (const [file, phase] of korean ? [] : [
      ['쩜통_연결.cmd','NAMED_REGISTRATION_OPENS_WEB_CONSOLE'],
      ['RegisterWebControls.cmd','LEGACY_REGISTRATION_OPENS_WEB_CONSOLE'],
    ]) {
      await step(phase);
      await writeFile(report,'');
      const ready = '해마.ai가 준비됐어요. 공식 웹콘솔을 열어요. 이 창은 실행 중에 열어 두세요.';
      let stdout = '';
      const completed = Promise.withResolvers();
      const owner = launch(file,root,plainText => {
        stdout = (stdout + plainText).slice(-2048);
        if (stdout.split(/\r?\n/).includes(ready)) completed.resolve();
      });
      await Promise.all([expectOpens(1,owner.child),withTimeout(completed.promise,45000)]);
      const current = await entry.inspectWebControlTarget(root);
      assert.equal(current.storageRoot,expectedStorage);
      assert.equal(current.running.status.mode,'setup');
      assert.equal(current.running.status.ready,true);
      await registration.assertWebControlRegistration(root);
      assert.equal(await withTimeout(launch(stop).exited,20000),0);
      assert.equal(await withTimeout(owner.exited,20000),0);
      assert.equal((await entry.inspectWebControlTarget(root)).running,null);
    }

    await step('CMD_REJECT_INCOMPLETE_EXTRACTION');
    const incomplete = join(temp,'incomplete');
    await mkdir(incomplete);
    for (const name of names) await copyFile(join(root,name),join(incomplete,name));
    for (const name of names) {
      const code = await withTimeout(launch(name,incomplete).exited,10000);
      assert.ok(Number.isInteger(code) && code !== 0);
    }
    await registration.assertWebControlRegistration(root);
  } finally {
    if (children.size) {
      await entry.runInstaller({bundleRoot:root,action:'stop',openBrowser:false}).catch(() => {});
      for (const child of children) {
        if (!child.pid || child.exitCode !== null || child.signalCode !== null) continue;
        await promisify(execFile)(join(system,'taskkill.exe'),['/PID',String(child.pid),'/T','/F'],
          {windowsHide:true,timeout:4000}).catch(() => {});
      }
    }
  }
}
