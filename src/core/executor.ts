import { Command, CommandContext } from './command';
import { Parser, ParsedCommand } from './parser';
import { CommandRegistry } from './registry';

export interface ExecutorOptions {
  throwOnError?: boolean;
  validateBeforeExecute?: boolean;
}

export class Executor {
  private registry: CommandRegistry;
  private parser: Parser;
  private options: ExecutorOptions;

  constructor(registry: CommandRegistry, parser: Parser, options: ExecutorOptions = {}) {
    this.registry = registry;
    this.parser = parser;
    this.options = {
      throwOnError: options.throwOnError !== false,
      validateBeforeExecute: options.validateBeforeExecute !== false
    };
  }

  async execute(argv: string[]): Promise<void> {
    const parsed = this.parser.parse(argv);
    await this.executeCommand(parsed);
  }

  async executeString(input: string): Promise<void> {
    const parsed = this.parser.parseCommand(input);
    await this.executeCommand(parsed);
  }

  private async executeCommand(parsed: ParsedCommand): Promise<void> {
    let command = this.registry.get(parsed.command);

    if (!command) {
      throw new Error(`Unknown command: ${parsed.command}`);
    }

    for (const subcommand of parsed.subcommands) {
      const sub = command.getSubcommand(subcommand);
      if (!sub) {
        throw new Error(`Unknown subcommand: ${subcommand} for command ${command.name}`);
      }
      command = sub;
    }

    const context: CommandContext = {
      args: parsed.args,
      options: parsed.options,
      rawArgs: parsed.raw,
      command: command
    };

    if (this.options.validateBeforeExecute) {
      const argValidation = command.validateArguments(context.args);
      if (!argValidation.valid) {
        throw new Error(`Argument validation failed:\n${argValidation.errors.join('\n')}`);
      }

      const optValidation = command.validateOptions(context.options);
      if (!optValidation.valid) {
        throw new Error(`Option validation failed:\n${optValidation.errors.join('\n')}`);
      }
    }

    try {
      await command.execute(context);
    } catch (error) {
      if (this.options.throwOnError) {
        throw error;
      } else {
        console.error('Command execution failed:', error);
      }
    }
  }
}
