import { RootStorage } from '../infrastructure/rootStorage.js';

/*
    Class is using for write query class for different adapters, for example NestJs adapter
*/

export abstract class BasicQuery<Outcome, Income> {
  protected abstract RootStorage: RootStorage;
  protected abstract logger: (msg: string) => void;

  protected abstract executable(income: Income): Promise<Outcome>;
  public async execute(income: Income): Promise<Outcome> {
    const isolatedExecutable = this.RootStorage.isolate<Outcome, Income>(
      'query',
      this.executable,
    );

    try {
      return await isolatedExecutable(income);
    } catch (err) {
      this.logger((err as Error).message);
      throw err;
    }
  }
}
