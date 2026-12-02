
import type ESArrayBinding from './ESArrayBinding';
import type ESIdentifierBinding from './ESIdentifierBinding';
import type ESObjectBinding from './ESObjectBinding';

export type RestArgument = ESIdentifierBinding | ESArrayBinding | ESObjectBinding;

export default class ESRestBinding
{
    readonly kind = 'rest';

    argument: RestArgument;

    constructor(argument: RestArgument)
    {
        this.argument = argument;
    }

    get identifiers(): string[] { return this.argument.identifiers; }

    clone(): ESRestBinding
    {
        return new ESRestBinding(this.argument.clone());
    }

    toString(): string
    {
        return `...${this.argument.toString()}`;
    }
}
