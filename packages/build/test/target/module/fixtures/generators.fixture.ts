
import LocalGenerator from '../../../../src/target/module/LocalGenerator';
import RemoteGenerator from '../../../../src/target/module/RemoteGenerator';

import { MODULES } from './modules.fixture';
import { RESOURCES } from './resources.fixture';
import { SEGMENTATIONS } from './segmentations.fixture';
import { SEGMENTS } from './segments.fixture';

const runtimeImportGenerator = new LocalGenerator(MODULES.RUNTIME_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const urlImportGenerator = new LocalGenerator(MODULES.URL_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const namespaceImportGenerator = new LocalGenerator(MODULES.NAMESPACE_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const resourceImportGenerator =new LocalGenerator(MODULES.RESOURCE_IMPORT, RESOURCES.ACCOUNT, SEGMENTATIONS.BANK);
const resourceImportBankGenerator = new LocalGenerator(MODULES.RESOURCE_IMPORT, RESOURCES.ACCOUNT, SEGMENTATIONS.BANK, SEGMENTS.BANK);
const sideEffectImportGenerator = new LocalGenerator(MODULES.SIDE_EFFECT_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const classImportGenerator = new LocalGenerator(MODULES.CLASS_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const mixedImportUnsegmentedGenerator = new LocalGenerator(MODULES.MIXED_IMPORT, RESOURCES.NONE, SEGMENTATIONS.NONE);
const mixedImportCommonGenerator = new LocalGenerator(MODULES.MIXED_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK_AUDIT);
const mixedImportBankGenerator = new LocalGenerator(MODULES.MIXED_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK_AUDIT, SEGMENTS.BANK);
const mixedImportAuditGenerator = new LocalGenerator(MODULES.MIXED_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK_AUDIT, SEGMENTS.AUDIT);
const aliasImportGenerator = new LocalGenerator(MODULES.ALIAS_IMPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const defaultImportGenerator = new LocalGenerator(MODULES.DEFAULT_IMPORT, RESOURCES.NONE, SEGMENTATIONS.REPORT_DEFAULT);
const reExportGenerator = new LocalGenerator(MODULES.RE_EXPORT, RESOURCES.NONE, SEGMENTATIONS.BANK);
const accountGenerator = new LocalGenerator(MODULES.ACCOUNT, RESOURCES.NONE, SEGMENTATIONS.BANK, SEGMENTS.BANK);

export const LOCAL_GENERATORS =
{
    RUNTIME_IMPORT: runtimeImportGenerator,
    URL_IMPORT: urlImportGenerator,
    NAMESPACE_IMPORT: namespaceImportGenerator,
    RESOURCE_IMPORT: resourceImportGenerator,
    RESOURCE_IMPORT_BANK: resourceImportBankGenerator,
    SIDE_EFFECT_IMPORT: sideEffectImportGenerator,
    CLASS_IMPORT: classImportGenerator,
    MIXED_IMPORT_UNSEGMENTED: mixedImportUnsegmentedGenerator,
    MIXED_IMPORT_COMMON: mixedImportCommonGenerator,
    MIXED_IMPORT_BANK: mixedImportBankGenerator,
    MIXED_IMPORT_AUDIT: mixedImportAuditGenerator,
    ALIAS_IMPORT: aliasImportGenerator,
    DEFAULT_IMPORT: defaultImportGenerator,
    RE_EXPORT: reExportGenerator,
    ACCOUNT: accountGenerator
};

const accountGeneratorRemote = new RemoteGenerator(MODULES.ACCOUNT, [SEGMENTS.BANK]);
const accountSharedGeneratorRemote = new RemoteGenerator(MODULES.ACCOUNT, [SEGMENTS.BANK, SEGMENTS.AUDIT]);
const reportDefaultGeneratorRemote = new RemoteGenerator(MODULES.REPORT, [SEGMENTS.REPORT_DEFAULT]);
const reportDestructuredGeneratorRemote = new RemoteGenerator(MODULES.REPORT, [SEGMENTS.REPORT_DESTRUCTURED]);
const reportRestGeneratorRemote = new RemoteGenerator(MODULES.REPORT, [SEGMENTS.REPORT_REST]);
const reportAliasGeneratorRemote = new RemoteGenerator(MODULES.REPORT, [SEGMENTS.REPORT_ALIAS]);

export const REMOTE_GENERATORS =
{
    ACCOUNT: accountGeneratorRemote,
    ACCOUNT_SHARED: accountSharedGeneratorRemote,
    REPORT_DEFAULT: reportDefaultGeneratorRemote,
    REPORT_DESTRUCTURED: reportDestructuredGeneratorRemote,
    REPORT_REST: reportRestGeneratorRemote,
    REPORT_ALIAS: reportAliasGeneratorRemote
};
