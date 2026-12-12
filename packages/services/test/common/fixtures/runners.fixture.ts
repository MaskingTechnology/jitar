
import { type Request, Response, type Runner, StatusCodes } from '@jitar/execution';

import { ERRORS } from './errors.fixture';

// Responds with the name of the requested procedure
export class EchoRunner implements Runner
{
    async run(request: Request): Promise<Response>
    {
        return new Response(StatusCodes.OK, request.fqn);
    }
}

// Holds every request until it is released, so the tests can see how many run at the same time
export class HoldingRunner implements Runner
{
    readonly #pending: (() => void)[] = [];

    get activeCount() { return this.#pending.length; }

    run(request: Request): Promise<Response>
    {
        return new Promise(resolve =>
        {
            this.#pending.push(() => resolve(new Response(StatusCodes.OK, request.fqn)));
        });
    }

    releaseAll(): void
    {
        this.#pending.splice(0).forEach(release => release());
    }
}

export class FailingRunner implements Runner
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async run(request: Request): Promise<Response>
    {
        throw ERRORS.RUNNER;
    }
}

export const RUNNERS =
{
    ECHO: new EchoRunner(),
    HOLDING_NOT_STARTED: new HoldingRunner(),
    HOLDING_LIMITED: new HoldingRunner(),
    HOLDING_STOPPING: new HoldingRunner(),
    HOLDING_STOPPED: new HoldingRunner(),
    FAILING: new FailingRunner()
};
