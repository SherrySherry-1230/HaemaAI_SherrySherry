// @editedBy SherrySherry 2026-12-19
// @editedBy SherrySherry 2026-12-14
// @editedBy SherrySherry 2026-12-03
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = resolve(process.argv[2]);
const site = resolve(process.argv[3]);
// Update these together after a separate test release has been verified from its Pages artifact.
const publishedCommit = '8d9418e87adf0dfd6cf8bec2dd537458d33a9315';
const publishedManifest = '7e485409253ad6939612b6c9ebc274c96729626346cca664cd6c4ec82592b266';
const commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (commit !== publishedCommit) throw new Error('Review the new test release before publishing main.');

const builder = await import(pathToFileURL(join(source, 'scripts/build-thunder-page.mjs')).href);
const names = await builder.approvedSiteFiles();
// main owns the deployment. Keep the published builder, network rules and installers pinned.
// The reviewed UI inputs are data only. Never import a second release's build scripts.
const reviewedUI = '2b4ae6677a41d39e00e220fd41009a243c6c0601';
const reviewedManifest = '3d718f8b961282cc75ce948dcb3b272fd16766179dfd857eb08ac67f97bc4fa5';
const uiFiles = new Set([
  'index.html',
  'web-console/haema-entry.js',
  'web-console/haema-conversation-session.js',
  'web-console/haema-console.js',
  'web-console/haema-bootstrap.mjs',
  'web-console/haema-responsive-controls.css',
]);
const ui = resolve(process.argv[4]);
const git = (...args) => execFileSync('git', ['-C', ui, ...args]);
if (git('rev-parse', 'HEAD').toString().trim() !== reviewedUI) throw new Error('Wrong UI revision.');
if ([...uiFiles].some(name => !names.includes(name))) throw new Error('Unexpected UI input.');

// Only the reviewed browser assets can differ from the verified UI snapshot.
// These pins cover the output of the original release builder, including its test-only rewrites.
const connectionUI = 'c173cd071c6442fde97579eebd3be79d1c06a89b';
const connectionFiles = new Map([
  ['index.html', '7fa5723f5f35d410b0a2f393f47d85662a1d85ebfd8035bed9c9cb0f31f51518'],
  ['web-console/haema-bootstrap.mjs', '0a74b51f48ce56f7aa19d432bd33852512868bf71e12ef4fee6be33b5e300245'],
  ['web-console/haema-console.js', '441dcadfd5289f402cad9413d504a7c54746417fecadecf37e8645cc2a89b95c'],
  ['web-console/haema-entry.js', '1586b21a865830e47792fe6e4a9f342172b2c54c701e51e56960c5110942e437'],
  ['web-console/haema-responsive-controls.css', 'b5012a393e93162053cf8fc82aee5667e1f0eb4996c61b6f4927dc1c71f5b1cc'],
  ['web-console/haema-storage-modal.js', '0ebf259b0494233632d17dc48b096c385e234e3a82cd644eb3520a25bc1154fb'],
]);
if ([...connectionFiles.keys()].some(name => !names.includes(name))) throw new Error('Unexpected connection UI input.');
const connections = resolve(process.argv[5]);
const connectionGit = (...args) => execFileSync('git', ['-C', connections, ...args]);
if (connectionGit('rev-parse', 'HEAD').toString().trim() !== connectionUI) throw new Error('Wrong connection UI revision.');

function manifestHash(hashes) {
  const manifest = createHash('sha256');
  for (const name of [...hashes.keys()].sort()) manifest.update(name + '\0' + hashes.get(name) + '\n');
  return manifest.digest('hex');
}

async function assemble(withUI, expected, publish = false) {
  const stage = await mkdtemp(join(dirname(site), 'test-pages-'));
  try {
    for (const name of names) {
      const target = join(stage, name);
      await mkdir(dirname(target), { recursive: true });
      if (name === '.nojekyll') await writeFile(target, '');
      else if (publish && connectionFiles.has(name)) await writeFile(target, connectionGit('show', connectionUI + ':' + name));
      else if (withUI && uiFiles.has(name)) await writeFile(target, git('show', reviewedUI + ':' + name));
      else await copyFile(join(source, name), target);
    }
    await builder.buildThunderPage(stage);
    const isolated = join(stage, builder.TEST_DIRECTORY);
    // The published Pages archive excludes hidden files.
    await rm(join(isolated, '.nojekyll'));
    const publishedNames = names.filter(name => name !== '.nojekyll');
    const hashes = new Map();
    async function inspect(relative) {
      for (const entry of await readdir(join(isolated, relative), { withFileTypes: true })) {
        const name = join(relative, entry.name);
        if (entry.isDirectory()) await inspect(name);
        else if (entry.isFile()) {
          hashes.set(name, createHash('sha256').update(await readFile(join(isolated, name))).digest('hex'));
        } else throw new Error('Unexpected file type in the test page.');
      }
    }
    await inspect('');
    if (publishedNames.length !== hashes.size || publishedNames.some(name => !hashes.has(name))) {
      throw new Error('Test assets differ from the approved file list.');
    }
    if (manifestHash(hashes) !== expected) throw new Error('Test page content verification failed.');
    console.log(publish ? 'Connection UI' : withUI ? 'Reviewed test UI' : 'Published base', publishedNames.length, expected);
    if (publish) await rename(isolated, join(site, builder.TEST_DIRECTORY));
    return hashes;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

await assemble(false, publishedManifest);
const verified = await assemble(true, reviewedManifest);
const expected = new Map([...verified, ...connectionFiles]);
await assemble(true, manifestHash(expected), true);
