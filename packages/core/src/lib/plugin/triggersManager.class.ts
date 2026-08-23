import { randomUUID } from 'node:crypto';
import { globalLogger } from '../logger';
import * as async_hooks from 'node:async_hooks';
import { ELifecycleStage, getPluginManagerStore } from './pluginManager';
import { LibError } from '../libError';
import Graph from 'graphology';
import louvain from 'graphology-communities-louvain';

export type TriggerCallback<I = any, O = any> = (args: I) => Promise<O>;

const errorAsyncStorage = new async_hooks.AsyncLocalStorage<{
  subId: string;
}>();

export class TriggerError extends Error {
  constructor(msg: string, subId: string, options?: ErrorOptions) {
    super(msg + `\n(subId: ${subId})`, options);
    this.name = 'TriggerError';
  }

  static throw(msg: string) {
    const storage = errorAsyncStorage.getStore();
    if (!storage || !storage.subId)
      throw new Error('LibError: Could not find storage');
    throw new TriggerError(msg, storage.subId);
  }
}

export class Trigger<I = any> {
  public readonly name: string;
  public readonly pluginName: string;
  public readonly subs: Map<string, TriggerCallback<I>>;

  private constructor(
    name: string,
    pluginName: string,
    subs: Map<string, TriggerCallback<I>>,
  ) {
    this.name = `${pluginName}:${name}`;
    this.pluginName = pluginName;
    this.subs = subs;
  }

  private generateId(pluginName: string, uniqueId?: string): string {
    return `trigger_${pluginName}-${uniqueId ? uniqueId : randomUUID()}`;
  }

  static create(name: string, pluginName: string): Trigger {
    return new Trigger(name, pluginName, new Map());
  }

  public async call(args: I) {
    const output = new Map<
      string,
      { isError: boolean; err?: TriggerError; result?: any }
    >();
    await Promise.all(
      Array.from(this.subs).map(async (i) => {
        return errorAsyncStorage.run({ subId: i[0] }, async () => {
          try {
            output.set(i[0], { isError: false, result: await i[1](args) });
          } catch (err) {
            if (err instanceof TriggerError) {
              output.set(i[0], { isError: true, err });
            } else
              output.set(i[0], {
                isError: true,
                err: new TriggerError((err as Error).message, i[0], {
                  cause: err,
                }),
              });
          }
        });
      }),
    );

    return output;
  }

  private _sub(callback: TriggerCallback<I>, id: string) {
    this.subs.set(id, callback);
    return id;
  }

  public sub(
    callback: TriggerCallback<I>,
    pluginName: string,
    uniqueId?: string,
  ) {
    const id = this.generateId(pluginName, uniqueId);
    globalLogger.info(`Added sub for trigger ${this.name}, sub id ${id}`);

    return this._sub(callback, id);
  }

  public once(
    callback: TriggerCallback<I>,
    pluginName: string,
    uniqueId?: string,
  ) {
    const id = this.generateId(pluginName, uniqueId);
    const c: TriggerCallback<I> = async (args) => {
      this.unsub(id);
      return await callback(args);
    };

    globalLogger.info(
      `Added one-time-sub for trigger ${this.name}, sub id ${id}`,
    );

    return this._sub(c, id);
  }

  // Should we call it in remount?
  protected unsub(id: string) {
    if (!this.subs.has(id)) {
      globalLogger.warn(`Unable to unsub trigger ${id}`);
      return;
    }

    this.subs.delete(id);
    globalLogger.info(`Deleted sub for trigger ${this.name}, sub id ${id}`);
  }
}

// TODO When I will code plugin lifecycle system it should manage access to reg/sub/call trigger at allowed for this phases, and also build tree of calls for debugger
export class TriggersManager {
  private triggers: Map<string, Trigger<any>> = new Map();
  private subs: Map<string, { toPluginName: string; subPluginName: string }> =
    new Map();

  constructor() {}

  registerTrigger(name: string) {
    const store = getPluginManagerStore();

    if (!store.currentPluginName)
      LibError.throw('Unable to register trigger, bcz called outside plugin');

    if (store.lifecycleStage !== ELifecycleStage.Registration)
      LibError.throw(
        'Unable to register trigger, bcz called not in registration stage',
      );

    const trigger_inst = Trigger.create(name, store.currentPluginName);
    this.triggers.set(name, trigger_inst);

    return trigger_inst.name;
  }

  registerTriggerSub(
    name: string,
    callback: TriggerCallback<any>,
    opts: { once?: boolean; uniqueId?: string } = {},
  ) {
    const store = getPluginManagerStore();

    if (!store.currentPluginName)
      LibError.throw('Unable to sub to the trigger, bcz called outside plugin');

    if (store.lifecycleStage !== ELifecycleStage.Reaction)
      LibError.throw(
        'Unable to sub to the trigger, bcz called not in reaction stage',
      );

    const trigger = this.triggers.get(name);
    if (!trigger)
      LibError.throw(
        `Trigger with name: ${name} is undefined, try to add \'[pluginName]:\' to the start of the name`,
      );

    if (trigger.pluginName === store.currentPluginName)
      LibError.throw(
        `Cannot to sub to the triggers in self, registering for ${trigger.name}`,
      );

    const { once = false } = opts;
    let subId!: string;
    if (once) {
      subId = trigger.once(callback, store.currentPluginName, opts.uniqueId);
    } else {
      subId = trigger.sub(callback, store.currentPluginName, opts.uniqueId);
    }

    this.subs.set(subId, {
      subPluginName: store.currentPluginName,
      toPluginName: trigger.pluginName,
    });

    return subId;
  }

  buildGraph() {
    const graph = new Graph();
    const nodes = new Set<string>();
    const edges = new Map<string, number>();

    // Get ready for graph transform
    for (const { toPluginName, subPluginName } of this.subs.values()) {
      nodes.add(toPluginName);
      nodes.add(subPluginName);

      // Force plugin names to be always in one order so A_B = B_A bcz B_A -> A_B
      const nameOfEdge = [toPluginName, subPluginName]
        .sort((a, b) => a.localeCompare(b))
        .join('splitter');

      const edge = edges.get(nameOfEdge);
      if (!edge) edges.set(nameOfEdge, 0);
      else edges.set(nameOfEdge, edge + 1);
    }

    // Graph transform
    for (const name of nodes.values()) {
      graph.addNode(name);
    }

    for (const [name, weight] of edges.entries()) {
      const nodes = name.split('splitter');
      graph.addEdge(nodes[0], nodes[1], { weight });
    }

    // Ready for split graph into the communities
    const communities = louvain(graph);

    const groups = new Map<number, string[]>();
    for (const [node, communityId] of Object.entries(communities)) {
      const group = groups.get(communityId) || [];
      groups.set(communityId, [...group, node]);
    }

    // Ready plugin groups for workers
    return groups;
  }
}
