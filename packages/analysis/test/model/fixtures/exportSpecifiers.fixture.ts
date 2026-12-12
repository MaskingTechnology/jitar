
import { ESExportSpecifier } from '../../../src/model';

const namedExportSpecifier = new ESExportSpecifier('named', 'a', 'a');
const renamedExportSpecifier = new ESExportSpecifier('named', 'b', 'c');
const defaultExportSpecifier = new ESExportSpecifier('named', 'sum', 'default');
const namespaceExportSpecifier = new ESExportSpecifier('namespace', undefined, undefined);
const namedNamespaceExportSpecifier = new ESExportSpecifier('namespace', undefined, 'all');

export const EXPORT_SPECIFIERS =
{
    NAMED: namedExportSpecifier, // a
    RENAMED: renamedExportSpecifier, // b as c
    DEFAULT: defaultExportSpecifier, // sum as default
    NAMESPACE: namespaceExportSpecifier, // *
    NAMED_NAMESPACE: namedNamespaceExportSpecifier // * as all
};
