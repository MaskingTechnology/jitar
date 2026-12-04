
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { LogLevels } from '@jitar/logging';
import { DummyProvider, DummyRunner, LocalGateway, LocalRepository, LocalWorker, RemoteGateway, RemoteRepository } from '@jitar/services';

import NoServiceConfigured from '../../src/server/errors/NoServiceConfigured';
import Server from '../../src/server/Server';

import { SERVER_BUILDERS, SERVICE_CONFIGURATIONS, SOURCING_MANAGERS, VALUES, resetGlobals } from './fixtures';

const serverBuilder = SERVER_BUILDERS.GENERAL;
const logLevel = LogLevels.FATAL;
const sourcingManager = SOURCING_MANAGERS.MEMORY;

beforeEach(() =>
{
    sourcingManager.clear();
});

// Only one server can be built per process (see the runtime globals), and a built server keeps them, even after stopping
afterEach(() =>
{
    resetGlobals();
});

describe('server/ServerBuilder', () =>
{
    describe('.build(configuration, logLevel)', () =>
    {
        it('should build a gateway server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.GATEWAY, logLevel);

            expect(server).toBeInstanceOf(Server);
            expect(server.proxy.url).toBe(VALUES.URL);
            expect(server.proxy.provider).toBeInstanceOf(DummyProvider);
            expect(server.proxy.runner).toBeInstanceOf(LocalGateway);
            expect(server.getTrustKey()).toBe(VALUES.TRUST_KEY);
        });

        it('should build a worker server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.WORKER, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(DummyProvider);
            expect(server.proxy.runner).toBeInstanceOf(LocalWorker);
            expect(server.getTrustKey()).toBe(VALUES.TRUST_KEY);
        });

        it('should build a repository server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.REPOSITORY, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(LocalRepository);
            expect(server.proxy.runner).toBeInstanceOf(DummyRunner);
        });

        it('should build a proxy server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.PROXY, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(RemoteRepository);
            expect(server.proxy.runner).toBeInstanceOf(RemoteGateway);
        });

        it('should build a standalone server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.STANDALONE, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(LocalRepository);
            expect(server.proxy.runner).toBeInstanceOf(LocalWorker);
        });

        it('should throw when no known service is configured', async () =>
        {
            const promise = serverBuilder.build(SERVICE_CONFIGURATIONS.UNKNOWN, logLevel);

            await expect(promise).rejects.toEqual(new NoServiceConfigured());
        });

        it('should map the configured segment names to segment files', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.WORKER, logLevel);

            await server.start();
            await server.stop();

            expect(sourcingManager.imported).toEqual(['./general.segment.js']);
        });

        it('should load the resources with assured .js extensions', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.RESOURCES, logLevel);

            await server.start();
            await server.stop();

            const imported = sourcingManager.imported;
            expect(imported).toHaveLength(4);
            expect(imported).toContain('setUp.js');
            expect(imported).toContain('tearDown.js');
            expect(imported).toContain('middleware.js');
            expect(imported).toContain('health.js');
        });
    });
});
