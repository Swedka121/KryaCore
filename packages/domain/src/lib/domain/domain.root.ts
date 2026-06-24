import { AggregateRoot } from './AgrregateRoot.js';
import { DomainEvent } from './DomainEvent.js';
import { Entity } from './Entity.js';
import { ValueObject } from './ValueObject.js';

export const domain = {
  Entity,
  AggregateRoot,
  DomainEvent,
  ValueObject,
} as const;
