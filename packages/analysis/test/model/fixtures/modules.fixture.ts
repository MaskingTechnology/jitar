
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

const unresolvedExportStatements =
[
    new ESExport([new ESModuleMember('missing')], undefined)
];

const generalModule = new ESModule(generalStatements);
const smallModule = new ESModule(smallStatements);
const unresolvedExportModule = new ESModule(unresolvedExportStatements);
const emptyModule = new ESModule([]);

export const MODULES =
{
    GENERAL: generalModule,
    SMALL: smallModule,
    UNRESOLVED_EXPORT: unresolvedExportModule, // Exports a member that isn't declared
    EMPTY: emptyModule
};
