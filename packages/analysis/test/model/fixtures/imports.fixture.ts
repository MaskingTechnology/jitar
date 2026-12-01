
import { ESImport, ESModuleMember } from '../../../src/model';

const sideEffectImport = new ESImport([], './polyfill.js');
const namedImport = new ESImport([new ESModuleMember('a'), new ESModuleMember('b', 'c')], './module.js');
const defaultImport = new ESImport([new ESModuleMember('default', 'Person')], './Person.js');
const namespaceImport = new ESImport([new ESModuleMember('*', 'all')], './module.js');
const defaultAndNamespaceImport = new ESImport([new ESModuleMember('default', 'Person'), new ESModuleMember('*', 'all')], './module.js');

export const IMPORTS =
{
    SIDE_EFFECT: sideEffectImport,
    NAMED: namedImport,
    DEFAULT: defaultImport,
    NAMESPACE: namespaceImport,
    DEFAULT_AND_NAMESPACE: defaultAndNamespaceImport
};
