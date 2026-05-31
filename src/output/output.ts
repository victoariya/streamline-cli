export enum OutputLevel {
  SILENT = 0,
  ERROR = 1,
  WARN = 2,
  INFO = 3,
  DEBUG = 4,
  TRACE = 5
}

export interface OutputOptions {
  level?: OutputLevel;
  timestamp?: boolean;
  colors?: boolean;
}

export class Output {
  private level: OutputLevel;
  private timestamp: boolean;
  private colors: boolean;

  constructor(options: OutputOptions = {}) {
    this.level = options.level || OutputLevel.INFO;
    this.timestamp = options.timestamp !== false;
    this.colors = options.colors !== false;
  }

  setLevel(level: OutputLevel): void {
    this.level = level;
  }

  getLevel(): OutputLevel {
    return this.level;
  }

  error(message: string, ...args: any[]): void {
    if (this.level >= OutputLevel.ERROR) {
      this.write('ERROR', message, args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.level >= OutputLevel.WARN) {
      this.write('WARN', message, args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.level >= OutputLevel.INFO) {
      this.write('INFO', message, args);
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.level >= OutputLevel.DEBUG) {
      this.write('DEBUG', message, args);
    }
  }

  trace(message: string, ...args: any[]): void {
    if (this.level >= OutputLevel.TRACE) {
      this.write('TRACE', message, args);
    }
  }

  private write(level: string, message: string, args: any[]): void {
    const prefix = this.timestamp ? `[${new Date().toISOString()}] ` : '';
    const formatted = args.length > 0 ? `${message} ${JSON.stringify(args)}` : message;
    console.log(`${prefix}[${level}] ${formatted}`);
  }

  enableColors(): void {
    this.colors = true;
  }

  disableColors(): void {
    this.colors = false;
  }

  enableTimestamp(): void {
    this.timestamp = true;
  }

  disableTimestamp(): void {
    this.timestamp = false;
  }
}