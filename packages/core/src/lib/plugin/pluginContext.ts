/*
Dev should use Plugin Context extensions
for other libs of kryacore family to get typed
access to context of requested sub lib
*/

import { LibError } from '../libError';
import { CoreContext } from './corePlugin';

/**
 * 🚀 Глобальний реєстр контекстів плагінів Kryacore.
 * * Розробники сторонніх плагінів мають розширювати цей інтерфейс через Module Augmentation,
 * щоб забезпечити строгу типізацію для `ctx.getContext()`.
 * * @example
 * declare module '@kryacore/core' {
 * interface KryaPluginsRegistry {
 * plugin_my_awesome_plugin: {
 * someData: string[];
 * };
 * }
 * }
 */
export interface KryaPluginsRegistry {
  plugin_core: CoreContext;
}

export class PluginContext {
  private readonly context: KryaPluginsRegistry;
  constructor(context: Partial<KryaPluginsRegistry>) {
    this.context = context as unknown as KryaPluginsRegistry;
  }
  getContext<T extends keyof KryaPluginsRegistry>(
    contextKey: T,
  ): KryaPluginsRegistry[T] {
    const val = this.context[contextKey];
    if (!val)
      throw new LibError(
        `Context for lib ${contextKey} is undefined, do you set up it as a plugin?`,
      );
    return this.context[contextKey] as KryaPluginsRegistry[T];
  }

  setContext<T extends keyof KryaPluginsRegistry>(
    contextKey: T,
    value: Partial<KryaPluginsRegistry[T]>,
  ) {
    let contextValue = this.context[contextKey];
    if (!contextValue) contextValue = {} as unknown as KryaPluginsRegistry[T];
    Object.assign(contextValue, value);
    this.context[contextKey] = contextValue;
  }
}
