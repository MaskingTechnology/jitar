
import { describe, expect, it } from 'vitest';

import {
    ESIdentifierBinding, ESArrayBinding, ESObjectBinding, ESPropertyBinding, ESBindingElement, ESParameter,
    ESExpression,
    ESFunction, ESArrowFunction, ESGeneratorFunction,
    ESClass, ESGeneratorMethod, ESConstructor, ESField, ESMethod, ESStaticBlock,
    ESImport, ESDynamicImport, ESExport,
    ESVariable
} from '../../src/model';

import { Parser } from '../../src/static';
import ExpectedKeyword from '../../src/static/errors/ExpectedKeyword';
import ExpectedToken from '../../src/static/errors/ExpectedToken';
import UnexpectedKeyword from '../../src/static/errors/UnexpectedKeyword';
import UnexpectedParseResult from '../../src/static/errors/UnexpectedParseResult';
import UnexpectedToken from '../../src/static/errors/UnexpectedToken';

import { VALUES, IMPORTS, EXPORTS, VARIABLES, FUNCTIONS, CLASSES, MODULES, MODULES_STRINGS } from './fixtures';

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

                expect(deleteCode).toEqual('function name(obj){delete obj.key;}');
                expect(voidCode).toEqual('function name(){return void 0;}');
            });

            it('should keep subtracting a negative number valid', () =>
            {
                const code = parser.parse(FUNCTIONS.SUBTRACT_NEGATIVE_BODY).toString();

                expect(code).toEqual('function name(a){return a- -1;}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should keep a regex followed by a keyword valid', () =>
            {
                const code = parser.parse(FUNCTIONS.REGEX_INSTANCEOF_BODY).toString();

                expect(code).toEqual('function name(r){return/x/ instanceof RegExp;}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse an array', () =>
            {
                const expression = parser.parseStatement(VALUES.ARRAY);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('[1,"foo",false,new Person("Peter",42),{a:1,b:2}]');
            });

            it('should parse an object', () =>
            {
                const expression = parser.parseStatement(VALUES.OBJECT);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('{key1:"value1","key2":new Person().toString()}');
            });

            it('should parse an expression', () =>
            {
                const expression = parser.parseStatement(VALUES.EXPRESSION);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('new Number(Math.ceil(Math.random())+10).toString()');
            });

            it('should parse a grouped expression', () =>
            {
                const expression = parser.parseStatement(VALUES.EXPRESSION_GROUP);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('(a+b)*c');
            });

            it('should parse an if...else expression', () =>
            {
                const expression = parser.parseStatement(VALUES.IF_ELSE);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('if(true){return"value1";}else{return"value2";}');
            });

            it('should parse a try...catch...finally expression', () =>
            {
                const expression = parser.parseStatement(VALUES.TRY_CATCH_FINALLY);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(false)).toEqual('try{sum(1,2);}catch(error){console.error(error);}finally{console.log("finally");}');
            });

            it('should parse a return statement', () =>
            {
                const expression = parser.parseStatement(VALUES.RETURN);

                expect(expression).toBeInstanceOf(ESExpression);
                expect(expression.toString(true)).toEqual(`return'value';`);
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
                expect(funktion.body.toString()).toEqual('a+b');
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
                expect(imported.members).toHaveLength(0);
                expect(imported.from).toEqual('module');
                expect(imported.chain?.toString(false)).toEqual('.then(a=>a)');
                expect(imported.toString()).toEqual('import(\'module\').then(a=>a);');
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
                expect(imported.members).toHaveLength(0);
                expect(imported.from).toEqual('module');
                expect(imported.toString()).toEqual(`import 'module';`);
            });

            it('should parse importing a single member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT);
                const member = imported.members[0];

                expect(imported.members).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(member.identifier).toEqual('member');
                expect(member.alias).toBeUndefined();
                expect(imported.toString()).toEqual(`import {member} from 'module';`);
            });

            it('should parse importing a single member with alias', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_AS);
                const member = imported.members[0];

                expect(imported.members).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(member.identifier).toEqual('member');
                expect(member.alias).toEqual('alias');
                expect(imported.toString()).toEqual(`import {member as alias} from 'module';`);
            });

            it('should parse importing all members', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_ALL);
                const member = imported.members[0];

                expect(imported.members).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(member.identifier).toEqual('*');
                expect(member.alias).toEqual('name');
                expect(imported.toString()).toEqual(`import * as name from 'module';`);
            });

            it('should parse importing the default with all members', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_ALL);
                const [first, second] = imported.members;

                expect(imported.members).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.identifier).toEqual('default');
                expect(first.alias).toEqual('name');
                expect(second.identifier).toEqual('*');
                expect(second.alias).toEqual('all');
                expect(imported.toString()).toEqual(`import name,* as all from 'module';`);
            });

            it('should parse importing the default member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT);
                const member = imported.members[0];

                expect(imported.members).toHaveLength(1);
                expect(imported.from).toEqual('module');
                expect(member.identifier).toEqual('default');
                expect(member.alias).toEqual('name');
                expect(imported.toString()).toEqual(`import {default as name} from 'module';`);
            });

            it('should parse importing the default with another member', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_MEMBER);
                const [first, second] = imported.members;

                expect(imported.members).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.identifier).toEqual('default');
                expect(first.alias).toEqual('name');
                expect(second.identifier).toEqual('member');
                expect(second.alias).toBeUndefined();
                expect(imported.toString()).toEqual(`import {default as name,member} from 'module';`);
            });

            it('should parse importing the default with another member with alias', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DEFAULT_MEMBER_AS);
                const [first, second] = imported.members;

                expect(imported.members).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.identifier).toEqual('default');
                expect(first.alias).toEqual('name');
                expect(second.identifier).toEqual('member');
                expect(second.alias).toEqual('alias');
            });

            it('should parse importing multiple members with aliases', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_MULTIPLE_MEMBERS_AS);
                const [first, second] = imported.members;

                expect(imported.members).toHaveLength(2);
                expect(imported.from).toEqual('module');
                expect(first.identifier).toEqual('name');
                expect(first.alias).toBeUndefined();
                expect(second.identifier).toEqual('member');
                expect(second.alias).toEqual('alias');
                expect(imported.toString()).toEqual(`import {name,member as alias} from 'module';`);
            });

            it('should parse importing modules dynamically', () =>
            {
                const imported = parser.parseImport(IMPORTS.IMPORT_DYNAMIC) as ESDynamicImport;

                expect(imported).toBeInstanceOf(ESDynamicImport);
                expect(imported.members).toHaveLength(0);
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

                expect(code).toEqual('import(\'module\').then(a=>a);');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse a dynamic import chained on the next line as a dynamic import', () =>
            {
                const module = parser.parse(IMPORTS.IMPORT_DYNAMIC_CHAINED_NEWLINE);

                expect(module.statements).toHaveLength(1);
                expect(module.imports[0]).toBeInstanceOf(ESDynamicImport);
                expect(module.toString()).toEqual('import(\'module\').then(a=>a);');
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
                expect(module.toString()).toEqual('import(path).then(a=>a);');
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

                expect(exported.members.map(member => member.identifier)).toEqual(['a', 'b']);
                expect(exported.from).toBeUndefined();
                expect(exported.toString()).toEqual('export {a,b};');
            });

            it('should parse exporting multiple initialized declarations', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE_INITIALIZED);

                expect(exported.members.map(member => member.identifier)).toEqual(['a', 'b', 'd']);
            });

            it('should parse exporting mixed plain and destructuring declarations', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MIXED_DECLARATIONS);

                expect(exported.members.map(member => member.identifier)).toEqual(['a', 'b', 'c']);
            });

            it('should parse exporting a single member', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('member');
                expect(member.alias).toBeUndefined();
                expect(exported.toString()).toEqual('export {member};');
            });

            it('should parse exporting a single member with alias', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_AS);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('member');
                expect(member.alias).toEqual('alias');
                expect(exported.toString()).toEqual('export {member as alias};');
            });

            it('should parse exporting a default', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_DEFAULT);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('name');
                expect(member.alias).toEqual('default');
                expect(exported.toString()).toEqual('export {name as default};');
            });

            it('should parse exporting multiple members', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE);
                const [first, second] = exported.members;

                expect(exported.members).toHaveLength(2);
                expect(exported.from).toBeUndefined();
                expect(first.identifier).toEqual('name');
                expect(first.alias).toBeUndefined();
                expect(second.identifier).toEqual('member');
                expect(second.alias).toBeUndefined();
            });

            it('should parse exporting multiple members with alias', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_MULTIPLE_AS);
                const [first, second] = exported.members;

                expect(exported.members).toHaveLength(2);
                expect(exported.from).toBeUndefined();
                expect(first.identifier).toEqual('name');
                expect(first.alias).toBeUndefined();
                expect(second.identifier).toEqual('member');
                expect(second.alias).toEqual('alias');
                expect(exported.toString()).toEqual('export {name,member as alias};');
            });

            it('should parse exporting a class declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_CLASS_DECLARATION);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('name');
                expect(member.alias).toBeUndefined();
            });

            it('should parse exporting a function declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_FUNCTION_DECLARATION);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('name');
                expect(member.alias).toBeUndefined();
            });

            it('should parse exporting a field declaration', () =>
            {
                const exported = parser.parseExport(EXPORTS.EXPORT_FIELD_DECLARATION);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toBeUndefined();
                expect(member.identifier).toEqual('name');
                expect(member.alias).toBeUndefined();
            });

            it('should parse reexporting a module', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_ALL);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(member.identifier).toEqual('*');
                expect(member.alias).toBeUndefined();
                expect(exported.toString()).toEqual(`export * from 'module';`);
            });

            it('should parse reexporting a module as a namespace', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_ALL_AS);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(member.identifier).toEqual('*');
                expect(member.alias).toEqual('name');
                expect(exported.toString()).toEqual(`export * as name from 'module';`);
            });

            it('should parse reexporting a member', () =>
            {
                const exported = parser.parseExport(EXPORTS.REEXPORT_MEMBER);
                const member = exported.members[0];

                expect(exported.members).toHaveLength(1);
                expect(exported.from).toEqual('module');
                expect(member.identifier).toEqual('member');
                expect(member.alias).toBeUndefined();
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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect(member.identifier).toEqual('name');
                expect(member.alias).toEqual('default');

                const funktion = declaration as ESFunction;
                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeTruthy();

                expect(module.toString()).toEqual('export {name as default};\nasync function name(){}');
            });

            it('should export every declaration of a multiple declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_MULTIPLE_DECLARATIONS);

                expect(module.statements).toHaveLength(3);
                expect(module.variables.map(variable => variable.identifier)).toEqual(['a', 'b']);
                expect(module.exported).toEqual(module.variables);

                expect(module.toString()).toEqual('export {a,b};\nlet a;\nlet b;');
            });

            it('should export every declaration of a multiple initialized declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_MULTIPLE_INITIALIZED);

                expect(module.statements).toHaveLength(4);
                expect(module.exported).toEqual(module.variables);

                expect(module.toString()).toEqual('export {a,b,d};\nconst a=1;\nconst b={c:[2,3]};\nconst d=(x, y)=>x+y;');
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

                const members = (exported as ESExport).members;
                expect(members.map(member => member.identifier)).toEqual(['a', 'b']);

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
                expect((exported as ESExport).members.map(member => member.identifier)).toEqual(['a', 'b']);
                expect(module.getDeclaration('b')).toBe(declaration);

                expect(module.toString()).toEqual('export {a,b};\nconst [a,b]=arr;');
            });

            it('should parse exporting a nested destructuring declaration', () =>
            {
                const module = parser.parse(EXPORTS.EXPORT_NESTED_DESTRUCTURING);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect((exported as ESExport).members.map(member => member.identifier)).toEqual(['renamed', 'c', 'rest']);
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

            it('should parse exporting a default arrow function', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ARROW_FUNCTION);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).members[0];
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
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

                const member = (exported as ESExport).members[0];
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
                expect(variable.initializer).toBeInstanceOf(ESArrowFunction);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=(a)=>{return a;};`);
            });

            it('should parse exporting a default object', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_OBJECT);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).members[0];
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
                expect(variable.initializer).toBeInstanceOf(ESExpression);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}={a:1};`);
            });

            it('should parse exporting a default array', () =>
            {
                const identifier = '$_EXPORT_15_15';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_ARRAY);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESVariable);

                const member = (exported as ESExport).members[0];
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const variable = declaration as ESVariable;
                expect(variable.type).toEqual('const');
                expect(variable.identifier).toEqual(identifier);
                expect(variable.initializer).toBeInstanceOf(ESExpression);

                expect(module.toString()).toEqual(`export {${identifier} as default};\nconst ${identifier}=[1,2];`);
            });

            it('should parse exporting a default class', () =>
            {
                const identifier = '$_EXPORT_21_21';

                const module = parser.parse(EXPORTS.EXPORT_DEFAULT_CLASS);
                const [exported, declaration] = module.statements;

                expect(module.statements).toHaveLength(2);
                expect(exported).toBeInstanceOf(ESExport);
                expect(declaration).toBeInstanceOf(ESClass);

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect((exported as ESExport).from).toBeUndefined();
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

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

                const member = (exported as ESExport).members[0];
                expect((exported as ESExport).members).toHaveLength(1);
                expect(member.identifier).toEqual(identifier);
                expect(member.alias).toEqual('default');

                const clazz = declaration as ESClass;
                expect(clazz.identifier).toEqual(identifier);
                expect(clazz.parent).toEqual('Parent');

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
                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('let');
                expect(variable.initializer).toBeUndefined();
            });

            it('should parse a const variable', () =>
            {
                const variable = parser.parseVariable(VARIABLES.CONST);

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'const'`);
                expect(variable.toString()).toEqual(`const name='const';`);
            });

            it('should parse a let declaration with value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.LET);

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('let');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'let'`);
            });

            it('should parse a var declaration with value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.VAR);

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('var');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'var'`);
            });

            it('should parse a declaration with an expression', () =>
            {
                const variable = parser.parseVariable(VARIABLES.EXPRESSION);

                expect(variable.identifier).toEqual('number');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('new Number(Math.ceil(Math.random())+10).toString()');
            });

            it('should parse a declaration with an array value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.ARRAY);

                expect(variable.identifier).toEqual('array');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`['value1','value2']`);
            });

            it('should parse a declaration with an object value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.OBJECT);

                expect(variable.identifier).toEqual('object');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`{key1:'value1',key2:'value2'}`);
            });

            it('should parse a declaration with a regex value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.REGEX);

                expect(variable.identifier).toEqual('regex');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('/regex/g');
            });

            it('should parse a declaration that is destructuring an array', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_ARRAY);

                expect(variable.identifier).toEqual('[value1,value2=true]');
                expect(variable.binding).toBeInstanceOf(ESArrayBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('array');

                const binding = variable.binding as ESArrayBinding;
                const [firstElement, secondElement] = binding.elements;
                expect(binding.elements).toHaveLength(2);

                expect(firstElement).toBeInstanceOf(ESBindingElement);
                expect(firstElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstElement.binding.toString()).toEqual('value1');
                expect(firstElement.initializer).toBeUndefined();

                expect(secondElement).toBeInstanceOf(ESBindingElement);
                expect(secondElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondElement.binding.toString()).toEqual('value2');
                expect(secondElement.initializer).toBeInstanceOf(ESExpression);
                expect(secondElement.initializer?.toString(false)).toEqual('true');
            });

            it('should parse a declaration that is destructuring an object', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT);

                expect(variable.identifier).toEqual('{key1,key2=false}');
                expect(variable.binding).toBeInstanceOf(ESObjectBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('object');

                const binding = variable.binding as ESObjectBinding;
                const [firstElement, secondElement] = binding.elements;
                expect(binding.elements).toHaveLength(2);

                expect(firstElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstElement.binding.toString()).toEqual('key1');
                expect(firstElement.initializer).toBeUndefined();

                expect(secondElement).toBeInstanceOf(ESBindingElement);
                expect(secondElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondElement.binding.toString()).toEqual('key2');
                expect(secondElement.initializer).toBeInstanceOf(ESExpression);
                expect(secondElement.initializer?.toString(false)).toEqual('false');
            });

            it('should parse a declaration that is destructuring an object with aliases', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_ALIAS);

                expect(variable.identifier).toEqual('{key1,key2:alias}');
                expect(variable.binding).toBeInstanceOf(ESObjectBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual('object');

                const binding = variable.binding as ESObjectBinding;
                const [firstElement, secondElement] = binding.elements;
                expect(binding.elements).toHaveLength(2);

                expect(firstElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstElement.binding.toString()).toEqual('key1');
                expect(firstElement.initializer).toBeUndefined();

                expect(secondElement.binding).toBeInstanceOf(ESPropertyBinding);
                expect(secondElement.binding.toString()).toEqual('key2:alias');
                expect(secondElement.initializer).toBeUndefined();
            });

            it('should parse a declaration that is destructuring an object with nested aliases', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_NESTED_ALIAS);

                expect(variable.identifier).toEqual('{key1:{key2}}');
                expect(variable.binding).toBeInstanceOf(ESObjectBinding);
                expect(variable.type).toEqual('const');

                const binding = variable.binding as ESObjectBinding;
                const firstElement = binding.elements[0];
                expect(binding.elements).toHaveLength(1);

                expect(firstElement.binding).toBeInstanceOf(ESPropertyBinding);
                expect(firstElement.binding.toString()).toEqual('key1:{key2}');
                expect(firstElement.initializer).toBeUndefined();
            });

            it('should parse a declaration that is destructuring an object with nested alias and rest element', () =>
            {
                const variable = parser.parseVariable(VARIABLES.DESTRUCTURING_OBJECT_NESTED_ALIAS_WITH_REST);

                expect(variable.identifier).toEqual('{key1:{key2:alias,...rest},...others}');
                expect(variable.binding).toBeInstanceOf(ESObjectBinding);
                expect(variable.type).toEqual('const');

                const binding = variable.binding as ESObjectBinding;
                const [firstElement, secondElement] = binding.elements;
                expect(binding.elements).toHaveLength(2);

                expect(firstElement.binding).toBeInstanceOf(ESPropertyBinding);
                expect(firstElement.binding.toString()).toEqual('key1:{key2:alias,...rest}');
                expect(firstElement.initializer).toBeUndefined();

                expect(secondElement.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondElement.binding.toString()).toEqual('...others');
                expect(secondElement.initializer).toBeUndefined();
            });

            it('should parse a declaration with a non reserved keyword as name', () =>
            {
                const variable = parser.parseVariable(VARIABLES.KEYWORD_AS_NAME);

                expect(variable.identifier).toEqual('as');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESExpression);
                expect(variable.initializer?.toString(false)).toEqual(`'value'`);
            });

            it('should parse a declaration that refers to a non reserved keyword as value', () =>
            {
                const variable = parser.parseVariable(VARIABLES.KEYWORD_AS_VALUE);

                expect(variable.identifier).toEqual('alias');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(name1.identifier).toEqual('name1');
                expect(name1.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(name1.type).toEqual('let');
                expect(name1.initializer).toBeInstanceOf(ESExpression);
                expect(name1.initializer?.toString(false)).toEqual('(1+2)*3');

                expect(name2.identifier).toEqual('name2');
                expect(name2.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(name2.type).toEqual('let');
                expect(name2.initializer).toBeUndefined();

                expect(name3.identifier).toEqual('name3');
                expect(name3.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(name3.type).toEqual('let');
                expect(name3.initializer).toBeInstanceOf(ESExpression);
                expect(name3.initializer?.toString(false)).toEqual(`'foo'`);

                expect(module.toString()).toEqual(`let name1=(1+2)*3;\nlet name2;\nlet name3='foo';`);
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

                // Destructured elements are binding elements, not parameters
                const destructured = funktion.parameters[0].binding as ESObjectBinding;
                expect(destructured.elements[0]).toBeInstanceOf(ESBindingElement);
                expect(destructured.elements[0]).not.toBeInstanceOf(ESParameter);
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

                expect(first.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(first.binding.toString()).toEqual('param1');
                expect(first.initializer).toBeUndefined();

                expect(second.binding).toBeInstanceOf(ESIdentifierBinding);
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

                expect(first.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(first.binding.toString()).toEqual('param1');
                expect(first.initializer).toBeInstanceOf(ESExpression);
                expect(first.initializer?.toString(false)).toEqual(`'value1'`);

                expect(second.binding).toBeInstanceOf(ESIdentifierBinding);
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

                expect(first.binding).toBeInstanceOf(ESIdentifierBinding);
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

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBinding);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBinding;
                const [firstMember, secondMember] = firstBinding.elements;
                expect(firstBinding.elements).toHaveLength(2);
                expect(firstBinding.toString()).toEqual('{param1,param2}');

                expect(firstMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstMember.binding.toString()).toEqual('param1');
                expect(firstMember.initializer).toBeUndefined();

                expect(secondMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondMember.binding.toString()).toEqual('param2');
                expect(secondMember.initializer).toBeUndefined();

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBinding);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBinding;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual('[param3,param4]');

                expect(thirdMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeUndefined();

                expect(fourthMember.binding).toBeInstanceOf(ESIdentifierBinding);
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

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBinding);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBinding;
                const [firstMember, secondMember] = firstBinding.elements;
                expect(firstBinding.elements).toHaveLength(2);
                expect(firstBinding.toString()).toEqual(`{param1='value1',param2=true}`);

                expect(firstMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstMember.binding.toString()).toEqual('param1');
                expect(firstMember.initializer).toBeInstanceOf(ESExpression);

                expect(secondMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondMember.binding.toString()).toEqual('param2');
                expect(secondMember.initializer).toBeInstanceOf(ESExpression);

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBinding);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBinding;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual(`[param3='value3',param4=true]`);

                expect(thirdMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeInstanceOf(ESExpression);

                expect(fourthMember.binding).toBeInstanceOf(ESIdentifierBinding);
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

                expect(firstParameter.binding).toBeInstanceOf(ESObjectBinding);
                expect(firstParameter.initializer).toBeUndefined();

                const firstBinding = firstParameter.binding as ESObjectBinding;
                const [firstMember, secondMember] = firstBinding.elements;
                expect(firstBinding.elements).toHaveLength(2);
                expect(firstBinding.toString()).toEqual('{param1,param2}');

                expect(firstMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(firstMember.binding.toString()).toEqual('param1');
                expect(firstMember.initializer).toBeUndefined();

                expect(secondMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(secondMember.binding.toString()).toEqual('param2');
                expect(secondMember.initializer).toBeUndefined();

                expect(secondParameter.binding).toBeInstanceOf(ESArrayBinding);
                expect(secondParameter.initializer).toBeUndefined();

                const secondBinding = secondParameter.binding as ESArrayBinding;
                const [thirdMember, fourthMember] = secondBinding.elements;
                expect(secondBinding.elements).toHaveLength(2);
                expect(secondBinding.toString()).toEqual('[param3,...param4]');

                expect(thirdMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(thirdMember.binding.toString()).toEqual('param3');
                expect(thirdMember.initializer).toBeUndefined();

                expect(fourthMember.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(fourthMember.binding.toString()).toEqual('...param4');
                expect(fourthMember.initializer).toBeUndefined();
            });

            it('should parse a simple function body', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.SIMPLE_BODY);

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual(`{return'value';}`);
                expect(funktion.parameters).toHaveLength(0);
            });

            it('should parse a block function body', () =>
            {
                const funktion = parser.parseFunction(FUNCTIONS.BLOCK_BODY);

                expect(funktion.identifier).toEqual('name');
                expect(funktion.isAsync).toBeFalsy();
                expect(funktion.body.toString()).toEqual(`{if(true){return'value';}}`);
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
                expect(async.body.toString()).toEqual('{return a;}');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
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
                expect(clazz.parent).toBeUndefined();
                expect(clazz.members).toHaveLength(0);
                expect(clazz.toString()).toEqual('class Name{}');
            });

            it('should parse a simple class declaration with parent class', () =>
            {
                const clazz = parser.parseClass(CLASSES.EXTENDS);

                expect(clazz.identifier).toEqual('Name');
                expect(clazz.parent).toEqual('Parent');
                expect(clazz.members).toHaveLength(0);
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
                expect(code).toEqual('class Name{handle=()=>{return 1;};other(){return 2;}}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse function valued fields followed by a terminator', () =>
            {
                const clazz = parser.parseClass(CLASSES.TERMINATED_FUNCTION_FIELDS);
                const code = clazz.toString();

                expect(clazz.members).toHaveLength(3);
                expect(clazz.fields.map(field => field.identifier)).toEqual(['handle', 'process']);
                expect(clazz.methods.map(method => method.identifier)).toEqual(['other']);

                expect(code).toEqual('class Name{handle=()=>{return 1;};process=function(){return 2;};other(){return 3;}}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should parse static, private and async generator methods', () =>
            {
                const clazz = parser.parseClass(CLASSES.GENERATOR_METHODS);
                const [gen, staticGen, privateGen, all] = clazz.members as ESGeneratorMethod[];
                const code = clazz.toString();

                expect(clazz.members).toHaveLength(4);
                clazz.members.forEach(member => expect(member).toBeInstanceOf(ESGeneratorMethod));

                expect(gen.identifier).toEqual('gen');
                expect(gen.visibility).toEqual('public');
                expect(gen.location).toEqual('instance');

                expect(staticGen.identifier).toEqual('staticGen');
                expect(staticGen.location).toEqual('static');

                expect(privateGen.identifier).toEqual('privateGen');
                expect(privateGen.visibility).toEqual('private');
                expect(privateGen.location).toEqual('instance');

                expect(all.identifier).toEqual('all');
                expect(all.visibility).toEqual('private');
                expect(all.location).toEqual('static');
                expect(all.isAsync).toBeTruthy();

                expect(code).toEqual('class Name{*gen(){yield 1;}static *staticGen(){yield 2;}*#privateGen(){yield 3;}static async *#all(){yield 4;}}');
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
                const [field, block, method] = clazz.members;
                const code = clazz.toString();

                expect(clazz.members).toHaveLength(3);
                expect(field).toBeInstanceOf(ESField);
                expect(block).toBeInstanceOf(ESStaticBlock);
                expect(method).toBeInstanceOf(ESMethod);

                expect(clazz.staticBlocks).toEqual([block]);
                expect((block as ESStaticBlock).body.code).toEqual('{Name.count=0;}');
                expect(method.identifier).toEqual('static');

                expect(code).toEqual('class Name{static count;static {Name.count=0;}static(){}}');
                expect(() => new Function(code)).not.toThrow();
            });

            it('should skip stray terminators in a class body', () =>
            {
                const clazz = parser.parseClass(CLASSES.STRAY_TERMINATORS);

                expect(clazz.members).toHaveLength(2);
                expect(clazz.fields.map(field => field.identifier)).toEqual(['field']);
                expect(clazz.methods.map(method => method.identifier)).toEqual(['method']);
                expect(clazz.toString()).toEqual('class Name{field=1;method(){}}');
            });

            it('should parse methods named after modifier keywords', () =>
            {
                const clazz = parser.parseClass(CLASSES.MODIFIER_NAMED_METHODS);
                const methods = clazz.methods;

                expect(clazz.members).toHaveLength(6);
                expect(clazz.getters).toHaveLength(0);
                expect(clazz.setters).toHaveLength(0);
                expect(methods).toHaveLength(6);

                expect(methods[0].identifier).toEqual('get');
                expect(methods[0].location).toEqual('instance');
                expect(methods[0].parameters).toHaveLength(1);

                expect(methods[1].identifier).toEqual('set');
                expect(methods[1].parameters).toHaveLength(2);

                expect(methods[2].identifier).toEqual('static');
                expect(methods[2].location).toEqual('instance');

                expect(methods[3].identifier).toEqual('async');
                expect(methods[3].isAsync).toBeFalsy();

                expect(methods[4].identifier).toEqual('get');
                expect(methods[4].location).toEqual('static');

                expect(methods[5].identifier).toEqual('set');
                expect(methods[5].isAsync).toBeTruthy();

                expect(clazz.toString()).toEqual('class Name{get(key){return key;}set(key,value){}static(){}async(){}static get(){}async set(){}}');
            });

            it('should parse fields named after modifier keywords', () =>
            {
                const clazz = parser.parseClass(CLASSES.MODIFIER_NAMED_FIELDS);
                const fields = clazz.fields;

                expect(clazz.members).toHaveLength(4);
                expect(fields).toHaveLength(4);

                expect(fields[0].identifier).toEqual('get');
                expect(fields[0].initializer?.toString(false)).toEqual('1');

                expect(fields[1].identifier).toEqual('set');
                expect(fields[1].initializer).toBeUndefined();

                expect(fields[2].identifier).toEqual('static');
                expect(fields[2].location).toEqual('instance');
                expect(fields[2].initializer?.toString(false)).toEqual('2');

                expect(fields[3].identifier).toEqual('async');
                expect(fields[3].initializer).toBeUndefined();

                expect(clazz.toString()).toEqual('class Name{get=1;set;static=2;async;}');
            });

            it('should parse class members', () =>
            {
                const clazz = parser.parseClass(CLASSES.MEMBERS);
                const members = clazz.members;
                const fields = clazz.fields;
                const getters = clazz.getters;
                const setters = clazz.setters;
                const construct = clazz.construct;
                const methods = clazz.methods;

                expect(clazz.identifier).toEqual('Name');
                expect(clazz.parent).toBeUndefined();
                expect(members).toHaveLength(21);

                expect(fields).toHaveLength(4);

                expect(fields[0].identifier).toEqual('field1');
                expect(fields[0].visibility).toEqual('private');
                expect(fields[0].location).toEqual('instance');
                expect(fields[0].initializer?.toString(false)).toEqual(`'value1'`);

                expect(fields[1].identifier).toEqual('field2');
                expect(fields[1].visibility).toEqual('public');
                expect(fields[1].location).toEqual('instance');
                expect(fields[1].initializer).toBeUndefined();

                expect(fields[2].identifier).toEqual('field3');
                expect(fields[2].visibility).toEqual('private');
                expect(fields[2].location).toEqual('static');
                expect(fields[2].initializer?.toString(false)).toEqual('"value3"');

                expect(fields[3].identifier).toEqual('field4');
                expect(fields[3].visibility).toEqual('public');
                expect(fields[3].location).toEqual('static');
                expect(fields[3].initializer).toBeUndefined();

                expect(getters).toHaveLength(4);

                expect(getters[0].identifier).toEqual('getter1');
                expect(getters[0].visibility).toEqual('private');
                expect(getters[0].location).toEqual('instance');
                expect(getters[0].body.code).toEqual('{return this.#field1;}');

                expect(getters[1].identifier).toEqual('getter2');
                expect(getters[1].visibility).toEqual('public');
                expect(getters[1].location).toEqual('instance');
                expect(getters[1].body.code).toEqual('{return this.field2;}');

                expect(getters[2].identifier).toEqual('getter3');
                expect(getters[2].visibility).toEqual('private');
                expect(getters[2].location).toEqual('static');
                expect(getters[2].body.code).toEqual('{return this.#field3;}');

                expect(getters[3].identifier).toEqual('getter4');
                expect(getters[3].visibility).toEqual('public');
                expect(getters[3].location).toEqual('static');
                expect(getters[3].body.code).toEqual('{return this.field4;}');

                expect(setters).toHaveLength(4);

                expect(setters[0].identifier).toEqual('setter1');
                expect(setters[0].visibility).toEqual('private');
                expect(setters[0].location).toEqual('instance');
                expect(setters[0].parameter.binding.toString()).toEqual('value');
                expect(setters[0].body.code).toEqual('{this.#field1=value;}');

                expect(setters[1].identifier).toEqual('setter2');
                expect(setters[1].visibility).toEqual('public');
                expect(setters[1].location).toEqual('instance');
                expect(setters[1].parameter.binding.toString()).toEqual('value');
                expect(setters[1].body.code).toEqual('{this.field2=value;}');

                expect(setters[2].identifier).toEqual('setter3');
                expect(setters[2].visibility).toEqual('private');
                expect(setters[2].location).toEqual('static');
                expect(setters[2].parameter.binding.toString()).toEqual('value');
                expect(setters[2].body.code).toEqual('{this.#field3=value;}');

                expect(setters[3].identifier).toEqual('setter4');
                expect(setters[3].visibility).toEqual('public');
                expect(setters[3].location).toEqual('static');
                expect(setters[3].parameter.binding.toString()).toEqual('value');
                expect(setters[3].body.code).toEqual('{this.field4=value;}');

                expect(construct).toBeInstanceOf(ESConstructor);
                expect(construct?.identifier).toEqual('constructor');
                expect(construct?.visibility).toEqual('public');
                expect(construct?.location).toEqual('instance');
                expect(construct?.parameters).toHaveLength(2);
                expect(construct?.parameters[0].toString()).toEqual('field1');
                expect(construct?.parameters[1].toString()).toEqual('...field2');
                expect(construct?.body.toString()).toEqual('{\nthis.#field1=field1;\nthis.field2=field2;\n}');

                expect(methods).toHaveLength(8);

                expect(methods[0].identifier).toEqual('method1');
                expect(methods[0].visibility).toEqual('public');
                expect(methods[0].location).toEqual('instance');
                expect(methods[0].isAsync).toBeFalsy();
                expect(methods[0].parameters).toHaveLength(0);
                expect(methods[0].body.toString()).toEqual('{return this.#field1;}');

                expect(methods[1].identifier).toEqual('method2');
                expect(methods[1].visibility).toEqual('public');
                expect(methods[1].location).toEqual('instance');
                expect(methods[1].isAsync).toBeTruthy();
                expect(methods[1].parameters).toHaveLength(0);
                expect(methods[1].body.toString()).toEqual('{return this.field2;}');

                expect(methods[2].identifier).toEqual('method3');
                expect(methods[2].visibility).toEqual('public');
                expect(methods[2].location).toEqual('static');
                expect(methods[2].isAsync).toBeFalsy();
                expect(methods[2].parameters).toHaveLength(0);
                expect(methods[2].body.toString()).toEqual('{return this.#field3;}');

                expect(methods[3].identifier).toEqual('method4');
                expect(methods[3].visibility).toEqual('public');
                expect(methods[3].location).toEqual('static');
                expect(methods[3].isAsync).toBeTruthy();
                expect(methods[3].parameters).toHaveLength(0);
                expect(methods[3].body.toString()).toEqual('{return this.field4;}');

                expect(methods[4].identifier).toEqual('method5');
                expect(methods[4].visibility).toEqual('private');
                expect(methods[4].location).toEqual('instance');
                expect(methods[4].isAsync).toBeFalsy();
                expect(methods[4].parameters).toHaveLength(2);
                expect(methods[4].parameters[0].toString()).toEqual('a');
                expect(methods[4].parameters[1].toString()).toEqual('b');
                expect(methods[4].body.toString()).toEqual('{return a+b;}');

                expect(methods[5]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[5].identifier).toEqual('generator1');
                expect(methods[5].visibility).toEqual('public');
                expect(methods[5].location).toEqual('instance');
                expect(methods[5].isAsync).toBeFalsy();
                expect(methods[5].parameters).toHaveLength(0);
                expect(methods[5].body.toString()).toEqual('{yield 1;}');

                expect(methods[6]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[6].identifier).toEqual('generator2');
                expect(methods[6].visibility).toEqual('public');
                expect(methods[6].location).toEqual('instance');
                expect(methods[6].isAsync).toBeTruthy();
                expect(methods[6].parameters).toHaveLength(0);
                expect(methods[6].body.toString()).toEqual('{yield 1;}');

                expect(methods[7]).toBeInstanceOf(ESGeneratorMethod);
                expect(methods[7].identifier).toEqual('generator3');
                expect(methods[7].visibility).toEqual('public');
                expect(methods[7].location).toEqual('static');
                expect(methods[7].isAsync).toBeTruthy();
                expect(methods[7].parameters).toHaveLength(0);
                expect(methods[7].body.toString()).toEqual('{yield 1;}');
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
                expect(run).toThrow(new ExpectedToken('a parent class', 18));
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

                expect(variable.identifier).toEqual('name');
                expect(variable.binding).toBeInstanceOf(ESIdentifierBinding);
                expect(variable.type).toEqual('const');
                expect(variable.initializer).toBeInstanceOf(ESClass);

                const clazz = variable.initializer as ESClass;
                expect(clazz.identifier).toBeUndefined();
                expect(clazz.parent).toBeUndefined();
                expect(clazz.members).toHaveLength(0);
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

                expect(first.identifier).toEqual('s');
                expect(first.initializer?.toString(false)).toEqual('`${a ? `it\'s` : \'b\'}`');

                expect(second.identifier).toEqual('t');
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
});
