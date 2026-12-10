
import { ExecutionManager } from '@jitar/execution';
import { HealthManager } from '@jitar/health';
import { Logger, LogLevels } from '@jitar/logging';
import { MiddlewareManager, type Middleware } from '@jitar/middleware';
import { ScheduleManager } from '@jitar/scheduling';
import { SerializerBuilder } from '@jitar/serialization';
import { DummyProvider, DummyRunner, LocalGateway, LocalProxy, LocalWorker, RemoteWorkerBuilder, WorkerManager, type ProviderService, type RunnerService } from '@jitar/services';

import ExecutionClassResolver from '../../../src/ExecutionClassResolver';
import ResourceManager from '../../../src/server/ResourceManager';
import Server from '../../../src/server/Server';

import { REMOTE_BUILDERS, SEGMENTS, SOURCING_MANAGERS, TestMiddleware, VALUES, WRITERS } from '../../fixtures';

import { MIDDLEWARES } from './middlewares.fixture';
import { PROVIDERS } from './providers.fixture';
import { RESOURCE_MANAGERS } from './resourceManagers.fixture';

const sourcingManager = SOURCING_MANAGERS.MEMORY;
const remoteBuilder = REMOTE_BUILDERS.GENERAL;
const url = VALUES.URL;
const logger = new Logger(LogLevels.FATAL);
const memoryLogger = new Logger(LogLevels.DEBUG, WRITERS.MEMORY);
// The runners share a manager that is never started, so their tasks never run
const scheduleManager = new ScheduleManager(logger);

// Exposed, so the tests can check that the server starts and stops its schedule manager
export const SERVER_SCHEDULE_MANAGERS =
{
    STARTED: new ScheduleManager(logger),
    STOPPED: new ScheduleManager(logger),
    START_FAILING: new ScheduleManager(logger)
};

function createServer(provider: ProviderService, runner: RunnerService, resourceManager = new ResourceManager(sourcingManager), middlewares: Middleware[] = [], serverLogger = logger, serverScheduleManager = new ScheduleManager(logger)): Server
{
    const proxy = new LocalProxy({ url, provider, runner });
    const middlewareManager = new MiddlewareManager(sourcingManager);
    const remoteWorkerBuilder = new RemoteWorkerBuilder(remoteBuilder);

    middlewareManager.addMiddleware(new TestMiddleware());
    middlewares.forEach(middleware => middlewareManager.addMiddleware(middleware));

    return new Server({ proxy, remoteWorkerBuilder, resourceManager, middlewareManager, scheduleManager: serverScheduleManager, logger: serverLogger });
}

function createLocalWorker(): LocalWorker
{
    const trustKey = VALUES.TRUST_KEY;
    const executionManager = new ExecutionManager(sourcingManager);
    const serializer = SerializerBuilder.build(new ExecutionClassResolver(executionManager));
    const healthManager = new HealthManager(sourcingManager);

    executionManager.addSegment(SEGMENTS.GENERAL);

    return new LocalWorker({ url, trustKey, executionManager, serializer, healthManager, scheduleManager });
}

function createLocalGateway(trustKey?: string): LocalGateway
{
    const healthManager = new HealthManager(sourcingManager);
    const workerManager = new WorkerManager(scheduleManager);

    return new LocalGateway({ url, trustKey, healthManager, workerManager });
}

// Every server registers the runtime globals on construction and never releases them, and only one can be registered,
// so the servers are built by the tests that need them (one at a time, resetting the globals in between).
export const SERVERS =
{
    WORKER: () => createServer(PROVIDERS.GENERAL, createLocalWorker(), undefined, [MIDDLEWARES.MEMORY]),
    GATEWAY: () => createServer(new DummyProvider(), createLocalGateway()),
    PROTECTED_GATEWAY: () => createServer(new DummyProvider(), createLocalGateway(VALUES.TRUST_KEY)),
    HEALTH_FAILING: () => createServer(PROVIDERS.HEALTH_FAILING, new DummyRunner()),
    RESOURCES_FAILING: () => createServer(new DummyProvider(), new DummyRunner(), RESOURCE_MANAGERS.FAILING),
    TEAR_DOWN_FAILING: () => createServer(new DummyProvider(), new DummyRunner(), RESOURCE_MANAGERS.TEAR_DOWN_FAILING),
    DOUBLE_START: () => createServer(new DummyProvider(), new DummyRunner(), RESOURCE_MANAGERS.DOUBLE_START),
    DOUBLE_STOP: () => createServer(new DummyProvider(), new DummyRunner(), RESOURCE_MANAGERS.DOUBLE_STOP),
    RESTART: () => createServer(new DummyProvider(), new DummyRunner()),
    NOT_STARTED: () => createServer(PROVIDERS.GENERAL, createLocalWorker()),
    STOPPED: () => createServer(PROVIDERS.GENERAL, createLocalWorker()),
    SCHEDULE_STARTING: () => createServer(new DummyProvider(), new DummyRunner(), undefined, undefined, undefined, SERVER_SCHEDULE_MANAGERS.STARTED),
    SCHEDULE_STOPPING: () => createServer(new DummyProvider(), new DummyRunner(), undefined, undefined, undefined, SERVER_SCHEDULE_MANAGERS.STOPPED),
    PROXY_START_FAILING: () => createServer(PROVIDERS.START_FAILING, new DummyRunner(), RESOURCE_MANAGERS.START_ROLLBACK, undefined, undefined, SERVER_SCHEDULE_MANAGERS.START_FAILING),
    SET_UP_FAILING: () => createServer(new DummyProvider(), new DummyRunner(), RESOURCE_MANAGERS.SET_UP_FAILING),
    LOGGING_WORKER: () => createServer(PROVIDERS.GENERAL, createLocalWorker(), undefined, [], memoryLogger),
    ROLLBACK_FAILING: () => createServer(PROVIDERS.START_FAILING, new DummyRunner(), RESOURCE_MANAGERS.TEAR_DOWN_FAILING, [], memoryLogger)
};
