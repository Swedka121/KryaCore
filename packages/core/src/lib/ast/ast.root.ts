import {
  compareHashMap,
  hashCodebase,
  readHashMap,
  writeHashMapToFile,
} from './writeCacheMap.ast';

export const cache = {
  hashCodebase,
  writeHashMapToFile,
  readHashMap,
  compareHashMap,
} as const;
