import { Plugin, PluginContext } from '@kryacore/core';
import '@kryacore/core';
import { z } from 'zod';
import { domain } from '../domain/domain.root.js';

declare module '@kryacore/core' {
  interface KryaPluginsRegistry {
    plugin_domain: {
      entities: (typeof domain.Entity)[];
      aggregate_roots: (typeof domain.AggregateRoot)[];
      valuable_objects: (typeof domain.ValueObject)[];
      domain_events: (typeof domain.DomainEvent)[];
    };
  }
}

const configSchema = z.object({
  enabled: z.boolean(),
});

export class DomainPlugin extends Plugin<typeof configSchema> {
  public override name: `plugin_${string}` = 'plugin_domain';
  public override description = 'Plugin for DDD and CQRS realization';
  public override depsPlugins: `plugin_${string}`[] = ['plugin_core'];

  protected override configSchema = configSchema;

  public override afterAnalyse(
    cnf: { enabled: boolean },
    ctx: PluginContext,
  ): void | Promise<void> {
    return;
  }
  public override preAnalyse(
    cnf: { enabled: boolean },
    ctx: PluginContext,
  ): void | Promise<void> {
    return;
  }
  public override analyse(
    cnf: { enabled: boolean },
    ctx: PluginContext,
  ): void | Promise<void> {
    return;
  }
}
