
import { describe, expect, it } from 'vitest';

import { Validator } from '../src';

import { DATA, VALIDATION_SCHEMES, VALUES } from './fixtures';

const validator = new Validator();

describe('Validator', () =>
{
    describe('.validate(data, scheme)', () =>
    {
        describe('Valid results', () =>
        {
            it('should be valid with an empty error list', () =>
            {
                const result = validator.validate(DATA.COMPLEX.VALID, VALIDATION_SCHEMES.COMPLEX);

                expect(result.valid).toBeTruthy();
                expect(result.errors).toHaveLength(0);
            });
        });

        describe('Root values', () =>
        {
            const scheme = VALIDATION_SCHEMES.STRING;

            it('should reject null data', () =>
            {
                const result = validator.validate(DATA.ROOT.NULL, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_DATA]);
            });

            it('should reject string data', () =>
            {
                const result = validator.validate(DATA.ROOT.STRING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_DATA]);
            });

            it('should reject array data', () =>
            {
                const result = validator.validate(DATA.ROOT.ARRAY, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_DATA]);
            });
        });

        describe('String values', () =>
        {
            const scheme = VALIDATION_SCHEMES.STRING;

            it('should accept a valid string', () =>
            {
                const result = validator.validate(DATA.STRING.VALID, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid string', () =>
            {
                const result = validator.validate(DATA.STRING.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_STRING]);
            });

            it('should reject a missing required string', () =>
            {
                const result = validator.validate(DATA.STRING.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_STRING]);
            });
        });

        describe('Integer values', () =>
        {
            const scheme = VALIDATION_SCHEMES.INTEGER;

            it('should accept a valid integer', () =>
            {
                const result = validator.validate(DATA.INTEGER.VALID, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid integer', () =>
            {
                const result = validator.validate(DATA.INTEGER.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_INTEGER]);
            });

            it('should reject a number with a fraction', () =>
            {
                const result = validator.validate(DATA.INTEGER.FRACTION, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_INTEGER]);
            });

            it('should reject a missing required integer', () =>
            {
                const result = validator.validate(DATA.INTEGER.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_INTEGER]);
            });
        });

        describe('Real values', () =>
        {
            const scheme = VALIDATION_SCHEMES.REAL;

            it('should accept a valid real', () =>
            {
                const result = validator.validate(DATA.REAL.VALID, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should accept a whole number as real', () =>
            {
                const result = validator.validate(DATA.REAL.WHOLE, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid real', () =>
            {
                const result = validator.validate(DATA.REAL.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_REAL]);
            });

            it('should reject a missing required real', () =>
            {
                const result = validator.validate(DATA.REAL.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_REAL]);
            });
        });

        describe('Ranged integer values', () =>
        {
            const scheme = VALIDATION_SCHEMES.RANGED_INTEGER;

            it('should accept an integer on its bounds', () =>
            {
                const resultMinimum = validator.validate(DATA.RANGED_INTEGER.MINIMUM, scheme);
                const resultMaximum = validator.validate(DATA.RANGED_INTEGER.MAXIMUM, scheme);

                expect(resultMinimum.valid).toBeTruthy();
                expect(resultMaximum.valid).toBeTruthy();
            });

            it('should reject an integer below its minimum', () =>
            {
                const result = validator.validate(DATA.RANGED_INTEGER.BELOW, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INTEGER_BELOW_MINIMUM]);
            });

            it('should reject an integer above its maximum', () =>
            {
                const result = validator.validate(DATA.RANGED_INTEGER.ABOVE, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INTEGER_ABOVE_MAXIMUM]);
            });

            it('should only reject the type of a number with a fraction out of range', () =>
            {
                const result = validator.validate(DATA.RANGED_INTEGER.FRACTION, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_INTEGER]);
            });
        });

        describe('Ranged real values', () =>
        {
            const scheme = VALIDATION_SCHEMES.RANGED_REAL;

            it('should accept a real on its bounds', () =>
            {
                const resultMinimum = validator.validate(DATA.RANGED_REAL.MINIMUM, scheme);
                const resultMaximum = validator.validate(DATA.RANGED_REAL.MAXIMUM, scheme);

                expect(resultMinimum.valid).toBeTruthy();
                expect(resultMaximum.valid).toBeTruthy();
            });

            it('should reject a real below its minimum', () =>
            {
                const result = validator.validate(DATA.RANGED_REAL.BELOW, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.REAL_BELOW_MINIMUM]);
            });

            it('should reject a real above its maximum', () =>
            {
                const result = validator.validate(DATA.RANGED_REAL.ABOVE, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.REAL_ABOVE_MAXIMUM]);
            });
        });

        describe('Boolean values', () =>
        {
            const scheme = VALIDATION_SCHEMES.BOOLEAN;

            it('should accept a valid boolean', () =>
            {
                const resultTrue = validator.validate(DATA.BOOLEAN.VALID, scheme);
                const resultFalse = validator.validate(DATA.BOOLEAN.FALSE, scheme);

                expect(resultTrue.valid).toBeTruthy();
                expect(resultFalse.valid).toBeTruthy();
            });

            it('should reject an invalid boolean', () =>
            {
                const result = validator.validate(DATA.BOOLEAN.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_BOOLEAN]);
            });

            it('should reject a missing required boolean', () =>
            {
                const result = validator.validate(DATA.BOOLEAN.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_BOOLEAN]);
            });
        });

        describe('URL values', () =>
        {
            const scheme = VALIDATION_SCHEMES.URL;

            it('should accept an https URL', () =>
            {
                const result = validator.validate(DATA.URL.HTTPS, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should accept an http URL', () =>
            {
                const result = validator.validate(DATA.URL.HTTP, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid URL', () =>
            {
                const resultInvalid = validator.validate(DATA.URL.INVALID, scheme);
                const resultNonString = validator.validate(DATA.URL.NON_STRING, scheme);

                expect(resultInvalid.valid).toBeFalsy();
                expect(resultInvalid.errors).toEqual([VALUES.MESSAGES.INVALID_URL]);
                expect(resultNonString.valid).toBeFalsy();
                expect(resultNonString.errors).toEqual([VALUES.MESSAGES.INVALID_URL]);
            });

            it('should reject a URL with a non-http protocol', () =>
            {
                const result = validator.validate(DATA.URL.NON_HTTP, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_URL]);
            });

            it('should reject a missing required URL', () =>
            {
                const result = validator.validate(DATA.URL.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_URL]);
            });
        });

        describe('Optional values', () =>
        {
            const scheme = VALIDATION_SCHEMES.OPTIONAL;

            it('should accept absent optional values', () =>
            {
                const result = validator.validate(DATA.OPTIONAL.ABSENT, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject a null optional value', () =>
            {
                const result = validator.validate(DATA.OPTIONAL.NULL, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_STRING]);
            });
        });

        describe('Group values', () =>
        {
            const scheme = VALIDATION_SCHEMES.GROUP;

            it('should accept a valid group', () =>
            {
                const result = validator.validate(DATA.GROUP.VALID, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid group', () =>
            {
                const result = validator.validate(DATA.GROUP.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_GROUP]);
            });

            it('should reject null as group', () =>
            {
                const result = validator.validate(DATA.GROUP.NULL, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_GROUP]);
            });

            it('should reject a list as group', () =>
            {
                const result = validator.validate(DATA.GROUP.ARRAY, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_GROUP]);
            });

            it('should reject an invalid group field with a composed key', () =>
            {
                const result = validator.validate(DATA.GROUP.INVALID_FIELD, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_GROUP_FIELD]);
            });

            it('should reject a missing required group field with a composed key', () =>
            {
                const result = validator.validate(DATA.GROUP.MISSING_FIELD, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_GROUP_FIELD]);
            });

            it('should reject a missing required group', () =>
            {
                const result = validator.validate(DATA.GROUP.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_GROUP]);
            });
        });

        describe('List values', () =>
        {
            const scheme = VALIDATION_SCHEMES.LIST;

            it('should accept a valid list', () =>
            {
                const result = validator.validate(DATA.LIST.VALID, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should accept an empty list', () =>
            {
                const result = validator.validate(DATA.LIST.EMPTY, scheme);

                expect(result.valid).toBeTruthy();
            });

            it('should reject an invalid list', () =>
            {
                const result = validator.validate(DATA.LIST.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_LIST]);
            });

            it('should reject every invalid list item with an indexed key', () =>
            {
                const result = validator.validate(DATA.LIST.INVALID_ITEMS, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_LIST_ITEM_1, VALUES.MESSAGES.INVALID_LIST_ITEM_2]);
            });

            it('should reject an undefined list item', () =>
            {
                const result = validator.validate(DATA.LIST.UNDEFINED_ITEM, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_LIST_ITEM_1]);
            });

            it('should reject a null list item', () =>
            {
                const result = validator.validate(DATA.LIST.NULL_ITEM, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_LIST_ITEM_1]);
            });

            it('should reject a missing item in a sparse list', () =>
            {
                const result = validator.validate(DATA.LIST.SPARSE, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_LIST_ITEM_1]);
            });

            it('should reject a missing required list', () =>
            {
                const result = validator.validate(DATA.LIST.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_LIST]);
            });
        });

        describe('Enum values', () =>
        {
            const scheme = VALIDATION_SCHEMES.ENUM;
            const numericScheme = VALIDATION_SCHEMES.NUMERIC_ENUM;

            it('should accept a valid enum value', () =>
            {
                const resultString = validator.validate(DATA.ENUM.VALID, scheme);
                const resultNumeric = validator.validate(DATA.NUMERIC_ENUM.VALID, numericScheme);

                expect(resultString.valid).toBeTruthy();
                expect(resultNumeric.valid).toBeTruthy();
            });

            it('should reject an invalid enum value', () =>
            {
                const result = validator.validate(DATA.ENUM.INVALID, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_ENUM_ITEM]);
            });

            it('should reject an enum value of another type', () =>
            {
                const result = validator.validate(DATA.NUMERIC_ENUM.STRING, numericScheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_NUMERIC_ENUM_ITEM]);
            });

            it('should reject a missing required enum value', () =>
            {
                const result = validator.validate(DATA.ENUM.MISSING, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.MISSING_ENUM]);
            });
        });

        describe('Complex values', () =>
        {
            const scheme = VALIDATION_SCHEMES.COMPLEX;

            it('should reject an invalid list item in a group with a composed key', () =>
            {
                const result = validator.validate(DATA.COMPLEX.INVALID_LIST_ITEM, scheme);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.INVALID_COMPLEX_LIST_ITEM]);
            });

            it('should collect all errors', () =>
            {
                const result = validator.validate(DATA.MULTIPLE.INVALID, VALIDATION_SCHEMES.MULTIPLE);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.EXTRA_FIELD, VALUES.MESSAGES.INVALID_STRING, VALUES.MESSAGES.MISSING_INTEGER]);
            });
        });

        describe('Unknown fields', () =>
        {
            it('should reject unknown fields', () =>
            {
                const result = validator.validate(DATA.EXTRA, VALIDATION_SCHEMES.STRING);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.EXTRA_FIELD]);
            });

            it('should reject unknown fields in a group with a composed key', () =>
            {
                const result = validator.validate(DATA.GROUP.EXTRA_FIELD, VALIDATION_SCHEMES.GROUP);

                expect(result.valid).toBeFalsy();
                expect(result.errors).toEqual([VALUES.MESSAGES.EXTRA_GROUP_FIELD]);
            });
        });
    });
});
