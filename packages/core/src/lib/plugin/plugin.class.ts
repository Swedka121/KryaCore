import z from 'zod';
import { LibError } from '../libError';
import { FileSystem } from '../systemFiles/fileSystem.class';
import { globalLogger } from '../logger';
import { TriggersManager } from './triggersManager.class';

// eslint-disable-next-line @typescript-eslint/no-namespace
export declare namespace krya {
  type PluginHookFunction<PluginConfig extends Record<string, unknown>> = (
    cnf: PluginConfig,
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

  get logger() {
    return globalLogger.child({ pluginName: this.name });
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
  public abstract registration(
    triggersManager: TriggersManager,
    cnf: typeof this.config,
  ): void;

  public abstract reaction(
    triggersManager: TriggersManager,
    cnf: typeof this.config,
  ): void;

  public abstract run(): void;

  public abstract afterRun(): void;
}
