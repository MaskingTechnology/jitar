
export default class ESIdentifierBinding
{
    readonly kind = 'identifier';

    identifier: string;

    constructor(identifier: string)
    {
        this.identifier = identifier;
    }

    // The names of all variables declared by the binding
    get identifiers() { return [this.identifier]; }

    clone(): ESIdentifierBinding
    {
        return new ESIdentifierBinding(this.identifier);
    }

    toString(): string
    {
        return this.identifier;
    }
}
