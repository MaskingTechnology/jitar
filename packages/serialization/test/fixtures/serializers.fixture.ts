
import Serializer from '../../src/Serializer';
import ArraySerializer from '../../src/serializers/ArraySerializer';
import MapSerializer from '../../src/serializers/MapSerializer';
import ObjectSerializer from '../../src/serializers/ObjectSerializer';
import PrimitiveSerializer from '../../src/serializers/PrimitiveSerializer';

import { NESTING } from './nesting.fixture';
import { FirstSerializer, SecondSerializer, StringSerializer, VALUE_SERIALIZERS } from './valueSerializers.fixture';

const overrideSerializer = new Serializer();
overrideSerializer.addSerializer(new FirstSerializer());
overrideSerializer.addSerializer(new SecondSerializer());

const typeSerializer = new Serializer();
typeSerializer.addSerializer(VALUE_SERIALIZERS.CHILD);
typeSerializer.addSerializer(new StringSerializer());

// Uses a small maximum depth, so the limit can be reached with readable fixtures
const limitedSerializer = new Serializer(NESTING.MAXIMUM_DEPTH);
limitedSerializer.addSerializer(new PrimitiveSerializer());
limitedSerializer.addSerializer(new ObjectSerializer());
limitedSerializer.addSerializer(new MapSerializer());
limitedSerializer.addSerializer(new ArraySerializer());

export const SERIALIZERS =
{
    OVERRIDE: overrideSerializer,
    TYPE: typeSerializer,
    LIMITED: limitedSerializer
};
