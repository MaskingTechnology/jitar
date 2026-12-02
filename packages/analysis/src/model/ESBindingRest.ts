
import BindingKinds from './definitions/BindingKinds';

import type ESArrayBindingPattern from './ESArrayBindingPattern';
import type ESBindingIdentifier from './ESBindingIdentifier';
import type ESObjectBindingPattern from './ESObjectBindingPattern';

export type RestArgument = ESBindingIdentifier | ESArrayBindingPattern | ESObjectBindingPattern;

export default class ESBindingRest
{
    readonly kind = BindingKinds.REST;

    argument: RestArgument;

    constructor(argument: RestArgument)
    {
        this.argument = argument;
    }

    get identifiers(): string[] { return this.argument.identifiers; }

    clone(): ESBindingRest
    {
        return new ESBindingRest(this.argument.clone());
    }

    toString(): string
    {
        return `...${this.argument.toString()}`;
    }
}
