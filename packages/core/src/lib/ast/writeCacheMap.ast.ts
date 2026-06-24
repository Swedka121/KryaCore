import fsPr from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import { murmurHashV3 } from 'murmurhash-es';
import { globalConfig } from '../config';
import { utils } from '../utils/utils.root';

export type HashNode = { hash: string; path: string };
export type HashMap = { global: string; map: HashNode[] };
export type HashMapDif = {
  isChanged: boolean;
  append: string[];
  deleted: string[];
  changed: string[];
};

export async function hashCodebase(dirPath: string): Promise<HashMap> {
  const hashes: HashNode[] = [];

  const entries = await fsPr.readdir(dirPath, {
    recursive: true,
    withFileTypes: true,
  });

  const sortedEntries = entries.sort((a, b) =>
    path
      .join(a.parentPath, a.name)
      .localeCompare(path.join(b.parentPath, b.name)),
  );

  const pathForSplit = path.join(
    process.cwd(),
    globalConfig.getValue('baseUrl'),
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

        const path = fullPath.replace(
          pathForSplit,
          globalConfig.getValue('baseUrl'),
        );

        hashes.push({
          path,
          hash: fileHash,
        });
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

export async function writeHashMapToFile(hashMap: HashMap) {
  const folder = utils.folder.getCacheFolderPath();
  const file = path.join(folder, 'hashMap.json');

  await fsPr.writeFile(file, JSON.stringify(hashMap), 'utf-8');
}

export function compareHashMap(map1: HashMap, map2: HashMap): HashMapDif {
  if (map1.global === map2.global)
    return { isChanged: false, append: [], changed: [], deleted: [] };

  const map2_Map = new Map<string, string>(
    map2.map.map((a) => [a.path, a.hash]),
  );

  const looked = new Set<string>();
  const deleted: string[] = [];
  const changed: string[] = [];

  map1.map.forEach((el) => {
    looked.add(el.path);

    const val = map2_Map.get(el.path);
    if (typeof val === 'undefined') {
      deleted.push(el.path);
      return;
    }

    if (val !== el.hash) {
      changed.push(el.path);
      return;
    }
  });

  const append = map2.map.filter((a) => !looked.has(a.path)).map((a) => a.path);

  return { isChanged: true, append, changed, deleted };
}

export async function readHashMap() {
  const folder = utils.folder.getCacheFolderPath();
  const file = path.join(folder, 'hashMap.json');

  if (!fs.existsSync(file)) return;

  return JSON.parse(await fsPr.readFile(file, 'utf-8'));
}
