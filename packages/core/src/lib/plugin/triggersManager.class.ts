import { randomUUID } from 'node:crypto';
import { globalLogger } from '../logger';
import * as async_hooks from 'node:async_hooks';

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
  public readonly subs: Map<string, TriggerCallback<I>>;

  private constructor(name: string, subs: Map<string, TriggerCallback<I>>) {
    this.name = name;
    this.subs = subs;
  }

  private generateId(pluginName: string, uniqueId?: string): string {
    return `trigger_${pluginName}-${uniqueId ? uniqueId : randomUUID()}`;
  }

  static create(name: string): Trigger {
    return new Trigger(name, new Map());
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
    plugin_name: string,
    unique_id?: string,
  ) {
    const id = this.generateId(plugin_name, unique_id);
    globalLogger.info(`Added sub for trigger ${this.name}, sub id ${id}`);

    return this._sub(callback, id);
  }

  public once(
    callback: TriggerCallback<I>,
    plugin_name: string,
    unique_id?: string,
  ) {
    const id = this.generateId(plugin_name, unique_id);
    const c: TriggerCallback<I> = async (args) => {
      this.unsub(id);
      return await callback(args);
    };

    globalLogger.info(
      `Added one-time-sub for trigger ${this.name}, sub id ${id}`,
    );

    return this._sub(c, id);
  }

  public unsub(id: string) {
    if (!this.subs.has(id)) {
      globalLogger.warn(`Unable to unsub trigger ${id}`);
      return;
    }

    this.subs.delete(id);
    globalLogger.info(`Deleted sub for trigger ${this.name}, sub id ${id}`);
  }
}

// TODO When I will code plugin lifecycle system it should manage access to reg/sub/call trigger at allowed for this phases, and also build tree of calls for debugger
// export class TriggersManager {
//   private triggers: Map<string, Trigger<any>> = new Map();
//
//   constructor() {}
//
//   registerTrigger(name: string) {
//     const trigger_inst = Trigger.create(name);
//     this.triggers.set(name, trigger_inst);
//     return trigger_inst;
//   }
// }
