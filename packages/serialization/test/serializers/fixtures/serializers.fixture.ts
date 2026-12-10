
import Serializer from '../../../src/Serializer';
import ArraySerializer from '../../../src/serializers/ArraySerializer';
import BigIntSerializer from '../../../src/serializers/BigIntSerializer';
import BufferSerializer from '../../../src/serializers/BufferSerializer';
import ClassSerializer from '../../../src/serializers/ClassSerializer';
import DateSerializer from '../../../src/serializers/DateSerializer';
import ErrorSerializer from '../../../src/serializers/ErrorSerializer';
import MapSerializer from '../../../src/serializers/MapSerializer';
import ObjectSerializer from '../../../src/serializers/ObjectSerializer';
import PrimitiveSerializer from '../../../src/serializers/PrimitiveSerializer';
import RegExpSerializer from '../../../src/serializers/RegExpSerializer';
import SetSerializer from '../../../src/serializers/SetSerializer';
import TemporalSerializer from '../../../src/serializers/TemporalSerializer';
import TypedArraySerializer from '../../../src/serializers/TypedArraySerializer';
import UrlSerializer from '../../../src/serializers/UrlSerializer';

import type ValueSerializer from '../../../src/ValueSerializer';

import { classResolver } from './classResolver.fixture';
import { ORDERING } from './ordering.fixture';

// A serializer that recurses needs a parent with the serializers for its nested values.
// The last one added is matched first (see Serializer.addSerializer), so the order matters.
function addToParent(...serializers: ValueSerializer[]): void
{
    const parent = new Serializer();

    serializers.forEach(serializer => parent.addSerializer(serializer));
}

const arraySerializer = new ArraySerializer();
addToParent(arraySerializer, new PrimitiveSerializer());

const classSerializer = new ClassSerializer(classResolver);
addToParent(classSerializer, new PrimitiveSerializer(), new ArraySerializer());

const errorSerializer = new ErrorSerializer();
addToParent(errorSerializer, new PrimitiveSerializer(), new MapSerializer());

// Custom errors are constructed by a class serializer, which needs its own parent.
// The error serializer is added last, so it's matched before the class serializer.
const customErrorClassSerializer = new ClassSerializer(classResolver);
const customErrorSerializer = new ErrorSerializer(customErrorClassSerializer);
addToParent(new PrimitiveSerializer(), customErrorClassSerializer, customErrorSerializer);

const mapSerializer = new MapSerializer();
addToParent(mapSerializer, new PrimitiveSerializer());

const objectSerializer = new ObjectSerializer();
addToParent(objectSerializer, new PrimitiveSerializer());

const setSerializer = new SetSerializer();
addToParent(setSerializer, new PrimitiveSerializer());

// Deserialize their nested values with the recording serializer, to check the order
const orderedArraySerializer = new ArraySerializer();
const orderedClassSerializer = new ClassSerializer(classResolver);
const orderedErrorSerializer = new ErrorSerializer();
const orderedSetSerializer = new SetSerializer();
addToParent(new PrimitiveSerializer(), orderedArraySerializer, orderedClassSerializer, orderedErrorSerializer, orderedSetSerializer, ORDERING.RECORDER);

export const SERIALIZERS =
{
    ARRAY: arraySerializer,
    BIG_INT: new BigIntSerializer(),
    BUFFER: new BufferSerializer(),
    CLASS: classSerializer,
    CUSTOM_ERROR: customErrorSerializer,
    DATE: new DateSerializer(),
    ERROR: errorSerializer,
    MAP: mapSerializer,
    OBJECT: objectSerializer,
    ORDERED_ARRAY: orderedArraySerializer,
    ORDERED_CLASS: orderedClassSerializer,
    ORDERED_ERROR: orderedErrorSerializer,
    ORDERED_SET: orderedSetSerializer,
    PRIMITIVE: new PrimitiveSerializer(),
    REG_EXP: new RegExpSerializer(),
    SET: setSerializer,
    TEMPORAL: new TemporalSerializer(),
    TYPED_ARRAY: new TypedArraySerializer(),
    URL: new UrlSerializer()
};
