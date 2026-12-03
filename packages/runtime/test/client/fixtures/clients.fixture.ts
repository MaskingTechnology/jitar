
import { ExecutionManager } from '@jitar/execution';
import { HealthManager } from '@jitar/health';
import { Logger, LogLevels } from '@jitar/logging';
import { MiddlewareManager } from '@jitar/middleware';
import { ScheduleManager } from '@jitar/scheduling';
import { SerializerBuilder } from '@jitar/serialization';

import Client from '../../../src/client/Client';
import ExecutionClassResolver from '../../../src/ExecutionClassResolver';

import { SEGMENTS, SOURCING_MANAGERS, TestMiddleware, TestRemote, VALUES } from '../../fixtures';

const sourcingManager = SOURCING_MANAGERS.MEMORY;

type Failures =
{
    connect?: boolean;
    disconnect?: boolean;
};

function createClient(failures: Failures = {}): Client
{
    const remoteUrl = VALUES.REMOTE_URL;
    const remote = new TestRemote(failures);
    const healthManager = new HealthManager(sourcingManager);
    const middlewareManager = new MiddlewareManager(sourcingManager);
    const executionManager = new ExecutionManager(sourcingManager);
    const serializer = SerializerBuilder.build(new ExecutionClassResolver(executionManager));
    const scheduleManager = new ScheduleManager(new Logger(LogLevels.FATAL));

    executionManager.addSegment(SEGMENTS.GENERAL);
    middlewareManager.addMiddleware(new TestMiddleware());

    return new Client({ remoteUrl, remote, healthManager, middlewareManager, executionManager, serializer, scheduleManager });
}

export const CLIENTS =
{
    GENERAL: createClient(),
    START_FAILING: createClient({ connect: true }),
    STOP_FAILING: createClient({ disconnect: true })
};
