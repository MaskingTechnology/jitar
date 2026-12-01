
import { ServerError } from '@jitar/errors';

export default class UnsupportedParameterType extends ServerError
{
    readonly #parameterName: string;

    constructor(parameterName: string)
    {
        super(`Unsupported type for parameter '${parameterName}'`);

        this.name = 'UnsupportedParameterType';

        this.#parameterName = parameterName;
    }

    get parameterName() { return this.#parameterName; }
}
