
import { ESImportSpecifier } from '../../../src/model';

const namedImportSpecifier = new ESImportSpecifier('named', 'a', 'a');
const renamedImportSpecifier = new ESImportSpecifier('named', 'b', 'c');
const namedDefaultImportSpecifier = new ESImportSpecifier('named', 'default', 'Person');
const defaultImportSpecifier = new ESImportSpecifier('default', undefined, 'Person');
const namespaceImportSpecifier = new ESImportSpecifier('namespace', undefined, 'all');

export const IMPORT_SPECIFIERS =
{
    NAMED: namedImportSpecifier, // a
    RENAMED: renamedImportSpecifier, // b as c
    NAMED_DEFAULT: namedDefaultImportSpecifier, // default as Person
    DEFAULT: defaultImportSpecifier, // Person
    NAMESPACE: namespaceImportSpecifier // * as all
};
