export interface PluginMetadata {
  name: string;
  version: string;
  description?: string;
  author?: string;
  dependencies?: string[];
}

export interface PluginContext {
  config: any;
  data: Map<string, any>;
}

export abstract class Plugin {
  public readonly metadata: PluginMetadata;
  protected context: PluginContext;
  private _enabled: boolean = false;

  constructor(metadata: PluginMetadata) {
    this.metadata = metadata;
    this.context = {
      config: {},
      data: new Map()
    };
  }

  abstract initialize(): Promise<void> | void;
  abstract cleanup(): Promise<void> | void;

  async enable(): Promise<void> {
    if (!this._enabled) {
      await this.initialize();
      this._enabled = true;
    }
  }

  async disable(): Promise<void> {
    if (this._enabled) {
      await this.cleanup();
      this._enabled = false;
    }
  }

  isEnabled(): boolean {
    return this._enabled;
  }

  configure(config: any): void {
    this.context.config = { ...this.context.config, ...config };
  }

  getConfig<T = any>(): T {
    return this.context.config;
  }

  setData(key: string, value: any): void {
    this.context.data.set(key, value);
  }

  getData<T = any>(key: string): T | undefined {
    return this.context.data.get(key);
  }

  getName(): string {
    return this.metadata.name;
  }

  getVersion(): string {
    return this.metadata.version;
  }

  getDependencies(): string[] {
    return this.metadata.dependencies || [];
  }
}
