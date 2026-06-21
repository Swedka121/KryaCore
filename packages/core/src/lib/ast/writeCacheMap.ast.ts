import fsPr from 'node:fs/promises';
import path from 'node:path';
import { murmurHashV3 } from 'murmurhash-es';
import { globalConfig } from '../config';

export async function hashCodebase(
  dirPath: string,
): Promise<{ global: string; map: { hash: string; path: string }[] }> {
  const hashes: { path: string; hash: string }[] = [];

  const entries = await fsPr.readdir(dirPath, {
    recursive: true,
    withFileTypes: true,
  });

  const sortedEntries = entries.sort((a, b) =>
    path
      .join(a.parentPath, a.name)
      .localeCompare(path.join(b.parentPath, b.name)),
  );

  for (const entry of sortedEntries) {
    const fullPath = path.join(entry.parentPath, entry.name);

    if (
      globalConfig
        .getValue('ignorePathPhrases')
        .some((a) => fullPath.includes(a))
    ) {
      continue;
    }

    if (entry.isFile()) {
      try {
        const content = await fsPr.readFile(fullPath);
        const fileHash = murmurHashV3(content).toString();
        hashes.push({ path: fullPath, hash: fileHash });
      } catch (e) {
        continue;
      }
    }
  }

  if (hashes.length === 0)
    return {
      global: '0',
      map: [],
    };

  return {
    global: murmurHashV3(hashes.map((a) => a.hash).join('')).toString(),
    map: hashes.map((a) => ({ ...a, hash: a.hash.toString() })),
  };
}


