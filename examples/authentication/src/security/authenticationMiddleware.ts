
import { type Middleware, type NextHandler, type Request, type Response, Unauthorized } from 'jitar';

import isTrusted from './isTrusted';
import type User from './User';
import users from './users';

const TOKEN_PREFIX = 'Bearer ';

// All other procedures require a user, so a new procedure is protected by default.
const PUBLIC_PROCEDURES = ['articles/getArticles'];

// Authentication answers the question: who is the user?

class AuthenticationMiddleware implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // Calls between workers are already authenticated.
        if (isTrusted(request))
        {
            return next();
        }

        // A client can send these arguments too, so they must always be
        // removed. Otherwise anyone could pretend to be another user.
        request.removeArgument('user');
        request.removeArgument('*user');

        const user = this.#getUser(request);

        if (user !== undefined)
        {
            // The * prefix makes the argument optional, so it's only
            // passed to procedures that have a user parameter.
            request.setArgument('*user', user);
        }
        else if (PUBLIC_PROCEDURES.includes(request.fqn) === false)
        {
            throw new Unauthorized('Please provide a valid token');
        }

        return next();
    }

    #getUser(request: Request): User | undefined
    {
        const authorization = request.getHeader('Authorization');

        if (authorization === undefined || authorization.startsWith(TOKEN_PREFIX) === false)
        {
            return undefined;
        }

        const token = authorization.substring(TOKEN_PREFIX.length);

        return users.get(token);
    }
}

const instance = new AuthenticationMiddleware();

export default instance;
