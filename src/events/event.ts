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

  clone(): Event<T> {
    const cloned = new Event(this.type, this.data, this.source);
    if (this._cancelled) cloned.cancel();
    if (this._propagationStopped) cloned.stopPropagation();
    return cloned;
  }

  toJSON(): object {
    return {
      type: this.type,
      data: this.data,
      timestamp: this.timestamp,
      source: this.source,
      cancelled: this._cancelled,
      propagationStopped: this._propagationStopped
    };
  }
}

export interface EventData {
  [key: string]: any;
}

export class CommandEvent extends Event<EventData> {
  constructor(command: string, args: any[], options: any = {}) {
    super('command', { command, args, options });
  }
}

export class ErrorEvent extends Event<Error> {
  constructor(error: Error, context?: any) {
    super('error', error);
  }
}

export class LifecycleEvent extends Event<string> {
  constructor(phase: string, data?: any) {
    super('lifecycle', phase);
  }
}
