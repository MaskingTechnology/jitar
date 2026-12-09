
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

export class MemoryServer extends Server
{
    #started = false;
    #lastRequest?: unknown;

    constructor()
    {
        super(configuration);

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
        this.#started = true;
    }

    async stop(): Promise<void>
    {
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

        return SERVER_RESPONSES.FILE;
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
