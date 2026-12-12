
import { NotImplemented } from '@jitar/errors';
import type { Request, Response } from '@jitar/execution';
import type { Remote, RemoteBuilder, State } from '@jitar/services';
import type { File } from '@jitar/sourcing';

import { ERRORS } from './errors.fixture';
import { VALUES } from './values.fixture';

type Failures =
{
    connect?: boolean;
    disconnect?: boolean;
};

export class TestRemote implements Remote
{
    readonly #failures: Failures;

    constructor(failures: Failures = {})
    {
        this.#failures = failures;
    }

    async connect(): Promise<void>
    {
        if (this.#failures.connect) throw ERRORS.CONNECT;
    }

    async disconnect(): Promise<void>
    {
        if (this.#failures.disconnect) throw ERRORS.DISCONNECT;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    provide(filename: string): Promise<File>
    {
        throw new NotImplemented();
    }

    async isHealthy(): Promise<boolean>
    {
        return true;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async addWorker(workerUrl: string, procedureNames: string[], trustKey?: string): Promise<string>
    {
        // Accepts every worker, so a worker can register at a remote gateway
        return VALUES.WORKER_ID;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async reportWorker(id: string, state: State, trustKey?: string): Promise<void>
    {
        // Accepts every report
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async removeWorker(id: string, trustKey?: string): Promise<void>
    {
        // Accepts every removal, so a registered worker can stop
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    run(request: Request): Promise<Response>
    {
        throw new NotImplemented();
    }
}

export class TestRemoteBuilder implements RemoteBuilder
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    build(url: string): Remote
    {
        return new TestRemote();
    }
}

export const REMOTE_BUILDERS =
{
    GENERAL: new TestRemoteBuilder()
};
