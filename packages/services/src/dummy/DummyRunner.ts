
import { NotImplemented } from '@jitar/errors';
import type { Request, Response } from '@jitar/execution';

import type RunnerService from '../RunnerService';
import States from '../common/definitions/States';
import type { State } from '../common/definitions/States';

export default class DummyRunner implements RunnerService
{
    // Typed, because a getter that only throws is inferred as void
    get url(): string
    {
        throw new NotImplemented();
    }

    get state()
    {
        return States.AVAILABLE;
    }

    // Without procedures there is nothing to protect, so it has no trust key
    get trustKey() { return undefined; }

    start(): Promise<void>
    {
        return Promise.resolve();
    }

    stop(): Promise<void>
    {
        return Promise.resolve();
    }

    async isHealthy(): Promise<boolean>
    {
        return true;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map();
    }

    async updateState(): Promise<State>
    {
        return States.AVAILABLE;
    }

    getProcedureNames(): string[]
    {
        throw new NotImplemented();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    hasProcedure(name: string): boolean
    {
        throw new NotImplemented();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    run(request: Request): Promise<Response>
    {
        throw new NotImplemented();
    }
}
