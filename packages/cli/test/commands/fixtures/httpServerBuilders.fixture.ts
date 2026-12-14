
import { type HttpConfiguration, HttpServer, HttpServerBuilder } from '@jitar/http';
import type { Server } from '@jitar/runtime';

import { VALUES } from './values.fixture';

// Records whether it was started and stopped, without listening on a port
export class MemoryHttpServer extends HttpServer
{
    readonly #stopError?: Error;

    #started = false;
    #stopped = false;

    constructor(server: Server, configuration: HttpConfiguration, stopError?: Error)
    {
        super(server, configuration);

        this.#stopError = stopError;
    }

    get started() { return this.#started; }

    get stopped() { return this.#stopped; }

    async start(): Promise<void>
    {
        this.#started = true;
    }

    async stop(): Promise<void>
    {
        if (this.#stopError !== undefined)
        {
            throw this.#stopError;
        }

        this.#stopped = true;
    }
}

// Records the last server and configuration it got, and creates a memory http server
export class MemoryHttpServerBuilder extends HttpServerBuilder
{
    readonly #stopError?: Error;

    #server?: Server;
    #configuration?: HttpConfiguration;
    #httpServer?: MemoryHttpServer;

    // The created servers throw the stop error, if given, when they are stopped
    constructor(stopError?: Error)
    {
        super();

        this.#stopError = stopError;
    }

    get server() { return this.#server; }

    get configuration() { return this.#configuration; }

    get httpServer() { return this.#httpServer; }

    build(server: Server, configuration: HttpConfiguration): MemoryHttpServer
    {
        this.#server = server;
        this.#configuration = configuration;
        this.#httpServer = new MemoryHttpServer(server, configuration, this.#stopError);

        return this.#httpServer;
    }
}

export const httpServerBuilder = new MemoryHttpServerBuilder();
export const failingStopHttpServerBuilder = new MemoryHttpServerBuilder(new Error(VALUES.STOP_FAILED));
