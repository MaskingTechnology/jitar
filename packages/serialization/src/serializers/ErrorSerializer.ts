
import ValueSerializer from '../ValueSerializer';
import InvalidClass from '../errors/InvalidClass';

import type SerializationContext from '../SerializationContext';
import type SerializedClass from '../types/serialized/SerializedClass';
import type SerializedError from '../types/serialized/SerializedError';
import type ClassSerializer from './ClassSerializer';

type BuiltInErrorConstructor = AggregateErrorConstructor | ErrorConstructor;

// The allow-list of types that can be deserialized, so input can't construct any other global.
// Ordered from most to least specific, so the first match is the nearest built-in ancestor.
const BUILT_IN_ERRORS: BuiltInErrorConstructor[] = [AggregateError, EvalError, RangeError, ReferenceError, SyntaxError, TypeError, URIError, Error];

// Own properties set by the native Error constructors. They are not members of the
// class model, so the class serializer can't restore them and this serializer owns them.
const NATIVE_PROPERTIES = ['stack', 'message', 'cause'];

export default class ErrorSerializer extends ValueSerializer
{
    readonly #classSerializer?: ClassSerializer;

    constructor(classSerializer?: ClassSerializer)
    {
        super();

        this.#classSerializer = classSerializer;
    }

    canSerialize(value: unknown): boolean
    {
        // Custom errors can only be serialized when there's a class serializer to construct them.

        return value instanceof Error
            && (this.#isBuiltIn(value) || this.#classSerializer !== undefined);
    }

    canDeserialize(value: unknown): boolean
    {
        const error = value as SerializedError;

        return error instanceof Object
            && error.serialized === true
            && error.name === 'Error'
            && this.#findBuiltIn(error.type) !== undefined
            && (error.errors === undefined || Array.isArray(error.errors))
            && (error.instance === undefined || this.#classSerializer?.canDeserialize(error.instance) === true);
    }

    async serialize(error: Error, context: SerializationContext): Promise<SerializedError>
    {
        // The stack is never serialized: it exposes server file paths, dependency names and code structure.

        const serialized: SerializedError = {
            serialized: true,
            name: 'Error',
            type: this.#getBuiltInType(error),
            message: error.message,
            cause: await this.serializeOther(error.cause, context)
        };

        if (error instanceof AggregateError)
        {
            serialized.errors = await this.#serializeErrors(error.errors, context);
        }

        if (this.#isBuiltIn(error) === false && this.#classSerializer !== undefined)
        {
            serialized.instance = await this.#serializeInstance(this.#classSerializer, error, context);
        }

        return serialized;
    }

    async deserialize(object: SerializedError, context: SerializationContext): Promise<Error>
    {
        return object.instance !== undefined && this.#classSerializer !== undefined
            ? this.#deserializeCustom(this.#classSerializer, object, object.instance, context)
            : this.#deserializeBuiltIn(object, context);
    }

    #isBuiltIn(error: Error): boolean
    {
        return BUILT_IN_ERRORS.includes(error.constructor as BuiltInErrorConstructor);
    }

    #getBuiltInType(error: Error): string
    {
        // Every error is an instance of Error, the last in the list, so it's always found.

        const clazz = BUILT_IN_ERRORS.find(builtIn => error instanceof builtIn) as BuiltInErrorConstructor;

        return clazz.name;
    }

    #findBuiltIn(type: unknown): BuiltInErrorConstructor | undefined
    {
        return BUILT_IN_ERRORS.find(builtIn => builtIn.name === type);
    }

    #isAggregate(clazz: BuiltInErrorConstructor): clazz is AggregateErrorConstructor
    {
        return clazz === AggregateError;
    }

    async #serializeInstance(classSerializer: ClassSerializer, error: Error, context: SerializationContext): Promise<SerializedClass>
    {
        // The class serializer is called directly, because going through the parent
        // would select this serializer again.

        const instance = await classSerializer.serialize(error, context);

        for (const name of NATIVE_PROPERTIES)
        {
            delete instance.fields[name];
        }

        return instance;
    }

    async #deserializeBuiltIn(object: SerializedError, context: SerializationContext): Promise<Error>
    {
        const cause = await this.deserializeOther(object.cause, context);

        // Passing an undefined cause would still create an own cause property.

        const options = cause !== undefined ? { cause } : undefined;

        // The type is checked by canDeserialize, so it's always found.

        const ErrorClass = this.#findBuiltIn(object.type) as BuiltInErrorConstructor;

        return this.#isAggregate(ErrorClass)
            ? new ErrorClass(await this.#deserializeErrors(object.errors ?? [], context), object.message, options)
            : new ErrorClass(object.message, options);
    }

    async #deserializeCustom(classSerializer: ClassSerializer, object: SerializedError, instance: SerializedClass, context: SerializationContext): Promise<Error>
    {
        const error = await classSerializer.deserialize(instance, context);

        if ((error instanceof Error) === false)
        {
            throw new InvalidClass(instance.key);
        }

        // The constructor may have built a different message (for example a default one),
        // so the native properties are restored after construction.

        this.#setNativeProperty(error, 'message', object.message);

        const cause = await this.deserializeOther(object.cause, context);

        if (cause !== undefined)
        {
            this.#setNativeProperty(error, 'cause', cause);
        }

        return error;
    }

    #setNativeProperty(error: Error, name: string, value: unknown): void
    {
        // Native error properties are non-enumerable, so they are defined the same way.

        Object.defineProperty(error, name, { value, writable: true, enumerable: false, configurable: true });
    }

    async #serializeErrors(errors: unknown[], context: SerializationContext): Promise<unknown[]>
    {
        const values: unknown[] = [];

        for (const error of errors)
        {
            values.push(await this.serializeOther(error, context));
        }

        return values;
    }

    async #deserializeErrors(errors: unknown[], context: SerializationContext): Promise<unknown[]>
    {
        const values: unknown[] = [];

        for (const error of errors)
        {
            values.push(await this.deserializeOther(error, context));
        }

        return values;
    }
}
