
import { Request, Response, StatusCodes } from '@jitar/execution';

import Runtime from '../../src/Runtime';

import { ERRORS } from './errors.fixture';
import { VALUES } from './values.fixture';

// Records the last internal request and responds with a fixed result or error.
export class TestRuntime extends Runtime
{
    readonly #trustKey?: string;

    #lastRequest?: Request;

    constructor(trustKey?: string)
    {
        super();

        this.#trustKey = trustKey;
    }

    get lastRequest() { return this.#lastRequest; }

    getTrustKey(): string | undefined
    {
        return this.#trustKey;
    }

    async runInternal(request: Request): Promise<Response>
    {
        this.#lastRequest = request;

        return request.fqn === VALUES.FAILING_FQN
            ? new Response(StatusCodes.SERVER_ERROR, ERRORS.RUN)
            : new Response(StatusCodes.OK, VALUES.RUNTIME_RESULT);
    }
}

// Every runtime registers the globals on construction and never releases them, and only one can be registered,
// so the runtimes are built by the tests that need them (one at a time, resetting the globals in between).
export const RUNTIMES =
{
    PUBLIC: () => new TestRuntime(),
    PROTECTED: () => new TestRuntime(VALUES.TRUST_KEY)
};
