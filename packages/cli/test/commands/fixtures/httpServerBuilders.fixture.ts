
import { type HttpConfiguration, HttpServer, HttpServerBuilder } from '@jitar/http';
import type { Server } from '@jitar/runtime';

// Records whether it was started and stopped, without listening on a port
export class MemoryHttpServer extends HttpServer
{
    #started = false;
    #stopped = false;

    get started() { return this.#started; }

    get stopped() { return this.#stopped; }

    async start(): Promise<void>
    {
        this.#started = true;
    }

    async stop(): Promise<void>
    {
        this.#stopped = true;
    }
}

// Records the last server and configuration it got, and creates a memory http server
export class MemoryHttpServerBuilder extends HttpServerBuilder
{
    #server?: Server;
    #configuration?: HttpConfiguration;
    #httpServer?: MemoryHttpServer;

    get server() { return this.#server; }

    get configuration() { return this.#configuration; }

    get httpServer() { return this.#httpServer; }

    build(server: Server, configuration: HttpConfiguration): MemoryHttpServer
    {
        this.#server = server;
        this.#configuration = configuration;
        this.#httpServer = new MemoryHttpServer(server, configuration);

        return this.#httpServer;
    }
}

export const httpServerBuilder = new MemoryHttpServerBuilder();
