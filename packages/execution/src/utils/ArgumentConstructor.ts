
import UnknownParameter from '../errors/UnknownParameter';
import MissingParameterValue from '../errors/MissingParameterValue';
import InvalidParameterValue from '../errors/InvalidParameterValue';
import UnsupportedParameterType from '../errors/UnsupportedParameterType';

import ArrayParameter from '../models/ArrayParameter';
import DestructuredParameter from '../models/DestructuredParameter';
import NamedParameter from '../models/NamedParameter';
import ObjectParameter from '../models/ObjectParameter';
import type Parameter from '../models/Parameter';

const OPTIONAL_ARGUMENT_PREFIX = '*';
const OPTIONAL_ARGUMENT_PREFIX_LENGTH = OPTIONAL_ARGUMENT_PREFIX.length;
const REST_PARAMETER_PREFIX = '...';

export default class ArgumentConstructor
{
    extract(parameters: Parameter[], args: Map<string, unknown>): unknown[]
    {
        const argsCopy = this.#copyArguments(parameters, args);
        const values: unknown[] = [];

        for (const parameter of parameters)
        {
            const value = this.#extractArgumentValue(parameter, argsCopy);

            if (this.#isRestParameter(parameter))
            {
                // Top-level rest values are spread, so the function receives them as separate arguments.
                // An omitted rest value adds no arguments, so the function receives an empty rest array.
                const restValues = (value ?? []) as unknown[];

                values.push(...restValues);

                continue;
            }

            values.push(value);
        }

        if (argsCopy.size > 0)
        {
            const name = argsCopy.keys().next().value as string;

            throw new UnknownParameter(name);
        }

        return values;
    }

    #copyArguments(parameters: Parameter[], args: Map<string, unknown>): Map<string, unknown>
    {
        const copy = new Map<string, unknown>();

        for (const [key, value] of args)
        {
            if (this.#isOptionalArgument(key))
            {
                const name = this.#getParameterName(key);

                if (this.#containsParameter(parameters, name) === true)
                {
                    copy.set(name, value);
                }

                continue;
            }

            copy.set(key, value);
        }

        return copy;
    }

    #isOptionalArgument(argument: string): boolean
    {
        return argument.startsWith(OPTIONAL_ARGUMENT_PREFIX);
    }

    #getParameterName(argument: string): string
    {
        return argument.substring(OPTIONAL_ARGUMENT_PREFIX_LENGTH);
    }

    #containsParameter(parameters: Parameter[], name: string): boolean
    {
        return parameters.find(parameter => parameter.name === name) !== undefined;
    }

    #extractArgumentValue(parameter: Parameter, args: Map<string, unknown>, parent?: Parameter, inOptionalParent = false): unknown
    {
        if (parameter instanceof NamedParameter)
        {
            return this.#extractNamedArgumentValue(parameter, args, parent, inOptionalParent);
        }

        if (parameter instanceof DestructuredParameter)
        {
            return this.#extractDestructedArgumentValue(parameter, args, inOptionalParent);
        }

        // For example a parameter instance from another (bundled) copy of this package
        throw new UnsupportedParameterType(parameter.name);
    }

    #extractNamedArgumentValue(parameter: NamedParameter, args: Map<string, unknown>, parent: Parameter | undefined, inOptionalParent: boolean): unknown
    {
        const value = args.get(parameter.name);

        if (this.#isMissingParameterValue(parameter, value, inOptionalParent))
        {
            throw new MissingParameterValue(parameter.name);
        }
        else if (this.#isInvalidRestParameter(parameter, value, parent))
        {
            throw new InvalidParameterValue(parameter.name);
        }

        args.delete(parameter.name);

        return value;
    }

    #extractDestructedArgumentValue(parameter: DestructuredParameter, args: Map<string, unknown>, inOptionalParent: boolean): unknown
    {
        return parameter instanceof ArrayParameter
            ? this.#extractArrayArgumentValue(parameter, args, inOptionalParent)
            : this.#extractObjectArgumentValue(parameter, args, inOptionalParent);
    }

    #extractArrayArgumentValue(parameter: ArrayParameter, args: Map<string, unknown>, inOptionalParent: boolean): unknown[] | undefined
    {
        const values = this.#extractVariableValues(parameter, args, inOptionalParent);

        return values !== undefined ? Object.values(values) : undefined;
    }

    #extractObjectArgumentValue(parameter: ObjectParameter, args: Map<string, unknown>, inOptionalParent: boolean): Record<string, unknown> | undefined
    {
        return this.#extractVariableValues(parameter, args, inOptionalParent);
    }

    #extractVariableValues(parameter: DestructuredParameter, args: Map<string, unknown>, inOptionalParent: boolean): Record<string, unknown> | undefined
    {
        // The variables may be omitted when this parameter, or any of its ancestors, is optional
        const variablesInOptionalParent = inOptionalParent || parameter.isOptional;
        const useIndex = parameter instanceof ArrayParameter;
        const values: Record<string, unknown> = {};
        const missingValues: string[] = [];

        let containsValues = false;
        let index = 0;

        for (const variable of parameter.variables)
        {
            const value = this.#extractArgumentValue(variable, args, parameter, variablesInOptionalParent);

            if (value !== undefined)
            {
                containsValues = true;
            }
            else if (variable.isOptional === false)
            {
                missingValues.push(variable.name);
            }

            if (this.#isRestParameter(variable))
            {
                // Rest values are merged, so the function destructures them into its rest variable.
                // A rest variable is always the last one, so the index doesn't need to be updated.
                this.#mergeRestValues(values, value, useIndex, index);

                continue;
            }

            const key = useIndex ? index++ : variable.name;

            values[key] = value;
        }

        if (containsValues === true && missingValues.length > 0)
        {
            throw new MissingParameterValue(missingValues[0]);
        }

        return containsValues ? values : undefined;
    }

    #mergeRestValues(values: Record<string, unknown>, restValue: unknown, useIndex: boolean, index: number): void
    {
        if (restValue === undefined)
        {
            return;
        }

        if (useIndex)
        {
            for (const value of restValue as unknown[])
            {
                values[index++] = value;
            }

            return;
        }

        for (const [key, value] of Object.entries(restValue as Record<string, unknown>))
        {
            // Named variables take precedence, because a rest variable never holds the destructured properties
            if (key in values) continue;

            values[key] = value;
        }
    }

    #isMissingParameterValue(parameter: Parameter, value: unknown, inOptionalParent: boolean): boolean
    {
        if (value !== undefined)
        {
            return false;
        }

        return parameter.isOptional === false
            && inOptionalParent === false;
    }

    #isInvalidRestParameter(parameter: Parameter, value: unknown, parent?: Parameter): boolean
    {
        if (this.#isRestParameter(parameter) === false || value === undefined)
        {
            return false;
        }

        // No instanceof checks, because values can come from another realm or have no prototype (deserialized)
        return (parent === undefined && Array.isArray(value) === false)
            || (parent instanceof ArrayParameter && Array.isArray(value) === false)
            || (parent instanceof ObjectParameter && this.#isObject(value) === false);
    }

    #isObject(value: unknown): boolean
    {
        return typeof value === 'object' && value !== null;
    }

    #isRestParameter(parameter: Parameter): boolean
    {
        return parameter.name.startsWith(REST_PARAMETER_PREFIX);
    }
}
