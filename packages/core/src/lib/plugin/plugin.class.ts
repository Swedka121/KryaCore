import z from 'zod';
import { PluginContext } from './pluginContext';

export type PluginHookFunction<PluginConfig extends Record<string, unknown>> = (
  cnf: PluginConfig,
  context: PluginContext,
) => void | Promise<void>;

export type PluginName = `plugin_${string}`;

export abstract class Plugin<
  ConfSchema extends z.ZodObject<any> = z.ZodObject<any>,
> {
  constructor(config: z.output<ConfSchema>) {
    this.config = config;
  }

  private init() {
    const result = this.configSchema.safeParse(this.config);
    if (!result.success)
      throw new Error(
        `Plugin ${this.name} configuration failed: ${z.prettifyError(result.error)}`,
      );

    this.config = result.data;
  }

  callInit() {
    this.init();
  }

  /* Metadata */
  public abstract readonly name: PluginName;
  public abstract readonly description: string;
  public readonly depsPlugins: PluginName[] = ['plugin_core'];
  protected abstract readonly configSchema: ConfSchema;
  public config: z.output<ConfSchema>;

  /* Hooks */
  public abstract preAnalyse: PluginHookFunction<z.output<ConfSchema>>;
  public abstract afterAnalyse: PluginHookFunction<z.output<ConfSchema>>;
  public abstract analyse: PluginHookFunction<z.output<ConfSchema>>;
}
