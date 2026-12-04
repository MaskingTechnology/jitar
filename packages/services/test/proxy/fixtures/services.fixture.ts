
import { Request, Response, StatusCodes } from '@jitar/execution';
import { File, FileNotFound } from '@jitar/sourcing';

import type ProviderService from '../../../src/ProviderService';
import type RunnerService from '../../../src/RunnerService';
import States from '../../../src/common/definitions/States';
import type { State } from '../../../src/common/definitions/States';

import { VALUES } from '../../fixtures';

import { FILES } from './files.fixture';

abstract class TestService
{
    readonly #name: string;
    readonly #healthy: boolean;

    #state: State = States.STOPPED;

    constructor(name: string, healthy: boolean)
    {
        this.#name = name;
        this.#healthy = healthy;
    }

    get url() { return VALUES.URL; }

    get state() { return this.#state; }

    async start(): Promise<void>
    {
        this.#state = States.AVAILABLE;
    }

    async stop(): Promise<void>
    {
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
    constructor(healthy = true)
    {
        super('provider', healthy);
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
    constructor(healthy = true)
    {
        super('runner', healthy);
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
    UNHEALTHY: new TestProvider(false)
};

export const RUNNERS =
{
    GENERAL: new TestRunner(),
    STARTING: new TestRunner(),
    STOPPING: new TestRunner(),
    UNHEALTHY: new TestRunner(false)
};
