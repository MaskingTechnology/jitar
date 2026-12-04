
import { ServerError } from '@jitar/errors';

export default class NoWorkerAvailable extends ServerError
{
    readonly #fqn: string;

    constructor(fqn: string)
    {
        super(`No worker available for procedure '${fqn}'`);

        this.#fqn = fqn;
    }

    get fqn() { return this.#fqn; }
}
