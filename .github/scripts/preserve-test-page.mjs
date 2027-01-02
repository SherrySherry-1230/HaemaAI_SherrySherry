// @editedBy SherrySherry 2027-01-02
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
// Verify the archived release independently. The trial page is built from a
// separate immutable checkout with its own pinned, dependency-free builder.
const reviewedUI = '2dd58c2a0d9023c260318ebb406daa941d4d9142';
const reviewedManifest = '937054f5c99d0c82b7581979265b338a3ee04cb3b0598ae4e5e523194f0d9515';
const builderDigest = '79b25af03842b2947650976982f446471b983ec6e91e7849327789c876c372be';
const ui = resolve(process.argv[4]);
const git = (...args) => execFileSync('git', ['-C', ui, ...args], { maxBuffer: 16 * 1024 * 1024 });
if (git('rev-parse', 'HEAD').toString().trim() !== reviewedUI) throw new Error('Wrong UI revision.');
const script = join(ui, 'scripts/build-thunder-page.mjs');
if (createHash('sha256').update(await readFile(script)).digest('hex') !== builderDigest) throw new Error('Wrong trial builder.');
const trial = await import(pathToFileURL(script).href);
const reviewedNames = await trial.approvedSiteFiles();
const allowed = new Set([...names, 'web-console/haema-connection-panel.mjs']);
if (trial.TEST_DIRECTORY !== builder.TEST_DIRECTORY || allowed.size !== reviewedNames.length ||
    new Set(reviewedNames).size !== allowed.size || reviewedNames.some(name => !allowed.has(name))) {
  throw new Error('Unexpected trial assets.');
}

async function assemble(withUI, expected) {
  const stage = await mkdtemp(join(dirname(site), 'test-pages-'));
  try {
    const inputs = withUI ? reviewedNames : names;
    for (const name of inputs) {
      const target = join(stage, name);
      await mkdir(dirname(target), { recursive: true });
      if (name === '.nojekyll') await writeFile(target, '');
      else if (withUI) await writeFile(target, git('show', reviewedUI + ':' + name));
      else await copyFile(join(source, name), target);
    }
    await (withUI ? trial : builder).buildThunderPage(stage);
    const isolated = join(stage, builder.TEST_DIRECTORY);
    // The published Pages archive excludes hidden files.
    await rm(join(isolated, '.nojekyll'));
    const publishedNames = inputs.filter(name => name !== '.nojekyll');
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
