
import { describe, expect, it } from 'vitest';

import { ESImport, ESExport, ESExpression, ESClass, ESFunction, ESGeneratorFunction, ESModule, ESVariable } from '../../src/model';

import { MODULES } from './fixtures';

const generalModule = MODULES.GENERAL;
const expressionsModule = MODULES.EXPRESSIONS;
const smallModule = MODULES.SMALL;
const destructuringModule = MODULES.DESTRUCTURING;
const reExportModule = MODULES.RE_EXPORT;
const unresolvedExportModule = MODULES.UNRESOLVED_EXPORT;
const emptyModule = MODULES.EMPTY;

describe('model/ESModule', () =>
{
    describe('.exports', () =>
    {
        it('should filter export statements', () =>
        {
            const exports = generalModule.exports;

            expect(exports).toHaveLength(1);
            expect(exports[0]).toBeInstanceOf(ESExport);
            expect(exports[0].specifiers).toHaveLength(4);
        });
    });

    describe('.imports', () =>
    {
        it('should filter import statements', () =>
        {
            const imports = generalModule.imports;

            expect(imports).toHaveLength(1);
            expect(imports[0]).toBeInstanceOf(ESImport);
            expect(imports[0].specifiers).toHaveLength(1);
        });
    });

    describe('.expressions', () =>
    {
        it('should filter expression statements', () =>
        {
            const expressions = generalModule.expressions;

            expect(expressions).toHaveLength(1);
            expect(expressions[0]).toBeInstanceOf(ESExpression);
            expect(expressions[0].code).toEqual('console.log(peter)');
        });
    });

    describe('.declarations', () =>
    {
        it('should filter variable, function and class declarations', () =>
        {
            const declarations = generalModule.declarations;

            expect(declarations).toHaveLength(7);
            expect(declarations.flatMap(declaration => declaration.identifiers)).toEqual(['peter', 'bas', 'createJohn', 'sum', 'generateNumbers', 'Customer', 'Order']);
        });

        it('should not include arrow functions and anonymous functions and classes', () =>
        {
            const declarations = expressionsModule.declarations;

            expect(expressionsModule.functions).toHaveLength(2);
            expect(expressionsModule.classes).toHaveLength(1);
            expect(declarations).toHaveLength(0);
        });

        it('should return no declarations for an empty module', () =>
        {
            const declarations = emptyModule.declarations;

            expect(declarations).toHaveLength(0);
        });
    });

    describe('.variables', () =>
    {
        it('should filter variable declarations', () =>
        {
            const variables = generalModule.variables;

            expect(variables).toHaveLength(2);
            expect(variables[0]).toBeInstanceOf(ESVariable);
            expect(variables[0].identifiers).toEqual(['peter']);
            expect(variables[1]).toBeInstanceOf(ESVariable);
            expect(variables[1].identifiers).toEqual(['bas']);
        });
    });

    describe('.functions', () =>
    {
        it('should filter function declarations, including generator functions', () =>
        {
            const functions = generalModule.functions;

            expect(functions).toHaveLength(3);
            expect(functions[0]).toBeInstanceOf(ESFunction);
            expect(functions[0].identifier).toEqual('createJohn');
            expect(functions[1]).toBeInstanceOf(ESFunction);
            expect(functions[1].identifier).toEqual('sum');
            expect(functions[2]).toBeInstanceOf(ESGeneratorFunction);
            expect(functions[2].identifier).toEqual('generateNumbers');
        });
    });

    describe('.classes', () =>
    {
        it('should filter class declarations', () =>
        {
            const classes = generalModule.classes;

            expect(classes).toHaveLength(2);
            expect(classes[0]).toBeInstanceOf(ESClass);
            expect(classes[0].identifier).toEqual('Customer');
            expect(classes[1]).toBeInstanceOf(ESClass);
            expect(classes[1].identifier).toEqual('Order');
        });
    });

    describe('.exported', () =>
    {
        it('should not resolve a re-exported member to a local declaration with the same name', () =>
        {
            const exported = reExportModule.exported;

            expect(exported).toHaveLength(1);
            expect(exported[0].identifiers).toEqual(['b']);
            expect(reExportModule.exportedVariables).toEqual(exported);
        });

        it('should resolve exported destructuring declarations once', () =>
        {
            const exported = destructuringModule.exported;

            expect(exported).toHaveLength(2);
            expect(exported[0]).toBe(destructuringModule.variables[0]);
            expect(exported[1]).toBe(destructuringModule.variables[1]);
        });

        it('should resolve the declarations of all exported members', () =>
        {
            const exported = generalModule.exported;

            expect(exported).toHaveLength(4);
            expect(exported.flatMap(declaration => declaration.identifiers)).toEqual(['sum', 'peter', 'Customer', 'generateNumbers']);
        });

        it('should skip exported members without a declaration', () =>
        {
            const exported = unresolvedExportModule.exported;

            expect(exported).toHaveLength(0);
        });
    });

    describe('.exportedVariables', () =>
    {
        it('should filter exported variables', () =>
        {
            const variables = generalModule.exportedVariables;

            expect(variables).toHaveLength(1);
            expect(variables[0]).toBeInstanceOf(ESVariable);
            expect(variables[0].identifiers).toEqual(['peter']);
        });
    });

    describe('.exportedFunctions', () =>
    {
        it('should filter exported functions', () =>
        {
            const functions = generalModule.exportedFunctions;

            expect(functions).toHaveLength(2);
            expect(functions[0]).toBeInstanceOf(ESFunction);
            expect(functions[0].identifier).toEqual('sum');
            expect(functions[1]).toBeInstanceOf(ESGeneratorFunction);
            expect(functions[1].identifier).toEqual('generateNumbers');
        });
    });

    describe('.exportedClasses', () =>
    {
        it('should filter exported classes', () =>
        {
            const classes = generalModule.exportedClasses;

            expect(classes).toHaveLength(1);
            expect(classes[0]).toBeInstanceOf(ESClass);
            expect(classes[0].identifier).toEqual('Customer');
        });
    });

    describe('.getExport(name)', () =>
    {
        it('should get the export of an exported name', () =>
        {
            const result = generalModule.getExport('peter');

            expect(result).toBe(generalModule.exports[0]);
        });

        it('should get the export of a default export by its alias', () =>
        {
            const result = generalModule.getExport('default');

            expect(result).toBe(generalModule.exports[0]);
        });

        it('should not get an export by the local name of an aliased member', () =>
        {
            const result = generalModule.getExport('sum');

            expect(result).toBeUndefined();
        });

        it('should not get an export for a non-exported name', () =>
        {
            const result = generalModule.getExport('bas');

            expect(result).toBeUndefined();
        });
    });

    describe('.getImport(name)', () =>
    {
        it('should get the import of an imported name', () =>
        {
            const result = generalModule.getImport('Person');

            expect(result).toBe(generalModule.imports[0]);
        });

        it('should not get an import by the original name of an aliased member', () =>
        {
            const result = generalModule.getImport('default');

            expect(result).toBeUndefined();
        });
    });

    describe('.hasDeclaration(identifier)', () =>
    {
        it('should have an existing declaration', () =>
        {
            const result = generalModule.hasDeclaration('sum');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing declaration', () =>
        {
            const result = generalModule.hasDeclaration('nonExisting');

            expect(result).toBeFalsy();
        });
    });

    describe('.getDeclaration(identifier)', () =>
    {
        it('should get a destructuring declaration by each of its bound identifiers', () =>
        {
            const [objectVariable, arrayVariable] = destructuringModule.variables;

            expect(destructuringModule.getDeclaration('a')).toBe(objectVariable);
            expect(destructuringModule.getDeclaration('renamed')).toBe(objectVariable);
            expect(destructuringModule.getDeclaration('d')).toBe(objectVariable);
            expect(destructuringModule.getDeclaration('x')).toBe(arrayVariable);
            expect(destructuringModule.getDeclaration('rest')).toBe(arrayVariable);
        });

        it('should not get a destructuring declaration by a property name', () =>
        {
            expect(destructuringModule.getDeclaration('b')).toBeUndefined();
            expect(destructuringModule.getDeclaration('c')).toBeUndefined();
        });

        it('should get a declaration by its identifier', () =>
        {
            const declaration = generalModule.getDeclaration('sum');

            expect(declaration).toBeInstanceOf(ESFunction);
            expect(declaration?.identifiers).toEqual(['sum']);
        });

        it('should not get a non-existing declaration', () =>
        {
            const declaration = generalModule.getDeclaration('nonExisting');

            expect(declaration).toBeUndefined();
        });
    });

    describe('.hasVariable(identifier)', () =>
    {
        it('should have an existing variable', () =>
        {
            const result = generalModule.hasVariable('peter');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing variable', () =>
        {
            const result = generalModule.hasVariable('Customer');

            expect(result).toBeFalsy();
        });
    });

    describe('.getVariable(identifier)', () =>
    {
        it('should get a variable by its identifier', () =>
        {
            const variable = generalModule.getVariable('bas');

            expect(variable).toBeInstanceOf(ESVariable);
            expect(variable?.identifiers).toEqual(['bas']);
        });

        it('should not get a declaration that is not a variable', () =>
        {
            const variable = generalModule.getVariable('sum');

            expect(variable).toBeUndefined();
        });
    });

    describe('.hasFunction(identifier)', () =>
    {
        it('should have an existing function', () =>
        {
            const result = generalModule.hasFunction('createJohn');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing function', () =>
        {
            const result = generalModule.hasFunction('bas');

            expect(result).toBeFalsy();
        });
    });

    describe('.getFunction(identifier)', () =>
    {
        it('should get a function by its identifier', () =>
        {
            const funktion = generalModule.getFunction('createJohn');

            expect(funktion).toBeInstanceOf(ESFunction);
            expect(funktion?.identifier).toEqual('createJohn');
        });

        it('should get a generator function by its identifier', () =>
        {
            const funktion = generalModule.getFunction('generateNumbers');

            expect(funktion).toBeInstanceOf(ESGeneratorFunction);
            expect(funktion?.identifier).toEqual('generateNumbers');
        });

        it('should not get a declaration that is not a function', () =>
        {
            const funktion = generalModule.getFunction('Customer');

            expect(funktion).toBeUndefined();
        });
    });

    describe('.hasClass(identifier)', () =>
    {
        it('should have an existing class', () =>
        {
            const result = generalModule.hasClass('Customer');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing class', () =>
        {
            const result = generalModule.hasClass('peter');

            expect(result).toBeFalsy();
        });
    });

    describe('.getClass(identifier)', () =>
    {
        it('should get a class by its identifier', () =>
        {
            const clazz = generalModule.getClass('Customer');

            expect(clazz).toBeInstanceOf(ESClass);
            expect(clazz?.identifier).toEqual('Customer');
        });

        it('should not get a declaration that is not a class', () =>
        {
            const clazz = generalModule.getClass('peter');

            expect(clazz).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the module with its statements', () =>
        {
            const clone = generalModule.clone();

            expect(clone).toBeInstanceOf(ESModule);
            expect(clone).not.toBe(generalModule);
            expect(clone).toEqual(generalModule);
            expect(clone.statements).toHaveLength(generalModule.statements.length);
            expect(clone.statements[0]).not.toBe(generalModule.statements[0]);
            expect(clone.statements[5]).toBeInstanceOf(ESGeneratorFunction);
        });
    });

    describe('.toString()', () =>
    {
        it('should print all statements on separate lines', () =>
        {
            const result = smallModule.toString();

            expect(result).toBe('import Person from \'./Person.js\';\nconst peter=new Person("Peter");\nconsole.log(peter);\nexport {peter};');
        });

        it('should print an empty module as an empty string', () =>
        {
            const result = emptyModule.toString();

            expect(result).toBe('');
        });
    });
});
