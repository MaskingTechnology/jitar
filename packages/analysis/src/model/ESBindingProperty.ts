
import ESBindingIdentifier from './ESBindingIdentifier';
import type ESBindingElement from './ESBindingElement';

export default class ESBindingProperty
{
    // The name of the property in the destructured object
    key: string;

    // What the property value is bound to, for example a renamed variable or a nested pattern
    value: ESBindingElement;

    constructor(key: string, value: ESBindingElement)
    {
        this.key = key;
        this.value = value;
    }

    get identifiers() { return this.value.binding.identifiers; }

    // A shorthand property binds its value to a variable with the same name (e.g. { name } or { name = 1 })
    get isShorthand()
    {
        const binding = this.value.binding;

        return binding instanceof ESBindingIdentifier && binding.identifier === this.key;
    }

    clone(): ESBindingProperty
    {
        return new ESBindingProperty(this.key, this.value.clone());
    }

    toString(): string
    {
        const value = this.value.toString();

        return this.isShorthand ? value : `${this.key}:${value}`;
    }
}
