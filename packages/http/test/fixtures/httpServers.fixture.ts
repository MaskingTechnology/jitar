
import HttpServer from '../../src/HttpServer';

import { MemoryServer } from './MemoryServer';
import { VALUES } from './values.fixture';

const defaultServer = new MemoryServer();
const unproxiedServer = new MemoryServer();
const startableServer = new MemoryServer();
const stoppableServer = new MemoryServer();
const portInUseServer = new MemoryServer();
const failingStartServer = new MemoryServer({ start: true });
const failingStopServer = new MemoryServer({ stop: true });
const slowStartServer = new MemoryServer({}, VALUES.START_DELAY);
const failingRollbackServer = new MemoryServer({ stop: true });
const concurrentStartServer = new MemoryServer({}, VALUES.START_DELAY);
const slowFailingStartServer = new MemoryServer({ start: true }, VALUES.START_DELAY);
const cacheControlledServer = new MemoryServer();
const restartedServer = new MemoryServer();
const startedWhileStoppingServer = new MemoryServer();
const concurrentStopServer = new MemoryServer();

export const MEMORY_SERVERS =
{
    DEFAULT: defaultServer,
    UNPROXIED: unproxiedServer,
    STARTABLE: startableServer,
    STOPPABLE: stoppableServer,
    PORT_IN_USE: portInUseServer,
    FAILING_START: failingStartServer,
    FAILING_STOP: failingStopServer,
    SLOW_START: slowStartServer,
    FAILING_ROLLBACK: failingRollbackServer,
    CONCURRENT_START: concurrentStartServer,
    SLOW_FAILING_START: slowFailingStartServer,
    CACHE_CONTROLLED: cacheControlledServer,
    RESTARTED: restartedServer,
    STARTED_WHILE_STOPPING: startedWhileStoppingServer,
    CONCURRENT_STOP: concurrentStopServer
};

export const HTTP_SERVERS =
{
    DEFAULT: new HttpServer(defaultServer, { port: VALUES.PORTS.DEFAULT }),
    UNPROXIED: new HttpServer(unproxiedServer, { port: VALUES.PORTS.UNPROXIED, proxied: false, bodyLimit: VALUES.BODY_LIMIT }),
    STARTABLE: new HttpServer(startableServer, { port: VALUES.PORTS.STARTABLE }),
    STOPPABLE: new HttpServer(stoppableServer, { port: VALUES.PORTS.STOPPABLE }),

    // Uses the port of the default server, which is already listening
    PORT_IN_USE: new HttpServer(portInUseServer, { port: VALUES.PORTS.DEFAULT }),

    // Also uses the port of the default server, and its server fails to stop when the start is rolled back
    FAILING_ROLLBACK: new HttpServer(failingRollbackServer, { port: VALUES.PORTS.DEFAULT }),

    FAILING_START: new HttpServer(failingStartServer, { port: VALUES.PORTS.FAILING_START }),
    FAILING_STOP: new HttpServer(failingStopServer, { port: VALUES.PORTS.FAILING_STOP }),
    SLOW_START: new HttpServer(slowStartServer, { port: VALUES.PORTS.SLOW_START }),
    CONCURRENT_START: new HttpServer(concurrentStartServer, { port: VALUES.PORTS.CONCURRENT_START }),
    SLOW_FAILING_START: new HttpServer(slowFailingStartServer, { port: VALUES.PORTS.SLOW_FAILING_START }),
    CACHE_CONTROLLED: new HttpServer(cacheControlledServer, { port: VALUES.PORTS.CACHE_CONTROLLED, fileCacheControl: VALUES.FILE_CACHE_CONTROL, rpcCacheControl: VALUES.RPC_CACHE_CONTROL }),
    RESTARTED: new HttpServer(restartedServer, { port: VALUES.PORTS.RESTARTED }),
    STARTED_WHILE_STOPPING: new HttpServer(startedWhileStoppingServer, { port: VALUES.PORTS.STARTED_WHILE_STOPPING }),
    CONCURRENT_STOP: new HttpServer(concurrentStopServer, { port: VALUES.PORTS.CONCURRENT_STOP })
};
