export interface ContextData {
  [key: string]: any;
}

export class Context {
  private data: Map<string, any>;
  private parent?: Context;

  constructor(parent?: Context) {
    this.data = new Map();
    this.parent = parent;
  }

  set(key: string, value: any): void {
    this.data.set(key, value);
  }

  get<T = any>(key: string): T | undefined {
    if (this.data.has(key)) {
      return this.data.get(key);
    }
    if (this.parent) {
      return this.parent.get(key);
    }
    return undefined;
  }

  has(key: string): boolean {
    return this.data.has(key) || (this.parent?.has(key) || false);
  }

  delete(key: string): boolean {
    return this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }

  keys(): string[] {
    const keys = Array.from(this.data.keys());
    if (this.parent) {
      return [...new Set([...keys, ...this.parent.keys()])];
    }
    return keys;
  }

  values(): any[] {
    return this.keys().map(k => this.get(k));
  }

  entries(): [string, any][] {
    return this.keys().map(k => [k, this.get(k)]);
  }

  toObject(): ContextData {
    const obj: ContextData = {};
    for (const [key, value] of this.entries()) {
      obj[key] = value;
    }
    return obj;
  }

  clone(): Context {
    const cloned = new Context(this.parent);
    for (const [key, value] of this.data.entries()) {
      cloned.set(key, value);
    }
    return cloned;
  }

  createChild(): Context {
    return new Context(this);
  }

  getParent(): Context | undefined {
    return this.parent;
  }
}
