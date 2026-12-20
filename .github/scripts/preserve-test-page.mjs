// @editedBy SherrySherry 2026-12-21
// @editedBy SherrySherry 2026-12-20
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
// Verify the published base before applying the reviewed UI and installer catalog.
// The reviewed UI inputs are data only. Never import a second release's build scripts.
const reviewedUI = '9ff74087398e947a8a604b5fa9ee8f94dca68851';
const reviewedManifest = 'b8cb4715e129538c14d4bb5ec1b6ed21ab5e0dcfc03ba5e8ac39ce3017738f08';
const reviewedInstallers = {
  "macos": {
    "fileName": "haema-ai-thunder-test-macos-20261220.zip",
    "sha256": "8679fcaf9f43065f47afc0bddc6b7d5bf715c4c1caec859255e32ee8cbc2e57c"
  },
  "windows": {
    "fileName": "haema-ai-thunder-test-windows-x64-20261220.zip",
    "sha256": "ed92296e19055700127105393d842225ea42d5ea6e3cb0af08fbea8c3a6e7192"
  }
};
const uiFiles = new Set([
  'index.html',
  'web-console/haema-entry.js',
  'web-console/haema-conversation-session.js',
  'web-console/haema-console.js',
  'web-console/haema-test-host.js',
  'web-console/haema-local-connection.mjs',
  'web-console/local-connection-client.mjs',
  'web-console/remembered-connection-store.mjs',
  'web-console/haema-introduction-modal.js',
  'web-console/haema-bootstrap.mjs',
  'web-console/haema-api-key-modal.js',
  'web-console/haema-responsive-controls.css',
  'web-console/haema-storage-modal.js',
]);
const ui = resolve(process.argv[4]);
const git = (...args) => execFileSync('git', ['-C', ui, ...args]);
if (git('rev-parse', 'HEAD').toString().trim() !== reviewedUI) throw new Error('Wrong UI revision.');
if ([...uiFiles].some(name => !names.includes(name))) throw new Error('Unexpected UI input.');

async function assemble(withUI, expected) {
  const stage = await mkdtemp(join(dirname(site), 'test-pages-'));
  try {
    for (const name of names) {
      const target = join(stage, name);
      await mkdir(dirname(target), { recursive: true });
      if (name === '.nojekyll') await writeFile(target, '');
      else if (withUI && uiFiles.has(name)) await writeFile(target, git('show', reviewedUI + ':' + name));
      else await copyFile(join(source, name), target);
    }
    await builder.buildThunderPage(stage, withUI ? { installers: reviewedInstallers } : {});
    const isolated = join(stage, builder.TEST_DIRECTORY);
    // The published Pages archive excludes hidden files.
    await rm(join(isolated, '.nojekyll'));
    const publishedNames = names.filter(name => name !== '.nojekyll');
    if (withUI) {
      // The published builder predates this module. Keep its storage checks and review this single additional file.
      const module = 'haema-connection-panel.mjs';
      const path = 'web-console/' + module;
      const panel = git('show', reviewedUI + ':' + path).toString('utf8');
      await writeFile(join(isolated, path), builder.transformStorageLiterals(module, panel), { flag: 'wx' });
      publishedNames.push(path);
    }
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
    const manifest = createHash('sha256');
    for (const name of publishedNames.toSorted()) manifest.update(name + '\0' + hashes.get(name) + '\n');
    if (manifest.digest('hex') !== expected) throw new Error('Test page content verification failed.');
    console.log(withUI ? 'Reviewed test UI' : 'Published base', publishedNames.length, expected);
    if (withUI) await rename(isolated, join(site, builder.TEST_DIRECTORY));
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

await assemble(false, publishedManifest);
await assemble(true, reviewedManifest);
