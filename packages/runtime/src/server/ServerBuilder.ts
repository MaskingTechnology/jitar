
import type { GatewayConfiguration, ProxyConfiguration, RepositoryConfiguration, ServiceConfiguration, StandaloneConfiguration, WorkerConfiguration } from '@jitar/configuration';
import { ExecutionManager } from '@jitar/execution';
import { HealthManager } from '@jitar/health';
import { Logger, type LogLevel } from '@jitar/logging';
import { MiddlewareManager } from '@jitar/middleware';
import { ScheduleManager } from '@jitar/scheduling';
import { type Serializer, SerializerBuilder } from '@jitar/serialization';
import { DummyProvider, DummyRunner, LocalGateway, LocalProxy, LocalRepository, LocalWorker, type RemoteBuilder, RemoteGateway, RemoteRepository, RemoteWorkerBuilder, WorkerManager } from '@jitar/services';
import type { SourcingManager } from '@jitar/sourcing';

import ExecutionClassResolver from '../ExecutionClassResolver';
import jitarSegment from '../jitarSegment';

import MultipleServicesConfigured from './errors/MultipleServicesConfigured';
import NoServiceConfigured from './errors/NoServiceConfigured';
import ResourceManager from './ResourceManager';
import Server from './Server';

const SERVICE_TYPES = ['gateway', 'worker', 'repository', 'proxy', 'standalone'] as const;

export default class ServerBuilder
{
    readonly #sourcingManager: SourcingManager;
    readonly #remoteBuilder: RemoteBuilder;

    constructor(sourcingManager: SourcingManager, remoteBuilder: RemoteBuilder)
    {
        this.#sourcingManager = sourcingManager;
        this.#remoteBuilder = remoteBuilder;
    }

    async build(configuration: ServiceConfiguration, logLevel?: LogLevel): Promise<Server>
    {
        this.#assureSingleService(configuration);

        const setUpScripts = configuration.setUp;
        const tearDownScripts = configuration.tearDown;
        const middleware = configuration.middleware;
        const healthChecks = configuration.healthChecks;

        const logger = new Logger(logLevel);

        const healthManager = this.#buildHealthManager(healthChecks);
        const scheduleManager = this.#buildScheduleManager(logger);
        const proxy = await this.#buildLocalProxy(configuration, healthManager, scheduleManager);

        const resourceManager = this.#buildResourceManager(setUpScripts, tearDownScripts);
        const middlewareManager = this.#buildMiddlewareManager(middleware);
        const remoteWorkerBuilder = this.#buildRemoteWorkerBuilder(configuration);

        return new Server({ proxy, resourceManager, middlewareManager, scheduleManager, remoteWorkerBuilder, logger });
    }

    #assureSingleService(configuration: ServiceConfiguration): void
    {
        // Without this check, only the first configured service type would be built
        const serviceTypes = SERVICE_TYPES.filter(type => configuration[type] !== undefined);

        if (serviceTypes.length > 1)
        {
            throw new MultipleServicesConfigured([...serviceTypes]);
        }
    }

    #buildLocalProxy(configuration: ServiceConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): Promise<LocalProxy>
    {
        if (configuration.gateway !== undefined) return this.#buildGatewayProxy(configuration.url, configuration.gateway, healthManager, scheduleManager);
        if (configuration.worker !== undefined) return this.#buildWorkerProxy(configuration.url, configuration.worker, healthManager, scheduleManager);
        if (configuration.repository !== undefined) return this.#buildRepositoryProxy(configuration.url, configuration.repository, healthManager);
        if (configuration.proxy !== undefined) return this.#buildRemoteProxy(configuration.url, configuration.proxy);
        if (configuration.standalone !== undefined) return this.#buildStandaloneProxy(configuration.url, configuration.standalone, healthManager, scheduleManager);

        throw new NoServiceConfigured();
    }

    async #buildGatewayProxy(url: string, configuration: GatewayConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): Promise<LocalProxy>
    {
        const provider = new DummyProvider();
        const runner = this.#buildLocalGateway(url, configuration, healthManager, scheduleManager);

        return new LocalProxy({ url, provider, runner });
    }

    async #buildWorkerProxy(url: string, configuration: WorkerConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): Promise<LocalProxy>
    {
        const provider = new DummyProvider();
        const runner = this.#buildLocalWorker(url, configuration, healthManager, scheduleManager);

        return new LocalProxy({ url, provider, runner });
    }

    async #buildRepositoryProxy(url: string, configuration: RepositoryConfiguration, healthManager: HealthManager): Promise<LocalProxy>
    {
        const provider = await this.#buildLocalRepository(url, configuration, healthManager);
        const runner = new DummyRunner();

        return new LocalProxy({ url, provider, runner });
    }

    #buildLocalGateway(url: string, configuration: GatewayConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): LocalGateway
    {
        const trustKey = configuration.trustKey;
        const monitorInterval = configuration.monitorInterval;
        const workerManager = new WorkerManager(scheduleManager, monitorInterval);

        return new LocalGateway({ url, trustKey, healthManager, workerManager });
    }

