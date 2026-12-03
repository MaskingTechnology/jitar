
import { Segment, ExecutionManager } from '@jitar/execution';
import { RemoteBuilder } from '@jitar/services';
import { HealthManager } from '@jitar/health';
import { Logger, LogLevels, LogLevel } from '@jitar/logging';
import { Middleware, MiddlewareManager } from '@jitar/middleware';
import { ScheduleManager } from '@jitar/scheduling';
import { Serializer, SerializerBuilder } from '@jitar/serialization';
import { RemoteSourcingManager } from '@jitar/sourcing';

import ExecutionClassResolver from '../ExecutionClassResolver';
import jitarSegment from '../jitarSegment';

import Client from './Client';

type Configuration =
{
    readonly remoteUrl: string;
    readonly middleware?: Middleware[];
    readonly segments?: Segment[];
    readonly logLevel?: LogLevel;
};

export default class ClientBuilder
{
    readonly #remoteBuilder: RemoteBuilder;

    constructor(remoteBuilder: RemoteBuilder)
    {
        this.#remoteBuilder = remoteBuilder;
    }

    build(configuration: Configuration): Client
    {
        const remoteUrl = configuration.remoteUrl;
        const middleware = configuration.middleware;
        const segments = configuration.segments;

        const logger = new Logger(configuration.logLevel ?? LogLevels.WARN);

        const remote = this.#remoteBuilder.build(remoteUrl);
        const sourcingManager = new RemoteSourcingManager(remoteUrl);
        const healthManager = this.#buildHealthManager(sourcingManager);
        const middlewareManager = this.#buildMiddlewareManager(sourcingManager, middleware);
        const executionManager = this.#buildExecutionManager(sourcingManager, segments);
        const serializer = this.#buildSerializer(executionManager);
        const scheduleManager = this.#buildScheduleManager(logger);

        return new Client({ remoteUrl, remote, healthManager, middlewareManager, executionManager, serializer, scheduleManager });
    }

    #buildHealthManager(sourcingManager: RemoteSourcingManager): HealthManager
    {
        return new HealthManager(sourcingManager);
    }

    #buildMiddlewareManager(sourcingManager: RemoteSourcingManager, middleware: Middleware[] = []): MiddlewareManager
    {
        const manager = new MiddlewareManager(sourcingManager);

        middleware.forEach(middleware => manager.addMiddleware(middleware));

        return manager;
    }

    #buildExecutionManager(sourcingManager: RemoteSourcingManager, segments: Segment[] = []): ExecutionManager
    {
        const manager = new ExecutionManager(sourcingManager);

        segments.forEach(segment => manager.addSegment(segment));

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
        return new ScheduleManager(logger);
    }
}
