
import { describe, expect, it } from 'vitest';

import InvalidParameterValue from '../../src/errors/InvalidParameterValue';
import MissingParameterValue from '../../src/errors/MissingParameterValue';
import UnknownParameter from '../../src/errors/UnknownParameter';
import UnsupportedParameterType from '../../src/errors/UnsupportedParameterType';
import ArgumentConstructor from '../../src/utils/ArgumentConstructor';

import { ARGUMENTS, EXTRACTIONS, PARAMETERS } from './fixtures';

const argumentConstructor = new ArgumentConstructor();

describe('utils/ArgumentConstructor', () =>
{
    describe('No parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract no values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NONE, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.NONE);
            });

            it('should throw an error when an unknown argument is given', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NONE, ARGUMENTS.NAMED_ALL);

                expect(run).toThrow(new UnknownParameter('id'));
            });
        });
    });

    describe('Named parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all named parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.NAMED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.NAMED_ALL);
            });

            it('should ignore missing optional value for a named parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.NAMED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.NAMED_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory named parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.NAMED_MISSING);

                expect(run).toThrow(new MissingParameterValue('name'));
            });

            it('should throw an error when an unknown argument is given as named parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.NAMED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });
        });
    });

    describe('Array parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all array parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.ARRAY, ARGUMENTS.DESTRUCTURED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.ARRAY_ALL);
            });

            it('should ignore missing optional value for an array parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.ARRAY, ARGUMENTS.DESTRUCTURED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.ARRAY_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory array parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.ARRAY, ARGUMENTS.DESTRUCTURED_MISSING);

                expect(run).toThrow(new MissingParameterValue('query'));
            });

            it('should throw an error when an unknown argument is given in an array parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.ARRAY, ARGUMENTS.DESTRUCTURED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });
        });
    });

    describe('Object parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all object parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.OBJECT, ARGUMENTS.DESTRUCTURED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.OBJECT_ALL);
            });

            it('should ignore missing optional value for an object parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.OBJECT, ARGUMENTS.DESTRUCTURED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.OBJECT_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory object parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.OBJECT, ARGUMENTS.DESTRUCTURED_MISSING);

                expect(run).toThrow(new MissingParameterValue('query'));
            });

            it('should throw an error when an unknown argument is given in an object parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.OBJECT, ARGUMENTS.DESTRUCTURED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });
        });
    });

    describe('Mixed parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract mixed parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.MIXED, ARGUMENTS.MIXED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.MIXED_ALL);
            });

            it('should ignore missing optional value for a mixed parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.MIXED, ARGUMENTS.MIXED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.MIXED_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory mixed parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.MIXED, ARGUMENTS.MIXED_MISSING);

                expect(run).toThrow(new MissingParameterValue('name'));
            });

            it('should throw an error when an unknown argument is given in a mixed parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.MIXED, ARGUMENTS.MIXED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });
        });
    });

    describe('Nested array parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all nested array parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_ARRAY, ARGUMENTS.NESTED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_ARRAY_ALL);
            });

            it('should ignore missing optional value for a nested array parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_ARRAY, ARGUMENTS.NESTED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_ARRAY_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory nested array parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_ARRAY, ARGUMENTS.NESTED_MISSING);

                expect(run).toThrow(new MissingParameterValue('sort'));
            });

            it('should throw an error when an unknown argument is given in a nested array parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_ARRAY, ARGUMENTS.NESTED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });

            it('should ignore missing values for all nested levels of an optional array parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_ARRAY_OPTIONAL_OUTER, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_ARRAY_OPTIONAL_OUTER);
            });

            it('should throw an error when a value misses for a partially given nested level of an optional array parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_ARRAY_OPTIONAL_OUTER, ARGUMENTS.NESTED_OPTIONAL_OUTER_MISSING);

                expect(run).toThrow(new MissingParameterValue('name'));
            });
        });
    });

    describe('Nested object parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all nested object parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_OBJECT, ARGUMENTS.NESTED_ALL);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_OBJECT_ALL);
            });

            it('should ignore missing optional value for a nested object parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_OBJECT, ARGUMENTS.NESTED_OPTIONAL);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_OBJECT_OPTIONAL);
            });

            it('should throw an error when a value misses for a mandatory nested object parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_OBJECT, ARGUMENTS.NESTED_MISSING);

                expect(run).toThrow(new MissingParameterValue('sort'));
            });

            it('should throw an error when an unknown argument is given in a nested object parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_OBJECT, ARGUMENTS.NESTED_EXTRA);

                expect(run).toThrow(new UnknownParameter('extra'));
            });

            it('should ignore missing values for all nested levels of an optional object parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NESTED_OBJECT_OPTIONAL_OUTER, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.NESTED_OBJECT_OPTIONAL_OUTER);
            });

            it('should throw an error when a value misses for a partially given nested level of an optional object parameter', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_OBJECT_OPTIONAL_OUTER, ARGUMENTS.NESTED_OPTIONAL_OUTER_MISSING);

                expect(run).toThrow(new MissingParameterValue('name'));
            });
        });
    });

    describe('Unsupported parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should throw an error for an unsupported parameter type', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.UNSUPPORTED, ARGUMENTS.NONE);

                expect(run).toThrow(new UnsupportedParameterType('unsupported'));
            });

            it('should throw an error for an unsupported nested parameter type', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.NESTED_UNSUPPORTED, ARGUMENTS.NONE);

                expect(run).toThrow(new UnsupportedParameterType('unsupported'));
            });
        });
    });

    describe('Rest parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all rest parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST, ARGUMENTS.REST_VALID);

                expect(args).toStrictEqual(EXTRACTIONS.REST);
            });

            it('should throw an error when a rest parameter value is invalid', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.REST, ARGUMENTS.REST_INVALID);

                expect(run).toThrow(new InvalidParameterValue('...rest'));
            });

            it('should extract rest parameter values from another realm', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST, ARGUMENTS.REST_FOREIGN);

                expect(args).toStrictEqual(EXTRACTIONS.REST);
            });

            it('should extract no values for an omitted optional rest parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OPTIONAL, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OMITTED);
            });
        });
    });

    describe('Array rest parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all array rest parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_ARRAY, ARGUMENTS.REST_ARRAY_VALID);

                expect(args).toStrictEqual(EXTRACTIONS.REST_ARRAY);
            });

            it('should throw an error when an array rest parameter value is invalid', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.REST_ARRAY, ARGUMENTS.REST_ARRAY_INVALID);

                expect(run).toThrow(new InvalidParameterValue('...rest'));
            });

            it('should extract array rest parameter values from another realm', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_ARRAY, ARGUMENTS.REST_ARRAY_FOREIGN);

                expect(args).toStrictEqual(EXTRACTIONS.REST_ARRAY);
            });

            it('should extract no rest values for an omitted array rest parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_ARRAY, ARGUMENTS.REST_ARRAY_EMPTY);

                expect(args).toStrictEqual(EXTRACTIONS.REST_ARRAY_EMPTY);
            });

            it('should extract no value for an omitted optional array parameter with a rest parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_ARRAY_OPTIONAL, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.REST_ARRAY_OMITTED);
            });
        });
    });

    describe('Object rest parameters', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all object rest parameter values', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_VALID);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OBJECT);
            });

            it('should throw an error when an object rest parameter value is invalid', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_INVALID);

                expect(run).toThrow(new InvalidParameterValue('...rest'));
            });

            it('should throw an error when an object rest parameter value is null', () =>
            {
                const run = () => argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_NULL);

                expect(run).toThrow(new InvalidParameterValue('...rest'));
            });

            it('should extract object rest parameter values from an object without prototype', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_NULL_PROTOTYPE);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OBJECT);
            });

            it('should extract no rest values for an omitted object rest parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_EMPTY);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OBJECT_EMPTY);
            });

            it('should not let object rest values replace named variables', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OBJECT, ARGUMENTS.REST_OBJECT_CONFLICT);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OBJECT_CONFLICT);
            });

            it('should extract no value for an omitted optional object parameter with a rest parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.REST_OBJECT_OPTIONAL, ARGUMENTS.NONE);

                expect(args).toStrictEqual(EXTRACTIONS.REST_OBJECT_OMITTED);
            });
        });
    });

    describe('Optional arguments', () =>
    {
        describe('.extract(parameters, args)', () =>
        {
            it('should extract all optional arguments', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.OPTIONAL_ARGUMENTS);

                expect(args).toStrictEqual(EXTRACTIONS.OPTIONAL_ARGUMENTS);
            });

            it('should ignore optional arguments without a matching parameter', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.NAMED, ARGUMENTS.OPTIONAL_ARGUMENTS_EXTRA);

                expect(args).toStrictEqual(EXTRACTIONS.OPTIONAL_ARGUMENTS_EXTRA);
            });

            it('should ignore optional arguments for destructured variables', () =>
            {
                const args = argumentConstructor.extract(PARAMETERS.OBJECT, ARGUMENTS.OPTIONAL_ARGUMENTS_DESTRUCTURED);

                expect(args).toStrictEqual(EXTRACTIONS.OPTIONAL_ARGUMENTS_DESTRUCTURED);
            });
        });
    });
});
