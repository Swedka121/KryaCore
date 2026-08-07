import { AstAnalyser } from '../ast/typescriptAnalyseRoot.ast';
import { HashMapDif } from '../ast/writeCacheMap.ast';
import { globalConfig } from '../config';
import { createCorePlugin } from './corePlugin';
import { krya, Plugin } from './plugin.class';
import { PluginContext } from './pluginContext';
import { globalLogger } from '../logger.js';
import { LibError } from '../libError';

class PluginManager {
  private isMounted = false;

  public async mount() {
    globalLogger.info('Mount plugin manager!');

    const plugins = [
      createCorePlugin(globalConfig.getValue('core')),
      ...globalConfig.getValue('plugins'),
    ];

    for (const plugin of plugins) {
      await this.loadPlugin(plugin);
    }

    this.isMounted = true;
  }

  private plugins: Map<krya.PluginName, Plugin<any>> = new Map();
  private get pluginsArray() {
    return Array.from(this.plugins.values());
  }
  public get pluginList() {
    return this.pluginsArray.map((pl) => ({
      name: pl.name,
      description: pl.description,
      deps: pl.depsPlugins,
    }));
  }

  public async loadPlugin(plugin: Plugin<any>) {
    await plugin.callInit();
    this.plugins.set(plugin.name, plugin);

    globalLogger.info(`Plugin ${plugin.name} loaded`);
  }

  private newContext() {
    if (!this.isMounted)
      throw new LibError('Trying to create context before mounting!');
    return new PluginContext({
      plugin_core: {
        rootPath: globalConfig.getValue('baseUrl'),
        astAnalyser: {} as unknown as AstAnalyser,
        diffProvided: false,
        diff: {} as unknown as HashMapDif,
      },
    });
  }

  private validateDeps() {
    let errorText = 'Some deps is not matching:\n';
    let success = true;
    for (const pl of this.pluginsArray) {
      for (const plName of pl.depsPlugins) {
        if (!this.plugins.has(plName)) {
          errorText += `- ${pl.name} require a ${plName} plugin, you can install this with npm install @kryacore/${plName.replace('plugin_', '')}\n`;
          success = false;
        }
      }
    }
    if (!success) throw new LibError(errorText);
  }

  private runContext!: PluginContext;

  public async preAnalyse() {
    this.validateDeps();

    this.runContext = this.newContext();

    for (const pl of this.pluginsArray) {
      await pl.preAnalyse(pl.config, this.runContext);
    }
  }
  public async analyse() {
    for (const pl of this.pluginsArray) {
      await pl.analyse(pl.config, this.runContext);
    }
  }
  public async afterAnalyse() {
    for (const pl of this.pluginsArray) {
      await pl.afterAnalyse(pl.config, this.runContext);
    }
  }
}

export const globalPluginManager = new PluginManager();
