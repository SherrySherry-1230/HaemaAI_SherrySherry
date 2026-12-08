// @editedBy SherrySherry 2026-12-08
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateTestInstallers } from './build-thunder-page.mjs';

export async function checkThunderDownloads(catalog, fetcher = fetch) {
  const downloads = validateTestInstallers(catalog);
  if (!downloads.windows || !downloads.macos) throw new Error('Both test installers are required for deployment');
  for (const asset of Object.values(downloads)) {
    const response = await fetcher(asset.url, {credentials:'omit', signal:AbortSignal.timeout(120000)});
    if (response.status !== 200 || !response.body ||
        !/^attachment\b/i.test(response.headers.get('content-disposition') ?? '')) {
      await response.body?.cancel();
      throw new Error('Anonymous installer download unavailable');
    }
    const digest = createHash('sha256');
    const signature = Buffer.alloc(4);
    let size = 0;
    for await (const chunk of response.body) {
      if (size < 4) Buffer.from(chunk).copy(signature, size, 0, 4 - size);
      size += chunk.byteLength;
      if (size > 256 * 1024 * 1024) throw new Error('Installer exceeds size limit');
      digest.update(chunk);
    }
    if (size < 4 || !signature.equals(Buffer.from([0x50,0x4b,3,4])) || digest.digest('hex') !== asset.sha256) {
      throw new Error('Installer bytes differ from the reviewed archive');
    }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalog = JSON.parse(await readFile(new URL('./thunder-installers.json', import.meta.url), 'utf8'));
  await checkThunderDownloads(catalog);
}
