
import type { Request, Response } from '@jitar/execution';
import type { Middleware, NextHandler } from '@jitar/middleware';

// Records the last request it receives, so tests can inspect the request the server created.
class MemoryMiddleware implements Middleware
{
    #lastRequest?: Request;

    get lastRequest() { return this.#lastRequest; }

    handle(request: Request, next: NextHandler): Promise<Response>
    {
        this.#lastRequest = request;

        return next();
    }

    clear(): void
    {
        this.#lastRequest = undefined;
    }
}

export const MIDDLEWARES =
{
    MEMORY: new MemoryMiddleware()
};
