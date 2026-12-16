
import { getToken } from './domain/session.js';

class RequesterMiddleware
{
    async handle(request, next)
    {
        request.setHeader('X-Requester', getToken());

        return next();
    }
}

export default new RequesterMiddleware();
