
import type { Middleware, NextHandler, Request, Response } from 'jitar';

import { getToken } from './domain/session';

class RequesterMiddleware implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        request.setHeader('X-Requester', getToken());

        return next();
    }
}

export default new RequesterMiddleware();
