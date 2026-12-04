
import { describe, expect, it } from 'vitest';

import Serializer from '../../src/Serializer';
import ErrorSerializer from '../../src/serializers/ErrorSerializer';
import PrimitiveSerializer from '../../src/serializers/PrimitiveSerializer';

import { ERRORS } from './fixtures';

const serializer = new ErrorSerializer();
const parent = new Serializer();

parent.addSerializer(serializer);
parent.addSerializer(new PrimitiveSerializer());

describe('serializers/ErrorSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a built-in error', () =>
        {
            const supportsPlainError = serializer.canSerialize(ERRORS.PLAIN);
            const supportsEvalError = serializer.canSerialize(ERRORS.EVAL);
            const supportsRangeError = serializer.canSerialize(ERRORS.RANGE);
            const supportsReferenceError = serializer.canSerialize(ERRORS.REFERENCE);
            const supportsSyntaxError = serializer.canSerialize(ERRORS.SYNTAX);
            const supportsTypeError = serializer.canSerialize(ERRORS.TYPE);
            const supportsURIError = serializer.canSerialize(ERRORS.URI);
            const supportsAggregateError = serializer.canSerialize(ERRORS.AGGREGATE);

            expect(supportsPlainError).toBeTruthy();
            expect(supportsEvalError).toBeTruthy();
            expect(supportsRangeError).toBeTruthy();
            expect(supportsReferenceError).toBeTruthy();
            expect(supportsSyntaxError).toBeTruthy();
            expect(supportsTypeError).toBeTruthy();
            expect(supportsURIError).toBeTruthy();
            expect(supportsAggregateError).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(ERRORS.NON_OBJECT);
            const supportsCustomError = serializer.canSerialize(ERRORS.CUSTOM);
            const supportsOtherClass = serializer.canSerialize(ERRORS.OTHER_CLASS);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsCustomError).toBeFalsy();
            expect(supportsOtherClass).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize an error', () =>
        {
            const supportsPlainError = serializer.canDeserialize(ERRORS.PLAIN_SERIALIZED);

            expect(supportsPlainError).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(ERRORS.NON_OBJECT);
            const supportsNotSerialized = serializer.canDeserialize(ERRORS.NOT_SERIALIZED);
            const supportsInvalidName = serializer.canDeserialize(ERRORS.INVALID_NAME);
            const supportsInvalidType = serializer.canDeserialize(ERRORS.INVALID_TYPE);
            const supportsInvalidErrors = serializer.canDeserialize(ERRORS.INVALID_ERRORS);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidType).toBeFalsy();
            expect(supportsInvalidErrors).toBeFalsy();
        });
    });

    describe('.serialize(error)', () =>
    {
        it('should serialize an error', async () =>
        {
            const resultPlainError = await serializer.serialize(ERRORS.PLAIN);
            const resultEvalError = await serializer.serialize(ERRORS.EVAL);
            const resultRangeError = await serializer.serialize(ERRORS.RANGE);
            const resultReferenceError = await serializer.serialize(ERRORS.REFERENCE);
            const resultSyntaxError = await serializer.serialize(ERRORS.SYNTAX);
            const resultTypeError = await serializer.serialize(ERRORS.TYPE);
            const resultURIError = await serializer.serialize(ERRORS.URI);

            expect(resultPlainError).toStrictEqual(ERRORS.PLAIN_SERIALIZED);
            expect(resultEvalError).toStrictEqual(ERRORS.EVAL_SERIALIZED);
            expect(resultRangeError).toStrictEqual(ERRORS.RANGE_SERIALIZED);
            expect(resultReferenceError).toStrictEqual(ERRORS.REFERENCE_SERIALIZED);
            expect(resultSyntaxError).toStrictEqual(ERRORS.SYNTAX_SERIALIZED);
            expect(resultTypeError).toStrictEqual(ERRORS.TYPE_SERIALIZED);
            expect(resultURIError).toStrictEqual(ERRORS.URI_SERIALIZED);
        });

        it('should serialize an error with its cause', async () =>
        {
            const resultCausedError = await serializer.serialize(ERRORS.CAUSED);

            expect(resultCausedError).toStrictEqual(ERRORS.CAUSED_SERIALIZED);
        });

        it('should serialize an aggregate error with its errors', async () =>
        {
            const resultAggregateError = await serializer.serialize(ERRORS.AGGREGATE);

            expect(resultAggregateError).toStrictEqual(ERRORS.AGGREGATE_SERIALIZED);
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize an error', async () =>
        {
            const resultPlainError = await serializer.deserialize(ERRORS.PLAIN_SERIALIZED);
            const resultEvalError = await serializer.deserialize(ERRORS.EVAL_SERIALIZED);
            const resultRangeError = await serializer.deserialize(ERRORS.RANGE_SERIALIZED);
            const resultReferenceError = await serializer.deserialize(ERRORS.REFERENCE_SERIALIZED);
            const resultSyntaxError = await serializer.deserialize(ERRORS.SYNTAX_SERIALIZED);
            const resultTypeError = await serializer.deserialize(ERRORS.TYPE_SERIALIZED);
            const resultURIError = await serializer.deserialize(ERRORS.URI_SERIALIZED);

            expect(resultPlainError).toStrictEqual(ERRORS.PLAIN);
            expect(resultEvalError).toStrictEqual(ERRORS.EVAL);
            expect(resultRangeError).toStrictEqual(ERRORS.RANGE);
            expect(resultReferenceError).toStrictEqual(ERRORS.REFERENCE);
            expect(resultSyntaxError).toStrictEqual(ERRORS.SYNTAX);
            expect(resultTypeError).toStrictEqual(ERRORS.TYPE);
            expect(resultURIError).toStrictEqual(ERRORS.URI);
        });

        it('should deserialize an error with its cause', async () =>
        {
            const resultCausedError = await serializer.deserialize(ERRORS.CAUSED_SERIALIZED);

            expect(resultCausedError).toStrictEqual(ERRORS.CAUSED);
        });

        it('should deserialize an aggregate error with its errors', async () =>
        {
            const resultAggregateError = await serializer.deserialize(ERRORS.AGGREGATE_SERIALIZED);

            expect(resultAggregateError).toBeInstanceOf(AggregateError);
            expect(resultAggregateError.message).toBe(ERRORS.AGGREGATE.message);
            expect((resultAggregateError as AggregateError).errors).toStrictEqual(ERRORS.AGGREGATE.errors);
        });
    });
});
