import { globalConfig } from '../config';
import { CorePlugin } from './corePlugin';
import { Plugin, PluginName } from './plugin.class';
import { PluginContext } from './pluginContext';

class PluginManager {
  constructor() {
    this.loadPlugin(CorePlugin);
  }

  public mount() {
    globalConfig.getValue('plugins').forEach((pl) => this.loadPlugin(pl));
  }

  private plugins: Map<PluginName, Plugin<any>> = new Map();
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

  public loadPlugin(plugin: Plugin<any>) {
    plugin.callInit();

    this.plugins.set(plugin.name, plugin);
  }

  private newContext() {
    return new PluginContext({
      plugin_core: {
        rootPath: globalConfig.getValue('baseUrl'),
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
    if (!success) throw new Error(errorText);
  }

  private runContext: PluginContext = this.newContext();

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
