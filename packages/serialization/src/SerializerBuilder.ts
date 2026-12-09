
import Serializer from './Serializer';
import ArraySerializer from './serializers/ArraySerializer';
import BigIntSerializer from './serializers/BigIntSerializer';
import BufferSerializer from './serializers/BufferSerializer';
import ClassSerializer from './serializers/ClassSerializer';
import DateSerializer from './serializers/DateSerializer';
import ErrorSerializer from './serializers/ErrorSerializer';
import MapSerializer from './serializers/MapSerializer';
import ObjectSerializer from './serializers/ObjectSerializer';
import PrimitiveSerializer from './serializers/PrimitiveSerializer';
import RegExpSerializer from './serializers/RegExpSerializer';
import SetSerializer from './serializers/SetSerializer';
import TemporalSerializer from './serializers/TemporalSerializer';
import TypedArraySerializer from './serializers/TypedArraySerializer';
import UrlSerializer from './serializers/UrlSerializer';

import type ClassResolver from './interfaces/ClassResolver';

export default class SerializerBuilder
{
    public static build(classResolver?: ClassResolver): Serializer
    {
        const serializer = new Serializer();

        serializer.addSerializer(new PrimitiveSerializer());
        serializer.addSerializer(new ObjectSerializer());

        const classSerializer = classResolver !== undefined
            ? new ClassSerializer(classResolver)
            : undefined;

        if (classSerializer !== undefined)
        {
            serializer.addSerializer(classSerializer);
        }

        serializer.addSerializer(new ErrorSerializer(classSerializer));
        serializer.addSerializer(new RegExpSerializer());
        serializer.addSerializer(new BigIntSerializer());
        serializer.addSerializer(new UrlSerializer());
        serializer.addSerializer(new DateSerializer());
        serializer.addSerializer(new TemporalSerializer());
        serializer.addSerializer(new SetSerializer());
        serializer.addSerializer(new MapSerializer());
        serializer.addSerializer(new ArraySerializer());
        serializer.addSerializer(new TypedArraySerializer());
        serializer.addSerializer(new BufferSerializer());

        return serializer;
    }
}
