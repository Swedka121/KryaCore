export abstract class ValueObject<T = unknown> {
  private _value: T;
  constructor(value: T) {
    if (!this.validate(value)) throw new Error('Unvalidated');
    this._value = value;
  }

  abstract validate(value: T): boolean;

  get value(): T {
    return this._value;
  }
}
