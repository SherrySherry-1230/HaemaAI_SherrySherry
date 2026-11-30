// @editedBy SherrySherry 2026-11-30
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, normalize } from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

const execute = promisify(execFile);
export const commands = Object.freeze({
  connect:'🪣쩜통🪣_연결🖇️.cmd',
  aiStart:'🤖AI🤖시작하기▶️.cmd',
  stop:'🛑모두 정지🛑.cmd',
});

export async function verifyKoreanCommands(root) {
  const names = await readdir(root, {withFileTypes:true});
  const actual = names.filter(item => item.isFile() && /\.cmd$/i.test(item.name)).map(item => item.name);
  assert.deepEqual(actual.sort(), Object.values(commands).sort());
}

const hash = value => createHash('sha256').update(value).digest('hex');

export async function prepareKoreanSmoke({source, temp, root, profile, step}) {
  const input = join(dirname(dirname(source)),'korean');
  const available = await readdir(input, {withFileTypes:true}).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!available) return null;
  assert.equal(available.length,1);
  assert.ok(available[0].isDirectory() && available[0].name === basename(source));
  const front = join(temp,'다운로드',basename(source));
  await cp(join(input,available[0].name),front,{recursive:true});
  await verifyKoreanCommands(front);

  const program = join(front,'지원','준비.exe');
  await step('KOREAN_FIRST_DOWNLOAD_AND_VERIFY');
  const prepare = () => execute(program,['prepare'],{cwd:front,windowsHide:true,timeout:240000}).catch(() => {
    throw new Error('WINDOWS_INSTALLER_PREPARE_FAILED');
  });
  const {stdout} = await prepare();
  const bundle = normalize(stdout.trim().split(/\r?\n/).at(-1));
  // Bind cleanup to the unique folder created for this disposable download.
  const cacheParent = join(process.env.LOCALAPPDATA,'HaemaAI','연결준비');
  const locationHash = hash(Buffer.from(join(front,'지원').toUpperCase(),'utf8')).slice(0,24);
  assert.equal(dirname(dirname(bundle)),cacheParent);
  assert.ok(new RegExp('^'+locationHash+'-[a-f0-9]{12}$').test(basename(dirname(bundle))));
  assert.equal(basename(bundle),'실행본');
  const manifest = join(bundle,'.haema','payload.json');
  await verifyKoreanCommands(bundle);
  const prepared = hash(await readFile(manifest));
  const plan = JSON.parse(await readFile(join(front,'지원','data','updates.json'),'utf8'));
  assert.equal(prepared,plan.resultManifest);
  for (const command of Object.values(commands)) {
    assert.deepEqual(await readFile(join(front,command)),await readFile(join(bundle,command)));
  }
  await step('KOREAN_REUSE_PREPARED_INSTALLATION');
  const second = await prepare();
  assert.equal(normalize(second.stdout.trim().split(/\r?\n/).at(-1)),bundle);
  assert.equal(hash(await readFile(manifest)),prepared);
  await verifyKoreanCommands(front);

  const preserved = [];
  if (profile === 'runner') {
    await step('SELECT_EXISTING_R5_STORAGE');
    await cp(source,root,{recursive:true});
    const old = await import(pathToFileURL(join(root,'.haema','start.mjs')));
    const {layout} = await old.prepareStorage({bundleRoot:root},{
      pickStorageParent:async()=>({cancelled:false,storageRoot:root}),
    });
    // A used R5 installation has a marked state directory before it saves settings.
    const oldLauncher = await import(pathToFileURL(layout.launcher));
    await oldLauncher.initializeState(layout.state);
    const {createJJum} = await import(pathToFileURL(join(root,'.haema','runtime','src','createJJum.ts')));
    const memory = join(root,old.MEMORY_DIRECTORIES[0],'smoke-example.jj');
    const settings = join(layout.state,'config','smoke-setting.txt');
    const jjum = createJJum({ownerId:'smoke-owner',jjumName:'합성 등대',type:'place'});
    for (const [file,value] of [[memory,JSON.stringify(jjum)],[settings,'synthetic setting']]) {
      await mkdir(dirname(file), {recursive:true});
      await writeFile(file,value,{flag:'wx'});
      preserved.push([file,hash(await readFile(file))]);
    }
  } else {
    // People commonly select the folder into which they extracted the package.
    await step('SELECT_EXTRACTED_DOWNLOAD_FOLDER');
    root = front;
  }
  return {front,bundle,root,cleanup:()=>rm(dirname(bundle),{recursive:true,force:true,maxRetries:3,retryDelay:300}),async verifyInstalled(){
    await verifyKoreanCommands(root);
    for (const command of Object.values(commands)) {
      assert.deepEqual(await readFile(join(front,command)),await readFile(join(root,command)));
    }
    assert.equal(hash(await readFile(join(root,'.haema','payload.json'))),prepared);
    for (const [file,expected] of preserved) assert.equal(hash(await readFile(file)),expected);
  }};
}
