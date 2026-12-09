
import HttpServer from '../../src/HttpServer';

import { MemoryServer } from './MemoryServer';
import { VALUES } from './values.fixture';

const defaultServer = new MemoryServer();
const unproxiedServer = new MemoryServer();
const startableServer = new MemoryServer();
const stoppableServer = new MemoryServer();
const portInUseServer = new MemoryServer();

export const MEMORY_SERVERS =
{
    DEFAULT: defaultServer,
    UNPROXIED: unproxiedServer,
    STARTABLE: startableServer,
    STOPPABLE: stoppableServer,
    PORT_IN_USE: portInUseServer
};

export const HTTP_SERVERS =
{
    DEFAULT: new HttpServer(defaultServer, { port: VALUES.PORTS.DEFAULT }),
    UNPROXIED: new HttpServer(unproxiedServer, { port: VALUES.PORTS.UNPROXIED, proxied: false, bodyLimit: VALUES.BODY_LIMIT }),
    STARTABLE: new HttpServer(startableServer, { port: VALUES.PORTS.STARTABLE }),
    STOPPABLE: new HttpServer(stoppableServer, { port: VALUES.PORTS.STOPPABLE }),

    // Uses the port of the default server, which is already listening
    PORT_IN_USE: new HttpServer(portInUseServer, { port: VALUES.PORTS.DEFAULT })
};
