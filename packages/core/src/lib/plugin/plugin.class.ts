import z from 'zod';
import { PluginContext } from './pluginContext';
import { LibError } from '../libError';
import { FileSystem } from '../systemFiles/fileSystem.class';

// eslint-disable-next-line @typescript-eslint/no-namespace
export declare namespace krya {
  type PluginHookFunction<PluginConfig extends Record<string, unknown>> = (
    cnf: PluginConfig,
    context: PluginContext,
  ) => void | Promise<void>;

  type PluginName = `plugin_${string}`;
}

export abstract class Plugin<ConfSchema extends z.ZodObject = z.ZodObject> {
  constructor(config: z.output<ConfSchema>) {
    this.config = config;
  }

  private async init() {
    const result = this.configSchema.safeParse(this.config);
    if (!result.success)
      throw new LibError(
        `Plugin ${this.name} configuration failed: ${z.prettifyError(result.error)}`,
      );

    this.config = result.data;

    this.fileSystem = await this.initializeFileSystem();
  }

  async callInit() {
    await this.init();
  }

  /* Fs */
  protected fileSystem!: FileSystem;
  protected initializeFileSystem(): Promise<FileSystem> {
    return FileSystem.create(this.name, true);
  }

  /* Metadata */
  public abstract readonly name: krya.PluginName;
  public abstract readonly description: string;
  public readonly depsPlugins: krya.PluginName[] = ['plugin_core'];
  protected abstract readonly configSchema: ConfSchema;
  public config: z.output<ConfSchema>;

  /* Hooks */
  public abstract preAnalyse(
    cnf: z.output<ConfSchema>,
    ctx: PluginContext,
  ): void | Promise<void>;

  public abstract analyse(
    cnf: z.output<ConfSchema>,
    ctx: PluginContext,
  ): void | Promise<void>;

  public abstract afterAnalyse(
    cnf: z.output<ConfSchema>,
    ctx: PluginContext,
  ): void | Promise<void>;
}
