
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { StatusCodes } from '@jitar/execution';
import { LogLevels } from '@jitar/logging';
import { DummyProvider, DummyRunner, LocalGateway, LocalRepository, LocalWorker, RemoteGateway, RemoteRepository, States } from '@jitar/services';

import MultipleServicesConfigured from '../../src/server/errors/MultipleServicesConfigured';
import NoServiceConfigured from '../../src/server/errors/NoServiceConfigured';
import Server from '../../src/server/Server';

import { ADD_WORKER_REQUESTS, ASSETS, SERVER_BUILDERS, SERVICE_CONFIGURATIONS, SOURCING_MANAGERS, VALUES, resetGlobals } from './fixtures';

const serverBuilder = SERVER_BUILDERS.GENERAL;
const url = VALUES.URL;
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
    describe('.build(configuration, url, sourcingManager, logLevel)', () =>
    {
        it('should build a gateway server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.GATEWAY, url, sourcingManager, logLevel);

            expect(server).toBeInstanceOf(Server);
            expect(server.proxy.url).toBe(VALUES.URL);
            expect(server.proxy.provider).toBeInstanceOf(DummyProvider);
            expect(server.proxy.runner).toBeInstanceOf(LocalGateway);
            expect(server.getTrustKey()).toBe(VALUES.TRUST_KEY);
        });

        it('should build a worker server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.WORKER, url, sourcingManager, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(DummyProvider);
            expect(server.proxy.runner).toBeInstanceOf(LocalWorker);
            expect(server.getTrustKey()).toBe(VALUES.TRUST_KEY);
        });

        it('should build a repository server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.REPOSITORY, url, sourcingManager, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(LocalRepository);
            expect(server.proxy.runner).toBeInstanceOf(DummyRunner);
        });

        it('should build a proxy server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.PROXY, url, sourcingManager, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(RemoteRepository);
            expect(server.proxy.runner).toBeInstanceOf(RemoteGateway);
        });

        it('should build a standalone server', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.STANDALONE, url, sourcingManager, logLevel);

            expect(server.proxy.provider).toBeInstanceOf(LocalRepository);
            expect(server.proxy.runner).toBeInstanceOf(LocalWorker);
        });

        it('should throw when no known service is configured', async () =>
        {
            const promise = serverBuilder.build(SERVICE_CONFIGURATIONS.UNKNOWN, url, sourcingManager, logLevel);

            await expect(promise).rejects.toEqual(new NoServiceConfigured());
        });

        it('should throw when more than one service is configured', async () =>
        {
            const promise = serverBuilder.build(SERVICE_CONFIGURATIONS.MULTIPLE, url, sourcingManager, logLevel);

            await expect(promise).rejects.toEqual(new MultipleServicesConfigured(['worker', 'repository']));
        });

        it('should map the configured segment names to segment files', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.WORKER, url, sourcingManager, logLevel);

            await server.start();
            await server.stop();

            expect(sourcingManager.imported).toEqual(['./general.segment.js']);
        });

        it('should load the resources with assured .js extensions', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.RESOURCES, url, sourcingManager, logLevel);

            await server.start();
            await server.stop();

            const imported = sourcingManager.imported;
            expect(imported).toHaveLength(4);
            expect(imported).toContain('setUp.js');
            expect(imported).toContain('tearDown.js');
            expect(imported).toContain('middleware.js');
            expect(imported).toContain('health.js');
        });

        it('should register a worker at its configured gateway', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.WORKER_WITH_GATEWAY, url, sourcingManager, logLevel);

            await server.start();

            const worker = server.proxy.runner as LocalWorker;
            await server.stop();
            expect(worker).toBeInstanceOf(LocalWorker);
            expect(worker.id).toBe(VALUES.WORKER_ID);
        });

        it('should fork the sourcing manager for the configured asset root', async () =>
        {
            await serverBuilder.build(SERVICE_CONFIGURATIONS.REPOSITORY_WITH_ASSET_ROOT, url, sourcingManager, logLevel);

            expect(sourcingManager.forked).toEqual([VALUES.ASSET_ROOT]);
        });

        it('should provide the assets matching the configured patterns', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.REPOSITORY_WITH_ASSETS, url, sourcingManager, logLevel);
            await server.start();

            const response = await server.provide({ filename: 'index.html' });

            await server.stop();
            expect(response).toEqual({ result: ASSETS.INDEX.content, contentType: ASSETS.INDEX.type, headers: {}, status: StatusCodes.OK });
        });

        it('should apply the configured remote worker thresholds', async () =>
        {
            const server = await serverBuilder.build(SERVICE_CONFIGURATIONS.GATEWAY_WITH_THRESHOLDS, url, sourcingManager, logLevel);
            await server.start();
            const addResponse = await server.addWorker(ADD_WORKER_REQUESTS.GENERAL);
            const { id } = addResponse.result as { id: string };
            const gateway = server.proxy.runner as LocalGateway;

            const state = await gateway.getWorker(id).updateState();

            await server.stop();
            expect(state).toBe(States.STOPPED);
        });
    });
});
