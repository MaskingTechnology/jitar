
import { Server, type ServerResponse } from '@jitar/runtime';

import { SERVER_RESPONSES } from './serverResponses.fixture';
import { VALUES } from './values.fixture';

type ServerConfiguration = ConstructorParameters<typeof Server>[0];
type RunRequest = Parameters<Server['run']>[0];
type ProvideRequest = Parameters<Server['provide']>[0];
type AddWorkerRequest = Parameters<Server['addWorker']>[0];
type ReportWorkerRequest = Parameters<Server['reportWorker']>[0];
type RemoveWorkerRequest = Parameters<Server['removeWorker']>[0];

// The http server only calls the overridden methods, so the dependencies of the real server are never used
const configuration = {} as ServerConfiguration;

type Failures =
{
    readonly start?: boolean;
    readonly stop?: boolean;
};

export class MemoryServer extends Server
{
    #started = false;
    #lastRequest?: unknown;

    readonly #failures: Failures;
    readonly #startDelay: number;

    constructor(failures: Failures = {}, startDelay = 0)
    {
        super(configuration);

        this.#failures = failures;
        this.#startDelay = startDelay;

        // Only one runtime can be registered per process. The http server never runs internal
        // requests, so the globals are released to allow building multiple servers.
        const globals = globalThis as Record<string, unknown>;

        delete globals.__run;
        delete globals.ProcedureNotAccessible;
    }

    get started() { return this.#started; }

    // Exposed, so the tests can check what the http server passed on
    get lastRequest() { return this.#lastRequest; }

    async start(): Promise<void>
    {
        await new Promise(resolve => setTimeout(resolve, this.#startDelay));

        if (this.#failures.start === true)
        {
            throw new Error(VALUES.MESSAGES.START_FAILED);
        }

        this.#started = true;
    }

    async stop(): Promise<void>
    {
        // Like the real server, a stop is ignored when the server has not (yet) started
        if (this.#started === false)
        {
            return;
        }

        if (this.#failures.stop === true)
        {
            throw new Error(VALUES.MESSAGES.STOP_FAILED);
        }

        this.#started = false;
    }

    async getHealth(): Promise<ServerResponse>
    {
        return SERVER_RESPONSES.HEALTH;
    }

    async isHealthy(): Promise<ServerResponse>
    {
        return SERVER_RESPONSES.HEALTHY;
    }

    async provide(provideRequest: ProvideRequest): Promise<ServerResponse>
    {
        this.#lastRequest = provideRequest;

        switch (provideRequest.filename)
        {
            case VALUES.FILENAMES.CACHED: return SERVER_RESPONSES.CACHED_FILE;
            case VALUES.FILENAMES.NON_EXISTING: return SERVER_RESPONSES.MISSING_FILE;
            default: return SERVER_RESPONSES.FILE;
        }
    }

    async run(runRequest: RunRequest): Promise<ServerResponse>
    {
        this.#lastRequest = runRequest;

        return SERVER_RESPONSES.RUN[runRequest.fqn] ?? SERVER_RESPONSES.SUCCESS;
    }

    async addWorker(addRequest: AddWorkerRequest): Promise<ServerResponse>
    {
        this.#lastRequest = addRequest;

        this.#failFor(addRequest.url === VALUES.FAILING_WORKER.URL);

        return SERVER_RESPONSES.WORKER_ADDED;
    }

    async reportWorker(reportRequest: ReportWorkerRequest): Promise<ServerResponse>
    {
        this.#lastRequest = reportRequest;

        this.#failFor(reportRequest.id === VALUES.FAILING_WORKER.ID);

        return SERVER_RESPONSES.SUCCESS;
    }

    async removeWorker(removeRequest: RemoveWorkerRequest): Promise<ServerResponse>
    {
        this.#lastRequest = removeRequest;

        this.#failFor(removeRequest.id === VALUES.FAILING_WORKER.ID);

        return SERVER_RESPONSES.SUCCESS;
    }

    #failFor(failing: boolean): void
    {
        if (failing)
        {
            throw new Error(VALUES.MESSAGES.SERVER_ERROR);
        }
    }
}
