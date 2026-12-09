
import SerializationContext from './SerializationContext';
import CyclicReferenceFound from './errors/CyclicReferenceFound';
import MaximumDepthExceeded from './errors/MaximumDepthExceeded';
import MaximumInputDepthExceeded from './errors/MaximumInputDepthExceeded';
import NoDeserializerFound from './errors/NoDeserializerFound';
import NoSerializerFound from './errors/NoSerializerFound';

import type ValueSerializer from './ValueSerializer';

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

        return serializer.serialize(value, this.#enter(value, context, MaximumDepthExceeded));
    }

    async deserialize(value: unknown, context = new SerializationContext()): Promise<unknown>
    {
        const serializer = this.#serializers.find(serializer => serializer.canDeserialize(value));

        if (serializer === undefined)
        {
            throw new NoDeserializerFound(typeof value);
        }

        return serializer.deserialize(value, this.#enter(value, context, MaximumInputDepthExceeded));
    }

    // Serialized values are from the server itself, deserialized values from the request (input).
    // So exceeding the depth on serialization is a server error, and on deserialization a bad request.

    #enter(value: unknown, context: SerializationContext, DepthError: new (maximumDepth: number) => Error): SerializationContext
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
            throw new DepthError(this.#maximumDepth);
        }

        return context.enter(value);
    }
}
