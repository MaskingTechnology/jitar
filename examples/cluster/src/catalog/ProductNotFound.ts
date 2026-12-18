
import { NotFound } from 'jitar';

export default class ProductNotFound extends NotFound
{
    readonly #id: string;

    constructor(id: string)
    {
        super(`Product '${id}' not found`);

        this.#id = id;
    }

    get id() { return this.#id; }
}
