import path from 'node:path';
import fsPr from 'node:fs/promises';
import fs from 'node:fs';
import { utils } from '../utils/utils.root';

export interface FileSystemInRegistry {
  name: string;
  nullable: boolean;
  metadata: Record<string, any>[];
}

export interface RegistryData {
  timestamp: string;
  fileSystems: FileSystemInRegistry[];
}

export class RegistryManager {
  private static getRegistryPath(): string {
    return path.join(utils.folder.getFrameworkFolderPath(), 'registry.json');
  }

  private static async read(): Promise<RegistryData> {
    const registryPath = this.getRegistryPath();

    if (!fs.existsSync(registryPath)) {
      const initialRegistry: RegistryData = {
        timestamp: new Date().toISOString(),
        fileSystems: [],
      };
      await fsPr.writeFile(
        registryPath,
        JSON.stringify(initialRegistry),
        'utf8',
      );
      return initialRegistry;
    }

    const rawData = await fsPr.readFile(registryPath, 'utf8');
    try {
      return JSON.parse(rawData) as RegistryData;
    } catch {
      return { timestamp: new Date().toISOString(), fileSystems: [] };
    }
  }

  static async registerFileSystem(
    name: string,
    nullable: boolean,
  ): Promise<void> {
    const registry = await this.read();

    const existingIndex = registry.fileSystems.findIndex(
      (fs) => fs.name === name,
    );

    if (existingIndex !== -1) {
      registry.fileSystems[existingIndex].nullable = nullable;
    } else {
      registry.fileSystems.push({
        name,
        nullable,
        metadata: [],
      });
    }

    registry.timestamp = new Date().toISOString();

    await fsPr.writeFile(
      this.getRegistryPath(),
      JSON.stringify(registry, null, 2),
      'utf8',
    );
  }
}
