
import { describe, expect, it } from 'vitest';

import ClassNotResolvable from '../../src/errors/ClassNotResolvable';
import InvalidClass from '../../src/errors/InvalidClass';

import { CONTEXTS, ERRORS, ORDERING, SERIALIZERS } from './fixtures';

const serializer = SERIALIZERS.ERROR;
const customSerializer = SERIALIZERS.CUSTOM_ERROR;
const orderedSerializer = SERIALIZERS.ORDERED_ERROR;
const context = CONTEXTS.ROOT;
const recorder = ORDERING.RECORDER;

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

        it('should tell it can serialize a custom error with a class serializer', () =>
        {
            const supportsCustomError = customSerializer.canSerialize(ERRORS.MESSAGE_CUSTOM);
            const supportsBuiltInError = customSerializer.canSerialize(ERRORS.PLAIN);

            expect(supportsCustomError).toBeTruthy();
            expect(supportsBuiltInError).toBeTruthy();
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

        it('should tell it cannot deserialize types other than built-in errors', () =>
        {
            const supportsGlobalType = serializer.canDeserialize(ERRORS.GLOBAL_TYPE);
            const supportsInheritedGlobalType = serializer.canDeserialize(ERRORS.INHERITED_GLOBAL_TYPE);
            const supportsNonStringType = serializer.canDeserialize(ERRORS.NON_STRING_TYPE);

            expect(supportsGlobalType).toBeFalsy();
            expect(supportsInheritedGlobalType).toBeFalsy();
            expect(supportsNonStringType).toBeFalsy();
        });

        it('should tell it can deserialize a custom error with a class serializer', () =>
        {
            const supportsCustomError = customSerializer.canDeserialize(ERRORS.MESSAGE_CUSTOM_SERIALIZED);

            expect(supportsCustomError).toBeTruthy();
        });

        it('should tell it cannot deserialize a custom error without a class serializer', () =>
        {
            const supportsCustomError = serializer.canDeserialize(ERRORS.MESSAGE_CUSTOM_SERIALIZED);

            expect(supportsCustomError).toBeFalsy();
        });

        it('should tell it cannot deserialize an invalid custom error instance', () =>
        {
            const supportsInvalidInstance = customSerializer.canDeserialize(ERRORS.INVALID_INSTANCE);

            expect(supportsInvalidInstance).toBeFalsy();
        });
    });

    describe('.serialize(error)', () =>
    {
        it('should serialize an error', async () =>
        {
            const resultPlainError = await serializer.serialize(ERRORS.PLAIN, context);
            const resultEvalError = await serializer.serialize(ERRORS.EVAL, context);
            const resultRangeError = await serializer.serialize(ERRORS.RANGE, context);
            const resultReferenceError = await serializer.serialize(ERRORS.REFERENCE, context);
            const resultSyntaxError = await serializer.serialize(ERRORS.SYNTAX, context);
            const resultTypeError = await serializer.serialize(ERRORS.TYPE, context);
            const resultURIError = await serializer.serialize(ERRORS.URI, context);

            expect(resultPlainError).toStrictEqual(ERRORS.PLAIN_SERIALIZED);
            expect(resultEvalError).toStrictEqual(ERRORS.EVAL_SERIALIZED);
            expect(resultRangeError).toStrictEqual(ERRORS.RANGE_SERIALIZED);
            expect(resultReferenceError).toStrictEqual(ERRORS.REFERENCE_SERIALIZED);
            expect(resultSyntaxError).toStrictEqual(ERRORS.SYNTAX_SERIALIZED);
            expect(resultTypeError).toStrictEqual(ERRORS.TYPE_SERIALIZED);
            expect(resultURIError).toStrictEqual(ERRORS.URI_SERIALIZED);
        });

        it('should not serialize the stack', async () =>
        {
            const resultPlainError = await serializer.serialize(ERRORS.PLAIN, context);
            const resultMessageError = await customSerializer.serialize(ERRORS.MESSAGE_CUSTOM, context);

            expect(ERRORS.PLAIN.stack).toBeDefined();
            expect(resultPlainError).not.toHaveProperty('stack');
            expect(resultMessageError).not.toHaveProperty('stack');
            expect(resultMessageError.instance?.fields).not.toHaveProperty('stack');
        });

        it('should serialize an error with its cause', async () =>
        {
            const resultCausedError = await serializer.serialize(ERRORS.CAUSED, context);
            const resultErrorCausedError = await serializer.serialize(ERRORS.ERROR_CAUSED, context);
            const resultMapCausedError = await serializer.serialize(ERRORS.MAP_CAUSED, context);

            expect(resultCausedError).toStrictEqual(ERRORS.CAUSED_SERIALIZED);
            expect(resultErrorCausedError).toStrictEqual(ERRORS.ERROR_CAUSED_SERIALIZED);
            expect(resultMapCausedError).toStrictEqual(ERRORS.MAP_CAUSED_SERIALIZED);
        });

        it('should serialize an aggregate error with its errors', async () =>
        {
            const resultAggregateError = await serializer.serialize(ERRORS.AGGREGATE, context);

            expect(resultAggregateError).toStrictEqual(ERRORS.AGGREGATE_SERIALIZED);
        });

        it('should serialize a custom error with its class instance', async () =>
        {
            const resultMessageError = await customSerializer.serialize(ERRORS.MESSAGE_CUSTOM, context);
            const resultDefaultMessageError = await customSerializer.serialize(ERRORS.DEFAULT_MESSAGE_CUSTOM, context);
            const resultCodeError = await customSerializer.serialize(ERRORS.CODE_CUSTOM, context);

            expect(resultMessageError).toStrictEqual(ERRORS.MESSAGE_CUSTOM_SERIALIZED);
            expect(resultDefaultMessageError).toStrictEqual(ERRORS.DEFAULT_MESSAGE_CUSTOM_SERIALIZED);
            expect(resultCodeError).toStrictEqual(ERRORS.CODE_CUSTOM_SERIALIZED);
        });

        it('should serialize a custom error with its cause', async () =>
        {
            const resultCausedError = await customSerializer.serialize(ERRORS.CAUSED_CUSTOM, context);

            expect(resultCausedError).toStrictEqual(ERRORS.CAUSED_CUSTOM_SERIALIZED);
        });

        it('should throw when the custom error class can not be resolved', async () =>
        {
            const promise = customSerializer.serialize(ERRORS.CUSTOM, context);

            await expect(promise).rejects.toEqual(new ClassNotResolvable('CustomError'));
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize an error', async () =>
        {
            const resultPlainError = await serializer.deserialize(ERRORS.PLAIN_SERIALIZED, context);
            const resultEvalError = await serializer.deserialize(ERRORS.EVAL_SERIALIZED, context);
            const resultRangeError = await serializer.deserialize(ERRORS.RANGE_SERIALIZED, context);
            const resultReferenceError = await serializer.deserialize(ERRORS.REFERENCE_SERIALIZED, context);
            const resultSyntaxError = await serializer.deserialize(ERRORS.SYNTAX_SERIALIZED, context);
            const resultTypeError = await serializer.deserialize(ERRORS.TYPE_SERIALIZED, context);
            const resultURIError = await serializer.deserialize(ERRORS.URI_SERIALIZED, context);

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
            const resultCausedError = await serializer.deserialize(ERRORS.CAUSED_SERIALIZED, context);
            const resultErrorCausedError = await serializer.deserialize(ERRORS.ERROR_CAUSED_SERIALIZED, context);
            const resultMapCausedError = await serializer.deserialize(ERRORS.MAP_CAUSED_SERIALIZED, context);

            expect(resultCausedError).toStrictEqual(ERRORS.CAUSED);
            expect(resultErrorCausedError).toStrictEqual(ERRORS.ERROR_CAUSED);
            expect(resultErrorCausedError.cause).toStrictEqual(ERRORS.ERROR_CAUSED.cause);
            expect(resultMapCausedError).toStrictEqual(ERRORS.MAP_CAUSED);
            expect(resultMapCausedError.cause).toStrictEqual(ERRORS.MAP_CAUSED.cause);
        });

        it('should keep the cause of an error after a JSON round trip', async () =>
        {
            const serialized = await serializer.serialize(ERRORS.ERROR_CAUSED, context);
            const transported = JSON.parse(JSON.stringify(serialized));
            const resultErrorCausedError = await serializer.deserialize(transported, context);

            expect(resultErrorCausedError.cause).toBeInstanceOf(Error);
            expect((resultErrorCausedError.cause as Error).message).toBe((ERRORS.ERROR_CAUSED.cause as Error).message);
        });

        it('should not create a cause property for an error without a cause', async () =>
        {
            const resultPlainError = await serializer.deserialize(ERRORS.PLAIN_SERIALIZED, context);

            expect(Object.hasOwn(resultPlainError, 'cause')).toBeFalsy();
        });

        it('should deserialize an aggregate error with its errors', async () =>
        {
            const resultAggregateError = await serializer.deserialize(ERRORS.AGGREGATE_SERIALIZED, context);

            expect(resultAggregateError).toBeInstanceOf(AggregateError);
            expect(resultAggregateError.message).toBe(ERRORS.AGGREGATE.message);
            expect((resultAggregateError as AggregateError).errors).toStrictEqual(ERRORS.AGGREGATE.errors);
        });

        it('should not take over a serialized stack', async () =>
        {
            const resultStackedError = await serializer.deserialize(ERRORS.STACKED_SERIALIZED, context);
            const resultStackedCustomError = await customSerializer.deserialize(ERRORS.STACKED_CUSTOM_SERIALIZED, context);

            expect(resultStackedError.stack).not.toContain(ERRORS.SERVER_STACK);
            expect(resultStackedCustomError.stack).not.toContain(ERRORS.SERVER_STACK);
        });

        it('should deserialize a custom error with its message', async () =>
        {
            const resultMessageError = await customSerializer.deserialize(ERRORS.MESSAGE_CUSTOM_SERIALIZED, context);
            const resultDefaultMessageError = await customSerializer.deserialize(ERRORS.DEFAULT_MESSAGE_CUSTOM_SERIALIZED, context);
            const resultCodeError = await customSerializer.deserialize(ERRORS.CODE_CUSTOM_SERIALIZED, context);

            expect(resultMessageError).toBeInstanceOf(ERRORS.MessageError);
            expect(resultMessageError.message).toBe(ERRORS.MESSAGE_CUSTOM.message);
            expect(resultDefaultMessageError).toBeInstanceOf(ERRORS.DefaultMessageError);
            expect(resultDefaultMessageError.message).toBe(ERRORS.DEFAULT_MESSAGE_CUSTOM.message);
            expect(resultCodeError).toBeInstanceOf(ERRORS.CodeError);
            expect(resultCodeError.message).toBe(ERRORS.CODE_CUSTOM.message);
            expect((resultCodeError as InstanceType<typeof ERRORS.CodeError>).code).toBe(ERRORS.CODE_CUSTOM.code);
        });

        it('should deserialize a custom error with its cause', async () =>
        {
            const resultCausedError = await customSerializer.deserialize(ERRORS.CAUSED_CUSTOM_SERIALIZED, context);

            expect(resultCausedError).toBeInstanceOf(ERRORS.MessageError);
            expect(resultCausedError.cause).toBeInstanceOf(Error);
            expect(resultCausedError.cause).toStrictEqual(ERRORS.CAUSED_CUSTOM.cause);
        });

        it('should keep the message of a custom error after a JSON round trip', async () =>
        {
            const serialized = await customSerializer.serialize(ERRORS.MESSAGE_CUSTOM, context);
            const transported = JSON.parse(JSON.stringify(serialized));
            const resultMessageError = await customSerializer.deserialize(transported, context);

            expect(resultMessageError).toBeInstanceOf(ERRORS.MessageError);
            expect(resultMessageError.message).toBe(ERRORS.MESSAGE_CUSTOM.message);
        });

        it('should throw when the custom error instance is not an error', async () =>
        {
            const promise = customSerializer.deserialize(ERRORS.NON_ERROR_INSTANCE_SERIALIZED, context);

            await expect(promise).rejects.toEqual(new InvalidClass('Data'));
        });

        it('should deserialize the errors of an aggregate error one after another', async () =>
        {
            recorder.clear();

            const result = await orderedSerializer.deserialize(ORDERING.AGGREGATE_ERROR_SERIALIZED, context) as AggregateError;

            expect(result.errors).toStrictEqual([1, 2]);
            expect(recorder.events).toStrictEqual(ORDERING.SEQUENTIAL_EVENTS);
        });
    });
});
