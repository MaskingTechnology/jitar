
import { ESExport } from '../../../src/model';

import { EXPORT_SPECIFIERS } from './exportSpecifiers.fixture';

const namedExport = new ESExport([EXPORT_SPECIFIERS.NAMED, EXPORT_SPECIFIERS.RENAMED], undefined);
const defaultExport = new ESExport([EXPORT_SPECIFIERS.DEFAULT], undefined);
const reExport = new ESExport([EXPORT_SPECIFIERS.NAMED], './module.js');
const namespaceExport = new ESExport([EXPORT_SPECIFIERS.NAMESPACE], './module.js');
const namedNamespaceExport = new ESExport([EXPORT_SPECIFIERS.NAMED_NAMESPACE], './module.js');

export const EXPORTS =
{
    NAMED: namedExport,
    DEFAULT: defaultExport,
    RE_EXPORT: reExport,
    NAMESPACE: namespaceExport,
    NAMED_NAMESPACE: namedNamespaceExport
};