    #buildRemoteGateway(url: string): RemoteGateway
    {
        const remote = this.#remoteBuilder.build(url);

        return new RemoteGateway({ url, remote });
    }

    #buildLocalWorker(url: string, configuration: WorkerConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): LocalWorker
    {
        const trustKey = configuration.trustKey;
        const gateway = configuration.gateway !== undefined ? this.#buildRemoteGateway(configuration.gateway) : undefined;
        const reportInterval = configuration.reportInterval;
        const registerAtGateway = gateway !== undefined; // if we have a gateway, the worker needs to register itself at it.
        const executionManager = this.#buildExecutionManager(configuration.segments);
        const serializer = this.#buildSerializer(executionManager);

        return new LocalWorker({ url, trustKey, reportInterval, gateway, registerAtGateway, executionManager, serializer, healthManager, scheduleManager });
    }

    async #buildLocalRepository(url: string, configuration: RepositoryConfiguration, healthManager: HealthManager): Promise<LocalRepository>
    {
        const sourcingManager = configuration.assetRoot !== undefined
            ? this.#sourcingManager.fork(configuration.assetRoot)
            : this.#sourcingManager;

        const assets = await this.#buildAssetSet(sourcingManager, configuration.assets);
        const directoryIndex = configuration.directoryIndex;
        const fallback = configuration.fallback;

        return new LocalRepository({ url, sourcingManager, assets, directoryIndex, fallback, healthManager });
    }

    #buildRemoteRepository(url: string): RemoteRepository
    {
        const remote = this.#remoteBuilder.build(url);

        return new RemoteRepository({ url, remote });
    }

    async #buildRemoteProxy(url: string, configuration: ProxyConfiguration): Promise<LocalProxy>
    {
        const provider = this.#buildRemoteRepository(configuration.repository);
        const runner = this.#buildRemoteGateway(configuration.gateway);

        return new LocalProxy({ url, provider, runner });
    }

    async #buildStandaloneProxy(url: string, configuration: StandaloneConfiguration, healthManager: HealthManager, scheduleManager: ScheduleManager): Promise<LocalProxy>
    {
        const provider = await this.#buildLocalRepository(url, configuration, healthManager);
        const runner = this.#buildLocalWorker(url, configuration, healthManager, scheduleManager);

        return new LocalProxy({ url, provider, runner });
    }

    #buildResourceManager(setUpScripts: string[] = [], tearDownScripts: string[] = []): ResourceManager
    {
        const normalizedSetUpScripts = setUpScripts.map(filename => this.#assureExtension(filename));
        const normalizedTearDownScripts = tearDownScripts.map(filename => this.#assureExtension(filename));

        return new ResourceManager(this.#sourcingManager, normalizedSetUpScripts, normalizedTearDownScripts);
    }

    #buildHealthManager(filenames: string[] = []): HealthManager
    {
        const normalizedFilenames = filenames.map(filename => this.#assureExtension(filename));

        return new HealthManager(this.#sourcingManager, normalizedFilenames);
    }

    #buildMiddlewareManager(filenames: string[] = []): MiddlewareManager
    {
        const normalizedFilenames = filenames.map(filename => this.#assureExtension(filename));

        return new MiddlewareManager(this.#sourcingManager, normalizedFilenames);
    }

    #buildExecutionManager(segmentNames: string[] = []): ExecutionManager
    {
        const filenames = segmentNames.map(name => `./${name}.segment.js`);

        const manager = new ExecutionManager(this.#sourcingManager, filenames);
        
        manager.addSegment(jitarSegment);

        return manager;
    }

    #buildSerializer(executionManager: ExecutionManager): Serializer
    {
        const classResolver = new ExecutionClassResolver(executionManager);

        return SerializerBuilder.build(classResolver);
    }

    #buildScheduleManager(logger: Logger): ScheduleManager
    {
        const manager = new ScheduleManager(logger);

        // Started right away: tasks are only created when they need to run, and the server or client stops it
        manager.start();

        return manager;
    }

    #buildRemoteWorkerBuilder(configuration: ServiceConfiguration): RemoteWorkerBuilder
    {
        const unavailableThreshold = configuration.remoteWorker?.unavailableThreshold;
        const stoppedThreshold = configuration.remoteWorker?.stoppedThreshold;
        
        return new RemoteWorkerBuilder(this.#remoteBuilder, unavailableThreshold, stoppedThreshold);
    }

    async #buildAssetSet(sourcingManager: SourcingManager, patterns?: string[]): Promise<Set<string>>
    {
        if (patterns === undefined)
        {
            return new Set();
        }

        const paths = await sourcingManager.glob(...patterns);

        return new Set(paths);
    }

    #assureExtension(filename: string): string
    {
        return filename.endsWith('.js')
            ? filename
            : `${filename}.js`;
    }
}
