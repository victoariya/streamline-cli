import { Plugin } from './plugin';

export interface PluginManagerOptions {
  autoEnable?: boolean;
  validateDependencies?: boolean;
}

export class PluginManager {
  private plugins: Map<string, Plugin>;
  private options: PluginManagerOptions;
  private loadOrder: string[];

  constructor(options: PluginManagerOptions = {}) {
    this.plugins = new Map();
    this.options = {
      autoEnable: options.autoEnable !== false,
      validateDependencies: options.validateDependencies !== false
    };
    this.loadOrder = [];
  }

  async register(plugin: Plugin): Promise<void> {
    const name = plugin.getName();

    if (this.plugins.has(name)) {
      throw new Error(`Plugin '${name}' is already registered`);
    }

    if (this.options.validateDependencies) {
      const missing = this.getMissingDependencies(plugin);
      if (missing.length > 0) {
        throw new Error(`Plugin '${name}' has missing dependencies: ${missing.join(', ')}`);
      }
    }

    this.plugins.set(name, plugin);
    this.loadOrder.push(name);

    if (this.options.autoEnable) {
      await plugin.enable();
    }
  }

  async unregister(name: string): Promise<boolean> {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      return false;
    }

    if (plugin.isEnabled()) {
      await plugin.disable();
    }

    this.plugins.delete(name);
    this.loadOrder = this.loadOrder.filter(n => n !== name);

    return true;
  }

  get(name: string): Plugin | undefined {
    return this.plugins.get(name);
  }

  has(name: string): boolean {
    return this.plugins.has(name);
  }

  getAll(): Plugin[] {
    return Array.from(this.plugins.values());
  }

  getEnabled(): Plugin[] {
    return this.getAll().filter(p => p.isEnabled());
  }

  getDisabled(): Plugin[] {
    return this.getAll().filter(p => !p.isEnabled());
  }

  async enableAll(): Promise<void> {
    for (const name of this.loadOrder) {
      const plugin = this.plugins.get(name);
      if (plugin && !plugin.isEnabled()) {
        await plugin.enable();
      }
    }
  }

  async disableAll(): Promise<void> {
    for (const name of [...this.loadOrder].reverse()) {
      const plugin = this.plugins.get(name);
      if (plugin && plugin.isEnabled()) {
        await plugin.disable();
      }
    }
  }

  async enable(name: string): Promise<void> {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      throw new Error(`Plugin '${name}' not found`);
    }
    await plugin.enable();
  }

  async disable(name: string): Promise<void> {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      throw new Error(`Plugin '${name}' not found`);
    }
    await plugin.disable();
  }

  private getMissingDependencies(plugin: Plugin): string[] {
    const missing: string[] = [];
    for (const dep of plugin.getDependencies()) {
      if (!this.plugins.has(dep)) {
        missing.push(dep);
      }
    }
    return missing;
  }

  clear(): void {
    this.plugins.clear();
    this.loadOrder = [];
  }

  size(): number {
    return this.plugins.size;
  }
}
