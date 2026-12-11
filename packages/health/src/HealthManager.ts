
import type { ModuleImporter } from '@jitar/sourcing';

import States from './definitions/States';
import type { State } from './definitions/States';

import InvalidHealthCheck from './errors/InvalidHealthCheck';
import InvalidHealthCheckModule from './errors/InvalidHealthCheckModule';
import StartingHealthManagerFailed from './errors/StartingHealthManagerFailed';
import StoppingHealthManagerFailed from './errors/StoppingHealthManagerFailed';

import type HealthCheck from './interfaces/HealthCheck';

export default class HealthManager
{
    #state: State = States.STOPPED;
    #starting?: Promise<void>;
    readonly #healthChecks = new Map<string, HealthCheck>();

    readonly #moduleImporter: ModuleImporter;
    readonly #healthCheckFiles: string[];

    constructor(moduleImporter: ModuleImporter, healthCheckFiles: string[] = [])
    {
        this.#moduleImporter = moduleImporter;
        this.#healthCheckFiles = healthCheckFiles;
    }

    get state() { return this.#state; }

    async start(): Promise<void>
    {
        if (this.#state === States.STARTING)
        {
            return this.#starting;
        }

        if (this.#state !== States.STOPPED)
        {
            return;
        }

        this.#starting = this.#start();

        return this.#starting;
    }

    async stop(): Promise<void>
    {
        if (this.#state !== States.STARTED)
        {
            return;
        }

        try
        {
            this.#state = States.STOPPING;

            this.clearHealthChecks();

            this.#state = States.STOPPED;
        }
        catch (error: unknown)
        {
            this.#state = States.STARTED;

            throw new StoppingHealthManagerFailed(error);
        }
    }

    async loadHealthCheck(filename: string): Promise<void>
    {
        const healthCheck = await this.#loadHealthCheck(filename);

        this.#healthChecks.set(healthCheck.name, healthCheck);
    }

    addHealthCheck(healthCheck: HealthCheck): void
    {
        if (this.#isValidHealthCheck(healthCheck) === false)
        {
            throw new InvalidHealthCheck();
        }

        this.#healthChecks.set(healthCheck.name, healthCheck);
    }

    clearHealthChecks(): void
    {
        this.#healthChecks.clear();
    }

    async isHealthy(): Promise<boolean>
    {
        const promises = [...this.#healthChecks.values()].map(healthCheck => this.#executeHealthCheck(healthCheck));

        return Promise.all(promises)
            .then(results => results.every(result => result === true))
            .catch(() => false);
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        const promises = [...this.#healthChecks].map(([name, healthCheck]) => this.#getHealthEntry(name, healthCheck));

        const entries = await Promise.all(promises);

        return new Map(entries);
    }

    async #start(): Promise<void>
    {
        try
        {
            this.#state = States.STARTING;

            await this.#loadHealthChecks();

            this.#state = States.STARTED;
        }
        catch (error: unknown)
        {
            this.#state = States.STOPPED;

            throw new StartingHealthManagerFailed(error);
        }
    }

    async #loadHealthChecks(): Promise<void>
    {
        // All health checks are loaded and validated before any is added, so a failed start leaves the registered checks untouched
        const healthChecks = await Promise.all(this.#healthCheckFiles.map(filename => this.#loadHealthCheck(filename)));

        healthChecks.forEach(healthCheck => this.#healthChecks.set(healthCheck.name, healthCheck));
    }

    async #loadHealthCheck(filename: string): Promise<HealthCheck>
    {
        const module = await this.#moduleImporter.import(filename);
        const healthCheck = module.default as HealthCheck;

        if (this.#isValidHealthCheck(healthCheck) === false)
        {
            throw new InvalidHealthCheckModule(filename);
        }

        return healthCheck;
    }

    #isValidHealthCheck(healthCheck: HealthCheck): boolean
    {
        return typeof healthCheck?.isHealthy === 'function'
            && typeof healthCheck.name === 'string';
    }

    async #getHealthEntry(name: string, healthCheck: HealthCheck): Promise<[string, boolean]>
    {
        const healthy = await this.#executeHealthCheck(healthCheck).catch(() => false);

        return [name, healthy];
    }

    async #executeHealthCheck(healthCheck: HealthCheck): Promise<boolean>
    {
        const health = healthCheck.isHealthy();
        const milliseconds = healthCheck.timeout;

        if (milliseconds === undefined)
        {
            return health;
        }

        let timer: ReturnType<typeof setTimeout> | undefined;

        const timeout = new Promise<boolean>(resolve =>
        {
            timer = setTimeout(() => resolve(false), milliseconds);
        });

        // The timer is cleared when the check finishes first, so it doesn't keep the event loop alive
        return Promise
            .race([health, timeout])
            .finally(() => clearTimeout(timer));
    }
}
