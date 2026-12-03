
import { Request, Response, StatusCodes } from '@jitar/execution';

import Runtime from '../../src/Runtime';

import { ERRORS } from './errors.fixture';
import { VALUES } from './values.fixture';

type RunFunction = (fqn: string, versionNumber: string, args: Record<string, unknown>, sourceRequest?: Request) => Promise<unknown>;

// Records the last internal request and responds with a fixed result or error.
class TestRuntime extends Runtime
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

// Every runtime replaces the global '__run' function on construction,
// so it is captured directly after constructing each runtime.

const globals = globalThis as Record<string, unknown>;

const publicRuntime = new TestRuntime();
const publicRun = globals.__run as RunFunction;

const protectedRuntime = new TestRuntime(VALUES.TRUST_KEY);
const protectedRun = globals.__run as RunFunction;

export const RUNTIMES =
{
    PUBLIC: publicRuntime,
    PROTECTED: protectedRuntime
};

export const RUNS =
{
    PUBLIC: publicRun,
    PROTECTED: protectedRun
};
