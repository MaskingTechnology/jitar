
import SerializationContext from './SerializationContext';
import ValueSerializer from './ValueSerializer';
import CyclicReferenceFound from './errors/CyclicReferenceFound';
import MaximumDepthExceeded from './errors/MaximumDepthExceeded';
import NoDeserializerFound from './errors/NoDeserializerFound';
import NoSerializerFound from './errors/NoSerializerFound';

const DEFAULT_MAXIMUM_DEPTH = 256;

export default class Serializer
{
    readonly #serializers: ValueSerializer[] = [];
    readonly #maximumDepth: number;

    constructor(maximumDepth = DEFAULT_MAXIMUM_DEPTH)
    {
        this.#maximumDepth = maximumDepth;
    }

    addSerializer(serializer: ValueSerializer): void
    {
        serializer.parent = this;

        // Serializers will be added at the beginning of the array,
        // so that the most specific serializer is used first.

        this.#serializers.unshift(serializer);
    }

    async serialize(value: unknown, context = new SerializationContext()): Promise<unknown>
    {
        const serializer = this.#serializers.find(serializer => serializer.canSerialize(value));

        if (serializer === undefined)
        {
            throw new NoSerializerFound(typeof value);
        }

        return serializer.serialize(value, this.#enter(value, context));
    }

    async deserialize(value: unknown, context = new SerializationContext()): Promise<unknown>
    {
        const serializer = this.#serializers.find(serializer => serializer.canDeserialize(value));

        if (serializer === undefined)
        {
            throw new NoDeserializerFound(typeof value);
        }

        return serializer.deserialize(value, this.#enter(value, context));
    }

    #enter(value: unknown, context: SerializationContext): SerializationContext
    {
        // Only objects can contain other values, so primitives don't need to be tracked.

        if (typeof value !== 'object' || value === null)
        {
            return context;
        }

        if (context.contains(value))
        {
            throw new CyclicReferenceFound(value.constructor?.name ?? typeof value);
        }

        // Without a limit, deeply nested (untrusted) input would exhaust the call stack.

        if (context.depth >= this.#maximumDepth)
        {
            throw new MaximumDepthExceeded(this.#maximumDepth);
        }

        return context.enter(value);
    }
}
