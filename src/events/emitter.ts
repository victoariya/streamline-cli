import { EventEmitter as NodeEventEmitter } from 'events';

export interface EventListener<T = any> {
  (event: T): void | Promise<void>;
}

export interface EventOptions {
  once?: boolean;
  priority?: number;
  async?: boolean;
}

export class Event<T = any> {
  public readonly type: string;
  public readonly data: T;
  public readonly timestamp: number;
  public readonly source?: string;
  private _cancelled: boolean = false;
  private _propagationStopped: boolean = false;

  constructor(type: string, data: T, source?: string) {
    this.type = type;
    this.data = data;
    this.timestamp = Date.now();
    this.source = source;
  }

  cancel(): void {
    this._cancelled = true;
  }

  isCancelled(): boolean {
    return this._cancelled;
  }

  stopPropagation(): void {
    this._propagationStopped = true;
  }

  isPropagationStopped(): boolean {
    return this._propagationStopped;
  }
}

interface ListenerEntry {
  listener: EventListener;
  options: EventOptions;
}

export class EventEmitter {
  private emitter: NodeEventEmitter;
  private listeners: Map<string, ListenerEntry[]>;
  private wildcardListeners: ListenerEntry[];
  private maxListeners: number;

  constructor(maxListeners: number = 100) {
    this.emitter = new NodeEventEmitter();
    this.listeners = new Map();
    this.wildcardListeners = [];
    this.maxListeners = maxListeners;
    this.emitter.setMaxListeners(maxListeners);
  }

  on<T = any>(event: string, listener: EventListener<T>, options: EventOptions = {}): this {
    const entry: ListenerEntry = { listener, options };

    if (event === '*') {
      this.wildcardListeners.push(entry);
      this.wildcardListeners.sort((a, b) => (b.options.priority || 0) - (a.options.priority || 0));
    } else {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      const entries = this.listeners.get(event)!;
      entries.push(entry);
      entries.sort((a, b) => (b.options.priority || 0) - (a.options.priority || 0));
    }

    return this;
  }

  once<T = any>(event: string, listener: EventListener<T>, options: EventOptions = {}): this {
    return this.on(event, listener, { ...options, once: true });
  }

  off<T = any>(event: string, listener: EventListener<T>): this {
    if (event === '*') {
      this.wildcardListeners = this.wildcardListeners.filter(e => e.listener !== listener);
    } else {
      const entries = this.listeners.get(event);
      if (entries) {
        const filtered = entries.filter(e => e.listener !== listener);
        if (filtered.length === 0) {
          this.listeners.delete(event);
        } else {
          this.listeners.set(event, filtered);
        }
      }
    }
    return this;
  }

  async emit<T = any>(event: string | Event<T>, data?: T): Promise<boolean> {
    const evt = event instanceof Event ? event : new Event(event, data);

    const entries = this.listeners.get(evt.type) || [];
    const allEntries = [...entries, ...this.wildcardListeners];

    if (allEntries.length === 0) {
      return false;
    }

    for (const entry of allEntries) {
      if (evt.isPropagationStopped()) {
        break;
      }

      try {
        if (entry.options.async) {
          await entry.listener(evt);
        } else {
          entry.listener(evt);
        }
      } catch (error) {
        console.error(`Error in event listener for ${evt.type}:`, error);
      }

      if (entry.options.once) {
        this.off(evt.type, entry.listener);
      }
    }

    return true;
  }

  emitSync<T = any>(event: string | Event<T>, data?: T): boolean {
    const evt = event instanceof Event ? event : new Event(event, data);

    const entries = this.listeners.get(evt.type) || [];
    const allEntries = [...entries, ...this.wildcardListeners];

    if (allEntries.length === 0) {
      return false;
    }

    for (const entry of allEntries) {
      if (evt.isPropagationStopped()) {
        break;
      }

      try {
        entry.listener(evt);
      } catch (error) {
        console.error(`Error in event listener for ${evt.type}:`, error);
      }

      if (entry.options.once) {
        this.off(evt.type, entry.listener);
      }
    }

    return true;
  }

  removeAllListeners(event?: string): this {
    if (event) {
      if (event === '*') {
        this.wildcardListeners = [];
      } else {
        this.listeners.delete(event);
      }
    } else {
      this.listeners.clear();
      this.wildcardListeners = [];
    }
    return this;
  }

  listenerCount(event: string): number {
    if (event === '*') {
      return this.wildcardListeners.length;
    }
    return this.listeners.get(event)?.length || 0;
  }

  eventNames(): string[] {
    return Array.from(this.listeners.keys());
  }

  setMaxListeners(n: number): this {
    this.maxListeners = n;
    this.emitter.setMaxListeners(n);
    return this;
  }

  getMaxListeners(): number {
    return this.maxListeners;
  }
}
