
import type ESBindingElement from './ESBindingElement';

export default class ESArrayBinding
{
    readonly kind = 'array';

    // A rest element is the last element, with an ESRestBinding as its binding
    elements: ESBindingElement[];

    constructor(elements: ESBindingElement[])
    {
        this.elements = elements;
    }

    get identifiers(): string[] { return this.elements.flatMap(element => element.binding.identifiers); }

    clone(): ESArrayBinding
    {
        const elements = this.elements.map(element => element.clone());

        return new ESArrayBinding(elements);
    }

    toString(): string
    {
        const elements = this.elements.map(element => element.toString());

        return `[${elements.join(',')}]`;
    }
}
