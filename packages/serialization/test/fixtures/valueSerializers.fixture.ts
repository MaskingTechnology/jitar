
import ValueSerializer from '../../src/ValueSerializer';

export class FirstSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean { return true; }

    canDeserialize(value: unknown): boolean { return true; }

    async serialize(value: unknown): Promise<number> { return 1; }

    async deserialize(value: unknown): Promise<number> { return 1; }
}

export class SecondSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean { return true; }

    canDeserialize(value: unknown): boolean { return true; }

    async serialize(value: unknown): Promise<number> { return 2; }

    async deserialize(value: unknown): Promise<number> { return 2; }
}

export class NumberSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean { return typeof value === 'number'; }

    canDeserialize(value: unknown): boolean { return typeof value === 'number'; }

    async serialize(value: number): Promise<number> { return value; }

    async deserialize(value: number): Promise<number> { return value; }
}

export class StringSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean { return typeof value === 'string'; }

    canDeserialize(value: unknown): boolean { return typeof value === 'string'; }

    async serialize(value: string): Promise<string> { return value; }

    async deserialize(value: string): Promise<string> { return value; }
}

// Has no parent, because it is never added to a serializer
const orphanSerializer = new NumberSerializer();

// Gets its parent from the type serializer in the serializers fixture
const childSerializer = new NumberSerializer();

export const VALUE_SERIALIZERS =
{
    ORPHAN: orphanSerializer,
    CHILD: childSerializer
};
