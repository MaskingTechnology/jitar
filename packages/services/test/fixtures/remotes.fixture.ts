
import { NotFound, ServerError } from '@jitar/errors';
import { type Request, Response, StatusCodes } from '@jitar/execution';
import { type File, FileNotFound } from '@jitar/sourcing';

import type Remote from '../../src/common/Remote';
import type RemoteBuilder from '../../src/common/RemoteBuilder';
import type { State } from '../../src/common/definitions/States';

import { HEALTH_CHECKS } from './healthChecks.fixture';
import { VALUES } from './values.fixture';

type Options =
{
    healthy?: boolean;
    files?: File[];
    result?: unknown;
    unknownWorkerId?: string;
    failReport?: boolean;
    failAddWorker?: boolean;
    failRemoveWorker?: boolean;
    failConnect?: boolean;
    failDisconnect?: boolean;
};

type AddedWorker = { url: string, procedureNames: string[], trustKey?: string };
type ReportedWorker = { id: string, state: State, trustKey?: string };
type RemovedWorker = { id: string, trustKey?: string };

// Records the calls, so the tests can check what is sent to the remote
export class TestRemote implements Remote
{
    readonly #healthy: boolean;
    readonly #files: File[];
    readonly #result: unknown;
    readonly #unknownWorkerId?: string;
    readonly #failReport: boolean;
    readonly #failAddWorker: boolean;
    readonly #failRemoveWorker: boolean;
    readonly #failConnect: boolean;
    readonly #failDisconnect: boolean;

    #connected = false;

    #addedWorker?: AddedWorker;
    #reportedWorker?: ReportedWorker;
    #removedWorker?: RemovedWorker;
    #request?: Request;

    constructor(options: Options = {})
    {
        this.#healthy = options.healthy ?? true;
        this.#files = options.files ?? [];
        this.#result = options.result ?? VALUES.REMOTE_RESULT;
        this.#unknownWorkerId = options.unknownWorkerId;
        this.#failReport = options.failReport ?? false;
        this.#failAddWorker = options.failAddWorker ?? false;
        this.#failRemoveWorker = options.failRemoveWorker ?? false;
        this.#failConnect = options.failConnect ?? false;
        this.#failDisconnect = options.failDisconnect ?? false;
    }

    get connected() { return this.#connected; }

    get addedWorker() { return this.#addedWorker; }

    get reportedWorker() { return this.#reportedWorker; }

    get removedWorker() { return this.#removedWorker; }

    get request() { return this.#request; }

    async connect(): Promise<void>
    {
        if (this.#failConnect)
        {
            throw new ServerError();
        }

        this.#connected = true;
    }

    async disconnect(): Promise<void>
    {
        if (this.#failDisconnect)
        {
            throw new ServerError();
        }

        this.#connected = false;
    }

    async provide(filename: string): Promise<File>
    {
        const file = this.#files.find(file => file.path === filename);

        if (file === undefined)
        {
            throw new FileNotFound(filename);
        }

        return file;
    }

    async isHealthy(): Promise<boolean>
    {
        return this.#healthy;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map(this.#healthy ? HEALTH_CHECKS.HEALTHY : HEALTH_CHECKS.UNHEALTHY);
    }

    async addWorker(url: string, procedureNames: string[], trustKey?: string): Promise<string>
    {
        if (this.#failAddWorker)
        {
            throw new ServerError();
        }

        this.#addedWorker = { url, procedureNames, trustKey };

        return VALUES.WORKER_ID;
    }

    async reportWorker(id: string, state: State, trustKey?: string): Promise<void>
    {
        if (this.#failReport)
        {
            throw new ServerError();
        }

        // A remote gateway answers an unknown worker id with a 404, which arrives as NotFound
        if (id === this.#unknownWorkerId)
        {
            throw new NotFound(`Unknown worker id '${id}'`);
        }

        this.#reportedWorker = { id, state, trustKey };
    }

    async removeWorker(id: string, trustKey?: string): Promise<void>
    {
        if (this.#failRemoveWorker)
        {
            throw new ServerError();
        }

        this.#removedWorker = { id, trustKey };
    }

    async run(request: Request): Promise<Response>
    {
        this.#request = request;

        return new Response(StatusCodes.OK, this.#result);
    }
}

export class TestRemoteBuilder implements RemoteBuilder
{
    #lastRemote?: TestRemote;

    get lastRemote() { return this.#lastRemote; }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    build(url: string): TestRemote
    {
        this.#lastRemote = new TestRemote();

        return this.#lastRemote;
    }
}
