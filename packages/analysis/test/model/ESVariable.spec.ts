
import { describe, expect, it } from 'vitest';

import { ESArrowFunction, ESVariable } from '../../src/model';

import { VARIABLES } from './fixtures';

const constVariable = VARIABLES.CONST;
const letVariable = VARIABLES.LET;
const varVariable = VARIABLES.VAR;
const objectVariable = VARIABLES.OBJECT;
const functionVariable = VARIABLES.FUNCTION;
const destructuredVariable = VARIABLES.DESTRUCTURED;

describe('model/ESVariable', () =>
{
    describe('.identifiers', () =>
    {
        it('should take the identifier from its binding', () =>
        {
            const identifiers = constVariable.identifiers;

            expect(identifiers).toEqual(['name']);
        });

        it('should take all identifiers declared by a destructuring binding', () =>
        {
            const identifiers = destructuredVariable.identifiers;

            expect(identifiers.length).toBeGreaterThan(1);
            expect(identifiers).toEqual(destructuredVariable.binding.identifiers);
        });
    });

    describe('.is(identifier)', () =>
    {
        it('should match its own identifier', () =>
        {
            expect(constVariable.is('name')).toBeTruthy();
            expect(constVariable.is('other')).toBeFalsy();
        });

        it('should match every identifier declared by a destructuring binding', () =>
        {
            expect(destructuredVariable.is('name')).toBeTruthy();
            expect(destructuredVariable.is('years')).toBeTruthy();
            expect(destructuredVariable.is('rest')).toBeTruthy();
        });

        it('should not match a destructured property name', () =>
        {
            expect(destructuredVariable.is('age')).toBeFalsy();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the variable with its binding and initializer', () =>
        {
            const clone = constVariable.clone();

            expect(clone).toBeInstanceOf(ESVariable);
            expect(clone).not.toBe(constVariable);
            expect(clone).toStrictEqual(constVariable);
            expect(clone.binding).not.toBe(constVariable.binding);
            expect(clone.initializer).not.toBe(constVariable.initializer);
        });

        it('should clone a variable without initializer', () =>
        {
            const clone = letVariable.clone();

            expect(clone).toStrictEqual(letVariable);
            expect(clone.initializer).toBeUndefined();
        });

        it('should clone a function initializer', () =>
        {
            const clone = functionVariable.clone();

            expect(clone).toEqual(functionVariable);
            expect(clone.initializer).toBeInstanceOf(ESArrowFunction);
            expect(clone.initializer).not.toBe(functionVariable.initializer);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a const variable with an initializer', () =>
        {
            const result = constVariable.toString();

            expect(result).toBe('const name="Peter";');
        });

        it('should print a let variable without an initializer', () =>
        {
            const result = letVariable.toString();

            expect(result).toBe('let count;');
        });

        it('should print a var variable', () =>
        {
            const result = varVariable.toString();

            expect(result).toBe('var total=0;');
        });

        it('should terminate an initializer ending with a closing brace', () =>
        {
            const result = objectVariable.toString();

            expect(result).toBe('const options={ a: 1 };');
        });

        it('should terminate a function initializer', () =>
        {
            const result = functionVariable.toString();

            expect(result).toBe('const sum=(a, b=1)=>{ return a + b; };');
        });

        it('should print a destructuring variable', () =>
        {
            const result = destructuredVariable.toString();

            expect(result).toBe('const {name,age:years=42,...rest}=person;');
        });
    });
});
