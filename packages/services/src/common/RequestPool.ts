
import type { Request, Response, Runner } from '@jitar/execution';

import PoolStates from './definitions/PoolStates';
import type { PoolState } from './definitions/PoolStates';

import InvalidPoolSize from './errors/InvalidPoolSize';
import RequestCancelled from './errors/RequestCancelled';

const DEFAULT_POOL_SIZE = 20;

type QueueItem =
{
    request: Request,
    resolve: (value: Response | PromiseLike<Response>) => void,
    reject: (reason?: unknown) => void
};

export default class RequestPool implements Runner
{
    readonly #runner: Runner;
    readonly #size: number;

    readonly #queue: QueueItem[] = [];

    #state: PoolState = PoolStates.CREATED;
    #activeCount = 0;

    constructor(runner: Runner, size = DEFAULT_POOL_SIZE)
    {
        if (Number.isInteger(size) === false || size < 1)
        {
            throw new InvalidPoolSize(size);
        }

        this.#runner = runner;
        this.#size = size;
    }
    
    start(): void
    {
        this.#state = PoolStates.STARTED;

        this.#update();
    }

    stop(): void
    {
        this.#state = PoolStates.STOPPED;

        this.#cancelAll();
    }

    run(request: Request): Promise<Response>
    {
        // Requests made before the first start wait for it, but nothing restarts a stopped pool by itself
        if (this.#state === PoolStates.STOPPED)
        {
            return Promise.reject(new RequestCancelled());
        }

        return new Promise<Response>((resolve, reject) =>
        {
            this.#queue.push({ request, resolve, reject });

            this.#update();
        });
    }
    
    #update(): void
    {
        if (this.#noUpdateRequired())
        {
            return;
        }

        const queueSize = this.#queue.length;
        const idleCount = this.#size - this.#activeCount;
        const activationCount = Math.min(queueSize, idleCount);

        this.#activate(activationCount);
    }

    #noUpdateRequired(): boolean
    {
        return this.#notStarted()
            || this.#queueEmpty()
            || this.#allActive();
    }

    #notStarted(): boolean
    {
        return this.#state !== PoolStates.STARTED;
    }

    #queueEmpty(): boolean
    {
        return this.#queue.length === 0;
    }

    #allActive(): boolean
    {
        return this.#activeCount >= this.#size;
    }

    #activate(count: number): void
    {
        const items = this.#queue.splice(0, count);

        this.#activeCount += count;

        items.forEach(item => this.#perform(item));
    }

    async #perform(item: QueueItem): Promise<void>
    {
        try
        {
            const response = await this.#runner.run(item.request);

            item.resolve(response);
        }
        catch (error: unknown)
        {
            item.reject(error);
        }
        finally
        {
            this.#activeCount--;

            this.#update();
        }
    }

    #cancelAll(): void
    {
        while (this.#queue.length > 0)
        {
            const item = this.#queue.shift();

            if (item === undefined)
            {
                continue;
            }

            this.#cancel(item);
        }
    }

    #cancel(item: QueueItem): void
    {
        item.reject(new RequestCancelled());
    }
}
