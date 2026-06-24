export abstract class DomainEvent<
  T extends string = string,
  P extends Record<string, unknown> = Record<string, unknown>,
> {
  abstract name: T;
  abstract payload: P;

  toJSON() {
    return 
  }
}
