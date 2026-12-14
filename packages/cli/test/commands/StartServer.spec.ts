
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LogLevels } from '@jitar/logging';
import { LocalSourcingManager } from '@jitar/sourcing';

import MissingArgument from '../../src/errors/MissingArgument';

import { ARGUMENT_PROCESSORS, COMMANDS, CONFIGURATIONS, configurationManager, httpServerBuilder, logWriter, memoryConsole, serverBuilder, signalListeners, VALUES } from './fixtures';

const startServer = COMMANDS.START_SERVER;

const originalExitCode = process.exitCode;

beforeEach(() =>
{
    memoryConsole.clear();
    logWriter.clear();
    signalListeners.snapshot();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();

    // The command listens for shutdown signals, which must not handle the signals of the test process
    signalListeners.restore();

    // A failing stop sets the exit code, which must not fail the test process
    process.exitCode = originalExitCode;
});

describe('commands/StartServer', () =>
{
    // The builders are replaced with memory versions, so no server is built and no port is used.
    // A second shutdown signal exits the process, so it is not tested here.

    describe('.execute(args)', () =>
    {
        it('should read the configuration files given as options', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            expect(configurationManager.environmentFile).toBe(VALUES.ENVIRONMENT_FILE);
            expect(configurationManager.runtimeConfigFile).toBe(VALUES.CONFIG_FILE);
            expect(configurationManager.serviceConfigFile).toBe(VALUES.HTTP_SERVICE_FILE);
        });

        it('should build the server with the service url from the http host and port', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            expect(serverBuilder.configuration).toBe(CONFIGURATIONS.HTTP_SERVICE);
            expect(serverBuilder.url).toBe(VALUES.HTTP_SERVICE_URL);
            expect(serverBuilder.logLevel).toBe(LogLevels.DEBUG);
        });

        it('should build the server with the default service url when no http host and port are configured', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_DEFAULT_SERVICE);

            expect(serverBuilder.url).toBe(VALUES.DEFAULT_SERVICE_URL);
            expect(serverBuilder.logLevel).toBeUndefined();
        });

        it('should source the server from the runtime target', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            const sourcingManager = serverBuilder.sourcingManager;

            expect(sourcingManager).toBeInstanceOf(LocalSourcingManager);
            expect(sourcingManager?.fileManager.getAbsolutePath('./')).toBe(path.resolve(VALUES.TARGET_PATH));
        });

        it('should pass the http options without the host to the http server', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            expect(httpServerBuilder.server).toBe(serverBuilder.server);
            expect(httpServerBuilder.configuration).toEqual(CONFIGURATIONS.HTTP_SERVER);
        });

        it('should pass the default port to the http server when no http options are configured', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_DEFAULT_SERVICE);

            expect(httpServerBuilder.configuration).toEqual(CONFIGURATIONS.DEFAULT_SERVER);
        });

        it('should show the banner and start the http server', async () =>
        {
            await startServer.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            expect(memoryConsole.lastMessage).toContain('~ Distributed JavaScript Runtime ~');
            expect(httpServerBuilder.httpServer?.started).toBe(true);
            expect(httpServerBuilder.httpServer?.stopped).toBe(false);
        });

        it('should stop the http server on a shutdown signal', async () =>
        {
            await COMMANDS.STOPPABLE_START_SERVER.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            const [listener] = signalListeners.getAdded('SIGTERM');
            await listener('SIGTERM');

            expect(signalListeners.getAdded('SIGINT')).toHaveLength(1);
            expect(httpServerBuilder.httpServer?.stopped).toBe(true);
        });

        it('should log the error and set a failing exit code when stopping fails', async () =>
        {
            await COMMANDS.FAILING_STOP_START_SERVER.execute(ARGUMENT_PROCESSORS.START_HTTP_SERVICE);

            const [listener] = signalListeners.getAdded('SIGTERM');
            await listener('SIGTERM');

            expect(logWriter.lastMethod).toBe('error');
            expect(logWriter.lastMessage).toContain('[FATAL]');
            expect(logWriter.lastMessage).toContain(VALUES.STOP_FAILED);
            expect(process.exitCode).toBe(1);
        });

        it('should throw when the service argument is missing', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_WITHOUT_SERVICE);

            await expect(promise).rejects.toEqual(new MissingArgument('--service'));
        });

        it('should throw when the log level is invalid', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_INVALID_LOG_LEVEL);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });

        it('should read the service and log level given as the next argument', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_INVALID_LOG_LEVEL_SPACED);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });
    });
});
