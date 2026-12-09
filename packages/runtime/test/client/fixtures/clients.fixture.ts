
import { ExecutionManager } from '@jitar/execution';
import { HealthManager } from '@jitar/health';
import { Logger, LogLevels } from '@jitar/logging';
import { MiddlewareManager } from '@jitar/middleware';
import { ScheduleManager } from '@jitar/scheduling';
import { SerializerBuilder } from '@jitar/serialization';
import { LocalWorker, RemoteGateway } from '@jitar/services';

import Client from '../../../src/client/Client';
import ExecutionClassResolver from '../../../src/ExecutionClassResolver';

import { SEGMENTS, SOURCING_MANAGERS, TestMiddleware, TestRemote, VALUES } from '../../fixtures';

const sourcingManager = SOURCING_MANAGERS.MEMORY;

type Failures =
{
    connect?: boolean;
    disconnect?: boolean;
};

const logger = new Logger(LogLevels.FATAL);

function createClient(failures: Failures = {}, middlewareManager = new MiddlewareManager(sourcingManager), scheduleManager = new ScheduleManager(logger)): Client
{
    const url = VALUES.REMOTE_URL;
    const remote = new TestRemote(failures);
    const gateway = new RemoteGateway({ url, remote });
    const healthManager = new HealthManager(sourcingManager);
    const executionManager = new ExecutionManager(sourcingManager);
    const serializer = SerializerBuilder.build(new ExecutionClassResolver(executionManager));

    executionManager.addSegment(SEGMENTS.GENERAL);
    middlewareManager.addMiddleware(new TestMiddleware());

    const worker = new LocalWorker({ url, gateway, healthManager, executionManager, serializer, scheduleManager });

    return new Client({ worker, middlewareManager, scheduleManager });
}

// Exposed, so the tests can check that a failed start stops the middleware manager again
export const CLIENT_MIDDLEWARE_MANAGERS =
{
    START_FAILING: new MiddlewareManager(sourcingManager)
};

// Exposed, so the tests can check that the client starts and stops its schedule manager
export const CLIENT_SCHEDULE_MANAGERS =
{
    STARTED: new ScheduleManager(logger),
    STOPPED: new ScheduleManager(logger),
    START_FAILING: new ScheduleManager(logger)
};

// Every client registers the runtime globals on construction and never releases them, and only one can be registered,
// so the clients are built by the tests that need them (one at a time, resetting the globals in between).
export const CLIENTS =
{
    GENERAL: () => createClient(),
    STARTED: () => createClient(undefined, undefined, CLIENT_SCHEDULE_MANAGERS.STARTED),
    STOPPED: () => createClient(undefined, undefined, CLIENT_SCHEDULE_MANAGERS.STOPPED),
    START_FAILING: () => createClient({ connect: true }, CLIENT_MIDDLEWARE_MANAGERS.START_FAILING, CLIENT_SCHEDULE_MANAGERS.START_FAILING),
    STOP_FAILING: () => createClient({ disconnect: true }),
    DOUBLE_START: () => createClient(),
    DOUBLE_STOP: () => createClient(),
    RESTART: () => createClient()
};
