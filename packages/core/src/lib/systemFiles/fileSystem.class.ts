import { utils } from '../utils/utils.root';
import path from 'node:path';
import fsPr from 'node:fs/promises';
import { LibError } from '../libError';
import { RegistryManager } from './registryManager';

export type WriteOptions = Partial<{ mode: string; encoding: BufferEncoding }>;
export type ReadOptions = Partial<{
  encoding: BufferEncoding;
  onFileNotExists: (fileName: string) => never | undefined;
}>;

function onfilenotexists(fileName: string): never {
  throw new LibError(`FS Error: ${fileName} not exist`);
}

export class FileSystem {
  name: string;
  path: string;

  nullable: boolean;

  private constructor(name: string, nullable: boolean) {
    this.name = name;
    this.nullable = nullable;

    this.path = nullable
      ? 'none'
      : path.join(utils.folder.getFrameworkFolderPath(), this.name);
  }

  static async create(
    name: string,
    nullable: boolean = false,
  ): Promise<FileSystem> {
    if (!utils.folder.isInitialized())
      throw new LibError(
        'Cannot initialize file system before framework folder initialization.',
      );

    const fileSystem = new FileSystem(name, nullable);

    if (!nullable) await fsPr.mkdir(fileSystem.path, { recursive: true });

    await RegistryManager.registerFileSystem(name, nullable);

    return fileSystem;
  }

  private joinNameToPath(name: string): string {
    return path.join(this.path, name);
  }

  private assertNonNullable(): void {
    if (this.nullable) {
      throw new LibError(
        'Cannot perform file operations on a nullable file system.',
      );
    }
  }

  // Read function and helpers

  async readRaw(
    name: string,
    { encoding = 'utf-8', onFileNotExists = onfilenotexists }: ReadOptions = {},
  ): Promise<Buffer | undefined> {
    this.assertNonNullable();
    try {
      return await fsPr.readFile(this.joinNameToPath(name));
    } catch (err) {
      if ((err as { code: string }).code == 'ENOENT') {
        return onFileNotExists(name);
      }

      throw new LibError(err);
    }
  }

  async readString(
    name: string,
    options: ReadOptions = { encoding: 'utf-8' },
  ): Promise<string | undefined> {
    const data = await this.readRaw(name, options);
    if (!data) return undefined;
    return data.toString(options.encoding);
  }

  async readJson<T extends Record<string, any> = Record<string, any>>(
    name: string,
    options: ReadOptions = { encoding: 'utf-8' },
  ): Promise<T | undefined> {
    const data = await this.readString(name, options);
    if (!data) return undefined;

    try {
      return JSON.parse(data);
    } catch (err) {
      throw new LibError(`Failed to read JSON: ${(err as Error).message}`);
    }
  }

  // Write function and helpers

  async writeRaw(
    name: string,
    data: Buffer,
    mode: string = 'w',
  ): Promise<void> {
    this.assertNonNullable();
    const pathForWrite = this.joinNameToPath(name);

    await fsPr.writeFile(pathForWrite, data, { flag: mode });
  }

  async writeString(
    name: string,
    data: string,
    { mode = 'w', encoding = 'utf-8' }: WriteOptions = {},
  ): Promise<void> {
    const buffer = Buffer.from(data, encoding);
    return await this.writeRaw(name, buffer, mode);
  }

  async writeObject(
    name: string,
    data: Record<string, any>,
    options: WriteOptions = {},
  ) {
    const json = JSON.stringify(data);
    return await this.writeString(name, json, options);
  }

  async delete(name: string): Promise<void> {
    const pathForDelete = this.joinNameToPath(name);
    try {
      await fsPr.unlink(pathForDelete);
    } catch (err) {
      throw new LibError(`Failed to delete file ${name}`);
    }
  }
}
