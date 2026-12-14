
import { LocalConfigurationManager, type RuntimeConfiguration, type ServiceConfiguration } from '@jitar/configuration';
import { type HttpConfiguration, HttpRemoteBuilder, type HttpServer, HttpServerBuilder } from '@jitar/http';
import { Logger, type LogLevel, LogLevelParser } from '@jitar/logging';
import { ServerBuilder } from '@jitar/runtime';
import { LocalSourcingManager } from '@jitar/sourcing';

import type ArgumentProcessor from '../ArgumentProcessor';
import type Command from '../interfaces/Command';

const DEFAULT_HOST = 'localhost';
const DEFAULT_PORT = 3000;

const SHUTDOWN_SIGNALS = ['SIGINT', 'SIGTERM'] as const;

const banner = `
     ██╗██╗████████╗ █████╗ ██████╗ 
     ██║██║╚══██╔══╝██╔══██╗██╔══██╗
     ██║██║   ██║   ███████║██████╔╝
██   ██║██║   ██║   ██╔══██║██╔══██╗
╚█████╔╝██║   ██║   ██║  ██║██║  ██║
 ╚════╝ ╚═╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝
 ~ Distributed JavaScript Runtime ~
____________________________________
`;

export default class StartServer implements Command
{
    readonly name = 'start';
    readonly description = 'Starts a server with the configured service.';
    readonly options =
    [
        { key: '--service', required: true, description: 'Path to the service configuration file' },

        { key: '--env-file', required: false, description: 'Path to the environment file' },
        { key: '--config', required: false, description: 'Path to the configuration file', defaultValue: 'jitar.json' },
        { key: '--log-level', required: false, description: 'Level of logging [info, debug, warn, error, fatal]', defaultValue: 'info' },
    ];

    readonly #configurationManager: LocalConfigurationManager;
    readonly #serverBuilder: ServerBuilder;
    readonly #httpServerBuilder: HttpServerBuilder;
    readonly #logger: Logger;

    #isShuttingDown = false;

    constructor(
        configurationManager: LocalConfigurationManager = new LocalConfigurationManager(),
        serverBuilder: ServerBuilder = new ServerBuilder(new HttpRemoteBuilder()),
        httpServerBuilder: HttpServerBuilder = new HttpServerBuilder(),
        logger: Logger = new Logger())
    {
        this.#configurationManager = configurationManager;
        this.#serverBuilder = serverBuilder;
        this.#httpServerBuilder = httpServerBuilder;
        this.#logger = logger;
    }

    async execute(args: ArgumentProcessor): Promise<void>
    {
        const environmentFile = args.getOptionalArgument('--env-file');
        const runtimeConfigFile = args.getOptionalArgument('--config');
        const serviceConfigFile = args.getRequiredArgument('--service');

        const logLevelString = args.getOptionalArgument('--log-level');
        const logLevel = this.#parseLogLevel(logLevelString);

        await this.#configurationManager.configureEnvironment(environmentFile);

        const runtimeConfiguration = await this.#configurationManager.getRuntimeConfiguration(runtimeConfigFile);
        const serviceConfiguration = await this.#configurationManager.getServiceConfiguration(serviceConfigFile);

        const httpServer = await this.#buildServer(runtimeConfiguration, serviceConfiguration, logLevel);

        return this.#runServer(httpServer);
    }

    async #buildServer(runtimeConfiguration: RuntimeConfiguration, serviceConfiguration: ServiceConfiguration, logLevel?: LogLevel): Promise<HttpServer>
    {
        const http = serviceConfiguration.http;
        const host = http?.host ?? DEFAULT_HOST;
        const port = http?.port ?? DEFAULT_PORT;

        // The host is only the address other services use to reach this one; the server listens on all interfaces
        const url = `http://${host}:${port}`;

        const configuration: HttpConfiguration = {
            port,
            bodyLimit: http?.bodyLimit,
            proxied: http?.proxied,
            fileCacheControl: http?.fileCacheControl,
            rpcCacheControl: http?.rpcCacheControl
        };

        // Created here, because it depends on the runtime configuration
        const sourcingManager = new LocalSourcingManager(runtimeConfiguration.target);

        const server = await this.#serverBuilder.build(serviceConfiguration, url, sourcingManager, logLevel);

        return this.#httpServerBuilder.build(server, configuration);
    }

    #runServer(httpServer: HttpServer): Promise<void>
    {
        SHUTDOWN_SIGNALS.forEach(signal => process.on(signal, () => this.#stopServer(httpServer)));

        console.log(banner);

        return httpServer.start();
    }

    async #stopServer(httpServer: HttpServer): Promise<void>
    {
        if (this.#isShuttingDown)
        {
            // A listener replaces the default exit on a signal, so a second one must end a stop that hangs
            process.exit(1);
        }

        this.#isShuttingDown = true;

        try
        {
            await httpServer.stop();
        }
        catch (error: unknown)
        {
            // The signal handler runs outside the caller of the command, so report the error here
            this.#logger.fatal(error);

            process.exitCode = 1;
        }
    }

    #parseLogLevel(logLevel: string | undefined): LogLevel | undefined
    {
        if (logLevel === undefined)
        {
            return;
        }

        const logLevelParser = new LogLevelParser();

        return logLevelParser.parse(logLevel);
    }
}
