
import { NotFound } from '@jitar/errors';

export default class UnknownWorker extends NotFound
{
    readonly #id: string;

    constructor(id: string)
    {
        super(`Unknown worker id '${id}'`);

        this.#id = id;
    }
    
    get id() { return this.#id; }
}
