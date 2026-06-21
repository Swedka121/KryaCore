import { AsyncLocalStorage } from 'async_hooks';
import { Entity } from '../domain/Entity.js';

export class RootStorage {
  store: AsyncLocalStorage<{
    isCommand: boolean;
    isQuery: boolean;
    entities: Entity[];
  }> = new AsyncLocalStorage();

  public isolate<T = void, V = void>(
    type: 'command' | 'query',
    isolatedCode: (args: V) => Promise<T>,
  ) {
    return async (args: V) => {
      return await this.store.run<Promise<T>>(
        {
          isCommand: type == 'command',
          isQuery: type == 'query',
          entities: [],
        },
        async () => {
          return await isolatedCode(args);
        },
      );
    };
  }

  public get context() {
    const store = this.store.getStore();
    if (typeof store === 'undefined')
      throw new Error('Context called not in command or query');

    return store;
  }
}
