
import { ESArrayBinding, ESBindingElement, ESObjectBinding, ESPropertyBinding } from '../../../src/model';
import { ESImport, ESModuleMember, ESVariable, ESIdentifierBinding, ESExpression, ESFunction, ESGeneratorFunction, ESParameter, ESBlock, ESClass, ESExport, ESModule } from '../../../src/model';

const generalStatements =
[
    new ESImport([new ESModuleMember('default', 'Person')], './Person.js'),
    new ESVariable('const', new ESIdentifierBinding('peter'), new ESExpression('new Person("Peter")')),
    new ESVariable('const', new ESIdentifierBinding('bas'), new ESExpression('new Person("Bas")')),
    new ESFunction('createJohn', [], new ESBlock('{ return new Person("John"); }')),
    new ESFunction('sum', [new ESParameter(new ESIdentifierBinding('a'), undefined), new ESParameter(new ESIdentifierBinding('b'), undefined)], new ESBlock('{ return a + b; }')),
    new ESGeneratorFunction('generateNumbers', [new ESParameter(new ESIdentifierBinding('count'), undefined)], new ESBlock('{ for (let i = 0; i < count; i++) yield i; }')),
    new ESClass('Customer', 'Person', []),
    new ESClass('Order', undefined, []),
    new ESExpression('console.log(peter)'),
    new ESExport([
        new ESModuleMember('sum', 'default'),
        new ESModuleMember('peter'),
        new ESModuleMember('Customer'),
        new ESModuleMember('generateNumbers')
    ], undefined)
];

const smallStatements =
[
    new ESImport([new ESModuleMember('default', 'Person')], './Person.js'),
    new ESVariable('const', new ESIdentifierBinding('peter'), new ESExpression('new Person("Peter")')),
    new ESExpression('console.log(peter)'),
    new ESExport([new ESModuleMember('peter')], undefined)
];

// const { a, b: renamed, c: { d } } = obj;
// const [x, ...rest] = arr;
// export { a, renamed, d, x, rest };
const destructuringStatements =
[
    new ESVariable('const', new ESObjectBinding([
        new ESBindingElement(new ESIdentifierBinding('a'), undefined),
        new ESBindingElement(new ESPropertyBinding('b', 'renamed'), undefined),
        new ESBindingElement(new ESPropertyBinding('c', '{d}', new ESObjectBinding([new ESBindingElement(new ESIdentifierBinding('d'), undefined)])), undefined)
    ]), new ESExpression('obj')),
    new ESVariable('const', new ESArrayBinding([
        new ESBindingElement(new ESIdentifierBinding('x'), undefined),
        new ESBindingElement(new ESIdentifierBinding('rest', true), undefined)
    ]), new ESExpression('arr')),
    new ESExport([
        new ESModuleMember('a'),
        new ESModuleMember('renamed'),
        new ESModuleMember('d'),
        new ESModuleMember('x'),
        new ESModuleMember('rest')
    ], undefined)
];

// const a = 1;
// const b = 2;
// export { a } from './other.js';
// export { b };
const reExportStatements =
[
    new ESVariable('const', new ESIdentifierBinding('a'), new ESExpression('1')),
    new ESVariable('const', new ESIdentifierBinding('b'), new ESExpression('2')),
    new ESExport([new ESModuleMember('a')], './other.js'),
    new ESExport([new ESModuleMember('b')], undefined)
];

const unresolvedExportStatements =
[
    new ESExport([new ESModuleMember('missing')], undefined)
];

const generalModule = new ESModule(generalStatements);
const smallModule = new ESModule(smallStatements);
const destructuringModule = new ESModule(destructuringStatements);
const reExportModule = new ESModule(reExportStatements);
const unresolvedExportModule = new ESModule(unresolvedExportStatements);
const emptyModule = new ESModule([]);

export const MODULES =
{
    GENERAL: generalModule,
    SMALL: smallModule,
    DESTRUCTURING: destructuringModule, // Exports variables declared by destructuring
    RE_EXPORT: reExportModule, // Re-exports a member with the same name as a local declaration
    UNRESOLVED_EXPORT: unresolvedExportModule, // Exports a member that isn't declared
    EMPTY: emptyModule
};
