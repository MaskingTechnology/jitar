
import { describe, expect, it } from 'vitest';

import {
    ESBindingIdentifier, ESArrayBindingPattern, ESObjectBindingPattern, ESBindingProperty, ESBindingRest, ESBindingElement, ESParameter,
    ESExpression,
    ESFunction, ESArrowFunction, ESGeneratorFunction,
    ESClass, ESGeneratorMethod, ESConstructor, ESField, ESMethod, ESStaticBlock,
    ESImport, ESImportSpecifier, ESDynamicImport, ESExport, ESExportSpecifier,
    ESVariable, ESModule
} from '../../src/model';

import { Parser } from '../../src/static';
import ExpectedKeyword from '../../src/static/errors/ExpectedKeyword';
import ExpectedToken from '../../src/static/errors/ExpectedToken';
import UnexpectedKeyword from '../../src/static/errors/UnexpectedKeyword';
import UnexpectedParseResult from '../../src/static/errors/UnexpectedParseResult';
import UnexpectedToken from '../../src/static/errors/UnexpectedToken';

import { VALUES, IMPORTS, EXPORTS, VARIABLES, FUNCTIONS, CLASSES, MODULES, MODULES_STRINGS, ROUND_TRIPS } from './fixtures';

const parser = new Parser();

describe('static/Parser', () =>
{
    describe('Statements', () =>
    {
        describe('.parseStatement(code)', () =>
        {
            it('should throw an unexpected parse result error for empty input', () =>
            {
                const runs =
                [
                    { run: () => parser.parseStatement(''), expected: 'a statement' },
                    { run: () => parser.parseImport(''), expected: 'an import definition' },
                    { run: () => parser.parseExport(''), expected: 'an export definition' },
                    { run: () => parser.parseVariable(''), expected: 'a variable definition' },
                    { run: () => parser.parseFunction(''), expected: 'a function definition' },
                    { run: () => parser.parseClass(''), expected: 'a class definition' }
                ];

                for (const { run, expected } of runs)
                {
                    expect(run).toThrow(UnexpectedParseResult);
                    expect(run).toThrow(new UnexpectedParseResult(expected));
                }
            });

            it('should throw an unexpected parse result error for whitespace and comments only', () =>
            {
                const run = () => parser.parseStatement('  // comment\n');

                expect(run).toThrow(new UnexpectedParseResult('a statement'));
            });

            it('should parse delete expressions', () =>
            {
                const member = parser.parseStatement(VALUES.DELETE_MEMBER);
                const index = parser.parseStatement(VALUES.DELETE_INDEX);

                expect(member).toBeInstanceOf(ESExpression);
                expect(member.toString(false)).toEqual('delete obj.key');
                expect(index.toString(false)).toEqual('delete obj[key]');
            });

            it('should parse a void expression', () =>
            {
                const expression = parser.parseStatement(VALUES.VOID);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('void 0');
            });

            it('should keep delete and void separated in function bodies', () =>
            {
                const deleteCode = parser.parse(FUNCTIONS.DELETE_BODY).toString();
                const voidCode = parser.parse(FUNCTIONS.VOID_BODY).toString();

                expect(deleteCode).toEqual('function name(obj){ delete obj.key; }');
                expect(voidCode).toEqual('function name(){ return void 0; }');
            });

            it('should keep subtracting a negative number valid', () =>
            {
                const code = parser.parse(FUNCTIONS.SUBTRACT_NEGATIVE_BODY).toString();

                expect(code).toEqual('function name(a){ return a - -1; }');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should keep a regex followed by a keyword valid', () =>
            {
                const code = parser.parse(FUNCTIONS.REGEX_INSTANCEOF_BODY).toString();

                expect(code).toEqual('function name(r){ return /x/ instanceof RegExp; }');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse an array', () =>
            {
                const expression = parser.parseStatement(VALUES.ARRAY);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('[1, "foo", false, new Person("Peter", 42), { a: 1, b: 2 }]');
            });

            it('should parse an object', () =>
            {
                const expression = parser.parseStatement(VALUES.OBJECT);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('{ key1: "value1", "key2": new Person().toString() }');
            });

            it('should parse an expression', () =>
            {
                const expression = parser.parseStatement(VALUES.EXPRESSION);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('new Number(Math.ceil(Math.random()) + 10).toString()');
            });

            it('should parse a grouped expression', () =>
            {
                const expression = parser.parseStatement(VALUES.EXPRESSION_GROUP);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('(a + b) * c');
            });

            it('should parse an if...else expression', () =>
            {
                const expression = parser.parseStatement(VALUES.IF_ELSE);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('if (true) { return "value1"; } else { return "value2"; }');
            });

            it('should parse a try...catch...finally expression', () =>
            {
                const expression = parser.parseStatement(VALUES.TRY_CATCH_FINALLY);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('try { sum(1, 2); } catch (error) { console.error(error); } finally { console.log("finally"); }');
            });

            it('should parse a return statement', () =>
            {
                const expression = parser.parseStatement(VALUES.RETURN);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(true)).toEqual(`return 'value';`);
            });

            it('should parse a regex expression', () =>
            {
                const expression = parser.parseStatement(VALUES.REGEX);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('/regex/g.test(value)');
            });

            it('should parse a negation expression', () =>
            {
                const expression = parser.parseStatement(VALUES.NEGATION);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('!value');
            });

            it('should parse a negative expression', () =>
            {
                const expression = parser.parseStatement(VALUES.NEGATIVE);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('-value');
            });

            it('should parse a contextual keyword as an identifier expression', () =>
            {
                const expression = parser.parseStatement(VALUES.CONTEXTUAL_KEYWORD);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('async');
            });

            it('should parse an arrow function', () =>
            {
                const statement = parser.parseStatement(VALUES.ARROW_FUNCTION);

                expect(statement).toBeInstanceOf(ESArrowFunction);

                const funktion = statement as ESArrowFunction;
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(2);
                expect(funktion.parameters[0].toString()).toEqual('a');
                expect(funktion.parameters[1].toString()).toEqual('b');
                expect(funktion.body.toString()).toEqual('a + b');
            });

            it('should parse an async arrow function', () =>
            {
                const statement = parser.parseStatement(VALUES.ASYNC_ARROW_FUNCTION);

                expect(statement).toBeInstanceOf(ESArrowFunction);

                const funktion = statement as ESArrowFunction;
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an async function declaration', () =>
            {
                const statement = parser.parseStatement(FUNCTIONS.ASYNC_DECLARATION);

                expect(statement).toBeInstanceOf(ESFunction);

                const funktion = statement as ESFunction;
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.toString()).toEqual('async function name(){}');
            });

            it('should throw an unexpected parse result error when the code only contains a terminator', () =>
            {
                const run = () => parser.parseStatement(VALUES.TERMINATOR);

                expect(run).toThrow(new UnexpectedParseResult('a statement'));
            });

            it('should throw an unexpected token error when the code starts with an unexpected token', () =>
            {
                const run = () => parser.parseStatement(VALUES.UNEXPECTED_TOKEN);

                expect(run).toThrow(new UnexpectedToken('=>', 0));
            });
        });

        describe('.parse(code)', () =>
        {
            it('should skip terminators', () =>
            {
                const module = parser.parse(VALUES.TERMINATORS);

                expect(module.statements).toHaveLength(0);
            });

            it('should parse an async single parameter arrow function', () =>
            {
                const module = parser.parse(VALUES.ASYNC_SINGLE_PARAMETER_ARROW_FUNCTION);
                const [statement] = module.statements;

                expect(statement).toBeInstanceOf(ESArrowFunction);

                const funktion = statement as ESArrowFunction;
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(1);
                expect(funktion.body.toString()).toEqual('a');
            });

            it('should parse async as an identifier when a declaration follows', () =>
            {
                const module = parser.parse(VALUES.ASYNC_IDENTIFIER_BEFORE_DECLARATION);
                const [expression, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('async');
                expect(declaration).toBeInstanceOf(ESVariable);
            });

            it('should parse a call of a contextual keyword as an expression', () =>
            {
                const module = parser.parse(VALUES.CONTEXTUAL_KEYWORD_CALL);
                const [expression] = module.statements;

                expect(module.statements).toHaveLength(1);
                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('get(key)');
            });
        });
    });

    describe('Imports', () =>
    {
        describe('.parseImport(code)', () =>
        {
            it('should parse a chained dynamic import', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DYNAMIC_CHAINED) as ESDynamicImport;

                expect(imported).toBeInstanceOf(ESDynamicImport);
                expect(imported.specifiers).toHaveLength(0);
                expect(imported.from).toEqual('module');
                expect(imported.chain?.toString(false)).toEqual('.then(a => a)');
                expect(imported.toString()).toEqual('import(\'module\').then(a => a);');
            });

            it('should throw an unexpected parse result error for a dynamic import with a computed source', () =>
            {
                const run = () => parser.parseImport(IMPORTS.IMPORT_DYNAMIC_COMPUTED);

                expect(run).toThrow(new UnexpectedParseResult('an import definition'));
            });

            it('should parse loading a module', () =>
            {
                const imported = parser.parseImport(IMPORTS.LOAD);

                expect(imported).toBeInstanceOf(ESImport);
                expect(imported.specifiers).toHaveLength(0);
                expect(imported.from).toEqual('module');
                expect(imported.toString()).toEqual(`import 'module';`);
            });

            it('should parse importing a single member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT);
                const specifier = imported.specifiers[0];

                expect(imported.specifiers).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(specifier).toBeInstanceOf(ESImportSpecifier);
                expect(specifier.kind).toEqual('named');
                expect(specifier.imported).toEqual('member');
                expect(specifier.local).toEqual('member');
                expect(imported.toString()).toEqual(`import {member} from 'module';`);
            });

            it('should parse importing a single member with alias', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_AS);
                const specifier = imported.specifiers[0];

                expect(imported.specifiers).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(specifier.kind).toEqual('named');
                expect(specifier.imported).toEqual('member');
                expect(specifier.local).toEqual('alias');
                expect(imported.toString()).toEqual(`import {member as alias} from 'module';`);
            });

            it('should parse importing all members', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_ALL);
                const specifier = imported.specifiers[0];

                expect(imported.specifiers).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(specifier.kind).toEqual('namespace');
                expect(specifier.imported).toBeUndefined();
                expect(specifier.local).toEqual('name');
                expect(imported.toString()).toEqual(`import * as name from 'module';`);
            });

            it('should parse importing the default with all members', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_ALL);
                const [first, second] = imported.specifiers;

                expect(imported.specifiers).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.kind).toEqual('default');
                expect(first.imported).toEqual('default');
                expect(first.local).toEqual('name');
                expect(second.kind).toEqual('namespace');
                expect(second.local).toEqual('all');
                expect(imported.toString()).toEqual(`import name,* as all from 'module';`);
            });

            it('should parse importing the default member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT);
                const specifier = imported.specifiers[0];

                expect(imported.specifiers).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(specifier.kind).toEqual('default');
                expect(specifier.imported).toEqual('default');
                expect(specifier.local).toEqual('name');
                expect(imported.toString()).toEqual(`import name from 'module';`);
            });

            it('should parse importing the default with another member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_MEMBER);
                const [first, second] = imported.specifiers;

                expect(imported.specifiers).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.kind).toEqual('default');
                expect(first.local).toEqual('name');
                expect(second.kind).toEqual('named');
                expect(second.imported).toEqual('member');
                expect(second.local).toEqual('member');
                expect(imported.toString()).toEqual(`import name,{member} from 'module';`);
            });

            it('should parse importing the default with another member with alias', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_MEMBER_AS);
                const [first, second] = imported.specifiers;

                expect(imported.specifiers).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.kind).toEqual('default');
                expect(first.local).toEqual('name');
                expect(second.imported).toEqual('member');
                expect(second.local).toEqual('alias');
            });

            it('should parse importing multiple members with aliases', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_MULTIPLE_MEMBERS_AS);
                const [first, second] = imported.specifiers;

                expect(imported.specifiers).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.imported).toEqual('name');
                expect(first.local).toEqual('name');
                expect(second.imported).toEqual('member');
                expect(second.local).toEqual('alias');
                expect(imported.toString()).toEqual(`import {name,member as alias} from 'module';`);
            });

            it('should parse importing the default as a named member', () =>
            {
                const imported = parser.parseImport(`import { default as name } from 'module';`);
                const specifier = imported.specifiers[0];

                expect(specifier.kind).toEqual('named');
                expect(specifier.imported).toEqual('default');
                expect(specifier.local).toEqual('name');
                expect(imported.toString()).toEqual(`import {default as name} from 'module';`);
            });

            it('should parse importing modules dynamically', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DYNAMIC) as ESDynamicImport;

                expect(imported).toBeInstanceOf(ESDynamicImport);
                expect(imported.specifiers).toHaveLength(0);
                expect(imported.from).toEqual('module');
                expect(imported.chain).toBeUndefined();

                // Stays dynamic, a static side effect import (import 'module') would load at a different moment
                expect(imported.toString()).toEqual('import(\'module\');');
            });

            it('should throw an unexpected parse result error when the code does not contain an import', () =>
            {
                const run = () => parser.parseImport(EXPORTS.EXPORT);

                expect(run).toThrow(new UnexpectedParseResult('an import definition'));
            });

            it('should throw an expected keyword error when the from keyword is missing after the default member', () =>
            {
                const run = () => parser.parseImport(IMPORTS.MISSING_FROM_DEFAULT);

                expect(run).toThrow(new ExpectedKeyword('from', 12));
            });

            it('should throw an expected keyword error when the from keyword is missing after the members', () =>
            {
                const run = () => parser.parseImport(IMPORTS.MISSING_FROM_MEMBERS);

                expect(run).toThrow(new ExpectedKeyword('from', 18));
            });

            it('should throw an expected keyword error when the as keyword is missing after the namespace indicator', () =>
            {
                const run = () => parser.parseImport(IMPORTS.MISSING_AS_ALL);

                expect(run).toThrow(new ExpectedKeyword('as', 15));
            });
        });

        describe('.parse(code)', () =>
        {
            it('should parse a chained dynamic import as a dynamic import', () =>
            {
                const module = parser.parse(IMPORTS.IMPORT_DYNAMIC_CHAINED);
                const code = module.toString();

                expect(module.statements).toHaveLength(1);
                expect(module.imports).toHaveLength(1);
                expect(module.imports[0]).toBeInstanceOf(ESDynamicImport);

                expect(code).toEqual('import(\'module\').then(a => a);');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse a dynamic import chained on the next line as a dynamic import', () =>
            {
                const module = parser.parse(IMPORTS.IMPORT_DYNAMIC_CHAINED_NEWLINE);

                expect(module.statements).toHaveLength(1);
                expect(module.imports[0]).toBeInstanceOf(ESDynamicImport);
                expect(module.toString()).toEqual('import(\'module\').then(a => a);');
            });

            it('should parse a dynamic import followed by a statement on the next line', () =>
            {
                const module = parser.parse(IMPORTS.IMPORT_DYNAMIC_NEWLINE);
                const [imported, variable] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(imported).toBeInstanceOf(ESDynamicImport);
                expect((imported as ESDynamicImport).from).toEqual('module');
                expect((imported as ESDynamicImport).chain).toBeUndefined();
                expect(variable).toBeInstanceOf(ESVariable);
            });

            it('should parse a dynamic import with a computed source as an expression', () =>
            {
                const module = parser.parse(IMPORTS.IMPORT_DYNAMIC_COMPUTED);

                expect(module.statements).toHaveLength(1);
                expect(module.imports).toHaveLength(0);
                expect(module.expressions).toHaveLength(1);
                expect(module.toString()).toEqual('import(path).then(a => a);');
            });
        });
    });

    describe('Exports', () =>
    {
        describe('.parseExport(code)', () =>
        {
            it('should parse exporting multiple declarations', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE_DECLARATIONS);

                expect(exported.specifiers.map(specifier => specifier.exported)).toEqual(['a', 'b']);
                expect(exported.from).toBeUndefined();
                expect(exported.toString()).toEqual('export {a,b};');
            });

            it('should parse exporting multiple initialized declarations', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE_INITIALIZED);

                expect(exported.specifiers.map(specifier => specifier.exported)).toEqual(['a', 'b', 'd']);
            });

            it('should parse exporting mixed plain and destructuring declarations', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MIXED_DECLARATIONS);

                expect(exported.specifiers.map(specifier => specifier.exported)).toEqual(['a', 'b', 'c']);
            });

            it('should parse exporting a single member', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier).toBeInstanceOf(ESExportSpecifier);
                expect(specifier.kind).toEqual('named');
                expect(specifier.local).toEqual('member');
                expect(specifier.exported).toEqual('member');
                expect(exported.toString()).toEqual('export {member};');
            });

            it('should parse exporting a single member with alias', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_AS);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier.local).toEqual('member');
                expect(specifier.exported).toEqual('alias');
                expect(exported.toString()).toEqual('export {member as alias};');
            });

            it('should parse exporting a default', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_DEFAULT);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier.local).toEqual('name');
                expect(specifier.exported).toEqual('default');
                expect(exported.toString()).toEqual('export {name as default};');
            });

            it('should parse exporting multiple members', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE);
                const [first, second] = exported.specifiers;

                expect(exported.specifiers).toHaveLength(2);
                expect(exported.from).toBeUndefined();
                expect(first.local).toEqual('name');
                expect(first.exported).toEqual('name');
                expect(second.local).toEqual('member');
                expect(second.exported).toEqual('member');
            });

            it('should parse exporting multiple members with alias', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE_AS);
                const [first, second] = exported.specifiers;

                expect(exported.specifiers).toHaveLength(2);
                expect(exported.from).toBeUndefined();
                expect(first.local).toEqual('name');
                expect(first.exported).toEqual('name');
                expect(second.local).toEqual('member');
                expect(second.exported).toEqual('alias');
                expect(exported.toString()).toEqual('export {name,member as alias};');
            });

            it('should parse exporting a class declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_CLASS_DECLARATION);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier.local).toEqual('name');
                expect(specifier.exported).toEqual('name');
            });

            it('should parse exporting a function declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_FUNCTION_DECLARATION);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier.local).toEqual('name');
                expect(specifier.exported).toEqual('name');
            });

            it('should parse exporting a field declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_FIELD_DECLARATION);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(specifier.local).toEqual('name');
                expect(specifier.exported).toEqual('name');
            });

            it('should parse reexporting a module', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_ALL);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(specifier.kind).toEqual('namespace');
                expect(specifier.local).toBeUndefined();
                expect(specifier.exported).toBeUndefined();
                expect(exported.toString()).toEqual(`export * from 'module';`);
            });

            it('should parse reexporting a module as a namespace', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_ALL_AS);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(specifier.kind).toEqual('namespace');
                expect(specifier.exported).toEqual('name');
                expect(exported.toString()).toEqual(`export * as name from 'module';`);
            });

            it('should parse reexporting a member', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_MEMBER);
                const specifier = exported.specifiers[0];

                expect(exported.specifiers).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(specifier.local).toEqual('member');
                expect(specifier.exported).toEqual('member');
                expect(exported.toString()).toEqual(`export {member} from 'module';`);
            });

            it('should throw an unexpected parse result error when the code does not contain an export', () =>
            {
                const run = () => parser.parseExport(IMPORTS.IMPORT);

                expect(run).toThrow(new UnexpectedParseResult('an export definition'));
            });

            it('should throw an expected keyword error when the from keyword is missing after reexporting a module', () =>
            {
                const run = () => parser.parseExport(EXPORTS.MISSING_FROM_ALL);

                expect(run).toThrow(new ExpectedKeyword('from', 9));
            });

            it('should throw an expected keyword error when the from keyword is missing after reexporting a module as a namespace', () =>
            {
                const run = () => parser.parseExport(EXPORTS.MISSING_FROM_ALL_AS);

                expect(run).toThrow(new ExpectedKeyword('from', 17));
            });
        });

        describe('.parse(code)', () =>
        {
            it('should parse exporting a default value', () =>
            {
                const identifier = '$_EXPORT_15_16'; // The value 42 is the last token (positions 15 to 16)

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_VALUE);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('42');

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=42;`);
            });

            it('should parse exporting a default instance', () =>
            {
                const identifier = '$_EXPORT_15_17';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_INSTANCE);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('new Date()');
            });

            it('should parse exporting a function call', () =>
            {
                const identifier = '$_EXPORT_15_18';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_CALL);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('name()');
            });

            it('should parse exporting a default function', () =>
            {
                const identifier = '$_EXPORT_23_23';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_FUNCTION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESFunction);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                expect((declaration as ESFunction).identifier).toEqual(identifier);
                expect(module.toString()).toEqual(`export {${identifier} as default};\nfunction ${identifier}(){}`);
            });

            it('should parse exporting a default async function', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ASYNC_FUNCTION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESFunction);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect(member.local).toEqual('name');
                expect(member.exported).toEqual('default');

                const funktion = declaration as ESFunction;
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeTruthy();

                expect(module.toString()).toEqual('export {name as default};\nasync function name(){}');
            });

            it('should export every declaration of a multiple declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_MULTIPLE_DECLARATIONS);

                expect(module.statements).toHaveLength(3);
                expect(module.variables.flatMap(variable => variable.identifiers)).toEqual(['a', 'b']);
                expect(module.exported).toEqual(module.variables);

                expect(module.toString()).toEqual('export {a,b};\nlet a;\nlet b;');
            });

            it('should export every declaration of a multiple initialized declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_MULTIPLE_INITIALIZED);

                expect(module.statements).toHaveLength(4);
                expect(module.exported).toEqual(module.variables);

                expect(module.toString()).toEqual('export {a,b,d};\nconst a=1;\nconst b={ c: [2, 3] };\nconst d=(x, y)=>x + y;');
            });

            it('should export every declaration of mixed plain and destructuring declarations', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_MIXED_DECLARATIONS);
                const [, plain, destructuring] = module.statements;

                expect(module.statements).toHaveLength(3);
                expect(module.getDeclaration('a')).toBe(plain);
                expect(module.getDeclaration('c')).toBe(destructuring);
                expect(module.exported).toEqual([plain, destructuring]);

                expect(module.toString()).toEqual('export {a,b,c};\nconst a=1;\nconst {b,c}=obj;');
            });

            it('should parse exporting an object destructuring declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_OBJECT_DESTRUCTURING);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const members = (exported as ESExport).specifiers;
                expect(members.map(member => member.local)).toEqual(['a', 'b']);

                expect(module.getDeclaration('a')).toBe(declaration);
                expect(module.getDeclaration('b')).toBe(declaration);
                expect(module.exported).toEqual([declaration]);

                expect(module.toString()).toEqual('export {a,b};\nconst {a,b}=obj;');
            });

            it('should parse exporting an array destructuring declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_ARRAY_DESTRUCTURING);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect((exported as ESExport).specifiers.map(member => member.local)).toEqual(['a', 'b']);
                expect(module.getDeclaration('b')).toBe(declaration);

                expect(module.toString()).toEqual('export {a,b};\nconst [a,b]=arr;');
            });

            it('should parse exporting a nested destructuring declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_NESTED_DESTRUCTURING);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect((exported as ESExport).specifiers.map(member => member.local)).toEqual(['renamed', 'c', 'rest']);
                expect(module.getDeclaration('c')).toBe(declaration);
                expect(module.getDeclaration('b')).toBeUndefined();

                expect(module.toString()).toEqual('export {renamed,c,rest};\nlet {a:renamed,b:{c},...rest}=obj;');
            });

            it('should locate a destructuring declaration exported later', () =>
            {
                const module = parser.parse(EXPORTS.DESTRUCTURING_EXPORTED_LATER);
                const [declaration] = module.statements;

                expect(module.exported).toEqual([declaration]);
            });

            it('should keep the declaration after an unterminated export list', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_FOLLOWED_BY_DECLARATION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                expect(module.toString()).toEqual('export {a};\nconst b=1;');
            });

            it('should keep the function after an unterminated export list', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_FOLLOWED_BY_FUNCTION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESFunction);
                expect((declaration as ESFunction).identifier).toEqual('f');
            });

            it('should parse exporting a default arrow function', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ARROW_FUNCTION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=()=>1;`);
            });

            it('should parse exporting a default arrow function with a body', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ARROW_FUNCTION_BODY);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=(a)=>{ return a; };`);
            });

            it('should parse exporting a default object', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_OBJECT);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESExpression);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}={ a: 1 };`);
            });

            it('should parse exporting a default array', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ARRAY);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).specifiers[0];
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.kind).toEqual('const');
                expect(variable.identifiers).toEqual([identifier]);
                expect(variable.initializer).toBeInstanceOf(ESExpression);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=[1, 2];`);
            });

            it('should parse exporting a default class', () =>
            {
                const identifier = '$_EXPORT_21_21';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_CLASS);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESClass);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                expect((declaration as ESClass).identifier).toEqual(identifier);
                expect(module.toString()).toEqual(`export {${identifier} as default};\nclass ${identifier}{}`);
            });

            it('should parse exporting a default class with parent class', () =>
            {
                const identifier = '$_EXPORT_21_27';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_CLASS_EXTENDS);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESClass);

                const member = (exported as ESExport).specifiers[0];
                expect((exported as ESExport).specifiers).toHaveLength(1);
                expect(member.local).toEqual(identifier);
                expect(member.exported).toEqual('default');

                const clazz = declaration as ESClass;
                expect(clazz.identifier).toEqual(identifier);
                expect(clazz.superClass).toEqual('Parent');

                expect(module.toString()).toEqual(`export {${identifier} as default};\nclass ${identifier} extends Parent{}`);
            });

            it('should parse exporting a class declaration with parent class', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_CLASS_EXTENDS_DECLARATION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESClass);
                expect(module.toString()).toEqual('export {name};\nclass name extends Parent{}');
            });

            it('should parse exporting an async function declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_ASYNC_FUNCTION_DECLARATION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESFunction);
                expect((declaration as ESFunction).isAsync).toBeTruthy();
                expect(module.toString()).toEqual('export {name};\nasync function name(){}');
            });

            it('should parse exporting a generator function declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_GENERATOR_DECLARATION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESGeneratorFunction);
                expect((declaration as ESGeneratorFunction).isAsync).toBeFalsy();
                expect(module.toString()).toEqual('export {name};\nfunction* name(){}');
            });

            it('should parse exporting an async generator function declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_ASYNC_GENERATOR_DECLARATION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESGeneratorFunction);
                expect((declaration as ESGeneratorFunction).isAsync).toBeTruthy();
                expect(module.toString()).toEqual('export {name};\nasync function* name(){}');
            });

            it('should parse a module that reexports a module without leftover statements', () =>
            {
                const module = parser.parse(`${EXPORTS.REEXPORT_ALL};\n${EXPORTS.REEXPORT_ALL_AS};`);

                expect(module.statements).toHaveLength(2);
                expect(module.toString()).toEqual(`export * from 'module';\nexport * as name from 'module';`);
            });
        });
    });

    describe('Variables', () =>
    {
        describe('.parseVariable(code)', () =>
        {
            it('should parse an empty declaration', () =>
            {
                const variable = parser.parseVariable(VARIABLES.EMPTY);

                expect(variable).toBeInstanceOf(ESVariable);
                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('let');
                expect(variable.initializer).toBeUndefined();
            });

            it('should parse a const variable', () =>
            {
                const variable = parser.parseVariable(VARIABLES.CONST);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'const'`);
                expect(variable.toString()).toEqual(`const name='const';`);
            });

            it('should parse a let declaration with value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.LET);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('let');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'let'`);
            });

            it('should parse a var declaration with value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.VAR);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('var');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'var'`);
            });

            it('should parse a declaration with an expression', () =>
            {
                const variable = parser.parseVariable(VARIABLES.EXPRESSION);

                expect(variable.identifiers).toEqual(['number']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('new Number(Math.ceil(Math.random()) + 10).toString()');
            });

            it('should parse a declaration with an array value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.ARRAY);

                expect(variable.identifiers).toEqual(['array']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`[ 'value1', 'value2' ]`);
            });

            it('should parse a declaration with an object value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.OBJECT);

                expect(variable.identifiers).toEqual(['object']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`{ key1: 'value1', key2: 'value2' }`);
            });

            it('should parse a declaration with a regex value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.REGEX);

                expect(variable.identifiers).toEqual(['regex']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('/regex/g');
            });

            it('should parse a declaration that is destructuring an array', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_ARRAY);

                expect(variable.identifiers).toEqual(['value1', 'value2']);
                expect(variable.binding.toString()).toEqual('[value1,value2=true]');
                expect(variable.binding).toBeInstanceOf(ESArrayBindingPattern);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('array');

                const binding = variable.binding as ESArrayBindingPattern;
                const [firstElement, secondElement] = binding.elements;
                expect(binding.elements).toHaveLength(2);

                expect(firstElement).toBeInstanceOf(ESBindingElement);
                expect(firstElement.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(firstElement.binding.toString()).toEqual('value1');
                expect(firstElement.initializer).toBeUndefined();

                expect(secondElement).toBeInstanceOf(ESBindingElement);
                expect(secondElement.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondElement.binding.toString()).toEqual('value2');
                expect(secondElement.initializer).toBeInstanceOf(ESExpression);
                expect(secondElement.initializer?.toString(false)).toEqual('true');
            });

            it('should parse a declaration that is destructuring an object', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT);

                expect(variable.identifiers).toEqual(['key1', 'key2']);
                expect(variable.binding.toString()).toEqual('{key1,key2=false}');
                expect(variable.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('object');

                const binding = variable.binding as ESObjectBindingPattern;
                const [firstProperty, secondProperty] = binding.properties as ESBindingProperty[];
                expect(binding.properties).toHaveLength(2);

                expect(firstProperty).toBeInstanceOf(ESBindingProperty);
                expect(firstProperty.key).toEqual('key1');
                expect(firstProperty.isShorthand).toBe(true);
                expect(firstProperty.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(firstProperty.value.initializer).toBeUndefined();

                expect(secondProperty).toBeInstanceOf(ESBindingProperty);
                expect(secondProperty.key).toEqual('key2');
                expect(secondProperty.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondProperty.value.binding.toString()).toEqual('key2');
                expect(secondProperty.value.initializer).toBeInstanceOf(ESExpression);
                expect(secondProperty.value.initializer?.toString(false)).toEqual('false');
            });

            it('should parse a declaration that is destructuring an object with aliases', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_ALIAS);

                expect(variable.identifiers).toEqual(['key1', 'alias']);
                expect(variable.binding.toString()).toEqual('{key1,key2:alias}');
                expect(variable.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('object');

                const binding = variable.binding as ESObjectBindingPattern;
                const [firstProperty, secondProperty] = binding.properties as ESBindingProperty[];
                expect(binding.properties).toHaveLength(2);

                expect(firstProperty.key).toEqual('key1');
                expect(firstProperty.toString()).toEqual('key1');
                expect(firstProperty.value.initializer).toBeUndefined();

                expect(secondProperty).toBeInstanceOf(ESBindingProperty);
                expect(secondProperty.key).toEqual('key2');
                expect(secondProperty.isShorthand).toBe(false);
                expect(secondProperty.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondProperty.value.binding.toString()).toEqual('alias');
                expect(secondProperty.value.initializer).toBeUndefined();
                expect(binding.identifiers).toEqual(['key1', 'alias']);
            });

            it('should parse a declaration that is destructuring an object with nested aliases', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_NESTED_ALIAS);

                expect(variable.identifiers).toEqual(['key2']);
                expect(variable.binding.toString()).toEqual('{key1:{key2}}');
                expect(variable.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(variable.kind).toEqual('const');

                const binding = variable.binding as ESObjectBindingPattern;
                const firstProperty = binding.properties[0] as ESBindingProperty;
                expect(binding.properties).toHaveLength(1);

                expect(firstProperty).toBeInstanceOf(ESBindingProperty);
                expect(firstProperty.key).toEqual('key1');
                expect(firstProperty.value.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(firstProperty.toString()).toEqual('key1:{key2}');
                expect(firstProperty.value.initializer).toBeUndefined();
            });

            it('should parse a declaration that is destructuring an object with nested alias and rest element', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_NESTED_ALIAS_WITH_REST);

                expect(variable.identifiers).toEqual(['alias', 'rest', 'others']);
                expect(variable.binding.toString()).toEqual('{key1:{key2:alias,...rest},...others}');
                expect(variable.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(variable.kind).toEqual('const');

                const binding = variable.binding as ESObjectBindingPattern;
                const [firstProperty, secondProperty] = binding.properties;
                expect(binding.properties).toHaveLength(2);

                expect(firstProperty).toBeInstanceOf(ESBindingProperty);
                expect(firstProperty.toString()).toEqual('key1:{key2:alias,...rest}');

                expect(secondProperty).toBeInstanceOf(ESBindingRest);
                expect((secondProperty as ESBindingRest).argument).toBeInstanceOf(ESBindingIdentifier);
                expect(secondProperty.toString()).toEqual('...others');
                expect(binding.identifiers).toEqual(['alias', 'rest', 'others']);
            });

            it('should parse a declaration that is destructuring an array with a destructured rest element', () =>
            {
                const variable = parser.parseVariable('const [a, ...[b, c]] = array;');

                const binding = variable.binding as ESArrayBindingPattern;
                const rest = binding.elements[1].binding as ESBindingRest;

                expect(rest).toBeInstanceOf(ESBindingRest);
                expect(rest.argument).toBeInstanceOf(ESArrayBindingPattern);
                expect(binding.identifiers).toEqual(['a', 'b', 'c']);
                expect(variable.toString()).toEqual('const [a,...[b,c]]=array;');
            });

            it('should parse a dynamic import as initializer as an expression', () =>
            {
                const module = parser.parse('const loading = import(\'./module.js\');');
                const variable = module.variables[0];

                expect(module.imports).toHaveLength(0);
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('import(\'./module.js\')');
            });

            it('should parse function and class initializers as models', () =>
            {
                const funktion = parser.parseVariable('const run = async function () {};');
                const arrow = parser.parseVariable('const run = () => 1;');
                const clazz = parser.parseVariable('const Name = class {};');

                expect(funktion.initializer).toBeInstanceOf(ESFunction);
                expect(arrow.initializer).toBeInstanceOf(ESArrowFunction);
                expect(clazz.initializer).toBeInstanceOf(ESClass);
            });

            it('should throw an unexpected parse result error for an initializer that is not a value', () =>
            {
                const run = () => parser.parseVariable('const name = let other;');

                expect(run).toThrow(new UnexpectedParseResult('an initializer'));
            });

            it('should parse a declaration with a non reserved keyword as name', () =>
            {
                const variable = parser.parseVariable(VARIABLES.KEYWORD_AS_NAME);

                expect(variable.identifiers).toEqual(['as']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'value'`);
            });

            it('should parse a declaration that refers to a non reserved keyword as value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.KEYWORD_AS_VALUE);

                expect(variable.identifiers).toEqual(['alias']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('as');
            });

            it('should throw an unexpected parse result error when the code does not contain a variable', () =>
            {
                const run = () => parser.parseVariable(FUNCTIONS.DECLARATION);

                expect(run).toThrow(new UnexpectedParseResult('a variable definition'));
            });

            it('should throw an unexpected keyword error when the code starts with a non declaration keyword', () =>
            {
                const run = () => parser.parseVariable(VARIABLES.NON_DECLARATION_KEYWORD);

                expect(run).toThrow(new UnexpectedKeyword('return', 0));
            });

            it('should throw an expected token error when a destructuring alias is not an identifier', () =>
            {
                const run = () => parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_INVALID_ALIAS);

                expect(run).toThrow(new ExpectedToken('an identifier', 14));
            });
        });

        describe('.parse(code)', () =>
        {
            it('should parse a declaration with multiple declarations', () =>
            {
                const module = parser.parse(VARIABLES.MULTIPLE);
                const [name1, name2, name3] = module.variables;

                expect(module.variables).toHaveLength(3);

                expect(name1.identifiers).toEqual(['name1']);
                expect(name1.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(name1.kind).toEqual('let');
                expect(name1.initializer).toBeInstanceOf(ESExpression);
                expect(name1.initializer?.toString(false)).toEqual('(1 + 2) * 3');

                expect(name2.identifiers).toEqual(['name2']);
                expect(name2.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(name2.kind).toEqual('let');
                expect(name2.initializer).toBeUndefined();

                expect(name3.identifiers).toEqual(['name3']);
                expect(name3.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(name3.kind).toEqual('let');
                expect(name3.initializer).toBeInstanceOf(ESExpression);
                expect(name3.initializer?.toString(false)).toEqual(`'foo'`);

                expect(module.toString()).toEqual(`let name1=(1 + 2) * 3;\nlet name2;\nlet name3='foo';`);
            });
        });
    });

    describe('Functions', () =>
    {
        describe('.parseFunction(code)', () =>
        {
            it('should create parameters for function parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DESTRUCTURING_REST_PARAMETERS);

                expect(funktion.parameters).toHaveLength(2);
                funktion.parameters.forEach(parameter => expect(parameter).toBeInstanceOf(ESParameter));

                // Destructured properties hold binding elements, not parameters
                const destructured = funktion.parameters[0].binding as ESObjectBindingPattern;
                const property = destructured.properties[0] as ESBindingProperty;
                expect(property.value).toBeInstanceOf(ESBindingElement);
                expect(property.value).not.toBeInstanceOf(ESParameter);
            });

            it('should create parameters for arrow function parameters', () =>
            {
                const grouped = parser.parseStatement(VALUES.ARROW_FUNCTION) as ESArrowFunction;
                const single = parser.parseStatement('a => a') as ESArrowFunction;

                grouped.parameters.forEach(parameter => expect(parameter).toBeInstanceOf(ESParameter));
                expect(single.parameters[0]).toBeInstanceOf(ESParameter);
            });

            it('should parse a simple function declaration', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DECLARATION);

                expect(funktion).toBeInstanceOf(ESFunction);
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
                expect(funktion.toString()).toEqual('function name(){}');
            });

            it('should parse an async function declaration', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.ASYNC_DECLARATION);

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse a generator function declaration', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.GENERATOR);

                expect(funktion).toBeInstanceOf(ESGeneratorFunction);
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an async generator function declaration', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.ASYNC_GENERATOR);

                expect(funktion).toBeInstanceOf(ESGeneratorFunction);
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse a function with parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.PARAMETERS);
                const parameters = funktion.parameters;
                const [first, second] = parameters;

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(2);

                expect(first.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(first.binding.toString()).toEqual('param1');
                expect(first.initializer).toBeUndefined();

                expect(second.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(second.binding.toString()).toEqual('param2');
                expect(second.initializer).toBeUndefined();

                expect(funktion.toString()).toEqual('function name(param1,param2){}');
            });

            it('should parse a function with default parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DEFAULT_PARAMETERS);
                const parameters = funktion.parameters;
                const [first, second] = parameters;

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(2);

                expect(first.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(first.binding.toString()).toEqual('param1');
                expect(first.initializer).toBeInstanceOf(ESExpression);
                expect(first.initializer?.toString(false)).toEqual(`'value1'`);

                expect(second.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(second.binding.toString()).toEqual('param2');
                expect(second.initializer).toBeInstanceOf(ESExpression);
                expect(second.initializer?.toString(false)).toEqual('true');
            });

            it('should parse a function with a rest parameter', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.REST_PARAMETERS);
                const parameters = funktion.parameters;
                const first = parameters[0];

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(1);

                expect(first.binding).toBeInstanceOf(ESBindingRest);
                expect((first.binding as ESBindingRest).argument).toBeInstanceOf(ESBindingIdentifier);
                expect(first.binding.toString()).toEqual('...param1');
                expect(first.initializer).toBeUndefined();
            });

            it('should parse a function with destructuring parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DESTRUCTURING_PARAMETERS);
                const parameters = funktion.parameters;
                const [firstParameter, secondParameter] = parameters;

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(2);

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBindingPattern;
                const [firstMember, secondMember] = firstBinding.properties as ESBindingProperty[];
                expect(firstBinding.properties).toHaveLength(2);
                expect(firstBinding.toString()).toEqual('{param1,param2}');

                expect(firstMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(firstMember.value.binding.toString()).toEqual('param1');
                expect(firstMember.value.initializer).toBeUndefined();

                expect(secondMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondMember.value.binding.toString()).toEqual('param2');
                expect(secondMember.value.initializer).toBeUndefined();

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBindingPattern);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBindingPattern;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual('[param3,param4]');

                expect(thirdMember.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeUndefined();

                expect(fourthMember.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(fourthMember.binding.toString()).toEqual('param4');
                expect(fourthMember.initializer).toBeUndefined();
            });

            it('should parse a function with destructuring default parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DESTRUCTURING_DEFAULT_PARAMETERS);
                const parameters = funktion.parameters;
                const [firstParameter, secondParameter] = parameters;

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(2);

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBindingPattern;
                const [firstMember, secondMember] = firstBinding.properties as ESBindingProperty[];
                expect(firstBinding.properties).toHaveLength(2);
                expect(firstBinding.toString()).toEqual(`{param1='value1',param2=true}`);

                expect(firstMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(firstMember.value.binding.toString()).toEqual('param1');
                expect(firstMember.value.initializer).toBeInstanceOf(ESExpression);

                expect(secondMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondMember.value.binding.toString()).toEqual('param2');
                expect(secondMember.value.initializer).toBeInstanceOf(ESExpression);

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBindingPattern);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBindingPattern;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual(`[param3='value3',param4=true]`);

                expect(thirdMember.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeInstanceOf(ESExpression);

                expect(fourthMember.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(fourthMember.binding.toString()).toEqual('param4');
                expect(fourthMember.initializer).toBeInstanceOf(ESExpression);
            });

            it('should parse a function with destructuring rest parameters', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.DESTRUCTURING_REST_PARAMETERS);
                const parameters = funktion.parameters;
                const [firstParameter, secondParameter] = parameters;

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(parameters).toHaveLength(2);

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBindingPattern);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBindingPattern;
                const [firstMember, secondMember] = firstBinding.properties as ESBindingProperty[];
                expect(firstBinding.properties).toHaveLength(2);
                expect(firstBinding.toString()).toEqual('{param1,param2}');

                expect(firstMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(firstMember.value.binding.toString()).toEqual('param1');
                expect(firstMember.value.initializer).toBeUndefined();

                expect(secondMember.value.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(secondMember.value.binding.toString()).toEqual('param2');
                expect(secondMember.value.initializer).toBeUndefined();

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBindingPattern);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBindingPattern;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual('[param3,...param4]');

                expect(thirdMember.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeUndefined();

                expect(fourthMember.binding).toBeInstanceOf(ESBindingRest);
                expect(fourthMember.binding.toString()).toEqual('...param4');
                expect(fourthMember.initializer).toBeUndefined();
            });

            it('should parse a simple function body', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.SIMPLE_BODY);

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual(`{ return 'value'; }`);
                expect(funktion.parameters).toHaveLength(0);
            });

            it('should parse a block function body', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.BLOCK_BODY);

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual(`{ if (true) { return 'value'; } }`);
                expect(funktion.parameters).toHaveLength(0);
            });

            it('should parse a function with a non reserved keyword as name', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.KEYWORD_AS_NAME);

                expect(funktion.identifier).toEqual('as');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual('{}');
                expect(funktion.parameters).toHaveLength(0);
            });

            it('should parse arrow functions', () =>
            {
                const arrow = parser.parseFunction(FUNCTIONS.STANDALONE_ARROW);
                const single = parser.parseFunction(FUNCTIONS.STANDALONE_ARROW_SINGLE_PARAMETER);
                const async = parser.parseFunction(FUNCTIONS.STANDALONE_ARROW_ASYNC);

                expect(arrow).toBeInstanceOf(ESArrowFunction);
                expect(arrow.parameters).toHaveLength(2);

                expect(single).toBeInstanceOf(ESArrowFunction);
                expect(single.parameters).toHaveLength(1);

                expect(async).toBeInstanceOf(ESArrowFunction);
                expect(async.isAsync).toBeTruthy();
                expect(async.body.toString()).toEqual('{ return a; }');
            });

            it('should throw an unexpected parse result error when the code does not contain a function', () =>
            {
                const run = () => parser.parseFunction(VARIABLES.CONST);

                expect(run).toThrow(new UnexpectedParseResult('a function definition'));
            });

            it('should throw an unexpected parse result error for an expression that is not a function', () =>
            {
                const run = () => parser.parseFunction(FUNCTIONS.GROUPED_EXPRESSION);

                expect(run).toThrow(UnexpectedParseResult);
                expect(run).toThrow(new UnexpectedParseResult('a function definition'));
            });

            it('should throw an expected token error when the function body is missing', () =>
            {
                const run = () => parser.parseFunction(FUNCTIONS.MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 15));
            });
        });

        describe('.parseVariable(code)', () =>
        {
            it('should parse an expression function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.EXPRESSION);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESFunction);

                const funktion = variable.initializer as ESFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an async expression function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ASYNC_EXPRESSION);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESFunction);

                const funktion = variable.initializer as ESFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an arrow function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ARROW);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                const funktion = variable.initializer as ESArrowFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an arrow function expression declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ARROW_EXPRESSION);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                const funktion = variable.initializer as ESArrowFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual(`'value'`);
            });

            it('should parse an arrow function argument declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ARROW_ARGUMENT);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                const funktion = variable.initializer as ESArrowFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(1);
                expect(funktion.body.toString()).toEqual('arg');
            });

            it('should parse an async arrow function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ASYNC_ARROW);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                const funktion = variable.initializer as ESArrowFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an expression generator function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.EXPRESSION_GENERATOR);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESGeneratorFunction);

                const funktion = variable.initializer as ESGeneratorFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });

            it('should parse an async expression generator function declaration', () =>
            {
                const variable = parser.parseVariable(FUNCTIONS.ASYNC_EXPRESSION_GENERATOR);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESGeneratorFunction);

                const funktion = variable.initializer as ESGeneratorFunction;
                expect(funktion.identifier).toBeUndefined();
                expect(funktion.isAsync).toBeTruthy();
                expect(funktion.parameters).toHaveLength(0);
                expect(funktion.body.toString()).toEqual('{}');
            });
        });
    });

    describe('Classes', () =>
    {
        describe('.parseClass(code)', () =>
        {

            it('should parse a simple class declaration', () =>
            {
                const clazz = parser.parseClass(CLASSES.DECLARATION);

                expect(clazz).toBeInstanceOf(ESClass);
                expect(clazz.identifier).toEqual('Name');
                expect(clazz.superClass).toBeUndefined();
                expect(clazz.elements).toHaveLength(0);
                expect(clazz.toString()).toEqual('class Name{}');
            });

            it('should parse a simple class declaration with parent class', () =>
            {
                const clazz = parser.parseClass(CLASSES.EXTENDS);

                expect(clazz.identifier).toEqual('Name');
                expect(clazz.superClass).toEqual('Parent');
                expect(clazz.elements).toHaveLength(0);
                expect(clazz.toString()).toEqual('class Name extends Parent{}');
            });

            it('should regenerate valid code for a field with an object initializer', () =>
            {
                const clazz = parser.parseClass(CLASSES.OBJECT_FIELD);
                const code = clazz.toString();

                expect(clazz.fields).toHaveLength(2);
                expect(code).toEqual('class Name{options={};count=1;}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should regenerate valid code for a field with an arrow function initializer', () =>
            {
                const clazz = parser.parseClass(CLASSES.ARROW_FUNCTION_FIELD);
                const code = clazz.toString();

                expect(clazz.fields).toHaveLength(1);
                expect(clazz.methods).toHaveLength(1);
                expect(code).toEqual('class Name{handle=()=>{ return 1; };other(){ return 2; }}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse function valued fields followed by a terminator', () =>
            {
                const clazz = parser.parseClass(CLASSES.TERMINATED_FUNCTION_FIELDS);
                const code = clazz.toString();

                expect(clazz.elements).toHaveLength(3);
                expect(clazz.fields.map(field => field.key)).toEqual(['handle', 'process']);
                expect(clazz.methods.map(method => method.key)).toEqual(['other']);

                expect(code).toEqual('class Name{handle=()=>{ return 1; };process=function(){ return 2; };other(){ return 3; }}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse static, private and async generator methods', () =>
            {
                const clazz = parser.parseClass(CLASSES.GENERATOR_METHODS);
                const [gen, staticGen, privateGen, all] = clazz.elements as ESGeneratorMethod[];
                const code = clazz.toString();

                expect(clazz.elements).toHaveLength(4);
                clazz.elements.forEach(member => expect(member).toBeInstanceOf(ESGeneratorMethod));

                expect(gen.key).toEqual('gen');
                expect(gen.isPrivate).toBe(false);
                expect(gen.isStatic).toBe(false);

                expect(staticGen.key).toEqual('staticGen');
                expect(staticGen.isStatic).toBe(true);

                expect(privateGen.key).toEqual('privateGen');
                expect(privateGen.isPrivate).toBe(true);
                expect(privateGen.isStatic).toBe(false);

                expect(all.key).toEqual('all');
                expect(all.isPrivate).toBe(true);
                expect(all.isStatic).toBe(true);
                expect(all.isAsync).toBeTruthy();

                expect(code).toEqual('class Name{*gen(){ yield 1; }static *staticGen(){ yield 2; }*#privateGen(){ yield 3; }static async *#all(){ yield 4; }}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should create parameters for constructor, method and setter parameters', () =>
            {
                const clazz = parser.parseClass(CLASSES.PARAMETERS);

                expect(clazz.construct?.parameters[0]).toBeInstanceOf(ESParameter);
                clazz.methods[0].parameters.forEach(parameter => expect(parameter).toBeInstanceOf(ESParameter));
                expect(clazz.setters[0].parameter).toBeInstanceOf(ESParameter);
            });

            it('should parse a static initialization block', () =>
            {
                const clazz = parser.parseClass(CLASSES.STATIC_BLOCK);
                const [field, block, method] = clazz.elements;
                const code = clazz.toString();

                expect(clazz.elements).toHaveLength(3);
                expect(field).toBeInstanceOf(ESField);
                expect(block).toBeInstanceOf(ESStaticBlock);
                expect(method).toBeInstanceOf(ESMethod);

                expect(clazz.staticBlocks).toEqual([block]);
                expect((block as ESStaticBlock).body.code).toEqual('{ Name.count = 0; }');
                expect(method.key).toEqual('static');

                expect(code).toEqual('class Name{static count;static { Name.count = 0; }static(){}}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should skip stray terminators in a class body', () =>
            {
                const clazz = parser.parseClass(CLASSES.STRAY_TERMINATORS);

                expect(clazz.elements).toHaveLength(2);
                expect(clazz.fields.map(field => field.key)).toEqual(['field']);
                expect(clazz.methods.map(method => method.key)).toEqual(['method']);
                expect(clazz.toString()).toEqual('class Name{field=1;method(){}}');
            });

            it('should parse methods named after modifier keywords', () =>
            {
                const clazz = parser.parseClass(CLASSES.MODIFIER_NAMED_METHODS);
                const methods = clazz.methods;

                expect(clazz.elements).toHaveLength(6);
                expect(clazz.getters).toHaveLength(0);
                expect(clazz.setters).toHaveLength(0);
                expect(methods).toHaveLength(6);

                expect(methods[0].key).toEqual('get');
                expect(methods[0].isStatic).toBe(false);
                expect(methods[0].parameters).toHaveLength(1);

                expect(methods[1].key).toEqual('set');
                expect(methods[1].parameters).toHaveLength(2);

                expect(methods[2].key).toEqual('static');
                expect(methods[2].isStatic).toBe(false);

                expect(methods[3].key).toEqual('async');
                expect(methods[3].isAsync).toBeFalsy();

                expect(methods[4].key).toEqual('get');
                expect(methods[4].isStatic).toBe(true);

                expect(methods[5].key).toEqual('set');
                expect(methods[5].isAsync).toBeTruthy();

                expect(clazz.toString()).toEqual('class Name{get(key){ return key; }set(key,value){}static(){}async(){}static get(){}async set(){}}');
            });

            it('should parse fields named after modifier keywords', () =>
            {
                const clazz = parser.parseClass(CLASSES.MODIFIER_NAMED_FIELDS);
                const fields = clazz.fields;

                expect(clazz.elements).toHaveLength(4);
                expect(fields).toHaveLength(4);

                expect(fields[0].key).toEqual('get');
                expect(fields[0].initializer?.toString(false)).toEqual('1');

                expect(fields[1].key).toEqual('set');
                expect(fields[1].initializer).toBeUndefined();

                expect(fields[2].key).toEqual('static');
                expect(fields[2].isStatic).toBe(false);
                expect(fields[2].initializer?.toString(false)).toEqual('2');

                expect(fields[3].key).toEqual('async');
                expect(fields[3].initializer).toBeUndefined();

                expect(clazz.toString()).toEqual('class Name{get=1;set;static=2;async;}');
            });

            it('should parse static elements named after modifier keywords', () =>
            {
                const clazz = parser.parseClass(CLASSES.STATIC_MODIFIER_NAMED_ELEMENTS);
                const [staticMethod, asyncField, asyncMethod, getField] = clazz.elements;
                const code = clazz.toString();

                expect(clazz.elements).toHaveLength(4);
                clazz.elements.forEach(element => expect(element.isStatic).toBe(true));

                expect(staticMethod).toBeInstanceOf(ESMethod);
                expect(staticMethod.key).toEqual('static');

                expect(asyncField).toBeInstanceOf(ESField);
                expect(asyncField.key).toEqual('async');

                expect(asyncMethod).toBeInstanceOf(ESMethod);
                expect(asyncMethod.key).toEqual('async');
                expect((asyncMethod as ESMethod).isAsync).toBeTruthy();

                expect(getField).toBeInstanceOf(ESField);
                expect(getField.key).toEqual('get');
                expect(getField.isPrivate).toBe(true);

                expect(code).toEqual('class Name{static static(){}static async=1;static async async(){}static #get;}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse class members', () =>
            {
                const clazz = parser.parseClass(CLASSES.MEMBERS);
                const members = clazz.elements;
                const fields = clazz.fields;
                const getters = clazz.getters;
                const setters = clazz.setters;
                const construct = clazz.construct;
                const methods = clazz.methods;

                expect(clazz.identifier).toEqual('Name');
                expect(clazz.superClass).toBeUndefined();
                expect(members).toHaveLength(21);

                expect(fields).toHaveLength(4);

                expect(fields[0].key).toEqual('field1');
                expect(fields[0].isPrivate).toBe(true);
                expect(fields[0].isStatic).toBe(false);
                expect(fields[0].initializer?.toString(false)).toEqual(`'value1'`);

                expect(fields[1].key).toEqual('field2');
                expect(fields[1].isPrivate).toBe(false);
                expect(fields[1].isStatic).toBe(false);
                expect(fields[1].initializer).toBeUndefined();

                expect(fields[2].key).toEqual('field3');
                expect(fields[2].isPrivate).toBe(true);
                expect(fields[2].isStatic).toBe(true);
                expect(fields[2].initializer?.toString(false)).toEqual('"value3"');

                expect(fields[3].key).toEqual('field4');
                expect(fields[3].isPrivate).toBe(false);
                expect(fields[3].isStatic).toBe(true);
                expect(fields[3].initializer).toBeUndefined();

                expect(getters).toHaveLength(4);

                expect(getters[0].key).toEqual('getter1');
                expect(getters[0].isPrivate).toBe(true);
                expect(getters[0].isStatic).toBe(false);
                expect(getters[0].body.code).toEqual('{ return this.#field1; }');

                expect(getters[1].key).toEqual('getter2');
                expect(getters[1].isPrivate).toBe(false);
                expect(getters[1].isStatic).toBe(false);
                expect(getters[1].body.code).toEqual('{ return this.field2; }');

                expect(getters[2].key).toEqual('getter3');
                expect(getters[2].isPrivate).toBe(true);
                expect(getters[2].isStatic).toBe(true);
                expect(getters[2].body.code).toEqual('{ return this.#field3; }');

                expect(getters[3].key).toEqual('getter4');
                expect(getters[3].isPrivate).toBe(false);
                expect(getters[3].isStatic).toBe(true);
                expect(getters[3].body.code).toEqual('{ return this.field4; }');

                expect(setters).toHaveLength(4);

                expect(setters[0].key).toEqual('setter1');
                expect(setters[0].isPrivate).toBe(true);
                expect(setters[0].isStatic).toBe(false);
                expect(setters[0].parameter.binding.toString()).toEqual('value');
                expect(setters[0].body.code).toEqual('{ this.#field1 = value; }');

                expect(setters[1].key).toEqual('setter2');
                expect(setters[1].isPrivate).toBe(false);
                expect(setters[1].isStatic).toBe(false);
                expect(setters[1].parameter.binding.toString()).toEqual('value');
                expect(setters[1].body.code).toEqual('{ this.field2 = value; }');

                expect(setters[2].key).toEqual('setter3');
                expect(setters[2].isPrivate).toBe(true);
                expect(setters[2].isStatic).toBe(true);
                expect(setters[2].parameter.binding.toString()).toEqual('value');
                expect(setters[2].body.code).toEqual('{ this.#field3 = value; }');

                expect(setters[3].key).toEqual('setter4');
                expect(setters[3].isPrivate).toBe(false);
                expect(setters[3].isStatic).toBe(true);
                expect(setters[3].parameter.binding.toString()).toEqual('value');
                expect(setters[3].body.code).toEqual('{ this.field4 = value; }');

                expect(construct).toBeInstanceOf(ESConstructor);
                expect(construct?.key).toEqual('constructor');
                expect(construct?.isPrivate).toBe(false);
                expect(construct?.isStatic).toBe(false);
                expect(construct?.parameters).toHaveLength(2);
                expect(construct?.parameters[0].toString()).toEqual('field1');
                expect(construct?.parameters[1].toString()).toEqual('...field2');
                expect(construct?.body.toString()).toEqual('{\n        this.#field1 = field1;\n        this.field2 = field2;\n    }');

                expect(methods).toHaveLength(8);

                expect(methods[0].key).toEqual('method1');
                expect(methods[0].isPrivate).toBe(false);
                expect(methods[0].isStatic).toBe(false);
                expect(methods[0].isAsync).toBeFalsy();
                expect(methods[0].parameters).toHaveLength(0);
                expect(methods[0].body.toString()).toEqual('{ return this.#field1; }');

                expect(methods[1].key).toEqual('method2');
                expect(methods[1].isPrivate).toBe(false);
                expect(methods[1].isStatic).toBe(false);
                expect(methods[1].isAsync).toBeTruthy();
                expect(methods[1].parameters).toHaveLength(0);
                expect(methods[1].body.toString()).toEqual('{ return this.field2; }');

                expect(methods[2].key).toEqual('method3');
                expect(methods[2].isPrivate).toBe(false);
                expect(methods[2].isStatic).toBe(true);
                expect(methods[2].isAsync).toBeFalsy();
                expect(methods[2].parameters).toHaveLength(0);
                expect(methods[2].body.toString()).toEqual('{ return this.#field3; }');

                expect(methods[3].key).toEqual('method4');
                expect(methods[3].isPrivate).toBe(false);
                expect(methods[3].isStatic).toBe(true);
                expect(methods[3].isAsync).toBeTruthy();
                expect(methods[3].parameters).toHaveLength(0);
                expect(methods[3].body.toString()).toEqual('{ return this.field4; }');

                expect(methods[4].key).toEqual('method5');
                expect(methods[4].isPrivate).toBe(true);
                expect(methods[4].isStatic).toBe(false);
                expect(methods[4].isAsync).toBeFalsy();
                expect(methods[4].parameters).toHaveLength(2);
                expect(methods[4].parameters[0].toString()).toEqual('a');
                expect(methods[4].parameters[1].toString()).toEqual('b');
                expect(methods[4].body.toString()).toEqual('{ return a + b; }');

                expect(methods[5]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[5].key).toEqual('generator1');
                expect(methods[5].isPrivate).toBe(false);
                expect(methods[5].isStatic).toBe(false);
                expect(methods[5].isAsync).toBeFalsy();
                expect(methods[5].parameters).toHaveLength(0);
                expect(methods[5].body.toString()).toEqual('{ yield 1; }');

                expect(methods[6]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[6].key).toEqual('generator2');
                expect(methods[6].isPrivate).toBe(false);
                expect(methods[6].isStatic).toBe(false);
                expect(methods[6].isAsync).toBeTruthy();
                expect(methods[6].parameters).toHaveLength(0);
                expect(methods[6].body.toString()).toEqual('{ yield 1; }');

                expect(methods[7]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[7].key).toEqual('generator3');
                expect(methods[7].isPrivate).toBe(false);
                expect(methods[7].isStatic).toBe(true);
                expect(methods[7].isAsync).toBeTruthy();
                expect(methods[7].parameters).toHaveLength(0);
                expect(methods[7].body.toString()).toEqual('{ yield 1; }');
            });

            it('should throw an unexpected parse result error when the code does not contain a class', () =>
            {
                const run = () => parser.parseClass(VARIABLES.CONST);

                expect(run).toThrow(new UnexpectedParseResult('a class definition'));
            });

            it('should throw an unexpected keyword error when the code starts with a non declaration keyword', () =>
            {
                const run = () => parser.parseClass(CLASSES.NON_DECLARATION_KEYWORD);

                expect(run).toThrow(new UnexpectedKeyword('if', 0));
            });

            it('should throw an expected token error when the class body is missing', () =>
            {
                const run = () => parser.parseClass(CLASSES.MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 10));
            });

            it('should throw an expected token error when the code ends before the class body', () =>
            {
                const keywordRun = () => parser.parseClass(CLASSES.TRUNCATED_KEYWORD);
                const nameRun = () => parser.parseClass(CLASSES.TRUNCATED_NAME);

                expect(keywordRun).toThrow(ExpectedToken);
                expect(keywordRun).toThrow(new ExpectedToken('{', 5));

                expect(nameRun).toThrow(ExpectedToken);
                expect(nameRun).toThrow(new ExpectedToken('{', 10));
            });

            it('should throw an expected token error when the code ends before the parent class', () =>
            {
                const run = () => parser.parseClass(CLASSES.TRUNCATED_EXTENDS);

                expect(run).toThrow(ExpectedToken);
                expect(run).toThrow(new ExpectedToken('a superclass', 18));
            });

            it('should throw an expected token error when the class body is not closed', () =>
            {
                const emptyRun = () => parser.parseClass(CLASSES.UNCLOSED_BODY);
                const membersRun = () => parser.parseClass(CLASSES.UNCLOSED_MEMBERS);

                expect(emptyRun).toThrow(ExpectedToken);
                expect(emptyRun).toThrow(new ExpectedToken('}', 12));

                expect(membersRun).toThrow(ExpectedToken);
                expect(membersRun).toThrow(new ExpectedToken('}', 35));
            });

            it('should throw an expected token error when the class body is missing after the parent class', () =>
            {
                const run = () => parser.parseClass(CLASSES.EXTENDS_MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 25));
            });

            it('should throw an expected token error when the constructor body is missing', () =>
            {
                const run = () => parser.parseClass(CLASSES.CONSTRUCTOR_MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 26));
            });

            it('should throw an unexpected parse result error when a getter has a parameter', () =>
            {
                const run = () => parser.parseClass(CLASSES.GETTER_WITH_PARAMETER);

                expect(run).toThrow(new UnexpectedParseResult('an empty parameter list'));
            });

            it('should throw an expected token error when the getter body is missing', () =>
            {
                const run = () => parser.parseClass(CLASSES.GETTER_MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 25));
            });

            it('should throw an unexpected parse result error when a setter has no parameters', () =>
            {
                const run = () => parser.parseClass(CLASSES.SETTER_WITHOUT_PARAMETERS);

                expect(run).toThrow(new UnexpectedParseResult('exactly one setter parameter'));
            });

            it('should throw an unexpected parse result error when a setter has multiple parameters', () =>
            {
                const run = () => parser.parseClass(CLASSES.SETTER_WITH_PARAMETERS);

                expect(run).toThrow(new UnexpectedParseResult('exactly one setter parameter'));
            });

            it('should throw an expected token error when the setter body is missing', () =>
            {
                const run = () => parser.parseClass(CLASSES.SETTER_MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 30));
            });

            it('should throw an expected token error when the method body is missing', () =>
            {
                const run = () => parser.parseClass(CLASSES.METHOD_MISSING_BODY);

                expect(run).toThrow(new ExpectedToken('{', 21));
            });
        });

        describe('.parseVariable(code)', () =>
        {
            it('should parse an expression class declaration', () =>
            {
                const variable = parser.parseVariable(CLASSES.EXPRESSION);

                expect(variable.identifiers).toEqual(['name']);
                expect(variable.binding).toBeInstanceOf(ESBindingIdentifier);
                expect(variable.kind).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESClass);

                const clazz = variable.initializer as ESClass;
                expect(clazz.identifier).toBeUndefined();
                expect(clazz.superClass).toBeUndefined();
                expect(clazz.elements).toHaveLength(0);
            });
        });
    });

    describe('Modules', () =>
    {
        describe('.parse(code)', () =>
        {
            it('should parse a module with a nested template literal containing a quote', () =>
            {
                const module = parser.parse(MODULES.NESTED_TEMPLATE);
                const [first, second] = module.variables;

                expect(module.statements).toHaveLength(2);
                expect(module.variables).toHaveLength(2);

                expect(first.identifiers).toEqual(['s']);
                expect(first.initializer?.toString(false)).toEqual('`${a ? `it\'s` : \'b\'}`');

                expect(second.identifiers).toEqual(['t']);
                expect(module.getDeclaration('t')).toBe(second);
            });

            it('should parse an empty module', () =>
            {
                const module = parser.parse('');

                expect(module.statements).toHaveLength(0);
            });

            it('should parse a module with terminated statements', () =>
            {
                const module = parser.parse(MODULES.TERMINATED);

                expect(module.statements).toHaveLength(16);
                expect(module.imports).toHaveLength(2);
                expect(module.exports).toHaveLength(4);
                expect(module.expressions).toHaveLength(2);
                expect(module.variables).toHaveLength(5);
                expect(module.functions).toHaveLength(2);
                expect(module.classes).toHaveLength(1);
                expect(module.toString()).toEqual(MODULES_STRINGS.TERMINATED);
            });

            it('should parse a module with unterminated statements', () =>
            {
                const module = parser.parse(MODULES.UNTERMINATED);

                expect(module.statements).toHaveLength(10);
                expect(module.imports).toHaveLength(2);
                expect(module.exports).toHaveLength(3);
                expect(module.expressions).toHaveLength(1);
                expect(module.variables).toHaveLength(2);
                expect(module.functions).toHaveLength(1);
                expect(module.classes).toHaveLength(1);
                expect(module.toString()).toEqual(MODULES_STRINGS.UNTERMINATED);
            });

            it('should parse a module with a side effect import', () =>
            {
                const module = parser.parse(MODULES.SIDE_EFFECT_IMPORT);
                const [imported, variable] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(imported).toBeInstanceOf(ESImport);
                expect(variable).toBeInstanceOf(ESVariable);
                expect(module.imports).toHaveLength(1);
                expect(module.imports[0].from).toEqual('./account.js');
                expect(module.expressions).toHaveLength(0);
                expect(module.toString()).toEqual(MODULES_STRINGS.SIDE_EFFECT_IMPORT);
            });
        });
    });

    describe('Round trips', () =>
    {
        // The build writes the regenerated code of every module, so it must be valid and keep its meaning.
        // Static imports and exports can't be compiled outside a module, so they are left out.

        function toCompilableCode(code: string): string
        {
            const module = parser.parse(code);
            const statements = module.statements.filter(statement => statement instanceof ESDynamicImport
                || (statement instanceof ESImport === false && statement instanceof ESExport === false));

            return new ESModule(statements).toString();
        }

        describe('.parse(code).toString()', () =>
        {
            it.each(Object.entries(ROUND_TRIPS))('should regenerate valid code for %s', (name, code) =>
            {
                const regenerated = parser.parse(code).toString();
                const compilable = toCompilableCode(code);

                expect(parser.parse(regenerated).toString()).toEqual(regenerated);
                expect(() => new Function(compilable)).not.toThrow();
            });

            it('should keep comments and formatting of bodies', () =>
            {
                const code = parser.parse(ROUND_TRIPS.COMMENTS).toString();

                expect(code).toContain('// A comment in the body\n    return value /* inside an expression */ + 1; // after the statement\n}');
            });

            it('should keep the meaning of operators', () =>
            {
                const code = toCompilableCode(ROUND_TRIPS.OPERATORS);
                const compute = new Function(`${code}\nreturn compute;`)();

                const result = compute(5, /x/, { key: true }, 'key');

                expect(result).toEqual(6);
            });

            it('should keep the meaning of code without semicolons', () =>
            {
                const code = toCompilableCode(ROUND_TRIPS.SEMICOLON_LESS);
                const values = new Function(`${code}\nreturn { a, c, d };`)();

                expect(values).toEqual({ a: 1, c: 2, d: 1 });
            });

            it('should keep the content of nested templates and escaped strings', () =>
            {
                const code = toCompilableCode(ROUND_TRIPS.STRINGS);
                const values = new Function(`${code}\nreturn { template, escaped };`)();

                expect(values).toEqual({ template: 'outer inner it\'s it\'s done', escaped: 'a \'quoted\' value' });
            });
        });
    });
});
