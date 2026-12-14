
import type { ServiceConfiguration } from '@jitar/configuration';
import { HttpRemoteBuilder } from '@jitar/http';
import type { LogLevel } from '@jitar/logging';
import { Server, ServerBuilder } from '@jitar/runtime';
import type { SourcingManager } from '@jitar/sourcing';

type ServerConfiguration = ConstructorParameters<typeof Server>[0];

// The server is only passed on to the http server builder, so its dependencies are never used
const server = new Server({} as ServerConfiguration);

// Records the last server it should build, and returns the same server without building it
export class MemoryServerBuilder extends ServerBuilder
{
    #configuration?: ServiceConfiguration;
    #url?: string;
    #sourcingManager?: SourcingManager;
    #logLevel?: LogLevel;

    constructor()
    {
        super(new HttpRemoteBuilder());
    }

    get server() { return server; }

    get configuration() { return this.#configuration; }

    get url() { return this.#url; }

    get sourcingManager() { return this.#sourcingManager; }

    get logLevel() { return this.#logLevel; }

    async build(configuration: ServiceConfiguration, url: string, sourcingManager: SourcingManager, logLevel?: LogLevel): Promise<Server>
    {
        this.#configuration = configuration;
        this.#url = url;
        this.#sourcingManager = sourcingManager;
        this.#logLevel = logLevel;

        return server;
    }
}

export const serverBuilder = new MemoryServerBuilder();
