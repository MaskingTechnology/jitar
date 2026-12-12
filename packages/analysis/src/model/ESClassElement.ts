
export default abstract class ESClassElement
{
    key: string;

    // Static elements belong to the class itself, the others to its instances
    isStatic: boolean;

    // Private elements have a private name (#name), which is only accessible within the class
    isPrivate: boolean;

    constructor(key: string, isStatic: boolean, isPrivate: boolean)
    {
        this.key = key;
        this.isStatic = isStatic;
        this.isPrivate = isPrivate;
    }

    is(key: string): boolean
    {
        return this.key === key;
    }

    abstract clone(): ESClassElement;

    abstract toString(): string;
}
