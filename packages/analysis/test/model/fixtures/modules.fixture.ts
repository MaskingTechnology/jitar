
import { ESArrayBindingPattern, ESArrowFunction, ESBindingElement, ESBindingProperty, ESObjectBindingPattern, ESBindingRest } from '../../../src/model';
import { ESImport, ESImportSpecifier, ESExportSpecifier, ESVariable, ESBindingIdentifier, ESExpression, ESFunction, ESGeneratorFunction, ESParameter, ESBlock, ESClass, ESExport, ESModule } from '../../../src/model';

function exportSpecifier(local: string, exported = local): ESExportSpecifier
{
    return new ESExportSpecifier('named', local, exported);
}

const generalStatements =
[
    new ESImport([new ESImportSpecifier('default', 'default', 'Person')], './Person.js'),
    new ESVariable('const', new ESBindingIdentifier('peter'), new ESExpression('new Person("Peter")')),
    new ESVariable('const', new ESBindingIdentifier('bas'), new ESExpression('new Person("Bas")')),
    new ESFunction('createJohn', [], new ESBlock('{ return new Person("John"); }')),
    new ESFunction('sum', [new ESParameter(new ESBindingIdentifier('a'), undefined), new ESParameter(new ESBindingIdentifier('b'), undefined)], new ESBlock('{ return a + b; }')),
    new ESGeneratorFunction('generateNumbers', [new ESParameter(new ESBindingIdentifier('count'), undefined)], new ESBlock('{ for (let i = 0; i < count; i++) yield i; }')),
    new ESClass('Customer', 'Person', []),
    new ESClass('Order', undefined, []),
    new ESExpression('console.log(peter)'),
    new ESExport([
        exportSpecifier('sum', 'default'),
        exportSpecifier('peter'),
        exportSpecifier('Customer'),
        exportSpecifier('generateNumbers')
    ], undefined)
];

const smallStatements =
[
    new ESImport([new ESImportSpecifier('default', 'default', 'Person')], './Person.js'),
    new ESVariable('const', new ESBindingIdentifier('peter'), new ESExpression('new Person("Peter")')),
    new ESExpression('console.log(peter)'),
    new ESExport([exportSpecifier('peter')], undefined)
];

// const { a, b: renamed, c: { d } } = obj;
// const [x, ...rest] = arr;
// export { a, renamed, d, x, rest };
const destructuringStatements =
[
    new ESVariable('const', new ESObjectBindingPattern([
        new ESBindingProperty('a', new ESBindingElement(new ESBindingIdentifier('a'), undefined)),
        new ESBindingProperty('b', new ESBindingElement(new ESBindingIdentifier('renamed'), undefined)),
        new ESBindingProperty('c', new ESBindingElement(new ESObjectBindingPattern([
            new ESBindingProperty('d', new ESBindingElement(new ESBindingIdentifier('d'), undefined))
        ]), undefined))
    ]), new ESExpression('obj')),
    new ESVariable('const', new ESArrayBindingPattern([
        new ESBindingElement(new ESBindingIdentifier('x'), undefined),
        new ESBindingElement(new ESBindingRest(new ESBindingIdentifier('rest')), undefined)
    ]), new ESExpression('arr')),
    new ESExport([
        exportSpecifier('a'),
        exportSpecifier('renamed'),
        exportSpecifier('d'),
        exportSpecifier('x'),
        exportSpecifier('rest')
    ], undefined)
];

// const a = 1;
// const b = 2;
// export { a } from './other.js';
// export { b };
const reExportStatements =
[
    new ESVariable('const', new ESBindingIdentifier('a'), new ESExpression('1')),
    new ESVariable('const', new ESBindingIdentifier('b'), new ESExpression('2')),
    new ESExport([exportSpecifier('a')], './other.js'),
    new ESExport([exportSpecifier('b')], undefined)
];

const unresolvedExportStatements =
[
    new ESExport([exportSpecifier('missing')], undefined)
];

// () => 1;
// (function () {});
// (class {});
const expressionStatements =
[
    new ESArrowFunction([], new ESBlock('1')),
    new ESFunction(undefined, [], new ESBlock('{}')),
    new ESClass(undefined, undefined, [])
];

const generalModule = new ESModule(generalStatements);
const expressionsModule = new ESModule(expressionStatements);
const smallModule = new ESModule(smallStatements);
const destructuringModule = new ESModule(destructuringStatements);
const reExportModule = new ESModule(reExportStatements);
const unresolvedExportModule = new ESModule(unresolvedExportStatements);
const emptyModule = new ESModule([]);

export const MODULES =
{
    GENERAL: generalModule,
    EXPRESSIONS: expressionsModule, // Contains functions and classes that are expressions, not declarations
    SMALL: smallModule,
    DESTRUCTURING: destructuringModule, // Exports variables declared by destructuring
    RE_EXPORT: reExportModule, // Re-exports a member with the same name as a local declaration
    UNRESOLVED_EXPORT: unresolvedExportModule, // Exports a member that isn't declared
    EMPTY: emptyModule
};
