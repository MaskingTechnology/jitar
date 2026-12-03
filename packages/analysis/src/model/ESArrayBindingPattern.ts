
import BindingKinds from './definitions/BindingKinds';

import type ESBindingElement from './ESBindingElement';

export default class ESArrayBindingPattern
{
    readonly kind = BindingKinds.ARRAY;

    // A rest element is the last element, with an ESBindingRest as its binding
    elements: ESBindingElement[];

    constructor(elements: ESBindingElement[])
    {
        this.elements = elements;
    }

    get identifiers() { return this.elements.flatMap((element): string[] => element.binding.identifiers); }

    clone(): ESArrayBindingPattern
    {
        const elements = this.elements.map(element => element.clone());

        return new ESArrayBindingPattern(elements);
    }

    toString(): string
    {
        const elements = this.elements.map(element => element.toString());

        return `[${elements.join(',')}]`;
    }
}
