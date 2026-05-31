import { Middleware, MiddlewareContext } from './middleware';

export class MiddlewareChain {
  private middlewares: Middleware[] = [];

  use(middleware: Middleware): this {
    this.middlewares.push(middleware);
    return this;
  }

  async execute(initialContext: Partial<MiddlewareContext> = {}): Promise<void> {
    let index = 0;
    const data = new Map<string, any>();

    const next = async (): Promise<void> => {
      if (index >= this.middlewares.length) {
        return;
      }
      const middleware = this.middlewares[index++];
      const ctx: MiddlewareContext = { data, next, ...initialContext };
      await middleware.execute(ctx);
    };

    await next();
  }

  clear(): void {
    this.middlewares = [];
  }

  size(): number {
    return this.middlewares.length;
  }
}