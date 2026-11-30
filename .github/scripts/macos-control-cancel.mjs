// Cancel the native prompt while exercising the real CLI entry and its registration check.
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { basename } from 'node:path';
import { promisify } from 'node:util';

const original = childProcess.execFile;
const run = promisify(original);
childProcess.execFile = (...args) => original(...args);
childProcess.execFile[promisify.custom] = async (file, args, options) => {
  if (basename(file) === 'mac-web-helper.bin' && args[0] === '--check') {
    assert.equal(args[2], process.env.CONTROL_TEST_ROOT);
    if (process.env.MACOS_SMOKE_LAUNCH_SERVICES === 'hosted') {
      const result = await run(file, args, options);
      assert.equal(result.stdout.trim(), 'REGISTERED');
    }
    process.stdout.write('registration checked\n');
    return { stdout:'REGISTERED' };
  }
  assert.equal(file, '/usr/bin/osascript');
  assert.equal(args.at(-1), 'confirm');
  assert.ok(args.at(-2).includes(process.env.CONTROL_TEST_STORE));
  process.stdout.write('action cancelled\n');
  return { stdout:'NO' };
};
syncBuiltinESMExports();
