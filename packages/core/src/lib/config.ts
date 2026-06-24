import z from 'zod';
import path from 'node:path';
import fs from 'node:fs';
import fsPr from 'node:fs/promises';
import { createJiti } from 'jiti';
import { Plugin } from './plugin/plugin.class';

export const corePluginSchema = z.object({
  tsconfigPath: z.string().default('./tsconfig.json'),
  extensions: z.array(z.string()).default(['.ts', '.tsx', '.js', '.jsx']),
  include: z.array(z.string()).default(['**/*']),
  exclude: z.array(z.string()).default(['**/*.test.{ts,js}', '**/*.d.ts']),
  cache: z.boolean().default(true),
});

const schema = z.object({
  baseUrl: z.coerce
    .string()
    .default('./src')
    .refine(
      (val) => {
        return !path.isAbsolute(val) && (val.startsWith('.') || val === '');
      },
      {
        message:
          "baseUrl must be a valid relative path starting with '.' (e.g., './src' or './')",
      },
    ),
  ignorePathPhrases: z
    .array(z.coerce.string())
    .default(['.git', '.kryacore', 'node_modules', 'config', 'dist']),
  core: corePluginSchema,
  plugins: z.array(z.instanceof(Plugin)).default([]),
});
type ConfigValues = z.infer<typeof schema>;

export class Config {
  private schema = schema;
  private values!: ConfigValues;

  static defineConfig(values: Partial<ConfigValues>): Partial<ConfigValues> {
    return values;
  }

  getValue<K extends keyof ConfigValues>(key: K): ConfigValues[K] {
    return this.values[key];
  }

  async read() {
    const configFiles = [
      { name: '.kryacore.config.ts', parser: 'code' },
      { name: '.kryacore.config.js', parser: 'code' },
      { name: '.kryacore.json', parser: 'json' },
    ];

    const projectRoot = process.env['INIT_CWD'] || process.cwd();

    let finded = false;
    for (const { name, parser } of configFiles) {
      if (finded) break;
      const _path = path.join(projectRoot, name);
      console.log(_path);
      if (fs.existsSync(_path)) {
        finded = true;

        if (parser == 'code') {
          const jiti = createJiti(import.meta.url);
          const _module: ConfigValues | undefined = await jiti.import(_path, {
            default: true,
          });
          if (!_module) {
            throw new Error(
              `No config provided in ${name}, do you export it by default?`,
            );
          }

          const result = await this.schema.safeParseAsync(_module);
          if (!result.success)
            throw new Error(
              `Config values dismatch in ${name}, do you use defineConfig? Errors ${z.prettifyError(result.error)}`,
            );
          this.values = result.data;
        } else {
          const text = (await fsPr.readFile(_path)).toString();
          if (!text) throw new Error(`Config is empty, file ${name}`);
          const json = JSON.parse(text);

          const result = await this.schema.safeParseAsync(json);
          if (!result.success)
            throw new Error(
              `Config values dismatch in ${name}, errors ${z.prettifyError(result.error)}`,
            );
          this.values = result.data;
        }
      }
    }

    if (!finded) throw new Error('Config file is undefined');
  }
}

export const globalConfig = new Config();
