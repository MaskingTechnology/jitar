
import { Forbidden, type Middleware, type NextHandler, type Request, type Response } from 'jitar';

import isTrusted from './isTrusted';
import type User from './User';

const ADMIN_PROCEDURES = ['articles/deleteArticle'];

// Authorization answers the question: what is the user allowed to do?

class AuthorizationMiddleware implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // Calls between workers are already authorized.
        if (isTrusted(request))
        {
            return next();
        }

        // The user is set by the authentication middleware.
        const user = request.getArgument('*user') as User | undefined;

        if (ADMIN_PROCEDURES.includes(request.fqn) && user?.role !== 'admin')
        {
            throw new Forbidden('Only an admin is allowed to do this');
        }

        return next();
    }
}

const instance = new AuthorizationMiddleware();

export default instance;
