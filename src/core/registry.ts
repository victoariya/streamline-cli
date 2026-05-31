import { Command } from './command';

export interface RegistryOptions {
  caseSensitive?: boolean;
  allowDuplicates?: boolean;
}

export class CommandRegistry {
  private commands: Map<string, Command>;
  private categories: Map<string, Set<Command>>;
  private options: RegistryOptions;

  constructor(options: RegistryOptions = {}) {
    this.commands = new Map();
    this.categories = new Map();
    this.options = {
      caseSensitive: options.caseSensitive !== false,
      allowDuplicates: options.allowDuplicates || false
    };
  }

  register(command: Command): this {
    const key = this.normalizeKey(command.name);

    if (!this.options.allowDuplicates && this.commands.has(key)) {
      throw new Error(`Command '${command.name}' is already registered`);
    }

    this.commands.set(key, command);

    for (const alias of command.aliases) {
      const aliasKey = this.normalizeKey(alias);
      if (!this.options.allowDuplicates && this.commands.has(aliasKey)) {
        throw new Error(`Alias '${alias}' is already registered`);
      }
      this.commands.set(aliasKey, command);
    }

    if (!this.categories.has(command.category)) {
      this.categories.set(command.category, new Set());
    }
    this.categories.get(command.category)!.add(command);

    return this;
  }

  unregister(name: string): boolean {
    const key = this.normalizeKey(name);
    const command = this.commands.get(key);

    if (!command) {
      return false;
    }

    this.commands.delete(key);

    for (const alias of command.aliases) {
      this.commands.delete(this.normalizeKey(alias));
    }

    const categorySet = this.categories.get(command.category);
    if (categorySet) {
      categorySet.delete(command);
      if (categorySet.size === 0) {
        this.categories.delete(command.category);
      }
    }

    return true;
  }

  get(name: string): Command | undefined {
    const key = this.normalizeKey(name);
    return this.commands.get(key);
  }

  has(name: string): boolean {
    const key = this.normalizeKey(name);
    return this.commands.has(key);
  }

  getAll(): Command[] {
    const unique = new Set<Command>();
    for (const command of this.commands.values()) {
      unique.add(command);
    }
    return Array.from(unique);
  }

  getByCategory(category: string): Command[] {
    const categorySet = this.categories.get(category);
    return categorySet ? Array.from(categorySet) : [];
  }

  getCategories(): string[] {
    return Array.from(this.categories.keys());
  }

  find(predicate: (command: Command) => boolean): Command | undefined {
    for (const command of this.getAll()) {
      if (predicate(command)) {
        return command;
      }
    }
    return undefined;
  }

  filter(predicate: (command: Command) => boolean): Command[] {
    return this.getAll().filter(predicate);
  }

  clear(): void {
    this.commands.clear();
    this.categories.clear();
  }

  size(): number {
    return new Set(this.commands.values()).size;
  }

  private normalizeKey(key: string): string {
    return this.options.caseSensitive ? key : key.toLowerCase();
  }

  toJSON(): object {
    return {
      commands: this.getAll().map(c => c.toJSON()),
      categories: Array.from(this.categories.keys())
    };
  }
}
