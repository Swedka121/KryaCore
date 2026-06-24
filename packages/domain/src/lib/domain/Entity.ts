import { IEventDispatcher } from '../types/IEventDispatcher.js';
import { DomainEvent } from './DomainEvent.js';

export abstract class Entity {
  abstract id: string;

  protected events: DomainEvent[] = [];

  protected addEvent(event: DomainEvent) {
    this.events.push(event);
  }

  public readEvents(dispatcher: IEventDispatcher) {
    this.events.forEach((ev) => dispatcher.dispatchEvent(ev));
    this.events = [];
  }
}
