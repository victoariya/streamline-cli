export interface CommandOptions {
  name: string;
  description?: string;
  aliases?: string[];
  arguments?: ArgumentDefinition[];
  options?: OptionDefinition[];
  examples?: string[];
  hidden?: boolean;
  deprecated?: boolean;
  category?: string;
}

export interface ArgumentDefinition {
  name: string;
  description?: string;
  required?: boolean;
  variadic?: boolean;
  defaultValue?: any;
  validator?: (value: any) => boolean | string;
}

export interface OptionDefinition {
  flags: string;
  description?: string;
  defaultValue?: any;
  required?: boolean;
  choices?: any[];
  validator?: (value: any) => boolean | string;
}

export interface CommandContext {
  args: any[];
  options: Record<string, any>;
  rawArgs: string[];
  command: Command;
  parent?: Command;
}

export type CommandHandler = (context: CommandContext) => void | Promise<void>;

export class Command {
  public readonly name: string;
  public readonly description: string;
  public readonly aliases: string[];
  public readonly arguments: ArgumentDefinition[];
  public readonly options: OptionDefinition[];
  public readonly examples: string[];
  public readonly hidden: boolean;
  public readonly deprecated: boolean;
  public readonly category: string;
  private handler?: CommandHandler;
  private subcommands: Map<string, Command>;
  private parent?: Command;
  private beforeHooks: Array<(ctx: CommandContext) => void | Promise<void>>;
  private afterHooks: Array<(ctx: CommandContext) => void | Promise<void>>;

  constructor(options: CommandOptions) {
    this.name = options.name;
    this.description = options.description || '';
    this.aliases = options.aliases || [];
    this.arguments = options.arguments || [];
    this.options = options.options || [];
    this.examples = options.examples || [];
    this.hidden = options.hidden || false;
    this.deprecated = options.deprecated || false;
    this.category = options.category || 'general';
    this.subcommands = new Map();
    this.beforeHooks = [];
    this.afterHooks = [];
  }

  action(handler: CommandHandler): this {
    this.handler = handler;
    return this;
  }

  addSubcommand(command: Command): this {
    command.parent = this;
    this.subcommands.set(command.name, command);
    for (const alias of command.aliases) {
      this.subcommands.set(alias, command);
    }
    return this;
  }

  getSubcommand(name: string): Command | undefined {
    return this.subcommands.get(name);
  }

  getAllSubcommands(): Command[] {
    const unique = new Set<Command>();
    for (const cmd of this.subcommands.values()) {
      unique.add(cmd);
    }
    return Array.from(unique);
  }

  before(hook: (ctx: CommandContext) => void | Promise<void>): this {
    this.beforeHooks.push(hook);
    return this;
  }

  after(hook: (ctx: CommandContext) => void | Promise<void>): this {
    this.afterHooks.push(hook);
    return this;
  }

  async execute(context: CommandContext): Promise<void> {
    for (const hook of this.beforeHooks) {
      await hook(context);
    }

    if (this.handler) {
      await this.handler(context);
    }

    for (const hook of this.afterHooks) {
      await hook(context);
    }
  }

  getParent(): Command | undefined {
    return this.parent;
  }

  getFullName(): string {
    const parts: string[] = [this.name];
    let current = this.parent;
    while (current) {
      parts.unshift(current.name);
      current = current.parent;
    }
    return parts.join(' ');
  }

  hasSubcommands(): boolean {
    return this.subcommands.size > 0;
  }

  isDeprecated(): boolean {
    return this.deprecated;
  }

  isHidden(): boolean {
    return this.hidden;
  }

  matchesName(name: string): boolean {
    return this.name === name || this.aliases.includes(name);
  }

  validateArguments(args: any[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const requiredArgs = this.arguments.filter(a => a.required);

    if (args.length < requiredArgs.length) {
      errors.push(`Missing required arguments. Expected at least ${requiredArgs.length}, got ${args.length}`);
    }

    for (let i = 0; i < args.length; i++) {
      const argDef = this.arguments[i];
      if (argDef && argDef.validator) {
        const result = argDef.validator(args[i]);
        if (result !== true) {
          errors.push(typeof result === 'string' ? result : `Invalid value for argument ${argDef.name}`);
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  validateOptions(options: Record<string, any>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const optDef of this.options) {
      const optName = this.extractOptionName(optDef.flags);
      const value = options[optName];

      if (optDef.required && value === undefined) {
        errors.push(`Missing required option: ${optName}`);
      }

      if (value !== undefined) {
        if (optDef.choices && !optDef.choices.includes(value)) {
          errors.push(`Invalid value for option ${optName}. Must be one of: ${optDef.choices.join(', ')}`);
        }

        if (optDef.validator) {
          const result = optDef.validator(value);
          if (result !== true) {
            errors.push(typeof result === 'string' ? result : `Invalid value for option ${optName}`);
          }
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  private extractOptionName(flags: string): string {
    const match = flags.match(/--([a-zA-Z0-9-]+)/);
    return match ? match[1] : flags;
  }

  toJSON(): object {
    return {
      name: this.name,
      description: this.description,
      aliases: this.aliases,
      arguments: this.arguments,
      options: this.options,
      examples: this.examples,
      hidden: this.hidden,
      deprecated: this.deprecated,
      category: this.category,
      subcommands: Array.from(this.subcommands.values()).map(c => c.name)
    };
  }
}
