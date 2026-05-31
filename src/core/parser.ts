export interface ParsedCommand {
  command: string;
  subcommands: string[];
  args: string[];
  options: Record<string, any>;
  flags: Set<string>;
  raw: string[];
}

export interface ParserOptions {
  allowUnknownOptions?: boolean;
  stopAtFirstUnknown?: boolean;
  combineFlagValues?: boolean;
}

export class Parser {
  private options: ParserOptions;

  constructor(options: ParserOptions = {}) {
    this.options = {
      allowUnknownOptions: options.allowUnknownOptions !== false,
      stopAtFirstUnknown: options.stopAtFirstUnknown || false,
      combineFlagValues: options.combineFlagValues !== false
    };
  }

  parse(argv: string[]): ParsedCommand {
    const result: ParsedCommand = {
      command: '',
      subcommands: [],
      args: [],
      options: {},
      flags: new Set(),
      raw: [...argv]
    };

    let i = 0;
    let foundCommand = false;
    let stopParsing = false;

    while (i < argv.length) {
      const arg = argv[i];

      if (stopParsing) {
        result.args.push(arg);
        i++;
        continue;
      }

      if (arg === '--') {
        stopParsing = true;
        i++;
        continue;
      }

      if (arg.startsWith('--')) {
        const parsed = this.parseLongOption(arg, argv, i);
        if (parsed.name) {
          if (parsed.value !== undefined) {
            result.options[parsed.name] = parsed.value;
          } else {
            result.flags.add(parsed.name);
            result.options[parsed.name] = true;
          }
        }
        i += parsed.consumed;
        continue;
      }

      if (arg.startsWith('-') && arg.length > 1 && arg !== '-') {
        const parsed = this.parseShortOptions(arg, argv, i);
        for (const [name, value] of Object.entries(parsed.options)) {
          result.options[name] = value;
        }
        for (const flag of parsed.flags) {
          result.flags.add(flag);
          result.options[flag] = true;
        }
        i += parsed.consumed;
        continue;
      }

      if (!foundCommand) {
        result.command = arg;
        foundCommand = true;
      } else if (this.looksLikeSubcommand(arg)) {
        result.subcommands.push(arg);
      } else {
        result.args.push(arg);
      }

      i++;
    }

    return result;
  }

  private parseLongOption(arg: string, argv: string[], index: number): { name: string; value?: any; consumed: number } {
    const match = arg.match(/^--([^=]+)(?:=(.*))?$/);
    if (!match) {
      return { name: '', consumed: 1 };
    }

    const name = match[1];
    let value: any = match[2];
    let consumed = 1;

    if (value === undefined && index + 1 < argv.length) {
      const next = argv[index + 1];
      if (!next.startsWith('-')) {
        value = next;
        consumed = 2;
      }
    }

    if (value !== undefined) {
      value = this.coerceValue(value);
    }

    return { name, value, consumed };
  }

  private parseShortOptions(arg: string, argv: string[], index: number): { options: Record<string, any>; flags: string[]; consumed: number } {
    const options: Record<string, any> = {};
    const flags: string[] = [];
    let consumed = 1;

    const chars = arg.slice(1);

    if (this.options.combineFlagValues && chars.length > 1) {
      for (let i = 0; i < chars.length - 1; i++) {
        flags.push(chars[i]);
      }

      const lastChar = chars[chars.length - 1];
      if (index + 1 < argv.length && !argv[index + 1].startsWith('-')) {
        options[lastChar] = this.coerceValue(argv[index + 1]);
        consumed = 2;
      } else {
        flags.push(lastChar);
      }
    } else {
      for (const char of chars) {
        flags.push(char);
      }
    }

    return { options, flags, consumed };
  }

  private looksLikeSubcommand(arg: string): boolean {
    return /^[a-zA-Z][a-zA-Z0-9-]*$/.test(arg);
  }

  private coerceValue(value: string): any {
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (value === 'null') return null;
    if (value === 'undefined') return undefined;

    const num = Number(value);
    if (!isNaN(num) && value.trim() !== '') {
      return num;
    }

    return value;
  }

  parseCommand(input: string): ParsedCommand {
    const argv = this.tokenize(input);
    return this.parse(argv);
  }

  private tokenize(input: string): string[] {
    const tokens: string[] = [];
    let current = '';
    let inQuote = false;
    let quoteChar = '';
    let escaped = false;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];

      if (escaped) {
        current += char;
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if ((char === '"' || char === "'") && !inQuote) {
        inQuote = true;
        quoteChar = char;
        continue;
      }

      if (char === quoteChar && inQuote) {
        inQuote = false;
        quoteChar = '';
        continue;
      }

      if (char === ' ' && !inQuote) {
        if (current) {
          tokens.push(current);
          current = '';
        }
        continue;
      }

      current += char;
    }

    if (current) {
      tokens.push(current);
    }

    return tokens;
  }
}
