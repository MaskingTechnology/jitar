
import { States, type ProviderService, type State } from '@jitar/services';
import { File } from '@jitar/sourcing';

import { ERRORS, VALUES } from '../../fixtures';

const files: Record<string, File> =
{
    'index.html': new File('index.html', 'text/html', '<html></html>')
};

// Requesting one of these filenames makes the provider throw the related error.
const errors: Record<string, unknown> =
{
    'bad-request': ERRORS.BAD_REQUEST,
    'forbidden': ERRORS.FORBIDDEN,
    'not-found': ERRORS.NOT_FOUND,
    'not-implemented': ERRORS.NOT_IMPLEMENTED,
    'payment-required': ERRORS.PAYMENT_REQUIRED,
    'service-unavailable': ERRORS.SERVICE_UNAVAILABLE,
    'teapot': ERRORS.TEAPOT,
    'unauthorized': ERRORS.UNAUTHORIZED,
    'generic': ERRORS.GENERIC,
    'non-error': 'Non error'
};

type Failures =
{
    start?: boolean;
};

export class TestProvider implements ProviderService
{
    readonly #failures: Failures;

    #unhealthy = false;

    constructor(failures: Failures = {})
    {
        this.#failures = failures;
    }

    get url() { return VALUES.URL; }

    get state(): State { return States.AVAILABLE; }

    async start(): Promise<void>
    {
        if (this.#failures.start) throw ERRORS.START;
    }

    async stop(): Promise<void> { }

    // A proxy checks the health while starting, so a provider can only fail its health checks after the start
    becomeUnhealthy(): void
    {
        this.#unhealthy = true;
    }

    async isHealthy(): Promise<boolean>
    {
        if (this.#unhealthy) throw ERRORS.HEALTH;

        return true;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        if (this.#unhealthy) throw ERRORS.HEALTH;

        return new Map([['provider', true]]);
    }

    async updateState(): Promise<State>
    {
        return States.AVAILABLE;
    }

    async provide(filename: string): Promise<File>
    {
        if (filename in errors) throw errors[filename];

        const file = files[filename];

        if (file === undefined) throw ERRORS.NOT_FOUND;

        return file;
    }
}

export const PROVIDERS =
{
    GENERAL: new TestProvider(),
    HEALTH_FAILING: new TestProvider(), // Becomes unhealthy after the server has started (see Server.spec)
    START_FAILING: new TestProvider({ start: true })
};

export const FILES =
{
    INDEX: files['index.html']
};
