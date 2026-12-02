
import { ESImport } from '../../../src/model';

import { IMPORT_SPECIFIERS } from './importSpecifiers.fixture';

const sideEffectImport = new ESImport([], './polyfill.js');
const namedImport = new ESImport([IMPORT_SPECIFIERS.NAMED, IMPORT_SPECIFIERS.RENAMED], './module.js');
const defaultImport = new ESImport([IMPORT_SPECIFIERS.DEFAULT], './Person.js');
const namedDefaultImport = new ESImport([IMPORT_SPECIFIERS.NAMED_DEFAULT], './Person.js');
const namespaceImport = new ESImport([IMPORT_SPECIFIERS.NAMESPACE], './module.js');
const defaultAndNamespaceImport = new ESImport([IMPORT_SPECIFIERS.DEFAULT, IMPORT_SPECIFIERS.NAMESPACE], './module.js');
const defaultAndNamedImport = new ESImport([IMPORT_SPECIFIERS.NAMED, IMPORT_SPECIFIERS.DEFAULT], './module.js');

export const IMPORTS =
{
    SIDE_EFFECT: sideEffectImport,
    NAMED: namedImport,
    DEFAULT: defaultImport,
    NAMED_DEFAULT: namedDefaultImport,
    NAMESPACE: namespaceImport,
    DEFAULT_AND_NAMESPACE: defaultAndNamespaceImport,
    DEFAULT_AND_NAMED: defaultAndNamedImport
};
