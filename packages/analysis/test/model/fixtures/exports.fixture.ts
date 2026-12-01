
import { ESExport, ESModuleMember } from '../../../src/model';

const namedExport = new ESExport([new ESModuleMember('a'), new ESModuleMember('b', 'c')], undefined);
const defaultExport = new ESExport([new ESModuleMember('sum', 'default')], undefined);
const reExport = new ESExport([new ESModuleMember('a')], './module.js');
const namespaceExport = new ESExport([new ESModuleMember('*')], './module.js');
const aliasedNamespaceExport = new ESExport([new ESModuleMember('*', 'all')], './module.js');

export const EXPORTS =
{
    NAMED: namedExport,
    DEFAULT: defaultExport,
    RE_EXPORT: reExport,
    NAMESPACE: namespaceExport,
    ALIASED_NAMESPACE: aliasedNamespaceExport
};
