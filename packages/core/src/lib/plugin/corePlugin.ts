import z from 'zod';
import { Plugin, PluginHookFunction } from './plugin.class';
import { corePluginSchema, globalConfig } from '../config';

class plugin extends Plugin<typeof corePluginSchema> {
  public override name: `plugin_${string}` = 'plugin_core';
  public override description =
    'Kryacore plugin for ast analyse, base of another plugins';
  public override depsPlugins: `plugin_${string}`[] = [];

  protected override configSchema: z.ZodObject<any> = corePluginSchema;

  public override afterAnalyse: PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = (cnf, context) => {
    return;
  };

  public override analyse: PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = () => {
    return;
  };
  public override preAnalyse: PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = () => {
    return;
  };
}

export const CorePlugin = new plugin(globalConfig.getValue('core'));
