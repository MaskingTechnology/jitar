
import type ESInitializer from './ESInitializer';
import ESClassElement from './ESClassElement';

export default class ESField extends ESClassElement
{
    initializer: ESInitializer | undefined;

    constructor(identifier: string, isStatic: boolean, isPrivate: boolean, initializer: ESInitializer | undefined)
    {
        super(identifier, isStatic, isPrivate);

        this.initializer = initializer;
    }

    clone(): ESField
    {
        const initializer = this.initializer?.clone();

        return new ESField(this.identifier, this.isStatic, this.isPrivate, initializer);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const initializer = this.initializer !== undefined ? `=${this.initializer.toString(false)}` : '';

        // Always terminate, because initializers ending with '}' (objects, functions) don't terminate themselves
        return `${prefix}${hash}${this.identifier}${initializer};`;
    }
}
