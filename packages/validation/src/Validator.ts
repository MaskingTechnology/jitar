
import type ValidationResult from './types/ValidationResult';
import type ValidationScheme from './types/ValidationScheme';
import type { EnumValidation, FieldValidation, GroupValidation, ListValidation, NumberValidation } from './types/ValidationScheme';

type Data = Record<string, unknown>;

export default class Validator
{
    validate(data: unknown, scheme: ValidationScheme): ValidationResult
    {
        if (this.#isObject(data) === false)
        {
            return { valid: false, errors: ['Data is not an object'] };
        }

        const errors: string[] = [];

        this.#validateData('', data, scheme, errors);

        const valid = errors.length === 0;

        return { valid, errors };
    }

    #validateData(key: string, data: Data, scheme: ValidationScheme, errors: string[]): void
    {
        this.#validateKeys(key, data, scheme, errors);
        this.#validateValues(key, data, scheme, errors);
    }

    #validateKeys(key: string, data: Data, scheme: ValidationScheme, errors: string[]): void
    {
        const dataKeys = Object.keys(data);
        const schemeKeys = Object.keys(scheme);

        for (const dataKey of dataKeys)
        {
            if (schemeKeys.includes(dataKey) === false)
            {
                const absoluteKey = this.#composeKey(key, dataKey);

                errors.push(`Unknown field '${absoluteKey}'`);
            }
        }
    }

    #validateValues(key: string, data: Data, scheme: ValidationScheme, errors: string[]): void
    {
        const valueKeys = Object.keys(scheme);

        for (const valueKey of valueKeys)
        {
            const absoluteKey = this.#composeKey(key, valueKey);
            const fieldScheme = scheme[valueKey];
            const value = data[valueKey];

            this.#validateValue(absoluteKey, value, fieldScheme, errors);
        }
    }

    #validateValue(key: string, value: unknown, scheme: FieldValidation, errors: string[]): void
    {
        if (value === undefined)
        {
            if (scheme.required === true)
            {
                errors.push(`Field '${key}' is required`);
            }

            return;
        }

        switch (scheme.type)
        {
            case 'string':
                return this.#validateString(key, value, errors);
            case 'integer':
                return this.#validateInteger(key, value, scheme, errors);
            case 'real':
                return this.#validateReal(key, value, scheme, errors);
            case 'boolean':
                return this.#validateBoolean(key, value, errors);
            case 'url':
                return this.#validateUrl(key, value, errors);
            case 'group':
                return this.#validateGroup(key, value, scheme, errors);
            case 'list':
                return this.#validateList(key, value, scheme, errors);
            case 'enum':
                return this.#validateEnum(key, value, scheme, errors);
        }
    }

    #validateString(key: string, value: unknown, errors: string[]): void
    {
        if (typeof value !== 'string')
        {
            errors.push(`Field '${key}' is not a string`);
        }
    }

    #validateInteger(key: string, value: unknown, scheme: NumberValidation, errors: string[]): void
    {
        if (typeof value !== 'number' || Number.isInteger(value) === false)
        {
            errors.push(`Field '${key}' is not an integer`);

            return;
        }

        this.#validateRange(key, value, scheme, errors);
    }

    #validateReal(key: string, value: unknown, scheme: NumberValidation, errors: string[]): void
    {
        if (typeof value !== 'number')
        {
            errors.push(`Field '${key}' is not a real number`);

            return;
        }

        this.#validateRange(key, value, scheme, errors);
    }

    #validateRange(key: string, value: number, scheme: NumberValidation, errors: string[]): void
    {
        if (scheme.minimum !== undefined && value < scheme.minimum)
        {
            errors.push(`Field '${key}' is less than ${scheme.minimum}`);
        }

        if (scheme.maximum !== undefined && value > scheme.maximum)
        {
            errors.push(`Field '${key}' is greater than ${scheme.maximum}`);
        }
    }

    #validateBoolean(key: string, value: unknown, errors: string[]): void
    {
        if (typeof value !== 'boolean')
        {
            errors.push(`Field '${key}' is not a boolean`);
        }
    }

    #validateUrl(key: string, value: unknown, errors: string[]): void
    {
        if (typeof value !== 'string' || this.#isHttpUrl(value) === false)
        {
            errors.push(`Field '${key}' is not a valid URL`);
        }
    }

    #validateGroup(key: string, value: unknown, scheme: GroupValidation, errors: string[]): void
    {
        if (this.#isObject(value) === false)
        {
            errors.push(`Field '${key}' is not an object`);

            return;
        }

        this.#validateData(key, value, scheme.fields, errors);
    }

    #validateList(key: string, value: unknown, scheme: ListValidation, errors: string[]): void
    {
        if (Array.isArray(value) === false)
        {
            errors.push(`Field '${key}' is not a list`);

            return;
        }

        const itemScheme: FieldValidation = { ...scheme.items, required: true };

        for (const [itemIndex, itemValue] of value.entries())
        {
            const itemKey = this.#composeKey(key, String(itemIndex));

            this.#validateValue(itemKey, itemValue, itemScheme, errors);
        }
    }

    #validateEnum(key: string, value: unknown, scheme: EnumValidation, errors: string[]): void
    {
        if (scheme.options.includes(value) === false)
        {
            const options = scheme.options.map(option => String(option));

            errors.push(`Field '${key}' is not one of: ${options.join(', ')}`);
        }
    }

    #isObject(value: unknown): value is Data
    {
        return typeof value === 'object' && value !== null && Array.isArray(value) === false;
    }

    #isHttpUrl(value: string): boolean
    {
        if (URL.canParse(value) === false)
        {
            return false;
        }

        const protocol = new URL(value).protocol;

        return protocol === 'http:' || protocol === 'https:';
    }

    #composeKey(parent: string, key: string): string
    {
        return parent === '' ? key : `${parent}.${key}`;
    }
}
