
export default abstract class ESClassElement
{
    identifier: string;

    // Static elements belong to the class itself, the others to its instances
    isStatic: boolean;

    // Private elements have a private name (#name), which is only accessible within the class
    isPrivate: boolean;

    constructor(identifier: string, isStatic: boolean, isPrivate: boolean)
    {
        this.identifier = identifier;
        this.isStatic = isStatic;
        this.isPrivate = isPrivate;
    }

    is(identifier: string): boolean
    {
        return this.identifier === identifier;
    }

    abstract clone(): ESClassElement;

    abstract toString(): string;
}
