
import ValueSerializer from '../ValueSerializer';

export default class PrimitiveSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return this.#isPrimitive(value);
    }

    canDeserialize(value: unknown): boolean
    {
        return this.#isPrimitive(value);
    }
    
    async serialize(primitive: unknown): Promise<unknown>
    {
        return primitive;
    }

    async deserialize(primitive: unknown): Promise<unknown>
    {
        return primitive;
    }

    #isPrimitive(value: unknown): boolean
    {
        // An instanceof check would also pass objects without the Object prototype (like
        // Object.create(null) or objects from another realm) through unserialized.

        return value === null
            || (typeof value !== 'object' && typeof value !== 'function');
    }
}
