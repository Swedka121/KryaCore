import path from 'node:path';
import fs from 'node:fs';
import fsPr from 'node:fs/promises';

async function initFrameworkFolder() {
  await fsPr.mkdir(getFrameworkFolderPath(), { recursive: true });
  await fsPr.mkdir(getCacheFolderPath(), { recursive: true });
}

function isInitialized() {
  return fs.existsSync(getFrameworkFolderPath());
}

function getFrameworkFolderPath() {
  return path.join(process.cwd(), '.kryacore');
}

function getCacheFolderPath() {
  return path.join(getFrameworkFolderPath(), 'cache');
}

export const folder = {
  initFrameworkFolder,
  getFrameworkFolderPath,
  getCacheFolderPath,
  isInitialized,
} as const;
