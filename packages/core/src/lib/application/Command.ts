import { RootStorage } from '../infrastructure/rootStorage.js';
import { IDbContext } from '../types/IDBContext.js';

/*
    Class is using for write command class for different adapters, for example NestJs adapter
*/

export abstract class BasicCommand<Income, Outcome> {
  protected abstract DbContext: IDbContext;
  protected abstract RootStorage: RootStorage;
  protected abstract logger: (msg: string) => void;

  protected abstract executable(income: Income): Promise<Outcome>;
  public async execute(income: Income): Promise<Outcome> {
    const isolatedExecutable = this.RootStorage.isolate<Outcome, Income>(
      'command',
      async (args) => {
        await this.DbContext.startTransaction();
        try {
          const outcome = await this.executable(args);
          await this.DbContext.commitTransaction();
          return outcome;
        } catch (err) {
          await this.DbContext.rollbackTransaction();
          throw err;
        }
      },
    );

    try {
      return await isolatedExecutable(income);
    } catch (err) {
      this.logger((err as Error).message);
      throw err;
    }
  }
}
