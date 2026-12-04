
import Serializer from '../../src/Serializer';

import { FirstSerializer, SecondSerializer, StringSerializer, VALUE_SERIALIZERS } from './valueSerializers.fixture';

const overrideSerializer = new Serializer();
overrideSerializer.addSerializer(new FirstSerializer());
overrideSerializer.addSerializer(new SecondSerializer());

const typeSerializer = new Serializer();
typeSerializer.addSerializer(VALUE_SERIALIZERS.CHILD);
typeSerializer.addSerializer(new StringSerializer());

export const SERIALIZERS =
{
    OVERRIDE: overrideSerializer,
    TYPE: typeSerializer
};
