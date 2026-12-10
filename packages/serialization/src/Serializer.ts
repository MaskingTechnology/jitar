
import SerializationContext from './SerializationContext';
import CyclicReferenceFound from './errors/CyclicReferenceFound';
import MaximumDepthExceeded from './errors/MaximumDepthExceeded';
import MaximumInputDepthExceeded from './errors/MaximumInputDepthExceeded';
import NoDeserializerFound from './errors/NoDeserializerFound';
import NoSerializerFound from './errors/NoSerializerFound';

import type ValueSerializer from './ValueSerializer';
import type Serialized from './types/Serialized';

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
            throw new NoSerializerFound(this.#getTypeName(value));
        }

        return serializer.serialize(value, this.#enter(value, context, MaximumDepthExceeded));
    }

    async deserialize(value: unknown, context = new SerializationContext()): Promise<unknown>
    {
        const serializer = this.#serializers.find(serializer => serializer.canDeserialize(value));

        if (serializer === undefined)
        {
            throw new NoDeserializerFound(this.#getSerializedTypeName(value));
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
            throw new CyclicReferenceFound(this.#getTypeName(value));
        }

        // Without a limit, deeply nested (untrusted) input would exhaust the call stack.

        if (context.depth >= this.#maximumDepth)
        {
            throw new DepthError(this.#maximumDepth);
        }

        return context.enter(value);
    }

    #getTypeName(value: unknown): string
    {
        if (this.#isObject(value) === false)
        {
            return typeof value;
        }

        const constructor = this.#getConstructor(value);

        return this.#isClass(constructor)
            ? (constructor as Function).name
            : typeof value;
    }

    #getSerializedTypeName(value: unknown): string
    {
        return this.#isObject(value) && this.#isSerialized(value)
            ? (value as Serialized).name
            : this.#getTypeName(value);
    }

    #isObject(value: unknown): boolean
    {
        return typeof value === 'object' && value !== null;
    }

    #getConstructor(value: unknown): unknown
    {
        const prototype = Object.getPrototypeOf(value) as { constructor?: unknown } | null;

        return prototype?.constructor;
    }

    #isClass(constructor: unknown): boolean
    {
        return typeof constructor === 'function' && constructor.name !== '';
    }

    #isSerialized(value: unknown): boolean
    {
        const serialized = value as Serialized;
        const name = serialized?.name;

        return Object.hasOwn(serialized, 'serialized') && typeof name === 'string';
    }
}
