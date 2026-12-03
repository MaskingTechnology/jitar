
import { Request, Response, Runner, StatusCodes } from '@jitar/execution';

import RunnerMiddleware from '../../src/RunnerMiddleware';

import { VALUES } from './values.fixture';

class TestRunner implements Runner
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async run(request: Request): Promise<Response>
    {
        return new Response(StatusCodes.OK, VALUES.RUNNER_RESULT);
    }
}

export const RUNNER_MIDDLEWARES =
{
    GENERAL: new RunnerMiddleware(new TestRunner())
};

export const NEXT_HANDLERS =
{
    GENERAL: async () => new Response(StatusCodes.OK, VALUES.NEXT_RESULT)
};
