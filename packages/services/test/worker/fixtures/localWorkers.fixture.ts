
import { ExecutionManager } from '@jitar/execution';
import { SerializerBuilder } from '@jitar/serialization';

import type Remote from '../../../src/common/Remote';
import RemoteGateway from '../../../src/gateway/RemoteGateway';
import LocalWorker from '../../../src/worker/LocalWorker';

import { sourcingManager, TestHealthManager, type TestScheduleManager, VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';
import { SCHEDULE_MANAGERS } from './scheduleManagers.fixture';
import { SEGMENTS } from './segments.fixture';

type Options =
{
    trustKey?: string;
    remote?: Remote;
    registerAtGateway?: boolean;
    healthy?: boolean;
    failHealthStart?: boolean;
    scheduleManager?: TestScheduleManager;
};

const url = VALUES.URL;
const trustKey = VALUES.TRUST_KEY;
const serializer = SerializerBuilder.build();

// Every worker gets its own execution manager, because stopping a worker clears its segments
function createWorker(options: Options = {}): LocalWorker
{
    const executionManager = new ExecutionManager(sourcingManager);
    executionManager.addSegment(SEGMENTS.FIRST);
    executionManager.addSegment(SEGMENTS.SECOND);

    const gateway = options.remote === undefined
        ? undefined
        : new RemoteGateway({ url: VALUES.GATEWAY_URL, remote: options.remote });

    const healthManager = new TestHealthManager({ healthy: options.healthy, failStart: options.failHealthStart });
    const scheduleManager = options.scheduleManager ?? SCHEDULE_MANAGERS.GENERAL;

    return new LocalWorker({
        url,
        trustKey: options.trustKey,
        gateway,
        registerAtGateway: options.registerAtGateway,
        executionManager,
        serializer,
        healthManager,
        scheduleManager
    });
}

const publicWorker = createWorker();
const protectedWorker = createWorker({ trustKey });
const unhealthyWorker = createWorker({ healthy: false });

const remoteWorker = createWorker({ trustKey, remote: REMOTES.GATEWAY });
const publicRemoteWorker = createWorker({ remote: REMOTES.PUBLIC_GATEWAY });

const registeringWorker = createWorker({ trustKey, remote: REMOTES.REGISTERING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.REGISTERING });
const notRegisteringWorker = createWorker({ trustKey, remote: REMOTES.NOT_REGISTERING_GATEWAY });

// It has a gateway, but never registered at it
const unregisteredWorker = createWorker({ trustKey, remote: REMOTES.UNREGISTERED_GATEWAY });
await unregisteredWorker.start();

// Its health manager fails to start, so its gateway doesn't start
const failingHealthWorker = createWorker({ trustKey, remote: REMOTES.FAILING_HEALTH_GATEWAY, failHealthStart: true });

const stoppingWorker = createWorker({ trustKey, remote: REMOTES.STOPPING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.STOPPING });
await stoppingWorker.start();

const reportingWorker = createWorker({ trustKey, remote: REMOTES.REPORTING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.REPORTING });
await reportingWorker.start();

// Their ids are unknown to the gateway, like after a gateway restart
const forgottenWorker = createWorker({ trustKey, remote: REMOTES.FORGETFUL_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.FORGOTTEN });
await forgottenWorker.start();
forgottenWorker.id = VALUES.UNKNOWN_WORKER_ID;

const failingWorker = createWorker({ trustKey, remote: REMOTES.FAILING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.FAILING });
await failingWorker.start();
failingWorker.id = VALUES.UNKNOWN_WORKER_ID;

// Its gateway fails to register it
const notAddedWorker = createWorker({ trustKey, remote: REMOTES.NOT_ADDING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.NOT_ADDED });

// Their gateways fail when stopping, the first one is already gone
const goneGatewayWorker = createWorker({ trustKey, remote: REMOTES.GONE_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.GONE });
await goneGatewayWorker.start();

const notDisconnectingWorker = createWorker({ trustKey, remote: REMOTES.NOT_DISCONNECTING_GATEWAY, registerAtGateway: true, scheduleManager: SCHEDULE_MANAGERS.NOT_DISCONNECTING });
await notDisconnectingWorker.start();

export const LOCAL_WORKERS =
{
    PUBLIC: publicWorker,
    PROTECTED: protectedWorker,
    UNHEALTHY: unhealthyWorker,
    REMOTE: remoteWorker,
    PUBLIC_REMOTE: publicRemoteWorker,
    REGISTERING: registeringWorker,
    NOT_REGISTERING: notRegisteringWorker,
    UNREGISTERED: unregisteredWorker,
    FAILING_HEALTH: failingHealthWorker,
    STOPPING: stoppingWorker,
    REPORTING: reportingWorker,
    FORGOTTEN: forgottenWorker,
    FAILING: failingWorker,
    GONE_GATEWAY: goneGatewayWorker,
    NOT_DISCONNECTING: notDisconnectingWorker,
    NOT_ADDED: notAddedWorker
};
