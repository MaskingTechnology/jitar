
import ValueSerializer from '../ValueSerializer';
import SerializedError from '../types/serialized/SerializedError';

export default class ErrorSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        // This serializer only selects built-in Error objects.
        // Custom error objects are serialized by the class serializer.

        if (value instanceof Object === false)
        {
            return false;
        }

        const error = value;

        return error.constructor === Error
            || error.constructor === EvalError
            || error.constructor === RangeError
            || error.constructor === ReferenceError
            || error.constructor === SyntaxError
            || error.constructor === TypeError
            || error.constructor === URIError
            || error.constructor === AggregateError;
    }

    canDeserialize(value: unknown): boolean
    {
        const error = value as SerializedError;

        return error instanceof Object
            && error.serialized === true
            && error.name === 'Error'
            && error.type in globalThis
            && (error.errors === undefined || error.errors instanceof Array);
    }

    async serialize(error: Error): Promise<SerializedError>
    {
        const serialized: SerializedError = {
            serialized: true,
            name: 'Error',
            type: error.constructor.name,
            stack: error.stack,
            message: error.message,
            cause: error.cause
        };

        if (error instanceof AggregateError)
        {
            serialized.errors = await this.#serializeErrors(error.errors);
        }

        return serialized;
    }

    async deserialize(object: SerializedError): Promise<Error>
    {
        const options = { cause: object.cause };

        // The AggregateError has a different constructor signature, with the errors as first argument.

        const error = object.type === 'AggregateError'
            ? new AggregateError(await this.#deserializeErrors(object.errors ?? []), object.message, options)
            : this.#createError(object.type, object.message, options);

        error.stack = object.stack;

        return error;
    }

    #createError(type: string, message: string, options: ErrorOptions): Error
    {
        const clazz = (globalThis as Record<string, unknown>)[type] as (new (message: string, options?: ErrorOptions) => Error);

        return new clazz(message, options);
    }

    async #serializeErrors(errors: unknown[]): Promise<unknown[]>
    {
        const values: unknown[] = [];

        for (const error of errors)
        {
            values.push(await this.serializeOther(error));
        }

        return values;
    }

    async #deserializeErrors(errors: unknown[]): Promise<unknown[]>
    {
        return Promise.all(errors.map(async (error) => this.deserializeOther(error)));
    }
}
