// @editedBy SherrySherry 2026-12-14
// @editedBy SherrySherry 2026-12-08
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { approvedSiteFiles, buildThunderPage, TEST_DIRECTORY } from './build-thunder-page.mjs';

export const PRODUCTION_COMMIT = 'a18f1fbd69076ee6cd2bf76124f6ed0fce6b461f';
export const PRODUCTION_ALLOWLIST_SHA256 = '15c9037b874d80654471b7f5af70a84355427b0ecb212e9638b839e2fb02db43';
const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (root, ...args) => execFileSync('git', ['-C', root, ...args], { maxBuffer: 32 * 1024 * 1024 });

function productionFiles(workflow) {
  const blocks = [...workflow.matchAll(/\bfiles\s*=\s*\(\s*\n([\s\S]*?)\n\s*\)/g)];
  if (blocks.length !== 1) throw new Error('Production file allowlist changed');
  const files = blocks[0][1].split('\n').filter(line => line.trim()).map(line => {
    const name = line.match(/^\s*"([^"\\]+)",?\s*$/)?.[1];
    if (!name || name.split('/').some(part => !part || part === '.' || part === '..')
      || !/^(?:Resources\/[^\n]+\.(?:svg|png|ico|woff2?|ttf|pdf|txt)|web-console\/[A-Za-z0-9-]+\.(?:js|mjs|css)|index\.html|mobile-notice\.html|sitemap\.xml)$/.test(name)) {
      throw new Error('Production file allowlist changed');
    }
    return name;
  });
  files.push('.nojekyll'); files.sort();
  if (new Set(files).size !== files.length || digest(JSON.stringify(files)) !== PRODUCTION_ALLOWLIST_SHA256) {
    throw new Error('Production file allowlist changed');
  }
  return files;
}

async function ordinaryFile(root, name) {
  let current = root;
  if (!(await lstat(current)).isDirectory() || (await lstat(current)).isSymbolicLink()) throw new Error('Invalid site source directory');
  const parts = name.split('/');
  for (let index = 0; index < parts.length; index++) {
    current = join(current, parts[index]);
    const info = await lstat(current);
    if (info.isSymbolicLink() || (index < parts.length - 1 ? !info.isDirectory() : !info.isFile())) {
      throw new Error('Site sources must be ordinary files');
    }
  }
  return readFile(current);
}

async function snapshot(root, prefix = '') {
  const names = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) throw new Error('Site symbolic links are not allowed');
    if (entry.isDirectory()) names.push(...await snapshot(root, name));
    else if (entry.isFile()) names.push(name);
    else throw new Error('Unsupported site file type');
  }
  return names.sort();
}

export async function assembleThunderSite(productionDirectory, testDirectory, outputDirectory) {
  const production = resolve(productionDirectory), stage = resolve(testDirectory), output = resolve(outputDirectory);
  if ([production, stage, output].some((root, i, roots) => roots.some((other, j) => i !== j && (root === other || root.startsWith(other + '/'))))) {
    throw new Error('Site source and output directories must be separate');
  }
  if (git(production, 'rev-parse', 'HEAD').toString().trim() !== PRODUCTION_COMMIT) throw new Error('Production commit changed');
  const workflowPath = '.github/workflows/pages.yml';
  const workflow = await ordinaryFile(production, workflowPath);
  if (!workflow.equals(git(production, 'show', `${PRODUCTION_COMMIT}:${workflowPath}`))) throw new Error('Production workflow changed');
  const productionNames = productionFiles(workflow.toString('utf8'));
  const productionBytes = new Map();
  for (const name of productionNames) {
    const bytes = name === '.nojekyll' ? Buffer.alloc(0) : await ordinaryFile(production, name);
    if (name !== '.nojekyll' && !bytes.equals(git(production, 'show', `${PRODUCTION_COMMIT}:${name}`))) {
      throw new Error('Production asset differs from the approved commit');
    }
    productionBytes.set(name, bytes);
  }
  const testNames = await approvedSiteFiles();
  if (JSON.stringify(await snapshot(stage)) !== JSON.stringify(testNames)) throw new Error('Test source allowlist changed');
  for (const name of testNames) {
    const expected = name === '.nojekyll' ? Buffer.alloc(0) : await ordinaryFile(sourceRoot, name);
    if (!(await ordinaryFile(stage, name)).equals(expected)) throw new Error('Test source differs from the test branch');
  }
  // Only the transformed subtree comes from the test branch.
  await buildThunderPage(stage);
  const testRoot = join(stage, TEST_DIRECTORY);
  if (JSON.stringify(await snapshot(testRoot)) !== JSON.stringify(testNames)) throw new Error('Test output allowlist changed');
  await mkdir(output);
  for (const [name, bytes] of productionBytes) {
    const target = join(output, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }
  for (const name of testNames) {
    const target = join(output, TEST_DIRECTORY, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, await ordinaryFile(testRoot, name));
  }
  for (const [name, bytes] of productionBytes) {
    if (!(await readFile(join(output, name))).equals(bytes)) throw new Error('Production output changed');
  }
  const expected = [...productionNames, ...testNames.map(name => `${TEST_DIRECTORY}/${name}`)].sort();
  if (JSON.stringify(await snapshot(output)) !== JSON.stringify(expected)) throw new Error('Unexpected assembled site file');
  return { productionCommit: PRODUCTION_COMMIT, productionFiles: productionNames.length, testFiles: testNames.length, productionBytesPreserved: true };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 5) throw new Error('Provide production source, test stage and output directories');
  console.log(JSON.stringify(await assembleThunderSite(...process.argv.slice(2))));
}
