
import { afterEach, describe, expect, it } from 'vitest';

import { Request, RunModes, Version } from '@jitar/execution';

import Client from '../../src/client/Client';

import { CLIENT_BUILDERS, CLIENT_CONFIGURATIONS, VALUES, resetGlobals } from './fixtures';

const clientBuilder = CLIENT_BUILDERS.GENERAL;

// Only one client can be built per process (see the runtime globals), and a built client keeps them, even after stopping
afterEach(() =>
{
    resetGlobals();
});

describe('client/ClientBuilder', () =>
{
    describe('.build(configuration)', () =>
    {
        it('should build a client for the remote url', () =>
        {
            const client = clientBuilder.build(CLIENT_CONFIGURATIONS.MINIMAL);

            expect(client).toBeInstanceOf(Client);
            expect(client.worker.url).toBe(VALUES.REMOTE_URL);
            expect(client.worker.getProcedureNames()).toHaveLength(0);
        });

        it('should build a client with the configured segments', () =>
        {
            const client = clientBuilder.build(CLIENT_CONFIGURATIONS.COMPLETE);

            const procedureNames = client.worker.getProcedureNames();

            expect(procedureNames).toContain('greet');
            expect(procedureNames).toContain('protected');
        });

        it('should build a client with the configured middleware', async () =>
        {
            const client = clientBuilder.build(CLIENT_CONFIGURATIONS.COMPLETE);
            const args = new Map().set('name', 'Jitar');
            const request = new Request('greet', Version.DEFAULT, args, new Map(), RunModes.NORMAL);
            await client.start();

            const response = await client.run(request);

            await client.stop();
            expect(response.result).toBe('Hello Jitar');
            expect(response.getHeader(VALUES.MIDDLEWARE_HEADER)).toBe('true');
        });

        // The jitar segment and serializer are internal to the worker and cannot be observed from the client.
    });
});
