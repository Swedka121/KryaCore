import z from 'zod';
import { Plugin, krya } from './plugin.class';
import { corePluginSchema, globalConfig } from '../config';
import { HashMapDif } from '../ast/writeCacheMap.ast';
import { cache } from '../ast/ast.root';
import { AstAnalyser } from '../ast/typescriptAnalyseRoot.ast';
import path from 'node:path';

export interface CoreContext extends Record<string, unknown> {
  rootPath: string;
  astAnalyser: AstAnalyser;
  diff: HashMapDif;
}

class plugin extends Plugin<typeof corePluginSchema> {
  public override name: `plugin_${string}` = 'plugin_core';
  public override description =
    'Kryacore plugin for ast analyse, base of another plugins';
  public override depsPlugins: `plugin_${string}`[] = [];

  protected override configSchema: z.ZodObject<any> = corePluginSchema;

  private astAnalyser!: AstAnalyser;

  public override afterAnalyse: krya.PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = (cnf, context) => {
    return;
  };

  public override analyse: krya.PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = () => {
    return;
  };
  public override preAnalyse: krya.PluginHookFunction<{
    tsconfigPath: string;
    extensions: string[];
    include: string[];
    exclude: string[];
    cache: boolean;
  }> = async (cnf, ctx) => {
    this.astAnalyser = new AstAnalyser();

    const readed = await cache.readHashMap();
    const hashed = await cache.hashCodebase(
      path.join(process.cwd(), globalConfig.getValue('baseUrl')),
    );

    if (readed && cnf.cache) {
      const diff = cache.compareHashMap(readed, hashed);
      if (diff.isChanged) await cache.writeHashMapToFile(hashed);
      ctx.setContext('plugin_core', { diff });
    } else {
      await cache.writeHashMapToFile(hashed);
    }

    ctx.setContext('plugin_core', { astAnalyser: this.astAnalyser });
    return;
  };
}

export type CorePluginConfigInput = z.input<typeof corePluginSchema>;

export const createCorePlugin = (config?: CorePluginConfigInput) => {
  const parsedConfig = corePluginSchema.parse(config ?? {});
  return new plugin(parsedConfig);
};
