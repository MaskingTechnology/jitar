
import type { Middleware, Request, Response, NextHandler } from 'jitar';

class ArgumentMiddleware implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // This middleware sets the value of the name argument to "John Doe" for all requests.
        // The * prefix is used to indicate that the argument is optional and will only be passed
        // to functions that have a (top-level) parameter with the same name.

        request.setArgument('*name', 'John Doe');

        const response = await next();

        return response;
    }
}

const instance = new ArgumentMiddleware();

export default instance;
