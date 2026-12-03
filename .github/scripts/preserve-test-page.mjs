// @editedBy SherrySherry 2026-12-03
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = resolve(process.argv[2]);
const site = resolve(process.argv[3]);
// Update these together after a separate test release has been verified from its Pages artifact.
const publishedCommit = 'b4c95ab74cf88b26eb9b8bb5ad059a2fc631cda7';
const publishedManifest = '7c12e7285cb18e5642012d4ceb8db689ae63192e4b3950a00fe926ab858d2690';
const commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (commit !== publishedCommit) throw new Error('Review the new test release before publishing main.');

const builder = await import(pathToFileURL(join(source, 'scripts/build-thunder-page.mjs')).href);
const names = await builder.approvedSiteFiles();
const stage = await mkdtemp(join(dirname(site), 'test-pages-'));
try {
  for (const name of names) {
    const target = join(stage, name);
    await mkdir(dirname(target), { recursive: true });
    if (name === '.nojekyll') await writeFile(target, '');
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
  const manifest = createHash('sha256');
  for (const name of publishedNames.toSorted()) manifest.update(name + '\0' + hashes.get(name) + '\n');
  if (manifest.digest('hex') !== publishedManifest) throw new Error('Test assets differ from the published release.');
  await rename(isolated, join(site, builder.TEST_DIRECTORY));
} finally {
  await rm(stage, { recursive: true, force: true });
}
