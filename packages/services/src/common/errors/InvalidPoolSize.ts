
import { ServerError } from '@jitar/errors';

export default class InvalidPoolSize extends ServerError
{
    readonly #size: number;

    constructor(size: number)
    {
        super(`Invalid pool size '${size}', it must be a whole number of at least 1`);

        this.#size = size;
    }

    get size() { return this.#size; }
}
