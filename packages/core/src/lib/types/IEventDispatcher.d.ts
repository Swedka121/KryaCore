import { DomainEvent } from '../DDD/DomainEvent';

export interface IEventDispatcher {
  dispatchEvent: (event: DomainEvent) => void;
}
