
import { NotImplemented } from '@jitar/errors';
import type { File } from '@jitar/sourcing';

import type ProviderService from '../ProviderService';
import States from '../common/definitions/States';
import type { State } from '../common/definitions/States';

export default class DummyProvider implements ProviderService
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

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    provide(filename: string): Promise<File>
    {
        throw new NotImplemented();
    }
}
