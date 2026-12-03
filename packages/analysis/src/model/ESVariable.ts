
import type { VariableKind } from './definitions/VariableKinds';

import ESStatement from './ESStatement';
import type ESBindingPattern from './ESBindingPattern';
import type ESInitializer from './ESInitializer';

export type Initializer = ESInitializer | undefined;

export default class ESVariable extends ESStatement
{
    kind: VariableKind;
    binding: ESBindingPattern;
    initializer: Initializer;

    constructor(kind: VariableKind, binding: ESBindingPattern, initializer: Initializer)
    {
        super();

        this.kind = kind;
        this.binding = binding;
        this.initializer = initializer;
    }

    // The names of all declared variables. Destructuring declares multiple variables (e.g. const { a, b } = obj)
    get identifiers() { return this.binding.identifiers; }

    is(identifier: string): boolean
    {
        return this.identifiers.includes(identifier);
    }

    clone(): ESVariable
    {
        const binding = this.binding.clone();
        const initializer = this.initializer?.clone();

        return new ESVariable(this.kind, binding, initializer);
    }

    toString(): string
    {
        const binding = this.binding.toString();
        const initializer = this.initializer !== undefined ? `=${this.initializer.toString(true)}` : '';
        const terminator = initializer.endsWith(';') ? '' : ';';

        return `${this.kind} ${binding}${initializer}${terminator}`;
    }
}
