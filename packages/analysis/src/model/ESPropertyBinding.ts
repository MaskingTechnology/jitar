
import ESBinding from './ESBinding';

export default class ESPropertyBinding extends ESBinding
{
    property: string;
    identifier: string;
    binding: ESBinding | undefined; // Nested destructuring (e.g. { a: { b } })

    constructor(property: string, identifier: string, binding: ESBinding | undefined = undefined)
    {
        super();

        this.property = property;
        this.identifier = identifier;
        this.binding = binding;
    }

    get identifiers() { return this.binding?.identifiers ?? [this.identifier]; }

    clone(): ESPropertyBinding
    {
        return new ESPropertyBinding(this.property, this.identifier, this.binding?.clone());
    }

    toString(): string
    {
        return this.property === this.identifier
            ? this.identifier
            : `${this.property}:${this.identifier}`;
    }
}
