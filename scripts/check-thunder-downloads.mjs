// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-08
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateTestInstallers } from './build-thunder-page.mjs';

// Restricted Drive downloads require a signed-in browser. Verify release bytes locally before upload.
export async function checkThunderDownloads(catalog, directory) {
  const downloads = validateTestInstallers(catalog);
  if (!downloads.windows || !downloads.macos) throw new Error('Both test installers are required for deployment');
  if (!directory || !(await lstat(directory)).isDirectory()) throw new Error('Provide the local test archive directory');
  for (const asset of Object.values(downloads)) {
    const path = join(directory, asset.fileName);
    const info = await lstat(path);
    if (!info.isFile() || info.size < 4 || info.size > 256 * 1024 * 1024) throw new Error('Invalid installer file');
    const digest = createHash('sha256');
    const signature = Buffer.alloc(4);
    let size = 0;
    for await (const chunk of createReadStream(path)) {
      if (size < 4) chunk.copy(signature, size, 0, 4 - size);
      size += chunk.byteLength;
      digest.update(chunk);
    }
    if (size !== info.size || !signature.equals(Buffer.from([0x50, 0x4b, 3, 4])) || digest.digest('hex') !== asset.sha256) {
      throw new Error('Installer bytes differ from the reviewed archive');
    }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = JSON.parse(await readFile(new URL('./thunder-installers.json', import.meta.url), 'utf8'));
  await checkThunderDownloads(catalog, process.argv[2]);
}
