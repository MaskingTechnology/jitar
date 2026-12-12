
import type { Request, Response } from '@jitar/execution';
import type { Middleware, NextHandler } from '@jitar/middleware';

import { VALUES } from './values.fixture';

// Marks every response that passes through it, so tests can tell whether middleware was executed.
export class TestMiddleware implements Middleware
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const response = await next();

        response.setHeader(VALUES.MIDDLEWARE_HEADER, 'true');

        return response;
    }
}
