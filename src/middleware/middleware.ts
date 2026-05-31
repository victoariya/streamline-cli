export interface MiddlewareContext {
  data: Map<string, any>;
  next: () => Promise<void>;
}

export type MiddlewareFunction = (ctx: MiddlewareContext) => Promise<void> | void;

export class Middleware {
  private fn: MiddlewareFunction;
  private name: string;
  private enabled: boolean = true;

  constructor(name: string, fn: MiddlewareFunction) {
    this.name = name;
    this.fn = fn;
  }

  async execute(ctx: MiddlewareContext): Promise<void> {
    if (this.enabled) {
      await this.fn(ctx);
    } else {
      await ctx.next();
    }
  }

  enable(): void {
    this.enabled = true;
  }

  disable(): void {
    this.enabled = false;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getName(): string {
    return this.name;
  }
}