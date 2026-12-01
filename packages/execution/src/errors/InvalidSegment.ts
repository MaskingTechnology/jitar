
import { ServerError } from '@jitar/errors';

export default class InvalidSegment extends ServerError
{
    readonly #filename?: string;

    constructor(filename?: string)
    {
        super(filename !== undefined ? `Invalid segment '${filename}'` : 'Invalid segment');

        this.name = 'InvalidSegment';

        this.#filename = filename;
    }

    get filename() { return this.#filename; }
}
