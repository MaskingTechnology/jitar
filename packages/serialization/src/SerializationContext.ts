
// Tracks the objects on the path of a single (de)serialization call. A serializer instance is shared
// and its calls run concurrently, so this state travels with the call instead of living on the instance.
// Entering an object creates a new context, so sibling values that are (de)serialized in parallel
// never see each other's objects.

export default class SerializationContext
{
    readonly #parent?: SerializationContext;
    readonly #value?: object;
    readonly #depth: number;

    constructor(parent?: SerializationContext, value?: object)
    {
        this.#parent = parent;
        this.#value = value;
        this.#depth = parent === undefined ? 0 : parent.depth + 1;
    }

    get depth() { return this.#depth; }

    contains(value: object): boolean
    {
        // The path is limited by the maximum depth, so walking it is cheap.

        if (this.#value === value)
        {
            return true;
        }

        return this.#parent?.contains(value) ?? false;
    }

    enter(value: object): SerializationContext
    {
        return new SerializationContext(this, value);
    }
}
