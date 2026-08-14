import path from 'node:path';
import fs from 'node:fs';
import fsPr from 'node:fs/promises';

async function initFrameworkFolder() {
  await fsPr.mkdir(getFrameworkFolderPath(), { recursive: true });
  await fsPr.mkdir(getCacheFolderPath(), { recursive: true });
}

async function createServerLockfile(port: number) {
  await fsPr.writeFile(
    path.join(getFrameworkFolderPath(), 'server.lock'),
    JSON.stringify({ port, timestamp: new Date(), processPID: process.pid }),
    { encoding: 'utf-8' },
  );
}

function deleteServerLockfile() {
  fs.unlinkSync(path.join(getFrameworkFolderPath(), 'server.lock'));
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
  createServerLockfile,
  deleteServerLockfile,
} as const;
