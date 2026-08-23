import { globalConfig } from '../config';
import { createCorePlugin } from './corePlugin';
import { krya, Plugin } from './plugin.class';
import { globalLogger } from '../logger.js';
import { LibError } from '../libError';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { TriggersManager } from './triggersManager.class';

enum ETypeOfCall {
  Trigger = 'Trigger',
  Action = 'Action',
}

export enum ELifecycleStage {
  Registration = 'Registration',
  Reaction = 'Reaction',
  BuildGraph = 'BuildGraph',
  CompileWorkers = 'CompileWorkers',
  Run = 'Run',
  AfterRun = 'AfterRun',
}

interface LifecycleOptions {
  shouldReBuild: boolean;
}

interface ITreeOfCallsNode {
  id: string;
  parentId: string | null;
  root: boolean;
  pluginName: string;
  typeOfCall: ETypeOfCall;
  timestamp: number;
  nameOfCall: string | null;
}

interface IPluginManagerStorage {
  lifecycleId: string;
  lifecycleStage: ELifecycleStage;
  currentPluginName: string | null;
  treeOfCalls: ITreeOfCallsNode[];
  currentNodeId: string | null;
}

export const pluginManagerStorage =
  new AsyncLocalStorage<IPluginManagerStorage>();

export function getPluginManagerStore(): IPluginManagerStorage {
  const _store = pluginManagerStorage.getStore();
  if (!_store)
    LibError.throw('Trying to get pluginManager store outside of lifecycle');
  return _store;
}

class PluginManager {
  private plugins: Map<krya.PluginName, Plugin<any>> = new Map();
  private triggersManager!: TriggersManager;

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

  public async mount() {
    globalLogger.info('Mount plugin manager!');

    const plugins = [
      createCorePlugin(globalConfig.getValue('core')),
      ...globalConfig.getValue('plugins'),
    ];

    for (const plugin of plugins) {
      await this.loadPlugin(plugin);
    }
  }

  public async loadPlugin(plugin: Plugin<any>) {
    await plugin.callInit();
    this.plugins.set(plugin.name, plugin);

    globalLogger.info(`Plugin ${plugin.name} loaded`);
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

  public async newLifecycle(
    opts: Partial<LifecycleOptions> = {},
  ): Promise<void> {
    const { shouldReBuild = false } = opts;

    this.validateDeps();

    await pluginManagerStorage.run(
      {
        lifecycleId: randomUUID(),
        lifecycleStage: ELifecycleStage.Registration,
        currentPluginName: null,
        currentNodeId: null,
        treeOfCalls: [],
      },
      async () => {
        try {
          const store = pluginManagerStorage.getStore()!;

          if (!shouldReBuild) {
            if (!this.triggersManager)
              LibError.throw('Trying to run empty lifecycle');
            globalLogger.info('Skipping rebuild');
          } else {
            this.triggersManager = new TriggersManager();
            globalLogger.info('Triggers manager created');

            store.lifecycleStage = ELifecycleStage.Registration;

            this.registration();
            globalLogger.info(`Registration stage completed`);

            store.lifecycleStage = ELifecycleStage.Reaction;

            this.reaction();
            globalLogger.info(`Reaction stage completed`);

            store.lifecycleStage = ELifecycleStage.BuildGraph;

            this.buildGraph();
            globalLogger.info(`Graph built`);

            store.lifecycleStage = ELifecycleStage.CompileWorkers;

            this.compileWorkers();
            globalLogger.info(`Workers compiled`);
          }

          if (!this.triggersManager)
            LibError.throw('Triggers manager not found');

          store.lifecycleStage = ELifecycleStage.Run;

          await this.run();

          store.lifecycleStage = ELifecycleStage.AfterRun;

          this.afterRun();
        } catch (e) {
          this.afterRun();
        }
      },
    );
  }

  // TODO calls TriggerManager and generate register of triggers
  private registration(): void {}

  // TODO calls TriggerManager and generate register of subs for trigger
  private reaction(): void {}

  // TODO grab data from triggers and actions managers and make a groups of plugins
  private buildGraph(): void {}

  // TODO analyse code of each run command of plugins and compile workers files
  private compileWorkers(): void {}

  // TODO for now runs in singletron mode, runs bodies of plugins, builds graph of run calls
  private async run(): Promise<void> {}

  // TODO get monitoring data for dubuger from run stage
  private afterRun(): void {}
}

export const globalPluginManager = new PluginManager();
