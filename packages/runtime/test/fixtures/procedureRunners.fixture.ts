
import { Request, Response, Runner, StatusCodes } from '@jitar/execution';

import ProcedureRunner from '../../src/ProcedureRunner';

import { VALUES } from './values.fixture';

class TestRunner implements Runner
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async run(request: Request): Promise<Response>
    {
        return new Response(StatusCodes.OK, VALUES.RUNNER_RESULT);
    }
}

export const PROCEDURE_RUNNERS =
{
    GENERAL: new ProcedureRunner(new TestRunner())
};

export const NEXT_HANDLERS =
{
    GENERAL: async () => new Response(StatusCodes.OK, VALUES.NEXT_RESULT)
};
