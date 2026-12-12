
import type ESBindingPattern from './ESBindingPattern';
import type ESInitializer from './ESInitializer';

export default class ESBindingElement
{
    binding: ESBindingPattern;
    initializer: ESInitializer | undefined;

    constructor(binding: ESBindingPattern, initializer: ESInitializer | undefined)
    {
        this.binding = binding;
        this.initializer = initializer;
    }

    clone(): ESBindingElement
    {
        const binding = this.binding.clone();
        const initializer = this.initializer?.clone();

        return new ESBindingElement(binding, initializer);
    }

    toString(): string
    {
        const binding = this.binding.toString();
        const initializer = this.initializer !== undefined ? `=${this.initializer.toString(false)}` : '';

        return `${binding}${initializer}`;
    }
}
