
import ParentSerializerNotSet from './errors/ParentSerializerNotSet';

import type SerializationContext from './SerializationContext';
import type Serializer from './Serializer';

export default abstract class ValueSerializer
{
    #parent?: Serializer;

    set parent(parent: Serializer) { this.#parent = parent; }

    abstract canSerialize(value: unknown): boolean;

    abstract canDeserialize(value: unknown): boolean;

    abstract serialize(value: unknown, context: SerializationContext): Promise<unknown>;

    abstract deserialize(value: unknown, context: SerializationContext): Promise<unknown>;

    // The context must be passed on, so cyclic references and the nesting depth are tracked over the whole value.
    // Both methods are async, so a missing parent rejects like every other (de)serialization error.

    async serializeOther(value: unknown, context: SerializationContext): Promise<unknown>
    {
        if (this.#parent === undefined)
        {
            throw new ParentSerializerNotSet();
        }

        return this.#parent.serialize(value, context);
    }

    async deserializeOther(value: unknown, context: SerializationContext): Promise<unknown>
    {
        if (this.#parent === undefined)
        {
            throw new ParentSerializerNotSet();
        }

        return this.#parent.deserialize(value, context);
    }
}
