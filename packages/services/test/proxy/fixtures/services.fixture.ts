
import { ServerError } from '@jitar/errors';
import { type Request, Response, StatusCodes } from '@jitar/execution';
import { type File, FileNotFound } from '@jitar/sourcing';

import type ProviderService from '../../../src/ProviderService';
import type RunnerService from '../../../src/RunnerService';
import States from '../../../src/common/definitions/States';
import type { State } from '../../../src/common/definitions/States';

import { VALUES } from '../../fixtures';

import { FILES } from './files.fixture';

type Options =
{
    healthy?: boolean;
    failStart?: boolean;
    failStop?: boolean;
};

abstract class TestService
{
    readonly #name: string;
    readonly #healthy: boolean;
    readonly #failStart: boolean;
    readonly #failStop: boolean;

    #state: State = States.STOPPED;

    constructor(name: string, options: Options)
    {
        this.#name = name;
        this.#healthy = options.healthy ?? true;
        this.#failStart = options.failStart ?? false;
        this.#failStop = options.failStop ?? false;
    }

    get url() { return VALUES.URL; }

    get state() { return this.#state; }

    async start(): Promise<void>
    {
        if (this.#failStart)
        {
            throw new ServerError();
        }

        this.#state = States.AVAILABLE;
    }

    async stop(): Promise<void>
    {
        if (this.#failStop)
        {
            throw new ServerError();
        }

        this.#state = States.STOPPED;
    }

    async isHealthy(): Promise<boolean>
    {
        return this.#healthy;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map([[this.#name, this.#healthy]]);
    }

    async updateState(): Promise<State>
    {
        return this.#state;
    }
}

export class TestProvider extends TestService implements ProviderService
{
    constructor(options: Options = {})
    {
        super('provider', options);
    }

    async provide(filename: string): Promise<File>
    {
        if (filename !== FILES.TEXT.path)
        {
            throw new FileNotFound(filename);
        }

        return FILES.TEXT;
    }
}

export class TestRunner extends TestService implements RunnerService
{
    constructor(options: Options = {})
    {
        super('runner', options);
    }

    get trustKey() { return VALUES.TRUST_KEY; }

    getProcedureNames(): string[]
    {
        return ['first'];
    }

    hasProcedure(name: string): boolean
    {
        return name === 'first';
    }

    // Responds with the name of the requested procedure
    async run(request: Request): Promise<Response>
    {
        return new Response(StatusCodes.OK, request.fqn);
    }
}

export const PROVIDERS =
{
    GENERAL: new TestProvider(),
    STARTING: new TestProvider(),
    STOPPING: new TestProvider(),
    UNHEALTHY: new TestProvider({ healthy: false }),
    ROLLING_BACK: new TestProvider(),
    STOPPING_BESIDE_FAILURE: new TestProvider()
};

export const RUNNERS =
{
    GENERAL: new TestRunner(),
    STARTING: new TestRunner(),
    STOPPING: new TestRunner(),
    UNHEALTHY: new TestRunner({ healthy: false }),
    FAILING_START: new TestRunner({ failStart: true }),
    FAILING_STOP: new TestRunner({ failStop: true })
};
