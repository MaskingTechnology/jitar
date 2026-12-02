
export default class ESBindingIdentifier
{
    readonly kind = 'identifier';

    identifier: string;

    constructor(identifier: string)
    {
        this.identifier = identifier;
    }

    // The names of all variables declared by the binding
    get identifiers() { return [this.identifier]; }

    clone(): ESBindingIdentifier
    {
        return new ESBindingIdentifier(this.identifier);
    }

    toString(): string
    {
        return this.identifier;
    }
}
